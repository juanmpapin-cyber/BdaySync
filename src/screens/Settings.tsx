import { useState, type FormEvent } from 'react';
import { copy } from '../copy/es';
import { normalizeEmail } from '../domain/birthday';
import { useDataStore } from '../store/dataStore';
import { useSessionStore } from '../store/sessionStore';
import { useUiStore } from '../store/uiStore';
import { Button } from '../ui/Button';
import { Field, NumberInput, TextInput } from '../ui/Field';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Settings() {
  const access = useDataStore((s) => s.access);
  const settings = useDataStore((s) => s.settings);
  const setAdmin = useDataStore((s) => s.setAdmin);
  const saveSettings = useDataStore((s) => s.saveSettings);
  const me = useSessionStore((s) => s.email);
  const showToast = useUiStore((s) => s.showToast);
  const [newAdmin, setNewAdmin] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [currency, setCurrency] = useState(settings.currency);
  const [amount, setAmount] = useState(String(settings.defaultAmountPerPerson ?? 0));

  const admins = access.filter((a) => a.role === 'admin').sort((a, b) => a.email.localeCompare(b.email));

  async function run(action: () => Promise<void>, ok?: string) {
    try {
      await action();
      if (ok !== undefined) showToast(ok);
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = normalizeEmail(newAdmin);
    if (!EMAIL_RE.test(email)) {
      setAdminError(copy.person.invalidEmail);
      return;
    }
    setAdminError(null);
    void run(async () => {
      await setAdmin(email, true);
      setNewAdmin('');
    });
  }

  function saveGeneral(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const n = Math.max(0, Math.round(Number(amount) || 0));
    void run(() => saveSettings({ currency: currency.trim() || '$', defaultAmountPerPerson: n }), copy.settings.saved);
  }

  return (
    <>
      <section className="section">
        <h2>{copy.settings.title}</h2>
      </section>

      <section className="section">
        <h3>{copy.settings.admins}</h3>
        <p className="text-muted">{copy.settings.adminsHelp}</p>
        <ul className="birthday-list">
          {admins.map((a) => {
            const isMe = a.email === me;
            return (
              <li key={a.email}>
                <span>{a.email}</span>
                <span>
                  {isMe ? <span className="text-muted">{copy.settings.you} </span> : null}
                  <Button
                    variant="ghost"
                    disabled={isMe || admins.length <= 1}
                    onClick={() => void run(() => setAdmin(a.email, false))}
                  >
                    {copy.settings.remove}
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
        <form className="filters" onSubmit={add}>
          <Field label={copy.settings.addAdmin} htmlFor="new-admin" {...(adminError === null ? {} : { error: adminError })}>
            <TextInput id="new-admin" inputMode="email" value={newAdmin} onChange={(e) => setNewAdmin(e.target.value)} />
          </Field>
          <Button variant="secondary" type="submit">{copy.settings.add}</Button>
        </form>
      </section>

      <section className="section">
        <h3>{copy.settings.general}</h3>
        <form className="filters" onSubmit={saveGeneral}>
          <Field label={copy.settings.currency} htmlFor="settings-currency">
            <TextInput id="settings-currency" value={currency} onChange={(e) => setCurrency(e.target.value)} />
          </Field>
          <Field label={copy.settings.defaultAmount} htmlFor="settings-amount">
            <NumberInput id="settings-amount" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Button variant="primary" type="submit">{copy.drawer.save}</Button>
        </form>
      </section>
    </>
  );
}
