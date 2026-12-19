import { ItemConfig, ItemId } from '../types';
import { VoxelIconName } from '../ui/VoxelIcons';

export interface VoxelItemConfig extends ItemConfig {
  iconName: VoxelIconName;
}

export const ITEMS: VoxelItemConfig[] = [
  {
    id: 'bola_benang',
    name: 'Bola Benang',
    shortDesc: 'Dilempar ke depan, melilit & memperlambat lawan.',
    icon: 'yarn',
    iconName: 'yarn',
    color: '#ec4899'
  },
  {
    id: 'tulang_ikan',
    name: 'Tulang Ikan Licin',
    shortDesc: 'Jatuhkan di belakang agar pengejar terpeleset.',
    icon: 'fishbone',
    iconName: 'fishbone',
    color: '#38bdf8'
  },
  {
    id: 'catnip_turbo',
    name: 'Catnip Turbo',
    shortDesc: 'Kecepatan penuh & kebal serangan 3 detik!',
    icon: 'catnip',
    iconName: 'catnip',
    color: '#22c55e'
  },
  {
    id: 'laser_pointer',
    name: 'Laser Pointer Merah',
    shortDesc: 'Bikin kucing di depan oleng terdistraksi.',
    icon: 'laser',
    iconName: 'laser',
    color: '#ef4444'
  },
  {
    id: 'semprotan_air',
    name: 'Semprotan Air',
    shortDesc: 'Gelombang air memperlambat lawan di sekitar.',
    icon: 'water',
    iconName: 'water',
    color: '#06b6d4'
  },
  {
    id: 'kardus_pelindung',
    name: 'Kardus Pelindung',
    shortDesc: 'Menahan 1 serangan item atau cakaran lawan.',
    icon: 'box',
    iconName: 'box',
    color: '#d97706'
  },
  {
    id: 'vacuum_cleaner',
    name: 'Vacuum Cleaner',
    shortDesc: 'Mengejar & menyedot sebentar pembalap posisi #1!',
    icon: 'vacuum',
    iconName: 'vacuum',
    color: '#8b5cf6'
  }
];

export const ITEM_MAP: Record<ItemId, VoxelItemConfig> = ITEMS.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {} as Record<ItemId, VoxelItemConfig>);

export function pickRandomItem(rank: number, totalRacers: number): ItemId {
  // Vacuum Cleaner khusus posisi belakang (rank >= 4 atau posisi terakhir pada balapan kecil)
  const isBackPosition =
    (totalRacers >= 4 && rank >= Math.max(3, totalRacers - 1)) ||
    (totalRacers < 4 && rank === totalRacers);

  const weights: Array<{ id: ItemId; w: number }> = [
    { id: 'bola_benang', w: rank === 1 ? 14 : 22 },
    { id: 'tulang_ikan', w: rank <= 2 ? 26 : 12 },
    { id: 'catnip_turbo', w: rank >= 3 ? 24 : 12 },
    { id: 'laser_pointer', w: rank === 1 ? 6 : 18 },
    { id: 'semprotan_air', w: 16 },
    { id: 'kardus_pelindung', w: rank <= 2 ? 24 : 14 },
    { id: 'vacuum_cleaner', w: isBackPosition ? 24 : 0 }
  ];

  const total = weights.reduce((sum, item) => sum + item.w, 0);
  let r = Math.random() * total;
  for (const entry of weights) {
    r -= entry.w;
    if (r <= 0) return entry.id;
  }
  return 'bola_benang';
}
