import { useState, type FormEvent } from 'react';
import { ulid } from 'ulid';
import { copy } from '../../copy/es';
import { isValidBirthday, normalizeEmail, nowIso } from '../../domain/birthday';
import type { Person } from '../../domain/types';
import { useDataStore } from '../../store/dataStore';
import { useUiStore } from '../../store/uiStore';
import { Drawer } from '../../ui/Drawer';
import { Field, SelectInput, TextInput, type ValidationError, fieldError } from '../../ui/Field';
import { MONTH_NAMES } from '../../ui/format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DAY_OPTIONS = [{ value: '', label: '—' }, ...Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))];
const MONTH_OPTIONS = [{ value: '', label: '—' }, ...MONTH_NAMES.map((m, i) => ({ value: String(i + 1), label: m }))];

interface Form {
  name: string;
  day: string;
  month: string;
  teamId: string;
  email: string;
  excludedFromParticipating: boolean;
  excludedFromOrganizing: boolean;
  active: boolean;
}

function validate(f: Form): ValidationError[] {
  const errors: ValidationError[] = [];
  if (f.name.trim() === '') errors.push({ field: 'name', message: copy.person.nameRequired });
  if (!isValidBirthday({ month: Number(f.month), day: Number(f.day) })) {
    errors.push({ field: 'birthday', message: copy.person.invalidBirthday });
  }
  if (f.teamId === '') errors.push({ field: 'team', message: copy.person.teamRequired });
  if (f.email.trim() !== '' && !EMAIL_RE.test(f.email.trim())) {
    errors.push({ field: 'email', message: copy.person.invalidEmail });
  }
  return errors;
}

export function PersonDrawer({ open, person, onClose }: { open: boolean; person?: Person; onClose(): void }) {
  const teams = useDataStore((s) => s.teams);
  const savePerson = useDataStore((s) => s.savePerson);
  const deletePerson = useDataStore((s) => s.deletePerson);
  const showToast = useUiStore((s) => s.showToast);
  const [form, setForm] = useState<Form>({
    name: person?.name ?? '',
    day: person === undefined ? '' : String(person.birthday.day),
    month: person === undefined ? '' : String(person.birthday.month),
    teamId: person?.teamId ?? teams[0]?.id ?? '',
    email: person?.email ?? '',
    excludedFromParticipating: person?.excludedFromParticipating ?? false,
    excludedFromOrganizing: person?.excludedFromOrganizing ?? false,
    active: person?.active ?? true,
  });
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function run(action: () => Promise<void>) {
    try {
      await action();
      onClose();
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (found.length > 0) return;
    const now = nowIso();
    const email = normalizeEmail(form.email);
    const base: Person = {
      id: person?.id ?? ulid(),
      name: form.name.trim(),
      birthday: { month: Number(form.month), day: Number(form.day) },
      teamId: form.teamId,
      excludedFromParticipating: form.excludedFromParticipating,
      excludedFromOrganizing: form.excludedFromOrganizing,
      active: form.active,
      createdAt: person?.createdAt ?? now,
      updatedAt: now,
    };
    void run(() => savePerson(email === '' ? base : { ...base, email }));
  }

  const deleteProps = person === undefined ? {} : {
    onDelete: () => void run(() => deletePerson(person.id)),
    deleteWarning: copy.person.deleteWarning,
  };

  return (
    <Drawer
      open={open}
      title={person === undefined ? copy.person.newTitle : copy.person.editTitle}
      submitLabel={copy.drawer.save}
      onClose={onClose}
      onSubmit={submit}
      {...deleteProps}
    >
      <Field label={copy.person.name} htmlFor="person-name" {...fieldError(errors, 'name')}>
        <TextInput id="person-name" value={form.name} onChange={(e) => set('name', e.target.value)} />
      </Field>
      <Field label={copy.person.day} htmlFor="person-day" {...fieldError(errors, 'birthday')}>
        <SelectInput id="person-day" options={DAY_OPTIONS} value={form.day} onChange={(e) => set('day', e.target.value)} />
      </Field>
      <Field label={copy.person.month} htmlFor="person-month">
        <SelectInput id="person-month" options={MONTH_OPTIONS} value={form.month} onChange={(e) => set('month', e.target.value)} />
      </Field>
      <Field label={copy.person.team} htmlFor="person-team" {...fieldError(errors, 'team')}>
        <SelectInput
          id="person-team"
          options={teams.map((t) => ({ value: t.id, label: t.name }))}
          value={form.teamId}
          onChange={(e) => set('teamId', e.target.value)}
        />
      </Field>
      <Field label={copy.person.email} htmlFor="person-email" {...fieldError(errors, 'email')}>
        <TextInput id="person-email" inputMode="email" autoComplete="off" value={form.email} onChange={(e) => set('email', e.target.value)} />
        <p className="text-muted">{copy.person.emailHelp}</p>
      </Field>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={form.excludedFromParticipating}
          onChange={(e) => set('excludedFromParticipating', e.target.checked)}
        />{' '}
        {copy.person.excludedFromParticipating}
      </label>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={form.excludedFromOrganizing}
          onChange={(e) => set('excludedFromOrganizing', e.target.checked)}
        />{' '}
        {copy.person.excludedFromOrganizing}
      </label>
      <label className="checkbox">
        <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} />{' '}
        {copy.person.active}
      </label>
    </Drawer>
  );
}
