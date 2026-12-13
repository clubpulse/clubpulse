// Phone side of Net Lab. The shapes and the sums live in the shared model.
// After a clip is confirmed in storage, the temporary file on the phone is deleted.

import { deleteAsync } from 'expo-file-system/legacy';
import { api } from './api';
import { supabase } from './supabase';

export {
  CAMERA_LABEL, CLIP_BYTES, LENGTHS, LENGTH_LABEL, LINES, LINE_LABEL, NET_LAB_BUCKET, OVER_LABEL, RUN_COLOUR, WICKET_COLOUR,
  ballLabel, clipType, groupCount, outcomeColour, pitchPoint, wagonEnd,
  type CameraEnd, type Hand, type NetLabBall, type NetLabSession, type OverChoice, type RunValue, type SessionSummary,
} from '../../src/lib/net-lab/model';

import { CLIP_BYTES, NET_LAB_BUCKET, clipType } from '../../src/lib/net-lab/model';

export async function uploadNetLabClip(sessionId: string, file: { uri: string; mimeType?: string | null }, consentHeaders: Record<string, string> = {}): Promise<{ cleared: boolean }> {
  const contentType = clipType(file.mimeType ?? '') ?? 'video/mp4';
  const prep = await api<{ ballId: string; path: string; token: string }>(`/api/net-lab/sessions/${sessionId}/balls`, {
    method: 'POST',
    body: { contentType },
    headers: consentHeaders,
  });
  const response = await fetch(file.uri);
  const blob = await response.blob();
  if (blob.size > CLIP_BYTES) {
    await api(`/api/net-lab/balls/${prep.ballId}`, { method: 'DELETE' }).catch(() => undefined);
    throw new Error('That clip is too long. Film one delivery.');
  }
  const uploaded = await supabase.storage.from(NET_LAB_BUCKET).uploadToSignedUrl(prep.path, prep.token, blob, { contentType });
  if (uploaded.error) {
    await api(`/api/net-lab/balls/${prep.ballId}`, { method: 'DELETE' }).catch(() => undefined);
    throw new Error(uploaded.error.message);
  }
  await api(`/api/net-lab/balls/${prep.ballId}/analyse`, { method: 'POST', headers: consentHeaders });
  try {
    await deleteAsync(file.uri, { idempotent: true });
    return { cleared: true };
  } catch {
    return { cleared: false };
  }
}
