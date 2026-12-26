import { TEAMS_LIST } from '@/data/teams';
import { DriverTelemetryPoint, DriverWeekendProfile } from '@/types/f1';

function buildTelemetry(baseSpeed: number, offset: number): DriverTelemetryPoint[] {
  return Array.from({ length: 12 }, (_, idx) => {
    const lap = (idx + 1) * 5;
    const wave = Math.sin((idx + offset) * 0.85);
    const speedKph = Math.round(baseSpeed + wave * 16 + idx * 0.4);
    const throttlePct = Math.round(Math.min(100, Math.max(58, 79 + wave * 15)));
    const brakePct = Math.round(Math.min(42, Math.max(6, 18 - wave * 10)));
    return { lap, speedKph, throttlePct, brakePct };
  });
}

export const DRIVER_PROFILES: Record<string, DriverWeekendProfile> = {};

TEAMS_LIST.forEach((team, teamIdx) => {
  [team.d1, team.d2].forEach((driver, slotIdx) => {
    const rankFactor = teamIdx * 2 + slotIdx;
    const baseSpeed = Math.max(298, 336 - teamIdx * 2.1 - slotIdx * 0.8);
    const qualPos = `P${Math.min(22, rankFactor + 1)}`;
    const finPos = slotIdx === 0 ? team.baseFinish[0] : team.baseFinish[1];
    const lapSec = (18.2 + teamIdx * 0.14 + slotIdx * 0.06).toFixed(3);
    const s1 = (27.4 + teamIdx * 0.08 + slotIdx * 0.04).toFixed(3);
    const s2 = (34.1 + teamIdx * 0.11 + slotIdx * 0.05).toFixed(3);
    const s3 = (16.7 + teamIdx * 0.06 + slotIdx * 0.02).toFixed(3);
    const points =
      rankFactor === 0
        ? 25
        : rankFactor === 1
          ? 18
          : rankFactor === 2
            ? 15
            : rankFactor === 3
              ? 12
              : rankFactor === 4
                ? 10
                : rankFactor === 5
                  ? 8
                  : rankFactor === 6
                    ? 6
                    : rankFactor === 7
                      ? 4
                      : rankFactor === 8
                        ? 2
                        : rankFactor === 9
                          ? 1
                          : 0;

    DRIVER_PROFILES[driver.code] = {
      code: driver.code,
      name: driver.name,
      number: driver.num,
      teamId: team.id,
      teamName: team.shortName,
      teamColor: team.color,
      qualifyingPos: qualPos,
      finishPos: finPos,
      bestLap: `1:${lapSec}`,
      topSpeedKph: Math.round(baseSpeed + 8),
      pointsEarned: points,
      sectors: [
        {
          label: 'Sector 1',
          time: `${s1}s`,
          delta: rankFactor < 3 ? '-0.112s' : `+${(rankFactor * 0.032).toFixed(3)}s`,
          status: rankFactor < 3 ? 'positive' : rankFactor < 8 ? 'neutral' : 'negative',
        },
        {
          label: 'Sector 2',
          time: `${s2}s`,
          delta: rankFactor < 4 ? '-0.084s' : `+${(rankFactor * 0.041).toFixed(3)}s`,
          status: rankFactor < 4 ? 'positive' : rankFactor < 10 ? 'neutral' : 'negative',
        },
        {
          label: 'Sector 3',
          time: `${s3}s`,
          delta: rankFactor < 2 ? '-0.046s' : `+${(rankFactor * 0.024).toFixed(3)}s`,
          status: rankFactor < 2 ? 'positive' : rankFactor < 9 ? 'neutral' : 'negative',
        },
      ],
      stints: [
        {
          compound: rankFactor % 2 === 0 ? 'S' : 'M',
          startLap: 1,
          endLap: rankFactor % 2 === 0 ? 18 : 24,
          avgPace: `1:${(21.4 + teamIdx * 0.14).toFixed(3)}`,
        },
        {
          compound: 'H',
          startLap: rankFactor % 2 === 0 ? 19 : 25,
          endLap: 43,
          avgPace: `1:${(20.9 + teamIdx * 0.13).toFixed(3)}`,
        },
        {
          compound: 'M',
          startLap: 44,
          endLap: 58,
          avgPace: `1:${(19.6 + teamIdx * 0.12).toFixed(3)}`,
        },
      ],
      telemetry: buildTelemetry(baseSpeed, teamIdx * 0.7 + slotIdx),
      aiSummary: `${driver.name} (${team.shortName}) maximized ${team.chassis} X-Mode deployment through high-speed straights, sustaining consistent brake-energy harvesting into heavy braking zones while keeping thermal degradation within target window.`,
    };
  });
});

export const DRIVER_OPTIONS = Object.values(DRIVER_PROFILES).map((d) => ({
  code: d.code,
  label: `#${d.number} ${d.name} (${d.teamName})`,
}));
