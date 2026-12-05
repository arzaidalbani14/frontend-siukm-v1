// URL halaman kegiatan memakai NAMA KEGIATAN, bukan UUID.

export function urlKegiatan(namaKegiatan: string, sub?: 'ubah' | 'presensi'): string {
  const dasar = `/kegiatan/${encodeURIComponent(namaKegiatan.trim())}`
  return sub ? `${dasar}/${sub}` : dasar
}
