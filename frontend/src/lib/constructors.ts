/**
 * Visual accent colors and static historical lineage descriptors keyed by
 * Jolpica/Ergast `constructor_id`. Contains NO hardcoded standings, points,
 * positions, wins, or season driver lineups.
 */

export interface ConstructorStyleMeta {
  color: string;
  base?: string;
  lineage?: string[];
}

const SLUG_TO_CONSTRUCTOR_ID: Record<string, string> = {
  'red-bull': 'red_bull',
  'aston-martin': 'aston_martin',
  'racing-bulls': 'rb',
  'alfa-romeo': 'alfa',
  'alpha-tauri': 'alphatauri',
  'kick-sauber': 'sauber',
  'force-india': 'force_india',
  'racing-point': 'racing_point',
  'toro-rosso': 'toro_rosso',
};

const CONSTRUCTOR_STYLE_MAP: Record<string, ConstructorStyleMeta> = {
  mclaren: {
    color: '#FF8000',
    base: 'Woking, UK',
    lineage: [
      '1966–1980: Bruce McLaren Motor Racing',
      '1981–2016: McLaren International',
      '2017–Present: McLaren Racing',
    ],
  },
  ferrari: {
    color: '#E8002D',
    base: 'Maranello, Italy',
    lineage: ['1950–Present: Scuderia Ferrari'],
  },
  red_bull: {
    color: '#3671C6',
    base: 'Milton Keynes, UK',
    lineage: ['1997–2004: Stewart / Jaguar Racing', '2005–Present: Red Bull Racing'],
  },
  mercedes: {
    color: '#27F4D2',
    base: 'Brackley, UK',
    lineage: [
      '1954–1955: Daimler-Benz AG',
      '1970–2009: Tyrrell / BAR / Honda / Brawn GP',
      '2010–Present: Mercedes-AMG Petronas',
    ],
  },
  aston_martin: {
    color: '#229971',
    base: 'Silverstone, UK',
    lineage: [
      '1991–2005: Jordan',
      '2006–2008: Midland / Spyker',
      '2009–2018: Force India',
      '2019–2020: Racing Point',
      '2021–Present: Aston Martin F1',
    ],
  },
  alpine: {
    color: '#FF87BC',
    base: 'Enstone, UK',
    lineage: [
      '1981–2001: Toleman / Benetton',
      '2002–2015: Renault / Lotus F1',
      '2016–2020: Renault',
      '2021–Present: Alpine F1',
    ],
  },
  renault: {
    color: '#FFF500',
    base: 'Enstone, UK / Viry-Châtillon, France',
  },
  rb: {
    color: '#6692FF',
    base: 'Faenza, Italy',
    lineage: [
      '1985–2005: Minardi',
      '2006–2019: Toro Rosso',
      '2020–2023: AlphaTauri',
      '2024–Present: Racing Bulls',
    ],
  },
  alphatauri: { color: '#6692FF', base: 'Faenza, Italy' },
  toro_rosso: { color: '#469BFF', base: 'Faenza, Italy' },
  williams: {
    color: '#64C4FF',
    base: 'Grove, UK',
    lineage: ['1977–Present: Williams Grand Prix Engineering'],
  },
  haas: {
    color: '#B6BABD',
    base: 'Kannapolis, USA / Banbury, UK',
    lineage: ['2016–Present: Haas F1 Team'],
  },
  sauber: {
    color: '#52E252',
    base: 'Hinwil, Switzerland',
    lineage: [
      '1993–2018: Sauber',
      '2019–2023: Alfa Romeo Racing',
      '2024–2025: Kick Sauber',
    ],
  },
  alfa: { color: '#C92D4B', base: 'Hinwil, Switzerland' },
  audi: { color: '#F50537', base: 'Hinwil, Switzerland / Neuburg, Germany' },
  cadillac: { color: '#D4AF37', base: 'Fishers, USA / Silverstone, UK' },
  brawn: { color: '#B5F500', base: 'Brackley, UK' },
  benetton: { color: '#00A8E8', base: 'Enstone, UK' },
  lotus_f1: { color: '#FFB800', base: 'Enstone, UK' },
  lotus_racing: { color: '#004225', base: 'Hingham, UK' },
  team_lotus: { color: '#004225', base: 'Hethel, UK' },
  brabham: { color: '#1E40AF', base: 'Chessington, UK' },
  tyrrell: { color: '#2563EB', base: 'Ockham, UK' },
  force_india: { color: '#F596C8', base: 'Silverstone, UK' },
  racing_point: { color: '#F596C8', base: 'Silverstone, UK' },
  bmw_sauber: { color: '#60A5FA', base: 'Hinwil, Switzerland' },
  toyota: { color: '#EF4444', base: 'Cologne, Germany' },
  honda: { color: '#F8FAFC', base: 'Brackley, UK' },
  bar: { color: '#F8FAFC', base: 'Brackley, UK' },
  jaguar: { color: '#047857', base: 'Milton Keynes, UK' },
  jordan: { color: '#FACC15', base: 'Silverstone, UK' },
};

const FALLBACK_COLORS = [
  '#27F4D2',
  '#3671C6',
  '#FF8000',
  '#E8002D',
  '#64C4FF',
  '#229971',
  '#FACC15',
  '#B6BABD',
];

export function normalizeConstructorId(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  return SLUG_TO_CONSTRUCTOR_ID[cleaned] ?? cleaned;
}

export function getConstructorColor(constructorId: string): string {
  const normalized = normalizeConstructorId(constructorId);
  if (CONSTRUCTOR_STYLE_MAP[normalized]) {
    return CONSTRUCTOR_STYLE_MAP[normalized].color;
  }
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

export function getConstructorMeta(constructorId: string): ConstructorStyleMeta {
  const normalized = normalizeConstructorId(constructorId);
  return (
    CONSTRUCTOR_STYLE_MAP[normalized] ?? {
      color: getConstructorColor(normalized),
    }
  );
}
