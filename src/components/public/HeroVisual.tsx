'use client';

import { Shot } from './pages/pillars/shared';
import { PhotoSlot } from './media';
import { HERO_ASSET_OVERRIDES, type HeroId } from './hero-visuals';
import './hero-visual.css';

// Built-in compositions: product captures plus coded elements from existing copy, all example data. Each is a fixed grid
// (no overlap, no absolute positioning), so any of them can be replaced by an owner asset through hero-visuals.ts.

function Parents() {
  return (
    <div className="hv hv-parents" role="group" aria-label="Parent approval, consent and the junior record">
      <Shot className="hv-a" shot="junior-record-parent" device="phone" crop={[0.04, 0.37, 0.92, 0.53]} priority alt="A junior record where each consent is shown, and given or withdrawn, separately" />
      <Shot className="hv-b" shot="consent-list-parent" crop={[0.235, 0.11, 0.545, 0.28]} priority alt="Registered children with the number of consents given for each" />
      <dl className="hv-card hv-c" aria-label="Parent controls, example defaults">
        <div><dt>Parent approval</dt><dd>Required</dd></div>
        <div><dt>U-18 Community</dt><dd>Off by default</dd></div>
        <div><dt>Private profile</dt><dd>On by default</dd></div>
      </dl>
    </div>
  );
}

function Academy() {
  return (
    <div className="hv hv-academy" role="group" aria-label="An Academy lesson and the pathway levels">
      <Shot className="hv-a" shot="academy-home-adult-player" crop={[0.33, 0.19, 0.52, 0.53]} priority alt="Academy home: Continue Foundation Batting 3, a daily cricket question, and the Foundation and Club levels with lessons passed" />
    </div>
  );
}

function Wellness() {
  return (
    <div className="hv hv-wellness" role="group" aria-label="The daily check-in and the readiness trend">
      <Shot className="hv-a" shot="wellness-overview-adult-player" crop={[0.245, 0.215, 0.335, 0.39]} priority alt="The Wellness check-in: four scores out of five for sleep, mood, soreness and stress" />
      <Shot className="hv-b" shot="wellness-overview-adult-player" crop={[0.585, 0.215, 0.31, 0.39]} priority alt="Readiness trend over the last weeks, with sleep and mood averages" />
    </div>
  );
}

function Community() {
  return (
    <div className="hv hv-community" role="group" aria-label="Club cricket and the Community feed">
      <PhotoSlot id="community-hero" ratio="16/9" className="hv-a" />
      <Shot className="hv-b" shot="community-feed-adult-player" crop={[0.24, 0.13, 0.7, 0.34]} priority alt="The Community feed with a post box, applauds and replies" />
    </div>
  );
}

export function HeroVisual({ id }: { id: HeroId }) {
  const o = HERO_ASSET_OVERRIDES[id];
  if (o) {
    return (
      <figure className="hv hv-asset">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={o.src} alt={o.alt} width={o.width} height={o.height} />
      </figure>
    );
  }
  return id === 'parents' ? <Parents /> : id === 'academy' ? <Academy /> : id === 'wellness' ? <Wellness /> : <Community />;
}
