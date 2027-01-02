// Hold the Wellness form until junior or adult status is known, so a junior never sees the adult notice
// and cannot save before an accurate notice is on screen.

import { Text } from 'react-native';
import { StateNotice } from './StateNotice';
import { fonts } from '../constants/theme';
import type { WellnessPrivacyStatus } from '../lib/wellnessPrivacy';

export function WellnessPrivacyHold({
  status,
  notice,
  onRetry,
}: {
  status: WellnessPrivacyStatus;
  notice: string;
  onRetry: () => void;
}) {
  if (status === 'loading') {
    return (
      <>
        <Text style={fonts.small}>{notice}</Text>
        <StateNotice kind="loading" title="Checking who can see this" />
      </>
    );
  }
  if (status === 'signed-out') {
    return <StateNotice kind="error" title="Sign in to continue" body={notice} />;
  }
  return (
    <StateNotice
      kind="error"
      title="Could not confirm who can see this"
      body={notice}
      onRetry={onRetry}
    />
  );
}
