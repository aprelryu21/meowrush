import { CatId } from '../types';

export type VoxelIconName =
  | 'trophy'
  | 'play'
  | 'flag'
  | 'globe'
  | 'sound_on'
  | 'sound_off'
  | 'pause'
  | 'lock'
  | 'medal'
  | 'crown'
  | 'check'
  | 'rocket'
  | 'retry'
  | 'home'
  | 'plus'
  | 'search'
  | 'warning'
  | 'bolt'
  | 'paw'
  | 'bubble'
  | 'back'
  | 'yarn'
  | 'fishbone'
  | 'catnip'
  | 'laser'
  | 'water'
  | 'box'
  | 'vacuum'
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'star'
  | 'users'
  | 'private'
  | 'settings'
  | 'close'
  | 'ps_triangle'
  | 'ps_square'
  | 'ps_circle'
  | 'ps_cross'
  | 'reset'
  | 'save'
  | 'fullscreen'
  | 'fullscreen_exit';

const ICON_PATHS: Record<VoxelIconName, string> = {
  trophy: `
    <rect x="5" y="3" width="14" height="8" fill="#facc15"/>
    <rect x="7" y="5" width="4" height="4" fill="#fef08a"/>
    <rect x="2" y="4" width="3" height="5" fill="#eab308"/>
    <rect x="19" y="4" width="3" height="5" fill="#eab308"/>
    <rect x="9" y="11" width="6" height="4" fill="#eab308"/>
    <rect x="6" y="15" width="12" height="3" fill="#ca8a04"/>
    <rect x="4" y="18" width="16" height="3" fill="#92400e"/>
  `,
  play: `
    <rect x="6" y="4" width="4" height="16" fill="#ffffff"/>
    <rect x="10" y="6" width="4" height="12" fill="#ffffff"/>
    <rect x="14" y="8" width="4" height="8" fill="#ffffff"/>
    <rect x="18" y="10" width="2" height="4" fill="#fef08a"/>
  `,
  flag: `
    <rect x="4" y="3" width="3" height="18" fill="#cbd5e1"/>
    <rect x="7" y="4" width="4" height="4" fill="#ffffff"/>
    <rect x="11" y="4" width="4" height="4" fill="#0f172a"/>
    <rect x="15" y="4" width="4" height="4" fill="#ffffff"/>
    <rect x="7" y="8" width="4" height="4" fill="#0f172a"/>
    <rect x="11" y="8" width="4" height="4" fill="#ffffff"/>
    <rect x="15" y="8" width="4" height="4" fill="#0f172a"/>
    <rect x="7" y="12" width="4" height="3" fill="#ffffff"/>
    <rect x="11" y="12" width="4" height="3" fill="#0f172a"/>
    <rect x="15" y="12" width="4" height="3" fill="#ffffff"/>
  `,
  globe: `
    <rect x="6" y="3" width="12" height="18" fill="#38bdf8"/>
    <rect x="3" y="6" width="18" height="12" fill="#38bdf8"/>
    <rect x="6" y="6" width="5" height="5" fill="#4ade80"/>
    <rect x="13" y="10" width="5" height="6" fill="#4ade80"/>
    <rect x="7" y="14" width="4" height="4" fill="#22c55e"/>
    <rect x="11" y="4" width="2" height="16" fill="#0284c7" opacity="0.45"/>
    <rect x="4" y="11" width="16" height="2" fill="#0284c7" opacity="0.45"/>
  `,
  sound_on: `
    <rect x="3" y="9" width="4" height="6" fill="#f8fafc"/>
    <rect x="7" y="7" width="3" height="10" fill="#f8fafc"/>
    <rect x="10" y="5" width="3" height="14" fill="#cbd5e1"/>
    <rect x="15" y="8" width="2" height="8" fill="#4ade80"/>
    <rect x="19" y="5" width="2" height="14" fill="#4ade80"/>
  `,
  sound_off: `
    <rect x="3" y="9" width="4" height="6" fill="#94a3b8"/>
    <rect x="7" y="7" width="3" height="10" fill="#94a3b8"/>
    <rect x="10" y="5" width="3" height="14" fill="#64748b"/>
    <rect x="15" y="8" width="2" height="2" fill="#ef4444"/>
    <rect x="17" y="10" width="2" height="2" fill="#ef4444"/>
    <rect x="19" y="12" width="2" height="2" fill="#ef4444"/>
    <rect x="19" y="8" width="2" height="2" fill="#ef4444"/>
    <rect x="15" y="12" width="2" height="2" fill="#ef4444"/>
  `,
  pause: `
    <rect x="5" y="4" width="5" height="16" fill="#ffffff"/>
    <rect x="14" y="4" width="5" height="16" fill="#ffffff"/>
  `,
  lock: `
    <rect x="7" y="3" width="10" height="3" fill="#cbd5e1"/>
    <rect x="7" y="6" width="3" height="4" fill="#cbd5e1"/>
    <rect x="14" y="6" width="3" height="4" fill="#cbd5e1"/>
    <rect x="4" y="10" width="16" height="11" fill="#f59e0b"/>
    <rect x="10" y="13" width="4" height="5" fill="#78350f"/>
  `,
  medal: `
    <rect x="7" y="2" width="4" height="7" fill="#ef4444"/>
    <rect x="13" y="2" width="4" height="7" fill="#3b82f6"/>
    <rect x="6" y="9" width="12" height="12" fill="#facc15"/>
    <rect x="8" y="11" width="8" height="8" fill="#fef08a"/>
    <rect x="10" y="13" width="4" height="4" fill="#eab308"/>
  `,
  crown: `
    <rect x="3" y="7" width="3" height="10" fill="#facc15"/>
    <rect x="10" y="5" width="4" height="12" fill="#facc15"/>
    <rect x="18" y="7" width="3" height="10" fill="#facc15"/>
    <rect x="3" y="12" width="18" height="7" fill="#eab308"/>
    <rect x="6" y="14" width="3" height="3" fill="#ef4444"/>
    <rect x="15" y="14" width="3" height="3" fill="#38bdf8"/>
  `,
  check: `
    <rect x="4" y="12" width="3" height="3" fill="#4ade80"/>
    <rect x="7" y="15" width="3" height="3" fill="#4ade80"/>
    <rect x="10" y="12" width="3" height="3" fill="#4ade80"/>
    <rect x="13" y="9" width="3" height="3" fill="#4ade80"/>
    <rect x="16" y="6" width="3" height="3" fill="#4ade80"/>
  `,
  rocket: `
    <rect x="9" y="3" width="6" height="4" fill="#ef4444"/>
    <rect x="7" y="7" width="10" height="9" fill="#f8fafc"/>
    <rect x="10" y="9" width="4" height="4" fill="#38bdf8"/>
    <rect x="4" y="12" width="3" height="5" fill="#ef4444"/>
    <rect x="17" y="12" width="3" height="5" fill="#ef4444"/>
    <rect x="9" y="16" width="6" height="4" fill="#f97316"/>
    <rect x="10" y="18" width="4" height="3" fill="#facc15"/>
  `,
  retry: `
    <rect x="6" y="4" width="12" height="3" fill="#ffffff"/>
    <rect x="4" y="7" width="3" height="10" fill="#ffffff"/>
    <rect x="6" y="17" width="12" height="3" fill="#ffffff"/>
    <rect x="17" y="7" width="3" height="5" fill="#ffffff"/>
    <rect x="14" y="9" width="6" height="3" fill="#facc15"/>
  `,
  home: `
    <rect x="10" y="3" width="4" height="3" fill="#ef4444"/>
    <rect x="7" y="6" width="10" height="3" fill="#ef4444"/>
    <rect x="4" y="9" width="16" height="3" fill="#dc2626"/>
    <rect x="6" y="12" width="12" height="9" fill="#fef3c7"/>
    <rect x="10" y="15" width="4" height="6" fill="#92400e"/>
  `,
  plus: `
    <rect x="10" y="4" width="4" height="16" fill="#ffffff"/>
    <rect x="4" y="10" width="16" height="4" fill="#ffffff"/>
  `,
  search: `
    <rect x="5" y="4" width="9" height="3" fill="#38bdf8"/>
    <rect x="5" y="13" width="9" height="3" fill="#38bdf8"/>
    <rect x="4" y="6" width="3" height="8" fill="#38bdf8"/>
    <rect x="13" y="6" width="3" height="8" fill="#38bdf8"/>
    <rect x="14" y="14" width="3" height="3" fill="#cbd5e1"/>
    <rect x="17" y="17" width="3" height="3" fill="#cbd5e1"/>
  `,
  warning: `
    <rect x="10" y="3" width="4" height="4" fill="#facc15"/>
    <rect x="8" y="7" width="8" height="4" fill="#facc15"/>
    <rect x="6" y="11" width="12" height="4" fill="#facc15"/>
    <rect x="4" y="15" width="16" height="5" fill="#eab308"/>
    <rect x="11" y="8" width="2" height="6" fill="#0f172a"/>
    <rect x="11" y="16" width="2" height="2" fill="#0f172a"/>
  `,
  bolt: `
    <rect x="11" y="2" width="5" height="5" fill="#facc15"/>
    <rect x="8" y="7" width="8" height="4" fill="#facc15"/>
    <rect x="6" y="11" width="11" height="3" fill="#fef08a"/>
    <rect x="10" y="14" width="5" height="4" fill="#f97316"/>
    <rect x="8" y="18" width="4" height="4" fill="#f97316"/>
  `,
  paw: `
    <rect x="4" y="6" width="4" height="4" fill="#fb923c"/>
    <rect x="9" y="4" width="4" height="4" fill="#fb923c"/>
    <rect x="14" y="4" width="4" height="4" fill="#fb923c"/>
    <rect x="17" y="8" width="3" height="4" fill="#fb923c"/>
    <rect x="6" y="11" width="11" height="8" fill="#f97316"/>
    <rect x="8" y="13" width="7" height="4" fill="#fed7aa"/>
  `,
  bubble: `
    <rect x="5" y="4" width="14" height="16" fill="#38bdf8"/>
    <rect x="4" y="5" width="16" height="14" fill="#38bdf8" opacity="0.65"/>
    <rect x="8" y="7" width="8" height="10" fill="#facc15"/>
    <rect x="10" y="9" width="4" height="6" fill="#fef08a"/>
    <rect x="6" y="6" width="2" height="2" fill="#ffffff"/>
  `,
  back: `
    <rect x="4" y="10" width="16" height="4" fill="#ffffff"/>
    <rect x="7" y="7" width="4" height="3" fill="#ffffff"/>
    <rect x="10" y="4" width="3" height="3" fill="#ffffff"/>
    <rect x="7" y="14" width="4" height="3" fill="#ffffff"/>
    <rect x="10" y="17" width="3" height="3" fill="#ffffff"/>
  `,
  yarn: `
    <rect x="5" y="4" width="14" height="14" fill="#ec4899"/>
    <rect x="4" y="6" width="16" height="10" fill="#ec4899"/>
    <rect x="7" y="6" width="10" height="2" fill="#f9a8d4"/>
    <rect x="6" y="10" width="12" height="2" fill="#be185d"/>
    <rect x="8" y="14" width="8" height="2" fill="#f9a8d4"/>
    <rect x="17" y="16" width="4" height="3" fill="#f472b6"/>
  `,
  fishbone: `
    <rect x="3" y="10" width="18" height="4" fill="#f8fafc"/>
    <rect x="3" y="7" width="5" height="10" fill="#38bdf8"/>
    <rect x="5" y="9" width="2" height="2" fill="#0f172a"/>
    <rect x="10" y="6" width="2" height="12" fill="#bae6fd"/>
    <rect x="14" y="7" width="2" height="10" fill="#bae6fd"/>
    <rect x="19" y="7" width="3" height="10" fill="#38bdf8"/>
  `,
  catnip: `
    <rect x="11" y="15" width="3" height="6" fill="#15803d"/>
    <rect x="5" y="7" width="7" height="8" fill="#4ade80"/>
    <rect x="12" y="5" width="7" height="9" fill="#22c55e"/>
    <rect x="8" y="4" width="6" height="8" fill="#86efac"/>
  `,
  laser: `
    <rect x="3" y="10" width="9" height="5" fill="#94a3b8"/>
    <rect x="5" y="11" width="3" height="2" fill="#facc15"/>
    <rect x="12" y="11" width="8" height="3" fill="#ef4444"/>
    <rect x="18" y="9" width="4" height="7" fill="#fca5a5"/>
  `,
  water: `
    <rect x="10" y="3" width="4" height="4" fill="#38bdf8"/>
    <rect x="7" y="7" width="10" height="5" fill="#06b6d4"/>
    <rect x="5" y="12" width="14" height="6" fill="#0284c7"/>
    <rect x="8" y="18" width="8" height="3" fill="#0369a1"/>
    <rect x="8" y="10" width="3" height="4" fill="#bae6fd"/>
  `,
  box: `
    <rect x="4" y="6" width="16" height="14" fill="#d97706"/>
    <rect x="3" y="4" width="18" height="4" fill="#f59e0b"/>
    <rect x="10" y="4" width="4" height="16" fill="#fde68a"/>
    <rect x="4" y="8" width="16" height="2" fill="#92400e"/>
  `,
  vacuum: `
    <rect x="6" y="9" width="11" height="9" fill="#8b5cf6"/>
    <rect x="8" y="11" width="7" height="4" fill="#c4b5fd"/>
    <rect x="16" y="5" width="3" height="9" fill="#cbd5e1"/>
    <rect x="17" y="14" width="5" height="4" fill="#6d28d9"/>
    <rect x="4" y="15" width="4" height="4" fill="#1e293b"/>
  `,
  left: `
    <rect x="13" y="5" width="4" height="14" fill="#ffffff"/>
    <rect x="9" y="8" width="4" height="8" fill="#ffffff"/>
    <rect x="5" y="10" width="4" height="4" fill="#fef08a"/>
  `,
  right: `
    <rect x="7" y="5" width="4" height="14" fill="#ffffff"/>
    <rect x="11" y="8" width="4" height="8" fill="#ffffff"/>
    <rect x="15" y="10" width="4" height="4" fill="#fef08a"/>
  `,
  up: `
    <rect x="10" y="5" width="4" height="4" fill="#4ade80"/>
    <rect x="8" y="9" width="8" height="4" fill="#ffffff"/>
    <rect x="5" y="13" width="14" height="4" fill="#ffffff"/>
  `,
  down: `
    <rect x="5" y="7" width="14" height="4" fill="#ffffff"/>
    <rect x="8" y="11" width="8" height="4" fill="#ffffff"/>
    <rect x="10" y="15" width="4" height="4" fill="#f87171"/>
  `,
  jump: `
    <rect x="10" y="4" width="4" height="15" fill="#ffffff"/>
    <rect x="7" y="7" width="3" height="4" fill="#ffffff"/>
    <rect x="14" y="7" width="3" height="4" fill="#ffffff"/>
    <rect x="4" y="10" width="3" height="3" fill="#38bdf8"/>
    <rect x="17" y="10" width="3" height="3" fill="#38bdf8"/>
  `,
  star: `
    <rect x="10" y="3" width="4" height="18" fill="#facc15"/>
    <rect x="3" y="10" width="18" height="4" fill="#facc15"/>
    <rect x="6" y="6" width="12" height="12" fill="#fef08a"/>
  `,
  users: `
    <rect x="5" y="5" width="5" height="5" fill="#f8fafc"/>
    <rect x="3" y="11" width="9" height="8" fill="#38bdf8"/>
    <rect x="14" y="6" width="5" height="5" fill="#fef08a"/>
    <rect x="12" y="12" width="9" height="7" fill="#f97316"/>
  `,
  private: `
    <rect x="7" y="4" width="10" height="3" fill="#f8fafc"/>
    <rect x="7" y="7" width="3" height="3" fill="#f8fafc"/>
    <rect x="14" y="7" width="3" height="3" fill="#f8fafc"/>
    <rect x="5" y="10" width="14" height="10" fill="#a855f7"/>
    <rect x="10" y="13" width="4" height="4" fill="#fef08a"/>
  `,
  settings: `
    <rect x="10" y="2" width="4" height="4" fill="#cbd5e1"/>
    <rect x="10" y="18" width="4" height="4" fill="#cbd5e1"/>
    <rect x="2" y="10" width="4" height="4" fill="#cbd5e1"/>
    <rect x="18" y="10" width="4" height="4" fill="#cbd5e1"/>
    <rect x="5" y="5" width="4" height="4" fill="#94a3b8"/>
    <rect x="15" y="5" width="4" height="4" fill="#94a3b8"/>
    <rect x="5" y="15" width="4" height="4" fill="#94a3b8"/>
    <rect x="15" y="15" width="4" height="4" fill="#94a3b8"/>
    <rect x="6" y="6" width="12" height="12" fill="#e2e8f0"/>
    <rect x="9" y="9" width="6" height="6" fill="#0f172a"/>
  `,
  close: `
    <rect x="4" y="4" width="4" height="4" fill="#f87171"/>
    <rect x="8" y="8" width="4" height="4" fill="#ffffff"/>
    <rect x="12" y="12" width="4" height="4" fill="#ffffff"/>
    <rect x="16" y="16" width="4" height="4" fill="#f87171"/>
    <rect x="16" y="4" width="4" height="4" fill="#f87171"/>
    <rect x="12" y="8" width="4" height="4" fill="#ffffff"/>
    <rect x="8" y="12" width="4" height="4" fill="#ffffff"/>
    <rect x="4" y="16" width="4" height="4" fill="#f87171"/>
  `,
  ps_triangle: `
    <rect x="10" y="3" width="4" height="3" fill="#4ade80"/>
    <rect x="8" y="6" width="3" height="3" fill="#4ade80"/>
    <rect x="13" y="6" width="3" height="3" fill="#4ade80"/>
    <rect x="6" y="9" width="3" height="4" fill="#4ade80"/>
    <rect x="15" y="9" width="3" height="4" fill="#4ade80"/>
    <rect x="4" y="13" width="3" height="4" fill="#4ade80"/>
    <rect x="17" y="13" width="3" height="4" fill="#4ade80"/>
    <rect x="3" y="17" width="18" height="3" fill="#4ade80"/>
  `,
  ps_square: `
    <rect x="4" y="4" width="16" height="3" fill="#f472b6"/>
    <rect x="4" y="17" width="16" height="3" fill="#f472b6"/>
    <rect x="4" y="7" width="3" height="10" fill="#f472b6"/>
    <rect x="17" y="7" width="3" height="10" fill="#f472b6"/>
  `,
  ps_circle: `
    <rect x="7" y="3" width="10" height="3" fill="#fb923c"/>
    <rect x="7" y="18" width="10" height="3" fill="#fb923c"/>
    <rect x="3" y="7" width="3" height="10" fill="#fb923c"/>
    <rect x="18" y="7" width="3" height="10" fill="#fb923c"/>
    <rect x="5" y="5" width="3" height="3" fill="#fb923c"/>
    <rect x="16" y="5" width="3" height="3" fill="#fb923c"/>
    <rect x="5" y="16" width="3" height="3" fill="#fb923c"/>
    <rect x="16" y="16" width="3" height="3" fill="#fb923c"/>
  `,
  ps_cross: `
    <rect x="4" y="4" width="4" height="4" fill="#38bdf8"/>
    <rect x="8" y="8" width="4" height="4" fill="#38bdf8"/>
    <rect x="12" y="12" width="4" height="4" fill="#38bdf8"/>
    <rect x="16" y="16" width="4" height="4" fill="#38bdf8"/>
    <rect x="16" y="4" width="4" height="4" fill="#38bdf8"/>
    <rect x="12" y="8" width="4" height="4" fill="#38bdf8"/>
    <rect x="8" y="12" width="4" height="4" fill="#38bdf8"/>
    <rect x="4" y="16" width="4" height="4" fill="#38bdf8"/>
  `,
  reset: `
    <rect x="5" y="5" width="14" height="3" fill="#f87171"/>
    <rect x="9" y="3" width="6" height="2" fill="#f87171"/>
    <rect x="6" y="8" width="12" height="12" fill="#ef4444"/>
    <rect x="9" y="10" width="2" height="7" fill="#fef2f2"/>
    <rect x="13" y="10" width="2" height="7" fill="#fef2f2"/>
  `,
  save: `
    <rect x="4" y="3" width="14" height="18" fill="#4ade80"/>
    <rect x="18" y="6" width="2" height="15" fill="#16a34a"/>
    <rect x="7" y="4" width="8" height="6" fill="#f8fafc"/>
    <rect x="11" y="5" width="2" height="4" fill="#0f172a"/>
    <rect x="7" y="13" width="10" height="6" fill="#dcfce7"/>
  `,
  fullscreen: `
    <rect x="3" y="3" width="7" height="3" fill="#f8fafc"/>
    <rect x="3" y="3" width="3" height="7" fill="#f8fafc"/>
    <rect x="14" y="3" width="7" height="3" fill="#f8fafc"/>
    <rect x="18" y="3" width="3" height="7" fill="#f8fafc"/>
    <rect x="3" y="18" width="7" height="3" fill="#f8fafc"/>
    <rect x="3" y="14" width="3" height="7" fill="#f8fafc"/>
    <rect x="14" y="18" width="7" height="3" fill="#f8fafc"/>
    <rect x="18" y="14" width="3" height="7" fill="#f8fafc"/>
  `,
  fullscreen_exit: `
    <rect x="3" y="7" width="7" height="3" fill="#facc15"/>
    <rect x="7" y="3" width="3" height="7" fill="#facc15"/>
    <rect x="14" y="7" width="7" height="3" fill="#facc15"/>
    <rect x="14" y="3" width="3" height="7" fill="#facc15"/>
    <rect x="3" y="14" width="7" height="3" fill="#facc15"/>
    <rect x="7" y="14" width="3" height="7" fill="#facc15"/>
    <rect x="14" y="14" width="7" height="3" fill="#facc15"/>
    <rect x="14" y="14" width="3" height="7" fill="#facc15"/>
  `
};

export function voxelIcon(name: VoxelIconName, size = 18, className = ''): string {
  const inner = ICON_PATHS[name] || ICON_PATHS.star;
  return `<svg class="v-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${inner}</svg>`;
}

/**
 * Thumbnail wajah kucing bergaya voxel untuk masing-masing dari 6 karakter.
 */
const CAT_FACE_SVGS: Record<CatId, string> = {
  oyen: `
    <rect x="3" y="2" width="5" height="6" fill="#f97316"/>
    <rect x="4" y="4" width="3" height="3" fill="#f9a8d4"/>
    <rect x="16" y="2" width="5" height="6" fill="#f97316"/>
    <rect x="17" y="4" width="3" height="3" fill="#f9a8d4"/>
    <rect x="3" y="7" width="18" height="14" fill="#f97316"/>
    <rect x="11" y="7" width="2" height="4" fill="#c2410c"/>
    <rect x="8" y="7" width="2" height="3" fill="#c2410c"/>
    <rect x="14" y="7" width="2" height="3" fill="#c2410c"/>
    <rect x="3" y="13" width="2" height="3" fill="#fdba74"/>
    <rect x="19" y="13" width="2" height="3" fill="#fdba74"/>
    <rect x="6" y="15" width="12" height="6" fill="#fff7ed"/>
    <rect x="6" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="7" y="11" width="3" height="4" fill="#16a34a"/>
    <rect x="8" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="14" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="14" y="11" width="3" height="4" fill="#16a34a"/>
    <rect x="15" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="10" y="15" width="4" height="2" fill="#f472b6"/>
    <rect x="9" y="18" width="6" height="1" fill="#334155"/>
    <rect x="1" y="16" width="4" height="1" fill="#f8fafc"/>
    <rect x="19" y="16" width="4" height="1" fill="#f8fafc"/>
  `,
  tuxedo: `
    <rect x="3" y="2" width="5" height="6" fill="#1f2937"/>
    <rect x="4" y="4" width="3" height="3" fill="#f9a8d4"/>
    <rect x="16" y="2" width="5" height="6" fill="#1f2937"/>
    <rect x="17" y="4" width="3" height="3" fill="#f9a8d4"/>
    <rect x="3" y="7" width="18" height="14" fill="#1f2937"/>
    <rect x="5" y="15" width="14" height="6" fill="#ffffff"/>
    <rect x="10" y="13" width="4" height="3" fill="#ffffff"/>
    <rect x="6" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="7" y="11" width="3" height="4" fill="#facc15"/>
    <rect x="8" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="14" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="14" y="11" width="3" height="4" fill="#facc15"/>
    <rect x="15" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="10" y="15" width="4" height="2" fill="#f472b6"/>
    <rect x="9" y="18" width="6" height="1" fill="#334155"/>
    <rect x="9" y="20" width="6" height="2" fill="#e11d48"/>
  `,
  sphynx: `
    <rect x="2" y="1" width="6" height="8" fill="#f5c6aa"/>
    <rect x="3" y="3" width="4" height="5" fill="#f9a8d4"/>
    <rect x="16" y="1" width="6" height="8" fill="#f5c6aa"/>
    <rect x="17" y="3" width="4" height="5" fill="#f9a8d4"/>
    <rect x="4" y="7" width="16" height="14" fill="#f5c6aa"/>
    <rect x="8" y="8" width="8" height="1" fill="#e2a483"/>
    <rect x="9" y="10" width="6" height="1" fill="#e2a483"/>
    <rect x="7" y="15" width="10" height="6" fill="#fde8da"/>
    <rect x="6" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="7" y="11" width="3" height="4" fill="#0ea5e9"/>
    <rect x="8" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="14" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="14" y="11" width="3" height="4" fill="#0ea5e9"/>
    <rect x="15" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="10" y="15" width="4" height="2" fill="#f472b6"/>
    <rect x="9" y="18" width="6" height="1" fill="#7c2d12"/>
  `,
  persia: `
    <rect x="4" y="4" width="4" height="4" fill="#e2e8f0"/>
    <rect x="5" y="5" width="2" height="2" fill="#f9a8d4"/>
    <rect x="16" y="4" width="4" height="4" fill="#e2e8f0"/>
    <rect x="17" y="5" width="2" height="2" fill="#f9a8d4"/>
    <rect x="2" y="7" width="20" height="14" fill="#f8fafc"/>
    <rect x="1" y="11" width="2" height="7" fill="#e2e8f0"/>
    <rect x="21" y="11" width="2" height="7" fill="#e2e8f0"/>
    <rect x="5" y="15" width="14" height="6" fill="#ffffff"/>
    <rect x="6" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="7" y="11" width="3" height="4" fill="#3b82f6"/>
    <rect x="8" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="14" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="14" y="11" width="3" height="4" fill="#3b82f6"/>
    <rect x="15" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="10" y="15" width="4" height="2" fill="#f472b6"/>
    <rect x="9" y="18" width="6" height="1" fill="#64748b"/>
    <rect x="7" y="20" width="10" height="2" fill="#ec4899"/>
  `,
  calico: `
    <rect x="3" y="2" width="5" height="6" fill="#f97316"/>
    <rect x="4" y="4" width="3" height="3" fill="#f9a8d4"/>
    <rect x="16" y="2" width="5" height="6" fill="#1e293b"/>
    <rect x="17" y="4" width="3" height="3" fill="#f9a8d4"/>
    <rect x="3" y="7" width="18" height="14" fill="#fffbeb"/>
    <rect x="3" y="7" width="7" height="7" fill="#f97316"/>
    <rect x="14" y="7" width="7" height="6" fill="#1e293b"/>
    <rect x="6" y="15" width="12" height="6" fill="#ffffff"/>
    <rect x="6" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="7" y="11" width="3" height="4" fill="#d97706"/>
    <rect x="8" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="14" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="14" y="11" width="3" height="4" fill="#d97706"/>
    <rect x="15" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="10" y="15" width="4" height="2" fill="#f472b6"/>
    <rect x="9" y="18" width="6" height="1" fill="#334155"/>
  `,
  kampung: `
    <rect x="3" y="4" width="5" height="4" fill="#9ca3af"/>
    <rect x="4" y="5" width="3" height="2" fill="#f9a8d4"/>
    <rect x="16" y="2" width="5" height="6" fill="#9ca3af"/>
    <rect x="17" y="4" width="3" height="3" fill="#f9a8d4"/>
    <rect x="3" y="7" width="18" height="14" fill="#9ca3af"/>
    <rect x="11" y="7" width="2" height="4" fill="#4b5563"/>
    <rect x="8" y="7" width="2" height="3" fill="#4b5563"/>
    <rect x="14" y="7" width="2" height="3" fill="#4b5563"/>
    <rect x="6" y="15" width="12" height="6" fill="#f3f4f6"/>
    <rect x="6" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="7" y="11" width="3" height="4" fill="#84cc16"/>
    <rect x="8" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="14" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="14" y="11" width="3" height="4" fill="#84cc16"/>
    <rect x="15" y="12" width="1" height="3" fill="#0f172a"/>
    <rect x="10" y="15" width="4" height="2" fill="#f472b6"/>
    <rect x="9" y="18" width="6" height="1" fill="#334155"/>
    <rect x="1" y="16" width="4" height="1" fill="#f8fafc"/>
    <rect x="19" y="16" width="4" height="1" fill="#f8fafc"/>
  `,
  rocky: `
    <rect x="6" y="4" width="12" height="3" fill="#94a3b8"/>
    <rect x="4" y="7" width="16" height="4" fill="#64748b"/>
    <rect x="2" y="11" width="20" height="8" fill="#64748b"/>
    <rect x="4" y="19" width="16" height="3" fill="#475569"/>
    <rect x="5" y="7" width="6" height="2" fill="#cbd5e1"/>
    <rect x="15" y="15" width="4" height="3" fill="#475569"/>
    <rect x="4" y="9" width="16" height="2" fill="#ef4444"/>
    <rect x="6" y="12" width="4" height="4" fill="#ffffff"/>
    <rect x="7" y="13" width="2" height="2" fill="#0f172a"/>
    <rect x="14" y="12" width="4" height="4" fill="#ffffff"/>
    <rect x="15" y="13" width="2" height="2" fill="#0f172a"/>
    <rect x="10" y="17" width="4" height="1" fill="#0f172a"/>
  `,
  dora: `
    <rect x="4" y="3" width="16" height="16" fill="#0ea5e9"/>
    <rect x="3" y="5" width="18" height="12" fill="#0ea5e9"/>
    <rect x="5" y="8" width="14" height="11" fill="#ffffff"/>
    <rect x="7" y="5" width="4" height="5" fill="#ffffff"/>
    <rect x="13" y="5" width="4" height="5" fill="#ffffff"/>
    <rect x="9" y="7" width="2" height="2" fill="#0f172a"/>
    <rect x="13" y="7" width="2" height="2" fill="#0f172a"/>
    <rect x="10" y="10" width="4" height="3" fill="#ef4444"/>
    <rect x="11" y="13" width="2" height="3" fill="#0f172a"/>
    <rect x="8" y="16" width="8" height="1" fill="#0f172a"/>
    <rect x="4" y="12" width="4" height="1" fill="#334155"/>
    <rect x="4" y="14" width="4" height="1" fill="#334155"/>
    <rect x="16" y="12" width="4" height="1" fill="#334155"/>
    <rect x="16" y="14" width="4" height="1" fill="#334155"/>
    <rect x="5" y="19" width="14" height="2" fill="#ef4444"/>
    <rect x="10" y="20" width="4" height="3" fill="#facc15"/>
  `,
  gery: `
    <rect x="6" y="3" width="2" height="7" fill="#38bdf8"/>
    <rect x="16" y="3" width="2" height="7" fill="#38bdf8"/>
    <rect x="4" y="1" width="5" height="5" fill="#fef08a"/>
    <rect x="15" y="1" width="5" height="5" fill="#fef08a"/>
    <rect x="6" y="3" width="2" height="2" fill="#ef4444"/>
    <rect x="16" y="3" width="2" height="2" fill="#ef4444"/>
    <rect x="4" y="10" width="16" height="9" fill="#38bdf8"/>
    <rect x="7" y="9" width="10" height="8" fill="#f472b6"/>
    <rect x="9" y="11" width="6" height="4" fill="#a855f7"/>
    <rect x="3" y="19" width="18" height="3" fill="#fef08a"/>
    <rect x="10" y="15" width="4" height="1" fill="#0f172a"/>
  `,
  meowth: `
    <rect x="2" y="2" width="5" height="6" fill="#1e293b"/>
    <rect x="3" y="4" width="3" height="3" fill="#fef3c7"/>
    <rect x="17" y="2" width="5" height="6" fill="#1e293b"/>
    <rect x="18" y="4" width="3" height="3" fill="#fef3c7"/>
    <rect x="4" y="7" width="16" height="13" fill="#fef3c7"/>
    <rect x="10" y="5" width="4" height="6" fill="#facc15"/>
    <rect x="11" y="6" width="2" height="4" fill="#ca8a04"/>
    <rect x="6" y="12" width="4" height="4" fill="#ffffff"/>
    <rect x="7" y="12" width="2" height="4" fill="#0f172a"/>
    <rect x="14" y="12" width="4" height="4" fill="#ffffff"/>
    <rect x="15" y="12" width="2" height="4" fill="#0f172a"/>
    <rect x="1" y="13" width="4" height="1" fill="#1e293b"/>
    <rect x="1" y="16" width="4" height="1" fill="#1e293b"/>
    <rect x="19" y="13" width="4" height="1" fill="#1e293b"/>
    <rect x="19" y="16" width="4" height="1" fill="#1e293b"/>
    <rect x="9" y="17" width="6" height="1" fill="#78350f"/>
  `,
  garfield: `
    <rect x="3" y="2" width="5" height="5" fill="#f97316"/>
    <rect x="16" y="2" width="5" height="5" fill="#f97316"/>
    <rect x="2" y="7" width="20" height="14" fill="#f97316"/>
    <rect x="10" y="7" width="4" height="3" fill="#1e293b"/>
    <rect x="3" y="10" width="2" height="3" fill="#1e293b"/>
    <rect x="19" y="10" width="2" height="3" fill="#1e293b"/>
    <rect x="6" y="10" width="5" height="5" fill="#ffffff"/>
    <rect x="13" y="10" width="5" height="5" fill="#ffffff"/>
    <rect x="6" y="10" width="5" height="2" fill="#ea580c"/>
    <rect x="13" y="10" width="5" height="2" fill="#ea580c"/>
    <rect x="8" y="12" width="2" height="2" fill="#0f172a"/>
    <rect x="14" y="12" width="2" height="2" fill="#0f172a"/>
    <rect x="5" y="15" width="14" height="6" fill="#fef3c7"/>
    <rect x="10" y="14" width="4" height="2" fill="#f472b6"/>
    <rect x="7" y="18" width="10" height="1" fill="#78350f"/>
  `,
  turbo: `
    <rect x="3" y="2" width="5" height="5" fill="#ffffff"/>
    <rect x="4" y="3" width="3" height="3" fill="#ef4444"/>
    <rect x="16" y="2" width="5" height="5" fill="#ffffff"/>
    <rect x="17" y="3" width="3" height="3" fill="#ef4444"/>
    <rect x="3" y="7" width="18" height="13" fill="#ffffff"/>
    <rect x="6" y="10" width="4" height="4" fill="#0f172a"/>
    <rect x="7" y="11" width="1" height="1" fill="#ef4444"/>
    <rect x="14" y="10" width="4" height="4" fill="#0f172a"/>
    <rect x="15" y="11" width="1" height="1" fill="#ef4444"/>
    <rect x="10" y="14" width="4" height="2" fill="#ef4444"/>
    <rect x="8" y="17" width="8" height="1" fill="#0f172a"/>
    <rect x="5" y="19" width="14" height="2" fill="#ef4444"/>
    <rect x="10" y="20" width="4" height="3" fill="#facc15"/>
  `,
  tom: `
    <rect x="3" y="2" width="5" height="6" fill="#60a5fa"/>
    <rect x="4" y="4" width="3" height="3" fill="#f9a8d4"/>
    <rect x="16" y="2" width="5" height="6" fill="#60a5fa"/>
    <rect x="17" y="4" width="3" height="3" fill="#f9a8d4"/>
    <rect x="3" y="7" width="18" height="14" fill="#60a5fa"/>
    <rect x="5" y="14" width="14" height="7" fill="#ffffff"/>
    <rect x="6" y="10" width="4" height="4" fill="#facc15"/>
    <rect x="7" y="11" width="2" height="3" fill="#0f172a"/>
    <rect x="14" y="10" width="4" height="4" fill="#facc15"/>
    <rect x="15" y="11" width="2" height="3" fill="#0f172a"/>
    <rect x="10" y="15" width="4" height="2" fill="#ef4444"/>
    <rect x="8" y="18" width="8" height="1" fill="#334155"/>
    <rect x="18" y="17" width="5" height="4" fill="#92400e"/>
    <rect x="17" y="15" width="2" height="2" fill="#f472b6"/>
  `,
  kurama: `
    <rect x="2" y="1" width="5" height="7" fill="#ea580c"/>
    <rect x="2" y="1" width="5" height="2" fill="#431407"/>
    <rect x="17" y="1" width="5" height="7" fill="#ea580c"/>
    <rect x="17" y="1" width="5" height="2" fill="#431407"/>
    <rect x="3" y="7" width="18" height="14" fill="#ea580c"/>
    <rect x="2" y="13" width="3" height="4" fill="#fb923c"/>
    <rect x="19" y="13" width="3" height="4" fill="#fb923c"/>
    <rect x="5" y="10" width="5" height="3" fill="#dc2626"/>
    <rect x="14" y="10" width="5" height="3" fill="#dc2626"/>
    <rect x="7" y="10" width="1" height="3" fill="#0f172a"/>
    <rect x="16" y="10" width="1" height="3" fill="#0f172a"/>
    <rect x="5" y="14" width="3" height="1" fill="#431407"/>
    <rect x="16" y="14" width="3" height="1" fill="#431407"/>
    <rect x="7" y="15" width="10" height="6" fill="#fed7aa"/>
    <rect x="10" y="15" width="4" height="2" fill="#431407"/>
    <rect x="8" y="18" width="8" height="2" fill="#ffffff"/>
  `,
  ojiisan: `
    <rect x="3" y="1" width="4" height="7" fill="#b84339"/>
    <rect x="4" y="3" width="2" height="4" fill="#6b221d"/>
    <rect x="17" y="1" width="4" height="7" fill="#b84339"/>
    <rect x="18" y="3" width="2" height="4" fill="#6b221d"/>
    <rect x="3" y="7" width="18" height="14" fill="#b84339"/>
    <rect x="11" y="7" width="2" height="7" fill="#ffffff"/>
    <rect x="8" y="12" width="8" height="2" fill="#ffffff"/>
    <rect x="5" y="13" width="2" height="3" fill="#ffffff"/>
    <rect x="17" y="13" width="2" height="3" fill="#ffffff"/>
    <rect x="6" y="10" width="4" height="3" fill="#f59e0b"/>
    <rect x="14" y="10" width="4" height="3" fill="#f59e0b"/>
    <rect x="7" y="10" width="1" height="3" fill="#0f172a"/>
    <rect x="16" y="10" width="1" height="3" fill="#0f172a"/>
    <rect x="7" y="14" width="10" height="7" fill="#ffffff"/>
    <rect x="10" y="16" width="4" height="1" fill="#7c2d12"/>
  `,
  sadaharu: `
    <rect x="3" y="2" width="5" height="6" fill="#ffffff"/>
    <rect x="4" y="4" width="3" height="3" fill="#fbcfe8"/>
    <rect x="16" y="2" width="5" height="6" fill="#ffffff"/>
    <rect x="17" y="4" width="3" height="3" fill="#fbcfe8"/>
    <rect x="2" y="7" width="20" height="13" fill="#ffffff"/>
    <rect x="6" y="10" width="3" height="3" fill="#0f172a"/>
    <rect x="15" y="10" width="3" height="3" fill="#0f172a"/>
    <rect x="10" y="13" width="4" height="3" fill="#0f172a"/>
    <rect x="8" y="16" width="8" height="2" fill="#f472b6"/>
    <rect x="4" y="19" width="16" height="3" fill="#ef4444"/>
  `,
  gumbal: `
    <rect x="3" y="2" width="5" height="5" fill="#38bdf8"/>
    <rect x="16" y="2" width="5" height="5" fill="#38bdf8"/>
    <rect x="2" y="7" width="20" height="13" fill="#38bdf8"/>
    <rect x="5" y="9" width="5" height="5" fill="#ffffff"/>
    <rect x="14" y="9" width="5" height="5" fill="#ffffff"/>
    <rect x="7" y="11" width="2" height="3" fill="#0f172a"/>
    <rect x="15" y="11" width="2" height="3" fill="#0f172a"/>
    <rect x="10" y="14" width="4" height="2" fill="#f472b6"/>
    <rect x="1" y="14" width="3" height="1" fill="#0f172a"/>
    <rect x="20" y="14" width="3" height="1" fill="#0f172a"/>
    <rect x="5" y="19" width="14" height="3" fill="#d6b88d"/>
    <rect x="5" y="19" width="14" height="1" fill="#78350f"/>
  `,
  kitty: `
    <rect x="3" y="2" width="5" height="5" fill="#ffffff"/>
    <rect x="16" y="2" width="5" height="5" fill="#ffffff"/>
    <rect x="15" y="3" width="6" height="4" fill="#ef4444"/>
    <rect x="17" y="4" width="2" height="2" fill="#fca5a5"/>
    <rect x="2" y="7" width="20" height="13" fill="#ffffff"/>
    <rect x="6" y="11" width="2" height="3" fill="#0f172a"/>
    <rect x="16" y="11" width="2" height="3" fill="#0f172a"/>
    <rect x="10" y="14" width="4" height="2" fill="#facc15"/>
    <rect x="1" y="12" width="3" height="1" fill="#0f172a"/>
    <rect x="1" y="15" width="3" height="1" fill="#0f172a"/>
    <rect x="20" y="12" width="3" height="1" fill="#0f172a"/>
    <rect x="20" y="15" width="3" height="1" fill="#0f172a"/>
    <rect x="6" y="19" width="12" height="3" fill="#ef4444"/>
  `
};

export function catFaceSvg(catId: CatId, size = 40): string {
  const inner = CAT_FACE_SVGS[catId] || CAT_FACE_SVGS.oyen;
  return `<svg class="cat-face-thumb" width="${size}" height="${size}" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${inner}</svg>`;
}
