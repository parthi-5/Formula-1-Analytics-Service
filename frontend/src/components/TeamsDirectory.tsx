'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { FilterBar } from '@/components/FilterBar';
import { TEAMS_LIST } from '@/data/teams';

export function TeamsDirectory() {
  const [season, setSeason] = useState<'2026' | '2025' | '2024'>('2026');
  const [query, setQuery] = useState('');

  const filteredTeams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEAMS_LIST.filter((team) => {
      if (season !== '2026' && team.debutYear === 2026) {
        return false;
      }
      if (!q) return true;
      return (
        team.searchKeywords.includes(q) ||
        team.name.toLowerCase().includes(q) ||
        team.pu.toLowerCase().includes(q)
      );
    });
  }, [query, season]);

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-6">
      <FilterBar
        id="teams-heading"
        title="Constructors & Teams Directory"
        subtitle="Click any team card to inspect full constructor deep-dive, driver lineup & ownership lineage."
      >
        <div className="flex items-center gap-2">
          <label
            htmlFor="teams-year-filter"
            className="font-label text-label-md text-text-secondary"
          >
            Season
          </label>
          <select
            id="teams-year-filter"
            value={season}
            onChange={(e) =>
              setSeason(e.target.value as '2026' | '2025' | '2024')
            }
            className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-mono text-mono-md text-text-primary focus:border-primary focus:ring-0"
          >
            <option value="2026">2026 (11 Teams)</option>
            <option value="2025">2025 (10 Teams)</option>
            <option value="2024">2024 (10 Teams)</option>
          </select>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="team-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Team..."
            aria-label="Search Team"
            className="w-full sm:w-64 pl-9 pr-3 py-2 bg-surface-elevated border border-border-subtle rounded font-body text-body-md text-text-primary placeholder:text-text-secondary focus:border-primary focus:ring-0"
          />
        </div>
      </FilterBar>

      {/* Constructors Grid */}
      <section
        aria-label="Constructors Grid"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch"
      >
        {filteredTeams.map((team) => {
          const isLeader = team.wcc === 'P1';
          return (
            <Link
              key={team.id}
              href={`/teams/${team.id}`}
              className={`group bg-surface border border-border-subtle ${team.hoverBorderClass} rounded-lg overflow-hidden flex flex-col h-full transition-colors duration-state-change`}
            >
              <div className={`h-1 w-full ${team.accentBarClass}`} />
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <header className="flex items-start justify-between gap-2">
                  <div>
                    <h2
                      className={`font-headline text-headline-sm text-text-primary ${team.hoverTextClass} transition-colors duration-state-change`}
                    >
                      {team.shortName}
                    </h2>
                    <p className="font-body text-body-sm text-text-secondary mt-0.5">
                      Power Unit: {team.pu}
                    </p>
                  </div>
                  <span
                    className={
                      isLeader
                        ? 'font-mono text-mono-md text-podium-gold tabular-nums'
                        : 'font-mono text-mono-md text-text-primary tabular-nums'
                    }
                  >
                    {team.wcc}
                  </span>
                </header>
                <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
                  <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                    {team.points} PTS • {team.wins} WINS
                  </span>
                  <span className="font-label text-label-md text-text-primary">
                    View Team Profile -&gt;
                  </span>
                </div>
              </div>
            </Link>
          );
        })}

        {filteredTeams.length === 0 ? (
          <div className="col-span-full bg-surface border border-border-subtle rounded-lg p-8 text-center">
            <p className="font-body text-body-md text-text-secondary">
              No constructors match &ldquo;{query}&rdquo;.
            </p>
          </div>
        ) : null}
      </section>
    </main>
  );
}
