import { TrackConfig, TrackPoint2D } from '../types';

/**
 * Membangun lintasan berkelok-kelok unik dari titik waypoint desain sirkuit,
 * lalu menaikkan skalanya (~5x panjang) dengan elevasi bukit yang mulus.
 */
function buildCircuit(
  raw: Array<[number, number]>,
  scale: number,
  _hillAmp = 0,
  _hillFreq = 3
): TrackPoint2D[] {
  // Seluruh lintasan menapak solid di permukaan tanah (y = 0) agar 100% bebas efek melayang,
  // sementara tanjakan lompat (ramp) tetap memberi sensasi terbang & stunt yang seru!
  return raw.map(([x, z]) => ({
    x: Math.round(x * scale),
    z: Math.round(z * scale),
    y: 0
  }));
}

// 15 Bentuk Sirkuit Berkelok-kelok Unik (bukan lingkaran biasa!)
// 1. Sirkuit L-Chicane (Gang Komplek)
const SHAPE_1: Array<[number, number]> = [
  [0, -10], [8, -10], [12, -6], [10, -1], [4, -1], [3, 4], [10, 6], [11, 11],
  [4, 12], [-2, 8], [-6, 11], [-12, 8], [-11, 2], [-6, 0], [-10, -5], [-7, -10]
];

// 2. Sirkuit Dermaga Zig-Zag (Pasar Ikan)
const SHAPE_2: Array<[number, number]> = [
  [0, -11], [9, -11], [13, -7], [9, -3], [13, 2], [9, 7], [12, 11], [4, 12],
  [0, 7], [-5, 11], [-12, 9], [-9, 3], [-13, -2], [-8, -6], [-11, -10], [-5, -11]
];

// 3. Sirkuit Tapal Kuda Berkelok (Atap Genteng)
const SHAPE_3: Array<[number, number]> = [
  [0, -11], [10, -11], [13, -5], [9, 1], [3, -1], [1, 4], [8, 6], [12, 11],
  [3, 12], [-3, 10], [-9, 12], [-13, 6], [-8, 2], [-12, -4], [-9, -10], [-4, -11]
];

// 4. Sirkuit Taman S-Bend (Taman Kota)
const SHAPE_4: Array<[number, number]> = [
  [0, -11], [8, -11], [12, -8], [8, -4], [4, -5], [2, -1], [9, 1], [13, 6],
  [8, 11], [1, 9], [-2, 12], [-9, 11], [-12, 5], [-7, 2], [-11, -3], [-8, -10]
];

// 5. Sirkuit Meja Dapur Hairpin (Dapur Raksasa)
const SHAPE_5: Array<[number, number]> = [
  [0, -10], [11, -10], [13, -5], [6, -4], [6, 1], [13, 3], [12, 10], [5, 11],
  [1, 6], [-4, 11], [-11, 10], [-12, 4], [-6, 2], [-6, -3], [-12, -5], [-9, -10]
];

// 6. Sirkuit Neon Switchback (Gang Neon)
const SHAPE_6: Array<[number, number]> = [
  [0, -12], [10, -12], [14, -7], [7, -5], [12, 0], [5, 3], [11, 8], [7, 13],
  [-1, 9], [-5, 13], [-12, 9], [-7, 4], [-13, 0], [-8, -5], [-12, -10], [-6, -12]
];

// 7. Sirkuit Kontainer Pelabuhan (Pelabuhan)
const SHAPE_7: Array<[number, number]> = [
  [0, -11], [12, -11], [14, -6], [9, -2], [13, 4], [10, 11], [3, 10], [0, 5],
  [-4, 10], [-11, 11], [-14, 5], [-9, 0], [-13, -5], [-9, -11], [-4, -9], [-2, -11]
];

// 8. Sirkuit Teluk Tropis (Pantai Tropis)
const SHAPE_8: Array<[number, number]> = [
  [0, -11], [9, -12], [14, -7], [10, -1], [5, -3], [3, 2], [11, 5], [12, 11],
  [5, 13], [-1, 8], [-7, 12], [-13, 8], [-11, 1], [-5, 0], [-11, -6], [-7, -11]
];

// 9. Sirkuit Ekor Naga Bambu (Hutan Bambu)
const SHAPE_9: Array<[number, number]> = [
  [0, -12], [8, -12], [13, -8], [7, -4], [13, 1], [8, 6], [2, 3], [5, 10],
  [0, 13], [-7, 10], [-4, 4], [-11, 6], [-14, 0], [-8, -3], [-12, -9], [-6, -12]
];

// 10. Sirkuit Festival Lampion (Pasar Malam)
const SHAPE_10: Array<[number, number]> = [
  [0, -12], [11, -12], [14, -6], [8, -3], [12, 3], [8, 10], [2, 12], [-2, 6],
  [-7, 12], [-13, 8], [-10, 2], [-14, -3], [-9, -7], [-11, -11], [-5, -12]
];

// 11. Sirkuit Labirin Kardus (Gudang Kardus)
const SHAPE_11: Array<[number, number]> = [
  [0, -12], [12, -12], [12, -6], [5, -6], [5, -1], [13, -1], [13, 6], [6, 11],
  [0, 7], [-5, 12], [-12, 10], [-12, 4], [-5, 3], [-5, -2], [-12, -4], [-10, -11]
];

// 12. Sirkuit Puncak Alpen (Puncak Salju)
const SHAPE_12: Array<[number, number]> = [
  [0, -13], [10, -13], [15, -7], [9, -2], [14, 4], [9, 11], [2, 8], [0, 13],
  [-8, 12], [-14, 6], [-8, 1], [-14, -4], [-10, -11], [-4, -9], [-2, -13]
];

// 13. Sirkuit Layang Metropolis (Jembatan Kota)
const SHAPE_13: Array<[number, number]> = [
  [0, -12], [13, -12], [15, -6], [10, -1], [4, -4], [2, 2], [11, 4], [14, 10],
  [6, 13], [-1, 9], [-8, 13], [-14, 7], [-9, 1], [-14, -5], [-10, -12]
];

// 14. Sirkuit Mahkota Istana (Istana Kucing)
const SHAPE_14: Array<[number, number]> = [
  [0, -13], [9, -13], [14, -8], [10, -2], [15, 3], [10, 10], [4, 7], [0, 13],
  [-4, 7], [-10, 10], [-15, 3], [-10, -2], [-14, -8], [-9, -13]
];

// 15. Sirkuit Grand Prix Internasional (Grand Prix Meow)
const SHAPE_15: Array<[number, number]> = [
  [0, -13], [12, -13], [16, -8], [10, -4], [15, 1], [11, 7], [5, 4], [8, 12],
  [1, 14], [-4, 8], [-9, 13], [-15, 8], [-11, 2], [-16, -3], [-10, -7], [-13, -12], [-6, -13]
];

const RAMPS_8 = [0.08, 0.2, 0.33, 0.46, 0.58, 0.71, 0.83, 0.93];
const RAMPS_10 = [0.07, 0.17, 0.27, 0.37, 0.48, 0.58, 0.68, 0.78, 0.87, 0.95];

export const TRACKS: TrackConfig[] = [
  {
    id: 'gang-komplek',
    level: 1,
    name: 'Gang Komplek',
    subtitle: 'Lintasan komplek berkelok ceria dengan tikungan S dan taman hijau.',
    theme: 'komplek',
    laps: 2,
    roadWidth: 21,
    skyColor: 0x60a5fa,
    fogColor: 0xbae6fd,
    groundColor: 0x4ade80,
    roadColor: 0x52525b,
    curbColorA: 0xfef08a,
    curbColorB: 0xf97316,
    accentColor: 0xef4444,
    ambientIntensity: 0.84,
    sunColor: 0xfffbeb,
    aiDifficulty: 'MUDAH',
    controlPoints: buildCircuit(SHAPE_1, 36, 4.5, 3),
    rampFractions: RAMPS_8
  },
  {
    id: 'pasar-ikan',
    level: 2,
    name: 'Pasar Ikan',
    subtitle: 'Jalur zig-zag panjang melintasi kios tuna warna-warni tepi dermaga.',
    theme: 'pasar_ikan',
    laps: 2,
    roadWidth: 21,
    skyColor: 0x38bdf8,
    fogColor: 0xbfdbfe,
    groundColor: 0xd6d3d1,
    roadColor: 0x57534e,
    curbColorA: 0x38bdf8,
    curbColorB: 0xffffff,
    accentColor: 0x0284c7,
    ambientIntensity: 0.82,
    sunColor: 0xfff7ed,
    aiDifficulty: 'MUDAH',
    controlPoints: buildCircuit(SHAPE_2, 37, 5.5, 3),
    rampFractions: RAMPS_8
  },
  {
    id: 'atap-genteng',
    level: 3,
    name: 'Atap Genteng',
    subtitle: 'Tikungan tapal kuda dan lompatan tinggi di atas genteng senja.',
    theme: 'atap_genteng',
    laps: 2,
    roadWidth: 20,
    skyColor: 0xfb923c,
    fogColor: 0xfdba74,
    groundColor: 0x9a3412,
    roadColor: 0xb45309,
    curbColorA: 0xfef3c7,
    curbColorB: 0x7c2d12,
    accentColor: 0xf59e0b,
    ambientIntensity: 0.8,
    sunColor: 0xfde68a,
    aiDifficulty: 'MUDAH',
    controlPoints: buildCircuit(SHAPE_3, 38, 12.5, 4),
    rampFractions: RAMPS_10
  },
  {
    id: 'taman-kota',
    level: 4,
    name: 'Taman Kota',
    subtitle: 'Sirkuit taman rindang dengan chicane S cepat dan tikungan lebar.',
    theme: 'taman_kota',
    laps: 2,
    roadWidth: 21,
    skyColor: 0x38bdf8,
    fogColor: 0xe0f2fe,
    groundColor: 0x22c55e,
    roadColor: 0xc8b99e,
    curbColorA: 0x16a34a,
    curbColorB: 0xfef08a,
    accentColor: 0xf43f5e,
    ambientIntensity: 0.86,
    sunColor: 0xffffff,
    aiDifficulty: 'MUDAH',
    controlPoints: buildCircuit(SHAPE_4, 38, 7.5, 3),
    rampFractions: RAMPS_8
  },
  {
    id: 'dapur-raksasa',
    level: 5,
    name: 'Dapur Raksasa',
    subtitle: 'Tikungan tajam hairpin melingkari meja dapur super besar.',
    theme: 'dapur',
    laps: 2,
    roadWidth: 20.5,
    skyColor: 0xfef3c7,
    fogColor: 0xfde68a,
    groundColor: 0xe7e5e4,
    roadColor: 0xd6d3d1,
    curbColorA: 0xef4444,
    curbColorB: 0xffffff,
    accentColor: 0xd97706,
    ambientIntensity: 0.88,
    sunColor: 0xffffff,
    aiDifficulty: 'MUDAH',
    controlPoints: buildCircuit(SHAPE_5, 39, 4.0, 2),
    rampFractions: RAMPS_8
  },
  {
    id: 'gang-neon',
    level: 6,
    name: 'Gang Neon',
    subtitle: 'Sirkuit malam switchback berkilau di antara menara neon kota.',
    theme: 'gang_neon',
    laps: 2,
    roadWidth: 20,
    skyColor: 0x1e1b4b,
    fogColor: 0x312e81,
    groundColor: 0x0f172a,
    roadColor: 0x1e293b,
    curbColorA: 0xec4899,
    curbColorB: 0x06b6d4,
    accentColor: 0x22d3ee,
    ambientIntensity: 0.78,
    sunColor: 0xc084fc,
    aiDifficulty: 'SEDANG',
    controlPoints: buildCircuit(SHAPE_6, 39, 9.0, 4),
    rampFractions: RAMPS_10
  },
  {
    id: 'pelabuhan',
    level: 7,
    name: 'Pelabuhan',
    subtitle: 'Lintasan berliku melintasi tumpukan kontainer tepi laut biru.',
    theme: 'pelabuhan',
    laps: 2,
    roadWidth: 20,
    skyColor: 0x0ea5e9,
    fogColor: 0x7dd3fc,
    groundColor: 0x0284c7,
    roadColor: 0x78716c,
    curbColorA: 0xfacc15,
    curbColorB: 0x1e293b,
    accentColor: 0xf97316,
    ambientIntensity: 0.84,
    sunColor: 0xfffbeb,
    aiDifficulty: 'SEDANG',
    controlPoints: buildCircuit(SHAPE_7, 40, 6.5, 3),
    rampFractions: RAMPS_8
  },
  {
    id: 'pantai-tropis',
    level: 8,
    name: 'Pantai Tropis',
    subtitle: 'Pasir keemasan, tikungan teluk eksotis, dan pohon kelapa rindang.',
    theme: 'pantai',
    laps: 2,
    roadWidth: 20.5,
    skyColor: 0x38bdf8,
    fogColor: 0xbae6fd,
    groundColor: 0xfde047,
    roadColor: 0xeab308,
    curbColorA: 0x06b6d4,
    curbColorB: 0xffffff,
    accentColor: 0x14b8a6,
    ambientIntensity: 0.88,
    sunColor: 0xfef9c3,
    aiDifficulty: 'SEDANG',
    controlPoints: buildCircuit(SHAPE_8, 40, 9.5, 3),
    rampFractions: RAMPS_10
  },
  {
    id: 'hutan-bambu',
    level: 9,
    name: 'Hutan Bambu',
    subtitle: 'Sirkuit ekor naga penuh tikungan beruntun di lorong bambu sejuk.',
    theme: 'hutan_bambu',
    laps: 2,
    roadWidth: 19.5,
    skyColor: 0x86efac,
    fogColor: 0xbbf7d0,
    groundColor: 0x15803d,
    roadColor: 0x92400e,
    curbColorA: 0x4ade80,
    curbColorB: 0x14532d,
    accentColor: 0x84cc16,
    ambientIntensity: 0.8,
    sunColor: 0xecfccb,
    aiDifficulty: 'SEDANG',
    controlPoints: buildCircuit(SHAPE_9, 41, 11.5, 4),
    rampFractions: RAMPS_10
  },
  {
    id: 'pasar-malam',
    level: 10,
    name: 'Pasar Malam',
    subtitle: 'Festival balap malam penuh lampion hangat dan tikungan kejutan.',
    theme: 'pasar_malam',
    laps: 2,
    roadWidth: 20,
    skyColor: 0x2e1065,
    fogColor: 0x4c1d95,
    groundColor: 0x1f2937,
    roadColor: 0x334155,
    curbColorA: 0xf59e0b,
    curbColorB: 0xef4444,
    accentColor: 0xfbbf24,
    ambientIntensity: 0.78,
    sunColor: 0xfdba74,
    aiDifficulty: 'SEDANG',
    controlPoints: buildCircuit(SHAPE_10, 41, 8.0, 3),
    rampFractions: RAMPS_10
  },
  {
    id: 'gudang-kardus',
    level: 11,
    name: 'Gudang Kardus',
    subtitle: 'Labirin siku-siku kardus raksasa surga para kucing pembalap.',
    theme: 'gudang_kardus',
    laps: 3,
    roadWidth: 19.5,
    skyColor: 0xd97706,
    fogColor: 0xf59e0b,
    groundColor: 0x78350f,
    roadColor: 0x92400e,
    curbColorA: 0xfde68a,
    curbColorB: 0x451a03,
    accentColor: 0xfbbf24,
    ambientIntensity: 0.82,
    sunColor: 0xfef3c7,
    aiDifficulty: 'SULIT',
    controlPoints: buildCircuit(SHAPE_11, 41, 9.0, 4),
    rampFractions: RAMPS_10
  },
  {
    id: 'puncak-salju',
    level: 12,
    name: 'Puncak Salju',
    subtitle: 'Pegunungan es berkelok tajam dengan tanjakan curam dan turunan cepat.',
    theme: 'salju',
    laps: 3,
    roadWidth: 19.5,
    skyColor: 0x93c5fd,
    fogColor: 0xe0f2fe,
    groundColor: 0xf8fafc,
    roadColor: 0x93c5fd,
    curbColorA: 0x0284c7,
    curbColorB: 0xffffff,
    accentColor: 0x38bdf8,
    ambientIntensity: 0.9,
    sunColor: 0xffffff,
    aiDifficulty: 'SULIT',
    controlPoints: buildCircuit(SHAPE_12, 42, 16.0, 4),
    rampFractions: RAMPS_10
  },
  {
    id: 'jembatan-kota',
    level: 13,
    name: 'Jembatan Kota',
    subtitle: 'Sirkuit layang metropolis berkelok di antara gedung pencakar langit.',
    theme: 'jembatan',
    laps: 3,
    roadWidth: 19,
    skyColor: 0x6366f1,
    fogColor: 0xa5b4fc,
    groundColor: 0x1e3a8a,
    roadColor: 0x475569,
    curbColorA: 0xf43f5e,
    curbColorB: 0xf8fafc,
    accentColor: 0xf43f5e,
    ambientIntensity: 0.82,
    sunColor: 0xfecdd3,
    aiDifficulty: 'SULIT',
    controlPoints: buildCircuit(SHAPE_13, 42, 13.5, 3),
    rampFractions: RAMPS_10
  },
  {
    id: 'istana-kucing',
    level: 14,
    name: 'Istana Kucing',
    subtitle: 'Sirkuit mahkota emas megah dengan tikungan simetris penuh tantangan.',
    theme: 'istana',
    laps: 3,
    roadWidth: 19,
    skyColor: 0xc084fc,
    fogColor: 0xe9d5ff,
    groundColor: 0x581c87,
    roadColor: 0xfef3c7,
    curbColorA: 0xeab308,
    curbColorB: 0x9333ea,
    accentColor: 0xfacc15,
    ambientIntensity: 0.86,
    sunColor: 0xfef08a,
    aiDifficulty: 'SULIT',
    controlPoints: buildCircuit(SHAPE_14, 43, 12.0, 4),
    rampFractions: RAMPS_10
  },
  {
    id: 'grand-prix-meow',
    level: 15,
    name: 'Grand Prix Meow',
    subtitle: 'Sirkuit kejuaraan dunia paling teknis dan panjang untuk sang juara!',
    theme: 'grand_prix',
    laps: 3,
    roadWidth: 19.5,
    skyColor: 0x0284c7,
    fogColor: 0x7dd3fc,
    groundColor: 0x16a34a,
    roadColor: 0x334155,
    curbColorA: 0xef4444,
    curbColorB: 0xffffff,
    accentColor: 0xfacc15,
    ambientIntensity: 0.88,
    sunColor: 0xffffff,
    aiDifficulty: 'SULIT',
    controlPoints: buildCircuit(SHAPE_15, 44, 14.0, 4),
    rampFractions: RAMPS_10
  }
];

export function getTrackConfig(index: number): TrackConfig {
  return TRACKS[Math.max(0, Math.min(TRACKS.length - 1, index))];
}
