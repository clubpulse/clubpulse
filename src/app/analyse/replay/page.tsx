import { redirect } from 'next/navigation';

// The 3D replay lives with the 2D view on one page now; this address keeps old links working.
export default function ReplayPage() {
  redirect('/analyse?view=3d');
}
