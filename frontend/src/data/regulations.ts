import { EraKey, GlossaryItem, RegulationEra } from '@/types/f1';

export const REGULATION_ERAS: Record<EraKey, RegulationEra> = {
  '2026': {
    key: '2026',
    optionLabel: '2026 (New Era)',
    pillRange: '2026–Present',
    pillSummary: '50/50 Hybrid & Active Aero',
    powerUnitHeadline: '50% ICE / 50% Electric',
    powerUnitSubtext:
      '1.6L V6 Turbo ICE (400 kW) paired with expanded 350 kW MGU-K; MGU-H removed.',
    fuelHeadline: 'Carbon-Neutral Drop-In',
    fuelSubtext:
      'Advanced fossil-free synthetic fuels derived from carbon capture, municipal waste, and biomass.',
    aeroHeadline: 'X-Mode / Z-Mode',
    aeroSubtext:
      'Moveable front and rear wings switching between low-drag straight-line mode and high-downforce cornering mode.',
    aiBreakdown: [
      {
        title: 'Why Cars Drive Differently',
        body: 'With half the power coming from the battery, drivers actively harvest braking energy and deploy boost down every straight.',
      },
      {
        title: 'No More Old DRS',
        body: 'Standard Drag Reduction is replaced by Active Aero, allowing front and rear wings to flatten on straights.',
      },
      {
        title: 'Overtake Override Mode',
        body: "Chasing drivers within 1 second receive an extra electrical energy boost ('Manual Override') to attack.",
      },
    ],
  },
  '2022': {
    key: '2022',
    optionLabel: '2022–2025 (Ground Effect)',
    pillRange: '2022–2025',
    pillSummary: 'Ground Effect Aerodynamics',
    powerUnitHeadline: '80% ICE / 20% Electric',
    powerUnitSubtext:
      '1.6L V6 Turbo-Hybrid with 120 kW MGU-K and heat-recovery MGU-H.',
    fuelHeadline: 'E10 Renewable Blend',
    fuelSubtext:
      '10% sustainable ethanol fuel blend mandated across all power units.',
    aeroHeadline: 'Ground Effect Tunnels',
    aeroSubtext:
      'Venturi underfloor tunnels paired with simplified over-body wings and rear-wing DRS.',
    aiBreakdown: [
      {
        title: 'Closer Wheel-to-Wheel Racing',
        body: 'Underfloor Venturi tunnels generate downforce cleanly from beneath the car, reducing turbulent dirty air for following cars.',
      },
      {
        title: 'Porpoising & Stiff Suspension',
        body: 'Cars run extremely low to the asphalt to seal the floor edges, requiring stiff suspension setups over kerbs and bumps.',
      },
      {
        title: '18-Inch Low-Profile Tires',
        body: 'Larger wheels with wheel covers reduce brake wake turbulence and demand precise thermal management in qualifying.',
      },
    ],
  },
  '2014': {
    key: '2014',
    optionLabel: '2014–2021 (Turbo-Hybrid)',
    pillRange: '2014–2021',
    pillSummary: '1.6L V6 Turbo-Hybrid & MGU-H',
    powerUnitHeadline: 'Twin-Recovery Hybrid',
    powerUnitSubtext:
      '1.6L V6 Turbo-Hybrid introducing dual MGU-K and MGU-H thermal recovery.',
    fuelHeadline: 'High-Efficiency Unleaded',
    fuelSubtext: '100 kg/hr fuel flow limit driving >50% thermal efficiency.',
    aeroHeadline: 'High-Downforce + DRS',
    aeroSubtext:
      'Multi-element front wings, bargeboards, and Drag Reduction System zones.',
    aiBreakdown: [
      {
        title: 'Torque-Rich Turbo Power',
        body: 'Instant electric MGU-K torque fills turbo lag out of slow corners, making throttle modulation critical on exit.',
      },
      {
        title: 'Bargeboard Aero Complexity',
        body: 'Intricate carbon bargeboards channel front-tire wake around the sidepods, creating huge peak downforce in fast corners.',
      },
      {
        title: 'Fuel & Energy Harvesting',
        body: 'Teams manage a strict 110 kg race fuel allowance while MGU-H harvests exhaust heat continuously down straights.',
      },
    ],
  },
  '2009': {
    key: '2009',
    optionLabel: '2009–2013 (V8 & KERS)',
    pillRange: '2009–2013',
    pillSummary: '2.4L Naturally Aspirated V8 & KERS',
    powerUnitHeadline: '2.4L V8 + 60 kW KERS',
    powerUnitSubtext:
      '18,000 RPM naturally aspirated V8 paired with optional 6.7s/lap KERS boost.',
    fuelHeadline: 'Standard Race Fuel',
    fuelSubtext:
      'No in-race refueling from 2010 onward; full race fuel load at start.',
    aeroHeadline: 'Slick Tires & Wide Wing',
    aeroSubtext:
      'Return of slick tires with wider front wings and tall, narrow rear wings.',
    aiBreakdown: [
      {
        title: 'Screaming 18,000 RPM V8s',
        body: 'Lighter cars (~620–640 kg) with linear, high-revving V8 power delivery reward late braking and aggressive kerb riding.',
      },
      {
        title: 'Push-to-Pass KERS Button',
        body: 'Drivers manually trigger 80 hp of stored battery boost for 6.7 seconds per lap to defend or attack into braking zones.',
      },
      {
        title: 'Double Diffusers & Blown Floors',
        body: 'Clever underbody channels and exhaust-blown diffusers seal the rear of the car for massive cornering grip.',
      },
    ],
  },
};

export const ERA_ORDER: EraKey[] = ['2026', '2022', '2014', '2009'];

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    id: 'mguk',
    chipLabel: 'What is MGU-K?',
    title: 'MGU-K (Motor Generator Unit — Kinetic)',
    body: 'Recovers kinetic energy under braking to charge the battery and deploys up to 350 kW (470 hp) directly to the rear wheels in 2026.',
  },
  {
    id: 'active-aero',
    chipLabel: 'What is Active Aero?',
    title: 'Active Aerodynamics (X-Mode & Z-Mode)',
    body: 'Drivers switch between Z-Mode (high downforce for corners) and X-Mode (flattened front and rear wings for minimum drag on straights).',
  },
  {
    id: 'points',
    chipLabel: 'How Points Work',
    title: 'Championship Points System',
    body: 'Top 10 Grand Prix finishers score 25-18-15-12-10-8-6-4-2-1. Sprint weekends award 8-7-6-5-4-3-2-1 to the top 8.',
  },
  {
    id: 'override',
    chipLabel: 'Manual Override Mode',
    title: 'Manual Override Mode',
    body: 'Replaces traditional DRS for overtaking: when within 1 second of the car ahead, the trailing driver unlocks extra electrical deployment up to 337 km/h.',
  },
];
