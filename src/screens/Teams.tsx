import { useState } from 'react';
import { copy } from '../copy/es';
import type { Team } from '../domain/types';
import { useDataStore } from '../store/dataStore';
import { useUiStore } from '../store/uiStore';
import { Button } from '../ui/Button';
import { TeamDrawer } from '../app/drawers/TeamDrawer';

export function Teams() {
  const teams = useDataStore((s) => s.teams);
  const people = useDataStore((s) => s.people);
  const deleteTeam = useDataStore((s) => s.deleteTeam);
  const showToast = useUiStore((s) => s.showToast);
  const [editing, setEditing] = useState<{ team?: Team } | null>(null);

  const sorted = [...teams].sort((a, b) => a.name.localeCompare(b.name, 'es'));

  async function remove(id: string) {
    try {
      await deleteTeam(id);
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <section className="section">
      <div className="section-head">
        <h2>{copy.teams.title}</h2>
        <div className="row-actions">
          <Button variant="primary" onClick={() => setEditing({})}>{copy.teams.new}</Button>
        </div>
      </div>
      {sorted.length === 0 ? (
        <p className="text-muted">{copy.teams.empty}</p>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>{copy.teams.colName}</th>
                <th>{copy.teams.colPeople}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sorted.map((t) => {
                const hasPeople = people.some((p) => p.teamId === t.id);
                const active = people.filter((p) => p.teamId === t.id && p.active).length;
                return (
                  <tr key={t.id}>
                    <td>{t.name}</td>
                    <td>{active}</td>
                    <td>
                      <div className="row-actions">
                        <Button variant="ghost" onClick={() => setEditing({ team: t })}>{copy.teams.edit}</Button>
                        <Button
                          variant="ghost"
                          disabled={hasPeople}
                          title={hasPeople ? copy.teams.hasPeople : undefined}
                          onClick={() => void remove(t.id)}
                        >
                          {copy.drawer.delete}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editing === null ? null : (
        <TeamDrawer open {...(editing.team === undefined ? {} : { team: editing.team })} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}
