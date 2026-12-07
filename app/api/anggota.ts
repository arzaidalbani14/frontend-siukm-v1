import type { PaginasiMeta } from './contract'
import type {
  AnggotaDetail,
  AnggotaItem,
  AnggotaListQuery,
  PesanRespons,
  TambahAnggotaBody,
  UbahAnggotaBody
} from '#shared/types/entitas'

// Endpoint kelola anggota (KF-02.5, KF-03.1, KF-03.2).
export const anggotaApi = {
  daftar: (query?: AnggotaListQuery) =>
    useNuxtApp().$api<AnggotaItem[], PaginasiMeta>('/anggota', { query }),

  detail: (id: string) =>
    useNuxtApp().$api<AnggotaDetail>(`/anggota/${encodeURIComponent(id)}`),

  tambah: (body: TambahAnggotaBody) =>
    useNuxtApp().$api<AnggotaDetail>('/anggota', { method: 'POST', body }),

  ubah: (id: string, body: UbahAnggotaBody) =>
    useNuxtApp().$api<AnggotaDetail>(`/anggota/${encodeURIComponent(id)}`, { method: 'PUT', body }),

  hapus: (id: string) =>
    useNuxtApp().$api<PesanRespons>(`/anggota/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
