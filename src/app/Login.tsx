import { copy } from '../copy/es';
import { useAuthStore } from '../store/authStore';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

export function Login() {
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const error = useAuthStore((s) => s.error);

  return (
    <div className="app-main">
      <section className="section">
        <EmptyState
          title={copy.login.title}
          body={copy.login.body}
          action={
            <>
              <Button variant="primary" onClick={() => void signInWithGoogle()}>
                {copy.login.action}
              </Button>
              {error === null ? null : (
                <p className="field-error" role="alert">
                  {error}
                </p>
              )}
            </>
          }
        />
      </section>
    </div>
  );
}
