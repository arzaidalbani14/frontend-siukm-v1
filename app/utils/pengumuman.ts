// URL halaman pengumuman memakai JUDUL PENGUMUMAN, bukan UUID.

export function urlPengumuman(judul: string, sub?: 'ubah'): string {
  const dasar = `/pengumuman/${encodeURIComponent(judul.trim())}`
  return sub ? `${dasar}/${sub}` : dasar
}
