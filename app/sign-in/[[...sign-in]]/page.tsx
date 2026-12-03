import { SignIn } from '@clerk/nextjs';
import { CLERK_ON } from '@/lib/clerk-config';
import { Wordmark } from '../../components/icons';
import '../../auth.css';

export default function SignInPage() {
  return (
    <main className="auth-page">
      <Wordmark size="md" />
      {CLERK_ON ? <SignIn /> : <p>Clerk is nog niet ingesteld.</p>}
    </main>
  );
}
