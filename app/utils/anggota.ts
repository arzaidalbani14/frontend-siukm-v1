// URL halaman anggota memakai NAMA, bukan id, agar id tidak tampil di bilah alamat.
// Back-end hanya mengenal id, jadi nama diterjemahkan ke id di composable useAnggotaDariNama.

export function urlAnggota(nama: string, sub?: 'ubah'): string {
  const dasar = `/anggota/${encodeURIComponent(nama.trim())}`
  return sub ? `${dasar}/${sub}` : dasar
}

/** Pembandingan nama tanpa peka huruf besar/kecil dan spasi tepi. */
export function samaNama(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}
