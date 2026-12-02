import { useState, type FormEvent } from 'react';
import { copy } from '../../copy/es';
import { canOrganize } from '../../domain/eligibility';
import type { Celebration } from '../../domain/types';
import { isOwnCelebration } from '../../domain/visibility';
import { useSessionStore } from '../../store/sessionStore';
import { useDataStore } from '../../store/dataStore';
import { useUiStore } from '../../store/uiStore';
import { Drawer } from '../../ui/Drawer';
import { Field, SelectInput } from '../../ui/Field';

/** Cambiar a mano quién organiza un cumpleaños: solo gente del mismo equipo que pueda organizar. */
export function AssignDrawer({ celebration, onClose }: { celebration: Celebration; onClose(): void }) {
  const people = useDataStore((s) => s.people);
  const celebrations = useDataStore((s) => s.celebrations);
  const assignOrganizer = useDataStore((s) => s.assignOrganizer);
  const showToast = useUiStore((s) => s.showToast);
  const email = useSessionStore((s) => s.email);
  const [value, setValue] = useState(celebration.organizerId ?? '');

  // La celebración propia no cuenta: su carga delataría quién la organiza.
  const load = (id: string) => celebrations
    .filter((c) => c.year === celebration.year && c.organizerId === id && !isOwnCelebration(c, email)).length;
  const candidates = people
    .filter((p) => p.teamId === celebration.teamId && canOrganize(p) && p.id !== celebration.personId)
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await assignOrganizer(celebration.id, value === '' ? null : value);
      onClose();
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <Drawer
      open
      title={copy.draw.assignTitle(celebration.personName)}
      submitLabel={copy.drawer.save}
      onClose={onClose}
      onSubmit={(e) => void submit(e)}
    >
      <Field label={copy.draw.organizer} htmlFor="assign-organizer">
        <SelectInput
          id="assign-organizer"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          options={[
            { value: '', label: copy.draw.noOrganizerOption },
            ...candidates.map((p) => ({ value: p.id, label: copy.draw.loadOption(p.name, load(p.id)) })),
          ]}
        />
      </Field>
    </Drawer>
  );
}
