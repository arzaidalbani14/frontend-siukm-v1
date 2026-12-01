// Menu sidebar. Disaring dari kode hak akses yang sama dengan guard halaman.
// Tidak ada menu verifikasi pendaftaran dan panel notifikasi (CLAUDE.md bagian 3.2, docs/fe.md bagian 10).

export interface ItemMenu {
  label: string
  to: string
  ikon: string
  /** Salah satu kode cukup; kosong = semua pengguna login. */
  izin?: string[]
}

export interface GrupMenu {
  /** `null` = item berdiri sendiri (tanpa judul/lipatan). */
  judul: string | null
  item: ItemMenu[]
}

export const GRUP_MENU: GrupMenu[] = [
  {
    judul: null,
    item: [{ label: 'Dashboard', to: '/', ikon: 'i-lucide-layout-dashboard', izin: ['DASHBOARD'] }]
  },
  {
    judul: 'Keanggotaan',
    item: [
      { label: 'Daftar Anggota', to: '/anggota', ikon: 'i-lucide-users', izin: ['ANGGOTA_KELOLA', 'ANGGOTA_LIHAT'] },
      { label: 'Peran & Hak Akses', to: '/pengaturan/peran', ikon: 'i-lucide-shield-check', izin: ['ROLE_KELOLA'] }
    ]
  },
  {
    judul: 'Kegiatan',
    item: [
      { label: 'Daftar Kegiatan', to: '/kegiatan', ikon: 'i-lucide-calendar-days', izin: ['KEGIATAN_LIHAT', 'KEGIATAN_KELOLA'] },
      { label: 'Rekap Kehadiran', to: '/presensi/rekap', ikon: 'i-lucide-clipboard-check', izin: ['PRESENSI_KELOLA', 'LAPORAN_PRESENSI'] }
    ]
  },
  {
    judul: null,
    item: [{ label: 'Pengumuman', to: '/pengumuman', ikon: 'i-lucide-megaphone', izin: ['PENGUMUMAN_LIHAT', 'PENGUMUMAN_KELOLA'] }]
  },
  {
    judul: 'Keuangan',
    item: [
      { label: 'Kategori Iuran', to: '/iuran/kategori', ikon: 'i-lucide-tags', izin: ['IURAN_KELOLA'] },
      { label: 'Periode Iuran', to: '/iuran/periode', ikon: 'i-lucide-calendar-range', izin: ['IURAN_KELOLA'] },
      { label: 'Tagihan', to: '/iuran/tagihan', ikon: 'i-lucide-receipt', izin: ['IURAN_KELOLA'] },
      { label: 'Transaksi', to: '/iuran/transaksi', ikon: 'i-lucide-wallet', izin: ['IURAN_KELOLA'] },
      { label: 'Iuran Saya', to: '/iuran/saya', ikon: 'i-lucide-hand-coins', izin: ['IURAN_PRIBADI'] },
      { label: 'Arus Kas', to: '/laporan/arus-kas', ikon: 'i-lucide-chart-column', izin: ['LAPORAN_KEUANGAN'] }
    ]
  },
  {
    judul: null,
    item: [{ label: 'Profil Saya', to: '/profil', ikon: 'i-lucide-user', izin: ['ANGGOTA_PROFIL'] }]
  }
]

/** Grup menu yang boleh dilihat; grup tanpa item tersisa dibuang. */
export function menuUntuk(hakAkses: readonly string[]): GrupMenu[] {
  return GRUP_MENU
    .map(g => ({ ...g, item: g.item.filter(m => punyaAkses(hakAkses, m.izin)) }))
    .filter(g => g.item.length > 0)
}

/** Judul topbar dari path (cocok persis, lalu awalan terpanjang). */
export function judulHalaman(path: string): string {
  const cocok = GRUP_MENU.flatMap(g => g.item)
    .filter(m => path === m.to || (m.to !== '/' && path.startsWith(`${m.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0]
  return cocok?.label ?? ''
}

/** Inisial untuk avatar, maks. 2 huruf. */
export function inisial(nama?: string | null): string {
  const kata = (nama ?? '').trim().split(/\s+/).filter(Boolean)
  if (kata.length === 0) return '?'
  const awal = kata[0]!.charAt(0)
  const akhir = kata.length > 1 ? kata[kata.length - 1]!.charAt(0) : ''
  return (awal + akhir).toUpperCase()
}
