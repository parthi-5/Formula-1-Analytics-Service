import { ContenderResult } from '@/types/f1';

interface RaceResultsTableProps {
  title: string;
  results: ContenderResult[];
}

export function RaceResultsTable({ title, results }: RaceResultsTableProps) {
  return (
    <div className="bg-surface border border-border-subtle rounded-lg overflow-hidden">
      <header className="px-5 py-4 border-b border-border-subtle">
        <h3 className="font-headline text-headline-sm text-text-primary">
          {title}
        </h3>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-subtle bg-surface-elevated">
              <th
                scope="col"
                className="px-4 py-3 font-label text-label-sm text-text-secondary"
              >
                Rank
              </th>
              <th
                scope="col"
                className="px-4 py-3 font-label text-label-sm text-text-secondary"
              >
                Driver
              </th>
              <th
                scope="col"
                className="px-4 py-3 font-label text-label-sm text-text-secondary"
              >
                Team
              </th>
              <th
                scope="col"
                className="px-4 py-3 font-label text-label-sm text-text-secondary"
              >
                Win %
              </th>
              <th
                scope="col"
                className="px-4 py-3 font-label text-label-sm text-text-secondary"
              >
                Podium %
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle font-mono text-mono-sm tabular-nums">
            {results.map((r, i) => {
              const rank = i + 1;
              const rankColor =
                rank === 1
                  ? 'text-podium-gold'
                  : rank <= 3
                    ? 'text-text-primary'
                    : 'text-text-secondary';
              const barColor = rank === 1 ? '#FACC15' : r.color;
              return (
                <tr key={r.id}>
                  <td className={`px-4 py-2.5 ${rankColor}`}>P{rank}</td>
                  <td className="px-4 py-2.5 font-body text-text-primary">
                    {r.driver}
                  </td>
                  <td className="px-4 py-2.5 font-body text-text-secondary">
                    {r.team}
                  </td>
                  <td
                    className={`px-4 py-2.5 ${rank <= 3 ? 'text-text-primary' : 'text-text-secondary'}`}
                  >
                    {r.winPct}%
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 rounded-full bg-surface-elevated overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${r.podPct}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                      <span
                        className={
                          rank <= 3 ? 'text-text-primary' : 'text-text-secondary'
                        }
                      >
                        {r.podPct}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
