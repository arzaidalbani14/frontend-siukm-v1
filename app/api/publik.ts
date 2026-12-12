import { ENDPOINT_RINGKASAN_PUBLIK } from './contract'
import type { RingkasanPublik } from '#shared/types/entitas'

// Data publik untuk landing. Senyap: kegagalan tidak boleh memunculkan toast, mengalihkan ke
// /login (401), atau ke /akses-ditolak (403) di halaman yang bisa dibuka tanpa login.
export const publikApi = {
  ringkasan: () =>
    useNuxtApp().$api<RingkasanPublik>(ENDPOINT_RINGKASAN_PUBLIK, { senyap: true, tanpaAlihan401: true })
}
