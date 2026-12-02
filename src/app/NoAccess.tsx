import { copy } from '../copy/es';
import { useAuthStore } from '../store/authStore';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

export function NoAccess() {
  const signOut = useAuthStore((s) => s.signOut);
  const user = useAuthStore((s) => s.user);
  return (
    <div className="app-main">
      <section className="section">
        <EmptyState
          title={copy.noAccess.title}
          body={`${copy.noAccess.body}${user?.email ? ` (${user.email})` : ''}`}
          action={<Button variant="secondary" onClick={() => void signOut()}>{copy.nav.signOut}</Button>}
        />
      </section>
    </div>
  );
}
