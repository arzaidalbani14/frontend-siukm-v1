// Tipe entitas dan kontrak request/respons berdasarkan docs/fe.md.

export type StatusKeanggotaan = 'AKTIF' | 'NONAKTIF'
export type StatusAkun = 'AKTIF' | 'NONAKTIF'
export type NamaPeran = 'Admin/Pengurus' | 'Bendahara' | 'Anggota'
export type StatusKegiatan = 'TERJADWAL' | 'BERLANGSUNG' | 'SELESAI' | 'DIBATALKAN'
export type StatusPengumuman = 'DRAF' | 'TERBIT'
export type StatusKehadiran = 'HADIR' | 'IZIN' | 'SAKIT' | 'ALPA'
export type MetodePresensi = 'MANDIRI' | 'MANUAL_ADMIN'
export type FormatEkspor = 'pdf' | 'xlsx'

export interface PenggunaRingkas {
  id_pengguna: string
  nama: string
}

// --- 2. Anggota ---

export interface AnggotaItem {
  id_anggota: string
  id_pengguna: string
  nomor_anggota: string | null
  nama: string
  email: string
  no_kontak: string | null
  status_keanggotaan: StatusKeanggotaan
  status_akun: StatusAkun
  tanggal_bergabung: string | null
}

export interface AnggotaDetail extends AnggotaItem {
  alamat: string | null
  tanggal_daftar: string
}

export interface AnggotaListQuery {
  q?: string
  status?: StatusKeanggotaan
  page?: number
  limit?: number
}

export interface TambahAnggotaBody {
  nama: string
  email: string
  kata_sandi: string
  no_kontak?: string
  nomor_anggota?: string
  alamat?: string
  tanggal_bergabung?: string
  status_keanggotaan?: StatusKeanggotaan
}

export interface UbahAnggotaBody {
  nama?: string
  email?: string
  no_kontak?: string | null
  alamat?: string | null
  nomor_anggota?: string | null
  tanggal_bergabung?: string | null
  status_keanggotaan?: StatusKeanggotaan
  status_akun?: StatusAkun
}

// --- 3. Pengguna dan Peran ---

export interface PenggunaItem {
  id_pengguna: string
  nama: string
  email: string
  peran: NamaPeran | string
  status_akun: StatusAkun
}

export interface PenggunaListQuery {
  q?: string
  peran?: NamaPeran | string
  page?: number
  limit?: number
}

export interface PeranOpsi {
  id_peran: string
  nama_peran: NamaPeran | string
}

export interface PenggunaPeranDetail {
  id_pengguna: string
  nama: string
  peran: PeranOpsi
  hak_akses: string[]
  peran_tersedia: PeranOpsi[]
}

export interface UbahPeranBody {
  id_peran: string
}

// --- 4. Kegiatan ---

export interface KegiatanItem {
  id_kegiatan: string
  nama_kegiatan: string
  tanggal_mulai: string
  tanggal_selesai: string
  lokasi: string | null
  status_kegiatan: StatusKegiatan
  sesi_presensi_dibuka: boolean
  dibuat_oleh?: PenggunaRingkas
  sudah_presensi?: boolean
}

export interface PresensiSayaInfo {
  tercatat: boolean
  status_kehadiran?: StatusKehadiran
  metode_presensi?: MetodePresensi
  waktu_presensi?: string
}

export interface KegiatanDetail extends KegiatanItem {
  deskripsi: string | null
  presensi_saya?: PresensiSayaInfo
}

export interface KegiatanListQuery {
  status?: StatusKegiatan
  dari?: string
  sampai?: string
  q?: string
  urut?: 'terbaru' | 'terlama'
  page?: number
  limit?: number
}

export interface BuatKegiatanBody {
  nama_kegiatan: string
  deskripsi?: string
  tanggal_mulai: string
  tanggal_selesai: string
  lokasi?: string
  status_kegiatan?: StatusKegiatan
}

export interface UbahKegiatanBody {
  nama_kegiatan?: string
  deskripsi?: string | null
  tanggal_mulai?: string
  tanggal_selesai?: string
  lokasi?: string | null
  status_kegiatan?: StatusKegiatan
}

// --- 5. Pengumuman ---

export interface PengumumanItem {
  id_pengumuman: string
  judul: string
  isi: string
  id_kegiatan: string | null
  penulis?: PenggunaRingkas
  tanggal_terbit: string | null
  status?: StatusPengumuman
}

export type PengumumanDetail = PengumumanItem

export interface PengumumanListQuery {
  status?: StatusPengumuman
  id_kegiatan?: string
  page?: number
  limit?: number
}

export interface BuatPengumumanBody {
  judul: string
  isi: string
  id_kegiatan?: string
}

export interface UbahPengumumanBody {
  judul?: string
  isi?: string
  id_kegiatan?: string | null
}

// --- 6. Presensi dan Rekap ---

export interface CatatPresensiBody {
  id_anggota: string
  status_kehadiran?: StatusKehadiran
  waktu_presensi?: string
}

export interface KoreksiPresensiBody {
  id_anggota: string
  status_kehadiran: StatusKehadiran
}

export interface PresensiRekaman {
  id_presensi: string
  id_kegiatan: string
  id_anggota?: string
  status_kehadiran: StatusKehadiran
  metode_presensi: MetodePresensi
  waktu_presensi: string
  dicatat_oleh?: PenggunaRingkas | null
}

export interface RekapKegiatanAnggotaItem {
  id_anggota: string
  nomor_anggota: string | null
  nama: string
  presensi: {
    id_presensi: string
    status_kehadiran: StatusKehadiran
    metode_presensi: MetodePresensi
    waktu_presensi: string
    dicatat_oleh: PenggunaRingkas | null
  } | null
}

export interface RekapKegiatanRespons {
  kegiatan: {
    id_kegiatan: string
    nama_kegiatan: string
    tanggal_mulai: string
  }
  ringkasan: {
    jumlah_hadir: number
    jumlah_izin: number
    jumlah_sakit: number
    jumlah_alpa: number
    total_anggota_aktif: number
    persentase_kehadiran: number
  }
  daftar: RekapKegiatanAnggotaItem[]
}

export interface RekapPeriodeItem {
  id_kegiatan: string
  nama_kegiatan: string
  tanggal_mulai: string
  jumlah_hadir: number
  jumlah_izin: number
  jumlah_sakit: number
  jumlah_alpa: number
  persentase_kehadiran: number
}

export interface RekapPeriodeRespons {
  periode: {
    awal: string
    akhir: string
  }
  ringkasan: {
    jumlah_kegiatan: number
    rata_rata_persentase_kehadiran: number | null
  }
  kegiatan: RekapPeriodeItem[]
}

export interface EksporPresensiQuery {
  format: FormatEkspor
  awal: string
  akhir: string
  id_kegiatan?: string
}

// --- 8. Dashboard ---

export interface DashboardAdmin {
  peran: 'Admin/Pengurus'
  ringkasan: {
    total_anggota_aktif: number
    kegiatan_bulan_ini: number
    kegiatan_berlangsung: number
    rata_rata_kehadiran: number
  }
  kegiatan_mendatang: {
    id_kegiatan: string
    nama_kegiatan: string
    tanggal_mulai: string
    lokasi: string | null
    status_kegiatan: StatusKegiatan
  }[]
  pengumuman_terbaru: {
    id_pengumuman: string
    judul: string
    tanggal_terbit: string
  }[]
  tren_kehadiran: {
    id_kegiatan: string
    nama_kegiatan: string
    tanggal_mulai: string
    persentase_kehadiran: number
  }[]
}

export interface DashboardBendahara {
  peran: 'Bendahara'
  ringkasan: {
    pemasukan_bulan_ini: string
    jumlah_transaksi_bulan_ini: number
    jumlah_tagihan_belum_lunas: number
    total_sisa_tagihan: string
    jumlah_menunggak: number
    total_menunggak: string
  }
  arus_kas_bulanan: {
    tahun: number
    bulan: number
    nama_bulan: string
    total_pemasukan: string
  }[]
  tunggakan_teratas: {
    id_anggota: string
    nama: string
    jumlah_tagihan_menunggak: number
    total_sisa: string
  }[]
}

export interface DashboardAnggota {
  peran: 'Anggota'
  ringkasan: {
    persentase_kehadiran_saya: number
    jumlah_hadir: number
    jumlah_kegiatan_selesai: number
    sisa_iuran: string
    jumlah_tagihan_belum_lunas: number
    ada_tunggakan: boolean
  }
  kegiatan_mendatang: {
    id_kegiatan: string
    nama_kegiatan: string
    tanggal_mulai: string
    lokasi: string | null
    status_kegiatan: StatusKegiatan
    sesi_presensi_dibuka: boolean
    sudah_presensi: boolean
  }[]
  pengumuman_terbaru: {
    id_pengumuman: string
    judul: string
    tanggal_terbit: string
  }[]
}

export type DashboardRespons = DashboardAdmin | DashboardBendahara | DashboardAnggota

export interface PesanRespons {
  pesan: string
}
