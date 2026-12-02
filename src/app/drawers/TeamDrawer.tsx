import { useState, type FormEvent } from 'react';
import { ulid } from 'ulid';
import { copy } from '../../copy/es';
import { nowIso } from '../../domain/birthday';
import type { Team } from '../../domain/types';
import { useDataStore } from '../../store/dataStore';
import { useUiStore } from '../../store/uiStore';
import { Drawer } from '../../ui/Drawer';
import { Field, TextInput } from '../../ui/Field';

export function TeamDrawer({ open, team, onClose }: { open: boolean; team?: Team; onClose(): void }) {
  const saveTeam = useDataStore((s) => s.saveTeam);
  const showToast = useUiStore((s) => s.showToast);
  const [name, setName] = useState(team?.name ?? '');
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === '') {
      setError(copy.teams.nameRequired);
      return;
    }
    const now = nowIso();
    try {
      await saveTeam(team === undefined
        ? { id: ulid(), name, createdAt: now, updatedAt: now }
        : { ...team, name, updatedAt: now });
      onClose();
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <Drawer
      open={open}
      title={team === undefined ? copy.teams.newTitle : copy.teams.editTitle}
      submitLabel={copy.drawer.save}
      onClose={onClose}
      onSubmit={(e) => void submit(e)}
    >
      <Field label={copy.teams.name} htmlFor="team-name" {...(error === null ? {} : { error })}>
        <TextInput id="team-name" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
    </Drawer>
  );
}
