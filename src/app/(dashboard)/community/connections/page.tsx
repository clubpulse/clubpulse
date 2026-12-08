import { redirect } from 'next/navigation';

// Connections is now My Partnerships. The old address still works.
export default function ConnectionsPage() {
  redirect('/community/partnerships?view=mine');
}
