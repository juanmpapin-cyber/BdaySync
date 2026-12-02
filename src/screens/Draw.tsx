import { useState } from 'react';
import { copy } from '../copy/es';
import { organizersToNotify } from '../domain/mail';
import { isPending, pendingForYear } from '../domain/pending';
import type { Celebration, Team } from '../domain/types';
import { isOwnCelebration } from '../domain/visibility';
import { useDataStore } from '../store/dataStore';
import { useSessionStore } from '../store/sessionStore';
import { useUiStore } from '../store/uiStore';
import { Button } from '../ui/Button';
import { Field, SelectInput } from '../ui/Field';
import { Tag } from '../ui/Tag';
import { formatDay } from '../ui/format';
import { AssignDrawer } from '../app/drawers/AssignDrawer';
import { DrawPreviewDrawer } from '../app/drawers/DrawPreviewDrawer';

export function Draw() {
  const teams = useDataStore((s) => s.teams);
  const year = useDataStore((s) => s.year);
  const setYear = useDataStore((s) => s.setYear);
  const currentYear = useDataStore((s) => s.currentYear)();
  const [preview, setPreview] = useState<{ team: Team; mode: 'fill' | 'redraw' } | null>(null);
  const [assigning, setAssigning] = useState<Celebration | null>(null);

  const sorted = [...teams].sort((a, b) => a.name.localeCompare(b.name, 'es'));

  return (
    <>
      <section className="section">
        <div className="section-head">
          <h2>{copy.draw.title}</h2>
          <div className="row-actions">
            <Field label={copy.draw.year} htmlFor="draw-year">
              <SelectInput
                id="draw-year"
                value={String(year)}
                onChange={(e) => setYear(Number(e.target.value))}
                options={[currentYear, currentYear + 1].map((y) => ({ value: String(y), label: String(y) }))}
              />
            </Field>
          </div>
        </div>
        <p className="text-muted">{copy.draw.intro}</p>
        {sorted.length === 0 ? <p className="text-muted">{copy.draw.noTeams}</p> : null}
      </section>

      {sorted.map((team) => (
        <TeamCard
          key={team.id}
          team={team}
          onDraw={(mode) => setPreview({ team, mode })}
          onAssign={setAssigning}
        />
      ))}

      {preview === null ? null : (
        <DrawPreviewDrawer
          key={`${preview.team.id}-${preview.mode}`}
          team={preview.team}
          mode={preview.mode}
          onClose={() => setPreview(null)}
        />
      )}
      {assigning === null ? null : <AssignDrawer celebration={assigning} onClose={() => setAssigning(null)} />}
    </>
  );
}

function TeamCard({ team, onDraw, onAssign }: {
  team: Team;
  onDraw(mode: 'fill' | 'redraw'): void;
  onAssign(c: Celebration): void;
}) {
  const year = useDataStore((s) => s.year);
  const people = useDataStore((s) => s.people);
  const celebrations = useDataStore((s) => s.celebrations);
  const today = useDataStore((s) => s.today)();
  const email = useSessionStore((s) => s.email);
  const clearDraw = useDataStore((s) => s.clearDraw);
  const requestMail = useDataStore((s) => s.requestMail);
  const mailRequests = useDataStore((s) => s.mailRequests);
  const showToast = useUiStore((s) => s.showToast);
  const [confirmingClear, setConfirmingClear] = useState(false);

  async function clear() {
    try {
      const { kept } = await clearDraw(team.id);
      showToast(copy.draw.cleared(kept));
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    } finally {
      setConfirmingClear(false);
    }
  }

  async function sendEmails() {
    try {
      await requestMail(team.id);
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    }
  }

  const mine = celebrations
    .filter((c) => c.year === year && c.teamId === team.id)
    .sort((a, b) => a.date.localeCompare(b.date));
  const notDrawn = pendingForYear(people.filter((p) => p.teamId === team.id), celebrations, year, today);
  const missing = notDrawn.length;
  const rows = [...mine, ...notDrawn].sort((a, b) => a.date.localeCompare(b.date));
  const pending = missing + mine.filter((c) => c.date >= today && c.organizerId === undefined).length;
  const status = mine.length === 0 ? copy.draw.statusNone : pending > 0 ? copy.draw.statusPending(pending) : copy.draw.statusDone;
  const titleId = `team-${team.id}`;
  const emailsQueued = mailRequests.some((r) => r.teamId === team.id && r.year === year);
  const toNotify = organizersToNotify(celebrations, team.id, year, today).length;

  return (
    <section className="section" role="region" aria-labelledby={titleId}>
      <div className="section-head">
        <h3 id={titleId}>{team.name}</h3>
        <Tag tone={pending === 0 && mine.length > 0 ? 'accent' : 'outline'}>{status}</Tag>
        <div className="row-actions">
          <Button variant="primary" onClick={() => onDraw('fill')}>
            {mine.length === 0 ? copy.draw.drawButton : copy.draw.fillButton}
          </Button>
          {mine.length === 0 ? null : (
            <Button variant="secondary" onClick={() => onDraw('redraw')}>{copy.draw.redrawButton}</Button>
          )}
          {!emailsQueued && toNotify > 0 ? (
            <Button variant="secondary" onClick={() => void sendEmails()}>{copy.draw.sendEmails(toNotify)}</Button>
          ) : null}
          {mine.some((c) => c.date >= today) ? (
            <Button variant="ghost" onClick={() => setConfirmingClear(true)}>{copy.draw.clearButton}</Button>
          ) : null}
        </div>
      </div>
      {emailsQueued ? <p className="text-muted" role="status">{copy.draw.emailsQueued}</p> : null}
      {confirmingClear ? (
        <div className="clear-confirm" role="alert">
          <p>{copy.draw.clearWarning(team.name, year)}</p>
          <div className="row-actions">
            <Button variant="primary" onClick={() => void clear()}>{copy.draw.clearConfirm}</Button>
            <Button variant="secondary" onClick={() => setConfirmingClear(false)}>{copy.draw.clearCancel}</Button>
          </div>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <p className="text-muted">{copy.draw.emptyTeam}</p>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>{copy.home.colDate}</th>
                <th>{copy.home.colPerson}</th>
                <th>{copy.home.colOrganizer}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                if (isPending(c)) {
                  return (
                    <tr key={c.id}>
                      <td>{formatDay(c.date)}</td>
                      <td>{c.personName}</td>
                      <td><span className="text-muted">{copy.home.notDrawn}</span></td>
                      <td />
                    </tr>
                  );
                }
                const own = isOwnCelebration(c, email);
                return (
                  <tr key={c.id}>
                    <td>{formatDay(c.date)}</td>
                    <td>{c.personName}</td>
                    <td>
                      {own ? copy.home.ownHidden : (
                        <>
                          {c.organizerName ?? <span className="text-muted">{copy.home.noOrganizer}</span>}{' '}
                          {c.assignment === 'manual' ? <Tag tone="neutral">{copy.draw.manual}</Tag> : null}
                        </>
                      )}
                    </td>
                    <td>
                      {own ? null : <Button variant="ghost" onClick={() => onAssign(c)}>{copy.draw.change}</Button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
