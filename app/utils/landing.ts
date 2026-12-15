// Teks, struktur konten, dan utilitas murni halaman landing publik.
// Nama UKM TIDAK ditulis di sini (TBD-7): selalu diambil dari runtimeConfig `public.appName`.

import { formatPersen } from './format'

export interface NavigasiLanding {
  id: string
  label: string
  href: string
}

export interface FiturLanding {
  ikon: string
  modul: string
  judul: string
  deskripsi: string
  aksen: 'samudra' | 'langit' | 'emas'
}

export interface PeranLanding {
  kunci: 'anggota' | 'pengurus' | 'bendahara'
  label: string
  ikon: string
  lencana: string
  ringkasan: string
  kemampuan: {
    ikon: string
    judul: string
    keterangan: string
  }[]
}

export interface LangkahAlurLanding {
  nomor: string
  ikon: string
  judul: string
  deskripsi: string
}

export const NAVIGASI_LANDING: NavigasiLanding[] = [
  { id: 'fitur', label: 'Fitur', href: '#fitur' },
  { id: 'peran', label: 'Peran Pengguna', href: '#peran' },
  { id: 'alur', label: 'Alur Bergabung', href: '#alur' }
]

export const TEKS_LANDING = {
  label: 'Sistem informasi komunitas UKM',
  judulSebelum: 'Kelola aktivitas komunitas',
  judulSorot: 'lebih tertib dan transparan',
  deskripsi:
    'Pengelolaan data keanggotaan, jadwal kegiatan, presensi kehadiran, serta pencatatan kas iuran dalam satu sistem terpusat.',
  tombolMasuk: 'Masuk',
  tombolDaftar: 'Daftar Jadi Anggota',
  judulPeran: 'Akses Sesuai Peran Pengguna',
  deskripsiPeran: 'Setiap akun mendapatkan tampilan dan hak akses sesuai tanggung jawabnya di dalam organisasi.',
  judulAlur: 'Alur Mulai Beraktivitas',
  deskripsiAlur: 'Empat langkah dari pendaftaran akun hingga mengikuti kegiatan dan memantau iuran.',
  ajakanAkhir: 'Siap bergabung bersama komunitas?',
  deskripsiAjakanAkhir: 'Buat akun anggota untuk mulai mengikuti jadwal kegiatan, mencatat kehadiran, dan memantau riwayat iuran.'
} as const

export const FITUR_LANDING: FiturLanding[] = [
  {
    ikon: 'i-lucide-users',
    modul: 'Keanggotaan',
    judul: 'Data Induk Anggota & Peran',
    deskripsi: 'Basis data anggota tersimpan terpusat lengkap dengan status keanggotaan serta pembagian hak akses pengurus dan anggota.',
    aksen: 'samudra'
  },
  {
    ikon: 'i-lucide-calendar-range',
    modul: 'Kegiatan',
    judul: 'Jadwal Kegiatan & Pengumuman',
    deskripsi: 'Publikasi agenda komunitas beserta waktu pelaksanaan, lokasi kegiatan, dan pengumuman resmi organisasi.',
    aksen: 'langit'
  },
  {
    ikon: 'i-lucide-clipboard-check',
    modul: 'Presensi',
    judul: 'Presensi & Rekap Kehadiran',
    deskripsi: 'Pencatatan kehadiran mandiri saat sesi presensi dibuka serta rekapitulasi partisipasi lintas kegiatan maupun periode.',
    aksen: 'emas'
  },
  {
    ikon: 'i-lucide-wallet',
    modul: 'Iuran',
    judul: 'Kategori, Periode & Tagihan',
    deskripsi: 'Pengaturan kategori dan periode iuran untuk menerbitkan tagihan anggota aktif beserta pemantauan status pelunasannya.',
    aksen: 'samudra'
  },
  {
    ikon: 'i-lucide-file-check-2',
    modul: 'Transaksi',
    judul: 'Pencatatan Pembayaran & Bukti',
    deskripsi: 'Setiap pembayaran iuran dicatat bersama lampiran bukti transaksi sehingga riwayat tagihan pribadi anggota jelas.',
    aksen: 'emas'
  },
  {
    ikon: 'i-lucide-chart-column',
    modul: 'Pelaporan',
    judul: 'Dashboard & Ekspor Laporan',
    deskripsi: 'Ringkasan tren kehadiran dan laporan arus kas bulanan maupun tahunan yang dapat diunduh dalam format PDF atau Excel.',
    aksen: 'langit'
  }
]

export const PERAN_LANDING: PeranLanding[] = [
  {
    kunci: 'anggota',
    label: 'Anggota',
    ikon: 'i-lucide-user-check',
    lencana: 'Partisipasi & Data Pribadi',
    ringkasan: 'Mengikuti agenda komunitas, mencatat kehadiran saat sesi kegiatan dibuka, serta memantau rincian tagihan dan pembayaran iuran milik sendiri.',
    kemampuan: [
      {
        ikon: 'i-lucide-check-circle-2',
        judul: 'Presensi Kehadiran Mandiri',
        keterangan: 'Melakukan check-in kehadiran ketika sesi presensi kegiatan sedang berlangsung.'
      },
      {
        ikon: 'i-lucide-megaphone',
        judul: 'Jadwal & Pengumuman',
        keterangan: 'Melihat daftar kegiatan mendatang beserta informasi terbaru dari pengurus.'
      },
      {
        ikon: 'i-lucide-receipt',
        judul: 'Riwayat Iuran Pribadi',
        keterangan: 'Memeriksa rincian tagihan, sisa pembayaran, dan catatan transaksi pribadi.'
      }
    ]
  },
  {
    kunci: 'pengurus',
    label: 'Admin / Pengurus',
    ikon: 'i-lucide-shield',
    lencana: 'Tata Kelola Organisasi & Kegiatan',
    ringkasan: 'Mengelola data induk anggota, mengatur peran pengguna, menyusun jadwal kegiatan dan pengumuman, serta merekap tingkat kehadiran.',
    kemampuan: [
      {
        ikon: 'i-lucide-users-round',
        judul: 'Kelola Anggota & Peran',
        keterangan: 'Memperbarui data keanggotaan serta menetapkan hak akses akun pengguna.'
      },
      {
        ikon: 'i-lucide-calendar-plus',
        judul: 'Kelola Kegiatan & Pengumuman',
        keterangan: 'Menjadwalkan kegiatan, mengatur sesi presensi, dan menerbitkan pengumuman.'
      },
      {
        ikon: 'i-lucide-file-spreadsheet',
        judul: 'Rekap & Ekspor Presensi',
        keterangan: 'Meninjau statistik kehadiran per kegiatan atau rentang periode serta mengunduh laporan.'
      }
    ]
  },
  {
    kunci: 'bendahara',
    label: 'Bendahara',
    ikon: 'i-lucide-landmark',
    lencana: 'Administrasi Iuran & Arus Kas',
    ringkasan: 'Menyusun kategori dan periode iuran, menerbitkan tagihan anggota, mencatat transaksi beserta bukti bayar, dan menyajikan laporan kas.',
    kemampuan: [
      {
        ikon: 'i-lucide-layers',
        judul: 'Skema Iuran & Tagihan',
        keterangan: 'Mengatur nominal kategori iuran dan menerbitkan tagihan anggota per periode.'
      },
      {
        ikon: 'i-lucide-upload',
        judul: 'Pencatatan Transaksi & Bukti',
        keterangan: 'Menyimpan rincian pembayaran iuran lengkap dengan unggahan berkas bukti bayar.'
      },
      {
        ikon: 'i-lucide-trending-up',
        judul: 'Laporan Arus Kas',
        keterangan: 'Melihat rekap pemasukan bulanan atau tahunan dan mengekspornya ke PDF atau Excel.'
      }
    ]
  }
]

export const ALUR_LANDING: LangkahAlurLanding[] = [
  {
    nomor: '01',
    ikon: 'i-lucide-user-plus',
    judul: 'Registrasi Akun',
    deskripsi: 'Isi formulir pendaftaran dengan nama lengkap, alamat email, kata sandi, dan nomor kontak.'
  },
  {
    nomor: '02',
    ikon: 'i-lucide-badge-check',
    judul: 'Masuk ke Sistem',
    deskripsi: 'Akun anggota langsung aktif setelah pendaftaran berhasil dan siap digunakan untuk masuk.'
  },
  {
    nomor: '03',
    ikon: 'i-lucide-calendar-check-2',
    judul: 'Ikuti Kegiatan & Presensi',
    deskripsi: 'Pantau jadwal serta pengumuman organisasi, lalu catat kehadiran saat kegiatan berlangsung.'
  },
  {
    nomor: '04',
    ikon: 'i-lucide-pie-chart',
    judul: 'Pantau Kehadiran & Iuran',
    deskripsi: 'Lihat ringkasan partisipasi kegiatan serta rincian tagihan dan pembayaran iuran di dashboard.'
  }
]

const pemformatAngka = new Intl.NumberFormat('id-ID')

/** Angka statistik landing; `null`/tidak ada -> "-" agar tidak menampilkan 0 atau data dummy yang menyesatkan. */
export function tampilAngka(nilai: number | null | undefined): string {
  return typeof nilai === 'number' && Number.isFinite(nilai) ? pemformatAngka.format(nilai) : '-'
}

/** Persentase statistik landing; `null`/tidak ada -> "-". */
export function tampilPersenPublik(nilai: number | null | undefined): string {
  return formatPersen(nilai)
}

/**
 * Interpolasi angka naik (cubic-out) dari 0 ke `target` untuk animasi statistik.
 * Mengembalikan `null` bila `target` belum tersedia agar UI tetap menampilkan "-" tanpa angka palsu.
 */
export function interpolasiAngka(target: number | null | undefined, progres: number): number | null {
  if (typeof target !== 'number' || !Number.isFinite(target)) return null
  const p = Math.min(1, Math.max(0, progres))
  const kurva = 1 - Math.pow(1 - p, 3)
  return Math.round(target * kurva)
}

/** Menghitung persentase progres scroll halaman dalam rentang 0..100. */
export function hitungProgresScroll(scrollY: number, tinggiKonten: number, tinggiLayar: number): number {
  const maksimum = tinggiKonten - tinggiLayar
  if (!Number.isFinite(maksimum) || maksimum <= 0) return 0
  const rasio = (Math.max(0, scrollY) / maksimum) * 100
  return Math.min(100, Math.max(0, Math.round(rasio * 10) / 10))
}

export interface InfoStatusStatistik {
  label: string
  warna: 'info' | 'success' | 'neutral'
}

/** Penanda status koneksi data statistik publik tanpa memunculkan pesan galat yang mengganggu pengunjung. */
export function statusStatistikPublik(opsi: { memuat: boolean, adaData: boolean }): InfoStatusStatistik {
  if (opsi.memuat) {
    return { label: 'Menyinkronkan data server...', warna: 'info' }
  }
  if (opsi.adaData) {
    return { label: 'Data langsung dari server', warna: 'success' }
  }
  return { label: 'Menunggu layanan statistik publik', warna: 'neutral' }
}
