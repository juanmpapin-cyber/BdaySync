import { Link } from 'react-router-dom';
import { copy } from '../copy/es';
import { daysBetween } from '../domain/birthday';
import type { Celebration } from '../domain/types';
import { isPending, nextPending } from '../domain/pending';
import { isOwnCelebration } from '../domain/visibility';
import { useDataStore } from '../store/dataStore';
import { useSessionStore } from '../store/sessionStore';
import { useUiStore } from '../store/uiStore';
import { Button } from '../ui/Button';
import { formatDay } from '../ui/format';

const WINDOW_DAYS = 60;

export function Home() {
  const celebrations = useDataStore((s) => s.celebrations);
  const teams = useDataStore((s) => s.teams);
  const people = useDataStore((s) => s.people);
  const today = useDataStore((s) => s.today)();
  const resolveReview = useDataStore((s) => s.resolveReview);
  const email = useSessionStore((s) => s.email);
  const showToast = useUiStore((s) => s.showToast);

  const future = celebrations.filter((c) => c.date >= today);
  // Los que todavía no pasaron por el sorteo también son próximos cumpleaños.
  const pending = nextPending(people, celebrations, today);
  const upcoming = [...future, ...pending]
    .filter((c) => daysBetween(today, c.date) <= WINDOW_DAYS)
    .sort((a, b) => a.date.localeCompare(b.date));
  const unassigned = future.filter((c) => c.organizerId === undefined).length + pending.length;
  const toReview = celebrations.filter((c) => c.needsReview === true);
  const organizerIds = new Set(future.map((c) => c.organizerId).filter((id): id is string => id !== undefined));
  const withoutEmail = people.filter((p) => organizerIds.has(p.id) && p.email === undefined).length;
  const teamName = (id: string) => teams.find((t) => t.id === id)?.name ?? '—';

  async function review(c: Celebration, action: 'keep' | 'delete') {
    try {
      await resolveReview(c.id, action);
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <>
      <section className="section section-festive">
        <h2>{copy.home.title}</h2>
        {unassigned > 0 ? (
          <p role="status">
            <span>{copy.home.unassigned(unassigned)}</span> · <Link to="/sorteo">{copy.home.goToDraw}</Link>
          </p>
        ) : null}
        {withoutEmail > 0 ? <p role="status">{copy.home.organizersWithoutEmail(withoutEmail)}</p> : null}
        {toReview.length > 0 ? (
          <div role="status">
            <p>{copy.home.needsReview(toReview.length)}</p>
            <p className="text-muted">{copy.home.reviewHelp}</p>
            <ul>
              {toReview.map((c) => (
                <li key={c.id}>
                  {c.personName} · {formatDay(c.date)}{' '}
                  <Button variant="ghost" onClick={() => void review(c, 'keep')}>{copy.home.reviewKeep}</Button>
                  <Button variant="ghost" onClick={() => void review(c, 'delete')}>{copy.home.reviewDelete}</Button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="section">
        <div className="section-head">
          <h3>{copy.home.upcoming}</h3>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-muted">{copy.home.empty}</p>
        ) : (
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>{copy.home.colDate}</th>
                  <th>{copy.home.colPerson}</th>
                  <th>{copy.home.colTeam}</th>
                  <th>{copy.home.colOrganizer}</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((c) => (
                  <tr key={c.id}>
                    <td>{formatDay(c.date)}</td>
                    <td>{c.personName}</td>
                    <td>{teamName(c.teamId)}</td>
                    <td>
                      {isPending(c)
                        ? <span className="text-muted">{copy.home.notDrawn}</span>
                        : isOwnCelebration(c, email)
                          ? copy.home.ownHidden
                          : (c.organizerName ?? <span className="text-muted">{copy.home.noOrganizer}</span>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
