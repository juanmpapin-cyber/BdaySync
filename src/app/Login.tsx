import { useState, type FormEvent } from 'react';
import { copy } from '../copy/es';
import { useAuthStore } from '../store/authStore';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { TextInput } from '../ui/Field';

function EmailForm({ submitLabel, busyLabel, busy, onSubmit }: {
  submitLabel: string;
  busyLabel: string;
  busy: boolean;
  onSubmit(email: string): void;
}) {
  const [email, setEmail] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(email);
  }
  return (
    <form className="login-email" onSubmit={submit}>
      <label htmlFor="login-email">{copy.login.emailLabel}</label>
      <div className="login-email-row">
        <TextInput
          id="login-email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button variant="secondary" type="submit" disabled={busy}>{busy ? busyLabel : submitLabel}</Button>
      </div>
    </form>
  );
}

export function Login() {
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const sendLink = useAuthStore((s) => s.sendLink);
  const completeLink = useAuthStore((s) => s.completeLink);
  const resetLink = useAuthStore((s) => s.resetLink);
  const error = useAuthStore((s) => s.error);
  const linkSentTo = useAuthStore((s) => s.linkSentTo);
  const linkStatus = useAuthStore((s) => s.linkStatus);

  const errorNode = error === null ? null : <p className="field-error" role="alert">{error}</p>;

  if (linkStatus === 'needsEmail' || linkStatus === 'completing') {
    return (
      <div className="app-main">
        <section className="section">
          <EmptyState
            title={copy.login.confirmTitle}
            body={copy.login.confirmBody}
            action={
              <>
                <EmailForm
                  submitLabel={copy.login.confirmAction}
                  busyLabel={copy.login.completing}
                  busy={linkStatus === 'completing'}
                  onSubmit={(email) => void completeLink(email)}
                />
                {errorNode}
              </>
            }
          />
        </section>
      </div>
    );
  }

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
              <p className="login-or">{copy.login.or}</p>
              {linkSentTo === null ? (
                <EmailForm
                  submitLabel={copy.login.sendLink}
                  busyLabel={copy.login.sending}
                  busy={linkStatus === 'sending'}
                  onSubmit={(email) => void sendLink(email)}
                />
              ) : (
                <div className="login-sent" role="status">
                  <p>{copy.login.linkSent(linkSentTo)}</p>
                  <p className="text-muted">{copy.login.checkSpam}</p>
                  <Button variant="ghost" onClick={resetLink}>{copy.login.otherEmail}</Button>
                </div>
              )}
              {errorNode}
            </>
          }
        />
      </section>
    </div>
  );
}
