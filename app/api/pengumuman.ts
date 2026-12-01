import type { PaginasiMeta } from './contract'
import type {
  BuatPengumumanBody,
  PengumumanDetail,
  PengumumanItem,
  PengumumanListQuery,
  PesanRespons,
  UbahPengumumanBody
} from '#shared/types/entitas'

// Endpoint pengumuman (KF-05.1, KF-05.2).
export const pengumumanApi = {
  daftar: (query?: PengumumanListQuery) =>
    useNuxtApp().$api<PengumumanItem[], PaginasiMeta>('/pengumuman', { query }),

  detail: (id: string) =>
    useNuxtApp().$api<PengumumanDetail>(`/pengumuman/${encodeURIComponent(id)}`),

  tambah: (body: BuatPengumumanBody) =>
    useNuxtApp().$api<PengumumanDetail>('/pengumuman', { method: 'POST', body }),

  ubah: (id: string, body: UbahPengumumanBody) =>
    useNuxtApp().$api<PengumumanDetail>(`/pengumuman/${encodeURIComponent(id)}`, { method: 'PUT', body }),

  hapus: (id: string) =>
    useNuxtApp().$api<PesanRespons>(`/pengumuman/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  terbitkan: (id: string) =>
    useNuxtApp().$api<PengumumanDetail>(`/pengumuman/${encodeURIComponent(id)}/terbitkan`, {
      method: 'POST'
    })
}
