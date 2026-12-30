import type { ReactNode } from 'react';
import './p9b.css';

export type PointsViewState =
  | { ok: true; clubName: string; rows: Array<{ name: string; scores: number }> }
  | { ok: false; reason: 'junior' | 'none' | 'error' };

const MESSAGE: Record<'junior' | 'none' | 'error', string> = {
  junior: 'The points table is for adults.',
  none: 'You are not in a club yet.',
  error: 'Could not load the points table.',
};

/** Club points table. Pure presentation: rows arrive already ordered and filtered. */
export function PointsView({ table, icon }: { table: PointsViewState; icon?: ReactNode }) {
  return (
    <div className="p9b">
      <div className="p9b-head">
        <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{icon}Points Table</h1>
        {table.ok && <p>{table.clubName}. Scores for taking part. Juniors are not listed.</p>}
      </div>
      {!table.ok && <div className={table.reason === 'error' ? 'p9b-plate p9b-error' : 'p9b-plate'}><p style={{ margin: 0 }}>{MESSAGE[table.reason]}</p></div>}
      {table.ok && table.rows.length === 0 && <div className="p9b-plate"><p style={{ margin: 0 }}>No adult members to show yet.</p></div>}
      {table.ok && table.rows.length > 0 && (
        <ol className="p9b-rank">
          {table.rows.map((row, i) => (
            <li key={`${row.name}-${i}`}>
              <span className="pos">{i + 1}</span>
              <span className="who">{row.name}</span>
              <span className="sc">{row.scores}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
