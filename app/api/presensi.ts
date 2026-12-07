import type {
  CatatPresensiBody,
  EksporPresensiQuery,
  KoreksiPresensiBody,
  PresensiRekaman,
  RekapKegiatanRespons,
  RekapPeriodeRespons
} from '#shared/types/entitas'

// Endpoint presensi, rekap, dan ekspor presensi (KF-06, KF-07, KF-14.1).
export const presensiApi = {
  checkin: (idKegiatan: string) =>
    useNuxtApp().$api<PresensiRekaman>(`/kegiatan/${encodeURIComponent(idKegiatan)}/checkin`, {
      method: 'POST'
    }),

  catat: (idKegiatan: string, body: CatatPresensiBody) =>
    useNuxtApp().$api<PresensiRekaman>(`/kegiatan/${encodeURIComponent(idKegiatan)}/presensi`, {
      method: 'POST',
      body
    }),

  koreksi: (idKegiatan: string, body: KoreksiPresensiBody) =>
    useNuxtApp().$api<PresensiRekaman>(`/kegiatan/${encodeURIComponent(idKegiatan)}/presensi`, {
      method: 'PUT',
      body
    }),

  rekapKegiatan: (idKegiatan: string) =>
    useNuxtApp().$api<RekapKegiatanRespons>(`/rekap/kegiatan/${encodeURIComponent(idKegiatan)}`),

  rekapPeriode: (awal: string, akhir: string) =>
    useNuxtApp().$api<RekapPeriodeRespons>('/rekap/periode', { query: { awal, akhir } }),

  ekspor: (query: EksporPresensiQuery) => {
    const ekstensi = query.format === 'xlsx' ? 'xlsx' : 'pdf'
    const namaBawaan = query.id_kegiatan
      ? `rekap-presensi-kegiatan.${ekstensi}`
      : `rekap-presensi_${query.awal}_${query.akhir}.${ekstensi}`
    return useNuxtApp().$unduh('/ekspor/presensi', { ...query }, namaBawaan)
  }
}
