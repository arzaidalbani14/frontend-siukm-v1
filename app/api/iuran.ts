import type { PaginasiMeta } from './contract'
import type {
  BuatKategoriBody,
  BuatPeriodeBody,
  CatatTransaksiRespons,
  GenerateTagihanBody,
  GenerateTagihanRespons,
  IuranSayaQuery,
  IuranSayaRespons,
  KategoriIuran,
  KategoriIuranQuery,
  PeriodeIuran,
  PeriodeIuranQuery,
  PesanRespons,
  TagihanItem,
  TagihanRingkasanMeta,
  TagihanStatusQuery,
  TransaksiItem,
  TransaksiListQuery,
  UbahKategoriBody,
  UbahPeriodeBody
} from '#shared/types/entitas'

// Endpoint modul iuran, tagihan, transaksi, bukti pembayaran, dan iuran pribadi (KF-08 s.d. KF-12).
export const iuranApi = {
  // 7.1 Kategori iuran
  daftarKategori: (query?: KategoriIuranQuery) =>
    useNuxtApp().$api<KategoriIuran[], PaginasiMeta>('/kategori-iuran', { query }),

  detailKategori: (id: string) =>
    useNuxtApp().$api<KategoriIuran>(`/kategori-iuran/${encodeURIComponent(id)}`),

  tambahKategori: (body: BuatKategoriBody) =>
    useNuxtApp().$api<KategoriIuran>('/kategori-iuran', { method: 'POST', body }),

  ubahKategori: (id: string, body: UbahKategoriBody) =>
    useNuxtApp().$api<KategoriIuran>(`/kategori-iuran/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body
    }),

  // 7.2 Periode iuran
  daftarPeriode: (query?: PeriodeIuranQuery) =>
    useNuxtApp().$api<PeriodeIuran[], PaginasiMeta>('/periode-iuran', { query }),

  detailPeriode: (id: string) =>
    useNuxtApp().$api<PeriodeIuran>(`/periode-iuran/${encodeURIComponent(id)}`),

  tambahPeriode: (body: BuatPeriodeBody) =>
    useNuxtApp().$api<PeriodeIuran>('/periode-iuran', { method: 'POST', body }),

  ubahPeriode: (id: string, body: UbahPeriodeBody) =>
    useNuxtApp().$api<PeriodeIuran>(`/periode-iuran/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body
    }),

  hapusPeriode: (id: string) =>
    useNuxtApp().$api<PesanRespons>(`/periode-iuran/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    }),

  // 7.3 Tagihan
  generateTagihan: (body: GenerateTagihanBody) =>
    useNuxtApp().$api<GenerateTagihanRespons>('/tagihan', { method: 'POST', body }),

  daftarStatusTagihan: (query?: TagihanStatusQuery) =>
    useNuxtApp().$api<TagihanItem[], TagihanRingkasanMeta>('/tagihan/status', { query }),

  // 7.4 Transaksi & bukti pembayaran
  // Jangan set Content-Type manual pada FormData agar boundary ditambahkan browser.
  catatTransaksi: (formData: FormData) =>
    useNuxtApp().$api<CatatTransaksiRespons>('/transaksi', {
      method: 'POST',
      body: formData
    }),

  daftarTransaksi: (query?: TransaksiListQuery) =>
    useNuxtApp().$api<TransaksiItem[], PaginasiMeta>('/transaksi', { query }),

  ambilBukti: (idTransaksi: string) =>
    useNuxtApp().$ambilBlob(
      `/transaksi/${encodeURIComponent(idTransaksi)}/bukti`,
      undefined,
      'bukti-pembayaran'
    ),

  // 7.5 Iuran pribadi Anggota (tidak mengirim id_anggota dari klien)
  iuranSaya: (query?: IuranSayaQuery) =>
    useNuxtApp().$api<IuranSayaRespons, PaginasiMeta>('/iuran/saya', { query })
}
