'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Info, Search } from 'lucide-react';
import { FilterBar } from '@/components/FilterBar';
import {
  ApiConstructorStandingsResponse,
  ApiError,
  fetchSeasons,
  getConstructorStandings,
} from '@/lib/api';
import { getConstructorColor } from '@/lib/constructors';

export function TeamsDirectory() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlYear = Number(searchParams.get('year'));
  const initialYear =
    Number.isFinite(urlYear) && urlYear >= 1950 && urlYear <= 2026
      ? urlYear
      : 2024;

  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [query, setQuery] = useState('');

  const [standingsData, setStandingsData] =
    useState<ApiConstructorStandingsResponse | null>(null);
  const [loadingSeasons, setLoadingSeasons] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingSeasons(true);
    fetchSeasons()
      .then((list) => {
        if (!active) return;
        setSeasons(list);
      })
      .catch(() => {
        if (!active) return;
        setSeasons(Array.from({ length: 2026 - 1950 + 1 }, (_, i) => 2026 - i));
      })
      .finally(() => {
        if (active) setLoadingSeasons(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setStandingsData(null);

    getConstructorStandings(selectedYear)
      .then((data) => {
        if (!active) return;
        setStandingsData(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : `Failed to fetch ${selectedYear} constructor standings.`
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedYear]);

  const filteredTeams = useMemo(() => {
    const list = standingsData?.standings ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (team) =>
        team.name.toLowerCase().includes(q) ||
        team.constructor_id.toLowerCase().includes(q) ||
        team.nationality.toLowerCase().includes(q)
    );
  }, [standingsData, query]);

  function handleYearChange(year: number) {
    setSelectedYear(year);
    router.replace(`/teams?year=${year}`, { scroll: false });
  }

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-6">
      <FilterBar
        id="teams-heading"
        title="Constructors & Teams Directory"
        subtitle="Live official FIA Constructors' Championship standings powered by Jolpica (1958–2026). Click any team card to inspect its season profile."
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
            value={selectedYear}
            disabled={loadingSeasons}
            onChange={(e) => handleYearChange(Number(e.target.value))}
            className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-mono text-mono-md text-text-primary focus:border-primary focus:ring-0 disabled:opacity-60"
          >
            {(seasons.length > 0 ? seasons : [selectedYear]).map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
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

      {error ? (
        <div className="bg-surface border border-status-negative/40 rounded-lg px-4 py-3 flex items-start gap-3">
          <AlertCircle
            className="w-4 h-4 text-status-negative shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="font-body text-body-sm text-text-secondary">{error}</p>
        </div>
      ) : null}

      {!loading && !error && standingsData && !standingsData.available ? (
        <div className="bg-surface border border-podium-gold/40 rounded-lg px-5 py-6 flex items-start gap-3">
          <Info
            className="w-5 h-5 text-podium-gold shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-headline text-headline-sm text-text-primary">
              No Constructor Standings for {selectedYear}
            </h2>
            <p className="font-body text-body-md text-text-secondary mt-1">
              {standingsData.note ||
                "Constructors' Championship standings are unavailable for this season."}
            </p>
          </div>
        </div>
      ) : null}

      {/* Constructors Grid */}
      <section
        aria-label="Constructors Grid"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch"
      >
        {loading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-surface border border-border-subtle rounded-lg overflow-hidden h-36 animate-pulse flex flex-col justify-between p-5"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-40 rounded bg-surface-elevated" />
                  <div className="h-5 w-10 rounded bg-surface-elevated" />
                </div>
                <div className="h-4 w-56 rounded bg-surface-elevated" />
              </div>
            ))
          : filteredTeams.map((team) => {
              const color = getConstructorColor(team.constructor_id);
              const isLeader = team.position === 1;
              return (
                <Link
                  key={team.constructor_id}
                  href={`/team-profile?constructor=${encodeURIComponent(team.constructor_id)}&year=${selectedYear}`}
                  className="group bg-surface border border-border-subtle hover:border-primary rounded-lg overflow-hidden flex flex-col h-full transition-colors duration-state-change"
                >
                  <div
                    className="h-1 w-full"
                    style={{ backgroundColor: color }}
                  />
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <header className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-headline text-headline-sm text-text-primary group-hover:text-white transition-colors duration-state-change">
                          {team.name}
                        </h2>
                        <p className="font-body text-body-sm text-text-secondary mt-0.5">
                          {team.nationality || 'Constructor'} • {selectedYear}
                        </p>
                      </div>
                      <span
                        className={
                          isLeader
                            ? 'font-mono text-mono-md text-podium-gold tabular-nums'
                            : 'font-mono text-mono-md text-text-primary tabular-nums'
                        }
                      >
                        P{team.position}
                      </span>
                    </header>
                    <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
                      <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                        {team.points} PTS • {team.wins}{' '}
                        {team.wins === 1 ? 'WIN' : 'WINS'}
                      </span>
                      <span className="font-label text-label-md text-text-primary">
                        View Team Profile -&gt;
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}

        {!loading &&
        !error &&
        standingsData?.available &&
        filteredTeams.length === 0 ? (
          <div className="col-span-full bg-surface border border-border-subtle rounded-lg p-8 text-center">
            <p className="font-body text-body-md text-text-secondary">
              No constructors match &ldquo;{query}&rdquo; in {selectedYear}.
            </p>
          </div>
        ) : null}
      </section>
    </main>
  );
}
