import type { PaginasiMeta } from './contract'
import type {
  BuatKegiatanBody,
  KegiatanDetail,
  KegiatanItem,
  KegiatanListQuery,
  PesanRespons,
  UbahKegiatanBody
} from '#shared/types/entitas'

// Endpoint kegiatan (KF-04.1, KF-04.2, KF-04.3).
export const kegiatanApi = {
  daftar: (query?: KegiatanListQuery) =>
    useNuxtApp().$api<KegiatanItem[], PaginasiMeta>('/kegiatan', { query }),

  detail: (id: string) =>
    useNuxtApp().$api<KegiatanDetail>(`/kegiatan/${encodeURIComponent(id)}`),

  tambah: (body: BuatKegiatanBody) =>
    useNuxtApp().$api<KegiatanDetail>('/kegiatan', { method: 'POST', body }),

  ubah: (id: string, body: UbahKegiatanBody) =>
    useNuxtApp().$api<KegiatanDetail>(`/kegiatan/${encodeURIComponent(id)}`, { method: 'PUT', body }),

  hapus: (id: string) =>
    useNuxtApp().$api<PesanRespons>(`/kegiatan/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
