// URL halaman memakai NAMA/JUDUL, bukan id, agar UUID tidak pernah tampil di bilah alamat browser.
// Back-end tetap memakai UUID, sehingga nama/judul diterjemahkan ke UUID secara internal di memori.

export function urlAnggota(nama: string, sub?: 'ubah'): string {
  const dasar = `/anggota/${encodeURIComponent(nama.trim())}`
  return sub ? `${dasar}/${sub}` : dasar
}

/** Pembandingan nama/judul tanpa peka huruf besar/kecil dan spasi tepi. */
export function samaNama(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

/** Mengecek apakah segmen URL tidak sengaja masih berupa UUID 36 karakter. */
export function apakahUuid(nilai: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(nilai.trim())
}
