import type { PaginasiMeta } from './contract'
import type {
  PenggunaItem,
  PenggunaListQuery,
  PenggunaPeranDetail,
  UbahPeranBody
} from '#shared/types/entitas'

// Endpoint pengguna dan manajemen peran (KF-15.1).
export const penggunaApi = {
  daftar: (query?: PenggunaListQuery) =>
    useNuxtApp().$api<PenggunaItem[], PaginasiMeta>('/pengguna', { query }),

  lihatPeran: (idPengguna: string) =>
    useNuxtApp().$api<PenggunaPeranDetail>(`/pengguna/${encodeURIComponent(idPengguna)}/peran`),

  ubahPeran: (idPengguna: string, body: UbahPeranBody) =>
    useNuxtApp().$api<PenggunaPeranDetail>(`/pengguna/${encodeURIComponent(idPengguna)}/peran`, {
      method: 'PUT',
      body
    })
}
