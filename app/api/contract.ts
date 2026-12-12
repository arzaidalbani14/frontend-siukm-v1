// Kontrak API yang sudah diverifikasi terhadap docs/fe.md.
// Tipe entitas per modul ditempatkan di shared/types/entitas.ts.

export const SKEMA_AUTH = 'Bearer'

// docs/fe.md bagian 0: header sliding expiration bernama `X-Token-Baru`.
export const HEADER_TOKEN_BARU = 'x-token-baru'

export interface LoginRequest {
  email: string
  kata_sandi: string
}

export interface RegistrasiRequest {
  nama: string
  email: string
  kata_sandi: string
  no_kontak?: string
}

export interface PenggunaRespons {
  id_pengguna?: string | number
  email: string
  nama?: string | null
  no_kontak?: string | null
  peran?: string | null
  id_anggota?: string | null
  status_keanggotaan?: 'AKTIF' | 'NONAKTIF' | null
  hak_akses?: string[]
}

/** Respons POST /auth/login (docs/fe.md bagian 1). */
export interface LoginRespons {
  token: string
  tipe?: string
  berlaku?: string
  pengguna: PenggunaRespons
  /** Dukungan kompatibilitas bila hak_akses diletakkan di level atas. */
  hak_akses?: string[]
}

/**
 * Respons GET /auth/me (docs/fe.md bagian 1): objek pengguna langsung di `data`
 * beserta `hak_akses[]`. Juga mendukung bentuk lama `{ pengguna, hak_akses }`.
 */
export type MeRespons = PenggunaRespons | {
  pengguna: PenggunaRespons
  hak_akses?: string[]
}

export interface PaginasiMeta {
  page: number
  limit: number
  total: number
  total_halaman?: number
}

/** Bentuk sesi yang dipakai aplikasi, dinormalkan dari respons login atau /auth/me. */
export interface Sesi {
  token: string | null
  pengguna: {
    id_pengguna: string | null
    email: string
    nama: string | null
    peran: string | null
    status_keanggotaan: 'AKTIF' | 'NONAKTIF' | null
  }
  hakAkses: string[]
}

/**
 * Menormalkan respons POST /auth/login maupun GET /auth/me ke bentuk internal Sesi.
 */
export function normalisasiSesi(data: LoginRespons | MeRespons): Sesi {
  const token = 'token' in data && typeof data.token === 'string' ? data.token : null
  const sumberPengguna: PenggunaRespons = 'pengguna' in data && data.pengguna
    ? data.pengguna
    : (data as PenggunaRespons)

  const hakDariPengguna = Array.isArray(sumberPengguna.hak_akses) ? sumberPengguna.hak_akses : null
  const hakDariAtas = 'hak_akses' in data && Array.isArray(data.hak_akses) ? data.hak_akses : null
  const hakAkses = hakDariPengguna ?? hakDariAtas ?? []

  const idMentah = sumberPengguna.id_pengguna
  const idPengguna = idMentah !== undefined && idMentah !== null ? String(idMentah) : null
  const statusKeanggotaan = sumberPengguna.status_keanggotaan === 'AKTIF' || sumberPengguna.status_keanggotaan === 'NONAKTIF'
    ? sumberPengguna.status_keanggotaan
    : null

  return {
    token,
    pengguna: {
      id_pengguna: idPengguna,
      email: sumberPengguna.email,
      nama: sumberPengguna.nama ?? null,
      peran: sumberPengguna.peran ?? null,
      status_keanggotaan: statusKeanggotaan
    },
    hakAkses: [...hakAkses]
  }
}

// ASUMSI: endpoint publik (tanpa token) `GET /publik/ringkasan` untuk halaman landing. BELUM ADA di
// docs/fe.md (hanya /health, /auth/register, /auth/login yang publik; /dashboard butuh login).
// Bentuk `data`: { total_anggota_aktif, kegiatan_bulan_ini, kegiatan_berlangsung, rata_rata_kehadiran? },
// selaras dengan `ringkasan` dashboard Admin (tanpa data pribadi/keuangan). Bila endpoint belum tersedia,
// halaman tetap memanggil endpoint secara senyap dan menampilkan "-" tanpa data dummy maupun galat.
export const ENDPOINT_RINGKASAN_PUBLIK = '/publik/ringkasan'
