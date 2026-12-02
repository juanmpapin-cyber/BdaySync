import { useState, type FormEvent } from 'react';
import { copy } from '../../copy/es';
import type { DrawResult, DrawWarning } from '../../domain/draw';
import type { Team } from '../../domain/types';
import { isOwnCelebration, visibleLoads } from '../../domain/visibility';
import { useDataStore } from '../../store/dataStore';
import { useSessionStore } from '../../store/sessionStore';
import { useUiStore } from '../../store/uiStore';
import { Button } from '../../ui/Button';
import { Drawer } from '../../ui/Drawer';
import { formatDay } from '../../ui/format';

interface Props {
  team: Team;
  mode: 'fill' | 'redraw';
  onClose(): void;
}

export function DrawPreviewDrawer({ team, mode, onClose }: Props) {
  const previewDraw = useDataStore((s) => s.previewDraw);
  const confirmDraw = useDataStore((s) => s.confirmDraw);
  const people = useDataStore((s) => s.people);
  const email = useSessionStore((s) => s.email);
  const showToast = useUiStore((s) => s.showToast);
  const celebrate = useUiStore((s) => s.celebrate);
  const [result, setResult] = useState<DrawResult>(() => previewDraw(team.id, mode));

  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? id;
  const warningText = (w: DrawWarning) =>
    w.kind === 'noOrganizer' ? copy.draw.warnNoOrganizer(nameOf(w.personId)) : copy.draw.warnUneven(w.min, w.max);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await confirmDraw(result);
      if (result.writes.length > 0) celebrate();
      onClose();
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    }
  }

  const loads = Object.entries(visibleLoads(result.loads, result.all, email)).sort(([a], [b]) => nameOf(a).localeCompare(nameOf(b), 'es'));

  return (
    <Drawer
      open
      title={copy.draw.previewTitle(team.name)}
      submitLabel={copy.draw.confirm}
      onClose={onClose}
      onSubmit={(e) => void submit(e)}
    >
      {mode === 'redraw' ? <p role="note">{copy.draw.redrawWarning}</p> : null}
      {result.warnings.map((w) => (
        <p key={JSON.stringify(w)} role="alert" className="field-error">{warningText(w)}</p>
      ))}
      {result.all.length === 0 ? (
        <p className="text-muted">{copy.draw.nothingToDraw}</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>{copy.home.colDate}</th>
              <th>{copy.home.colPerson}</th>
              <th>{copy.home.colOrganizer}</th>
            </tr>
          </thead>
          <tbody>
            {result.all.map((c) => (
              <tr key={c.id}>
                <td>{formatDay(c.date)}</td>
                <td>{c.personName}</td>
                <td>
                  {isOwnCelebration(c, email)
                    ? copy.home.ownHidden
                    : (c.organizerName ?? <span className="text-muted">{copy.home.noOrganizer}</span>)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {loads.length === 0 ? null : (
        <>
          <h5>{copy.draw.loads}</h5>
          <ul>
            {loads.map(([id, n]) => <li key={id}>{nameOf(id)}: {n}</li>)}
          </ul>
        </>
      )}
      <Button variant="ghost" onClick={() => setResult(previewDraw(team.id, mode))}>{copy.draw.reshuffle}</Button>
    </Drawer>
  );
}
