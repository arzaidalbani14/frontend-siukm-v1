import type {
  EksporKeuanganQuery,
  LaporanArusKasQuery,
  LaporanArusKasRespons
} from '#shared/types/entitas'

// Endpoint laporan arus kas dan ekspor keuangan (KF-11.1, KF-14.1).
export const laporanApi = {
  arusKas: (query?: LaporanArusKasQuery) =>
    useNuxtApp().$api<LaporanArusKasRespons>('/laporan/arus-kas', { query }),

  eksporKeuangan: (query: EksporKeuanganQuery) => {
    const ekstensi = query.format === 'xlsx' ? 'xlsx' : 'pdf'
    const jenis = query.jenis ?? 'bulanan'
    const penanda = query.tahun ? `_${query.tahun}` : ''
    return useNuxtApp().$unduh(
      '/ekspor/keuangan',
      { ...query },
      `laporan-arus-kas_${jenis}${penanda}.${ekstensi}`
    )
  }
}
