import { CatConfig, CatId } from '../types';

export const CATS: CatConfig[] = [
  {
    id: 'oyen',
    name: 'Oyen',
    tagline: 'Barbar, ngebut, dan paling suka cakar!',
    primaryColor: 0xf97316,
    secondaryColor: 0xc2410c,
    accentColor: 0xfdba74,
    bellyColor: 0xfff7ed,
    eyeColor: 0x16a34a,
    collarColor: 0xef4444,
    earScale: 1.0,
    fluffy: false,
    striped: true,
    spotted: false,
    stats: { speed: 9, acceleration: 8, claw: 9, handling: 6 },
    cssColor: '#f97316'
  },
  {
    id: 'tuxedo',
    name: 'Tuxedo',
    tagline: 'Elegan, lincah di tikungan tajam.',
    primaryColor: 0x1f2937,
    secondaryColor: 0x111827,
    accentColor: 0xf8fafc,
    bellyColor: 0xffffff,
    eyeColor: 0xfacc15,
    collarColor: 0xe11d48,
    earScale: 1.0,
    fluffy: false,
    striped: false,
    spotted: false,
    stats: { speed: 8, acceleration: 8, claw: 7, handling: 9 },
    cssColor: '#334155'
  },
  {
    id: 'sphynx',
    name: 'Sphynx',
    tagline: 'Aerodinamis tanpa bulu, akselerasi kilat!',
    primaryColor: 0xf5c6aa,
    secondaryColor: 0xe2a483,
    accentColor: 0xfce1d0,
    bellyColor: 0xfde8da,
    eyeColor: 0x0ea5e9,
    collarColor: 0x8b5cf6,
    earScale: 1.45,
    fluffy: false,
    striped: false,
    spotted: false,
    stats: { speed: 10, acceleration: 10, claw: 6, handling: 7 },
    cssColor: '#ec9c78'
  },
  {
    id: 'persia',
    name: 'Persia',
    tagline: 'Berbulu tebal, stabil & susah dijatuhkan.',
    primaryColor: 0xf1f5f9,
    secondaryColor: 0xcbd5e1,
    accentColor: 0xe2e8f0,
    bellyColor: 0xffffff,
    eyeColor: 0x3b82f6,
    collarColor: 0xec4899,
    earScale: 0.78,
    fluffy: true,
    striped: false,
    spotted: false,
    stats: { speed: 7, acceleration: 7, claw: 8, handling: 10 },
    cssColor: '#cbd5e1'
  },
  {
    id: 'calico',
    name: 'Calico',
    tagline: 'Belang tiga seimbang di segala lintasan.',
    primaryColor: 0xfffbeb,
    secondaryColor: 0xf97316,
    accentColor: 0x1e293b,
    bellyColor: 0xffffff,
    eyeColor: 0xd97706,
    collarColor: 0x10b981,
    earScale: 1.0,
    fluffy: false,
    striped: false,
    spotted: true,
    stats: { speed: 8, acceleration: 9, claw: 8, handling: 8 },
    cssColor: '#fbbf24'
  },
  {
    id: 'kampung',
    name: 'Kucing Kampung',
    tagline: 'Jagoan gang komplek, tangguh dan gesit!',
    primaryColor: 0x9ca3af,
    secondaryColor: 0x4b5563,
    accentColor: 0xd1d5db,
    bellyColor: 0xf3f4f6,
    eyeColor: 0x84cc16,
    collarColor: 0x06b6d4,
    earScale: 1.05,
    fluffy: false,
    striped: true,
    spotted: false,
    stats: { speed: 8, acceleration: 9, claw: 10, handling: 8 },
    cssColor: '#6b7280'
  },
  {
    id: 'rocky',
    name: 'Rocky',
    tagline: 'Batu peliharaan legendaris yang diam-diam juara!',
    primaryColor: 0x64748b,
    secondaryColor: 0x475569,
    accentColor: 0x94a3b8,
    bellyColor: 0xcbd5e1,
    eyeColor: 0x0f172a,
    collarColor: 0xef4444,
    earScale: 0,
    fluffy: false,
    striped: false,
    spotted: false,
    stats: { speed: 9, acceleration: 10, claw: 8, handling: 9 },
    cssColor: '#64748b'
  },
  {
    id: 'dora',
    name: 'Dora',
    tagline: 'Kucing robot biru gemuk, berlari gesit dengan 2 kaki!',
    primaryColor: 0x0ea5e9,
    secondaryColor: 0x0284c7,
    accentColor: 0x38bdf8,
    bellyColor: 0xffffff,
    eyeColor: 0x0f172a,
    collarColor: 0xef4444,
    earScale: 0,
    fluffy: false,
    striped: false,
    spotted: false,
    stats: { speed: 8, acceleration: 9, claw: 9, handling: 10 },
    cssColor: '#0ea5e9'
  }
];

export const CAT_MAP: Record<CatId, CatConfig> = CATS.reduce((acc, cat) => {
  acc[cat.id] = cat;
  return acc;
}, {} as Record<CatId, CatConfig>);

export function getCatConfig(id: CatId): CatConfig {
  return CAT_MAP[id] || CATS[0];
}
