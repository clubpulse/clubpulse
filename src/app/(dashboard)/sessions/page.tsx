import { redirect } from 'next/navigation';

// Sessions are listed on My Progress
export default function SessionsIndex() {
  redirect('/coaching-history');
}
