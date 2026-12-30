// 3D replay on the phone is the same website view as the signed-in app, so the figure, ground and empty state match.

import WebScreen from './web';

export default function ReplayScreen() {
  return <WebScreen path="/analyse?view=3d" title="3D replay" />;
}
