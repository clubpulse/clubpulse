/**
 * POST /api/analysis/coaching-read
 *
 * Accepts ball-track or pose results and returns a short plain-English read.
 * Uses the Anthropic API server-side only — the key never reaches the client.
 *
 * Body (JSON):
 *   {
 *     speed_kph:    number | null
 *     swing_px:     number          (positive = away swing, negative = in-swing)
 *     bounce_frame: number | null
 *     detections:   number          (ball_positions.length)
 *     frames:       number          (frames_processed)
 *     white_ball:   boolean
 *   }
 *
 * Response 200:
 *   { paragraph: string,        two short lines, for readers that only know the old shape
 *     summary:   { wentWell, oneFix, nextDrill, progress? },
 *     oneFix?:   the small card answer (pose only) }
 */

import { refuseIfFilmConsentMissing } from '@/lib/academy-v1/server';
import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { requireUploadConsent } from '@/lib/safeguarding/upload-consent-server';
import { getPaidAccess } from '@/lib/billing/access';
import { PAID_FEATURE_MESSAGE } from '@/lib/billing/access-logic';
import { refuseIfLocked } from '@/lib/account/lock';
import { oneFixPrompt, parseOneFix } from '@/lib/coach/one-fix';
import { fallbackSimpleRead, parseSimpleRead, simpleReadPrompt, twoLines, type SimpleRead } from '@/lib/coach/simple-read';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  // Signed-in people only: this spends SHIFTUP's AI budget, and it used to answer anyone
  const { user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  { const noConsent = await refuseIfFilmConsentMissing(user.id); if (noConsent) return noConsent; }
  { const refused = await requireUploadConsent(req, user.id); if (refused) return refused; }
  if (!(await getPaidAccess(user.id, user.email)).allowed) return NextResponse.json({ error: PAID_FEATURE_MESSAGE }, { status: 402 });

  try {
    const body = await req.json() as Record<string, unknown>;

    let prompt: string;
    // Names used if Coach AI sends nothing usable
    let weakestName: string | null = null;
    let strongestName: string | null = null;
    // Pose analysis also gets the small structured answer for the Home card
    let cardPrompt: string | null = null;

    // ── Pose analysis branch ─────────────────────────────────────────────────
    if (body.pose === true) {
      const { mode, hand, shotType, metrics, overall } = body as {
        mode:      string;
        hand:      string;
        shotType?: string;
        metrics:   Array<{ key: string; label: string; value: number; score: number }>;
        overall:   number;
      };
      const discipline = mode === 'bowling' ? 'bowling' : 'batting';
      // Only known values reach the prompt
      const cameraView = (body as { view?: unknown }).view === 'front' ? 'front-on (looking down the pitch)' : 'side-on';
      const UNIQUE_NOTES: Record<string, string> = {
        'round-arm': 'a round-arm, slinging action',
        'bent-front-knee': 'bowling on a bent front knee',
        'wrong-footed': 'bowling off the wrong foot',
        'big-side-bend': 'a very large side bend at release, which is linked with lower back injury',
      };
      const uniqueRaw = (body as { unique?: unknown }).unique;
      const uniqueNotes = (Array.isArray(uniqueRaw) ? uniqueRaw : []).map((key) => UNIQUE_NOTES[String(key)]).filter(Boolean);
      const uniqueLine = uniqueNotes.length > 0
        ? `\nThis player has a unique action: ${uniqueNotes.join('; ')}. Treat it as their natural style. Do not tell them to change it or coach it out; say that a coach should look at it as its own action. If it carries an injury risk, say so plainly.\n`
        : '';
      const handedness = hand === 'left' ? 'left-handed' : 'right-handed';

      // Sort: worst first so the AI reasons about the most urgent issues
      const sorted = [...metrics].sort((a, b) => a.score - b.score);
      const worst  = sorted.slice(0, 3);
      const best   = sorted[sorted.length - 1];

      const metricLines = metrics
        .map((m) => `- ${m.label}: ${Math.round(m.score)} out of 100`)
        .join('\n');

      // What changed since the player's last analysis of this kind, when there is one. Only numbers
      // come from the request; the names are the ones already listed above.
      const prevRaw = (body as { previous?: { overall?: unknown; metrics?: unknown } }).previous;
      const prevOverall = typeof prevRaw?.overall === 'number' && Number.isFinite(prevRaw.overall) ? Math.round(prevRaw.overall) : null;
      const prevScores = new Map<string, number>();
      if (Array.isArray(prevRaw?.metrics)) {
        for (const item of prevRaw.metrics.slice(0, 30) as Array<{ key?: unknown; score?: unknown }>) {
          if (typeof item?.key === 'string' && typeof item.score === 'number' && Number.isFinite(item.score)) prevScores.set(item.key, Math.round(item.score));
        }
      }
      const moved = metrics.filter((m) => prevScores.has(m.key)).map((m) => ({ label: m.label, now: Math.round(m.score), before: prevScores.get(m.key)! }));
      const improved = moved.filter((m) => m.now - m.before >= 4).sort((x, y) => (y.now - y.before) - (x.now - x.before));
      const slipped = moved.filter((m) => m.before - m.now >= 4).sort((x, y) => (y.before - y.now) - (x.before - x.now));
      const trendRaw = (body as { trend?: unknown }).trend;
      const trendMarks = Array.isArray(trendRaw) ? trendRaw.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)).slice(-5).map(Math.round) : [];
      const list = (items: typeof moved) => items.slice(0, 3).map((m) => `${m.label} (${m.before} to ${m.now})`).join(', ');
      const progressBlock = prevOverall === null ? '' : `
Compared with this player's last analysis of the same kind: overall ${prevOverall} then, ${Math.round(overall)} now.
Improved since then: ${improved.length ? list(improved) : 'nothing by a clear margin'}
Slipped since then: ${slipped.length ? list(slipped) : 'nothing by a clear margin'}${trendMarks.length >= 2 ? `\nOverall marks across their recent sessions, oldest first, ending with today: ${[...trendMarks, Math.round(overall)].join(', ')}` : ''}
Use only these changes for the progress line. Do not invent one.`;
      weakestName = worst[0].label;
      strongestName = best.label;
      cardPrompt = oneFixPrompt({ discipline, shot: shotType ?? null, weakest: worst[0].label, strongest: best.label });

      if (discipline === 'batting') {
        const shotLabel = shotType
          ? { drive: 'drive', pull: 'pull/hook', cut: 'cut', sweep: 'sweep', defence: 'defensive push', leave: 'leave' }[shotType] ?? shotType
          : 'batting shot';

        // Identify meaningful combinations the AI should reason about
        const combos: string[] = [];
        const low  = (key: string) => (metrics.find(m => m.key === key)?.score ?? 100) < 55;
        const high = (key: string) => (metrics.find(m => m.key === key)?.score ?? 0)   > 70;

        if (low('frontElbow') && low('headStability'))
          combos.push('low front elbow paired with head movement — the bat face opens AND the eyes lose the ball');
        if (low('hipRotation') && low('weightTransfer'))
          combos.push('insufficient hip rotation combined with weight staying back — this drains power from the shot and tends to push balls to the wrong side');
        if (low('wristCock') && low('batSwingPlane'))
          combos.push('collapsed wrist cock alongside a flattening swing plane — the bat is arriving late and from the wrong angle');
        if (low('kneeFlex') && low('headOverKnee'))
          combos.push('stiff knees and the head drifting behind the front knee — the player is reaching rather than getting to the pitch of the ball');
        if (high('frontElbow') && low('hipRotation'))
          combos.push('the front elbow is high but the hips are not following through — arm strength is doing the work instead of body rotation');

        prompt = simpleReadPrompt({
          who: `a ${handedness} batter`,
          what: `a ${shotLabel} filmed ${cameraView}`,
          facts: `Overall: ${Math.round(overall)} out of 100.
Measures (higher is better):
${metricLines}
Weakest: ${worst.map((m) => m.label).join(', ')}. Strongest: ${best.label}.${combos.length > 0 ? `\nThings that go together:\n${combos.map((c) => `- ${c}`).join('\n')}` : ''}`,
          progress: progressBlock ? progressBlock.trim() : undefined,
        });

      } else {
        prompt = simpleReadPrompt({
          who: `a ${handedness} bowler`,
          what: `a bowling action filmed ${cameraView}`,
          facts: `${uniqueLine.trim()}${uniqueLine ? '\n' : ''}Overall: ${Math.round(overall)} out of 100.
Measures (higher is better):
${metricLines}
Weakest: ${worst[0].label}. Strongest: ${best.label}.`,
          progress: progressBlock ? progressBlock.trim() : undefined,
        });
      }

    } else {
      // ── Ball-track branch ────────────────────────────────────────────────────
      const {
        speed_kph,
        swing_px,
        bounce_frame,
        detections,
        frames,
        white_ball,
        ball_colour,
      } = body as {
        speed_kph:    number | null;
        swing_px:     number;
        bounce_frame: number | null;
        detections:   number;
        frames:       number;
        white_ball:   boolean;
        ball_colour?: unknown;
      };

      const swingAbs    = Math.abs(swing_px);
      const coveragePct = frames > 0 ? Math.round((detections / frames) * 100) : 0;
      // Only known colours reach the prompt
      const ballType    = ['red', 'white', 'pink', 'yellow'].includes(ball_colour as string) ? (ball_colour as string) : white_ball ? 'white' : 'red';

      const speedWhole = speed_kph != null ? `${Math.round(speed_kph)} km/h` : 'not clear from this angle';
      const shapeWord = swingAbs < 5 ? 'straight, no clear movement' : swing_px > 0 ? 'moved away from the batter' : 'moved in towards the batter';
      prompt = simpleReadPrompt({
        who: 'a bowler',
        what: 'one tracked delivery',
        facts: `Ball: ${ballType}. Speed: ${speedWhole}. Shape: ${shapeWord}. Bounce: ${bounce_frame != null ? 'seen' : 'not seen'}. The ball was followed for ${coveragePct} percent of the clip.`,
      });
    }

    const message = await client.messages.create({
      model:      'claude-haiku-4-5-20251001',
      max_tokens: 250,
      messages:   [{ role: 'user', content: prompt }],
    });

    const raw = (message.content[0] as { type: string; text: string }).text.trim();
    // Always a short, valid read: Coach AI's own, or a calm one built from the measure names
    const summary: SimpleRead = parseSimpleRead(raw) ?? fallbackSimpleRead(weakestName, strongestName);
    const paragraph = twoLines(summary);

    // The card never shows the paragraph: it shows this small answer, or the safe default when it does not fit
    let oneFix = null;
    if (cardPrompt) {
      try {
        const card = await client.messages.create({ model: 'claude-haiku-4-5-20251001', max_tokens: 200, messages: [{ role: 'user', content: cardPrompt }] });
        oneFix = parseOneFix((card.content[0] as { type: string; text: string }).text);
      } catch { oneFix = null; }
    }
    return NextResponse.json({ paragraph, summary, oneFix });
  } catch (err) {
    console.error('[coaching-read]', err);
    return NextResponse.json({ error: 'Failed to generate coaching read' }, { status: 500 });
  }
}
