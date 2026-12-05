import type { LaporanRincianBulanan } from '#shared/types/entitas'

export const NAMA_BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
] as const

/**
 * Validasi string nominal uang tanpa pemisah ribuan, maksimal 2 angka desimal (CLAUDE.md bagian 12).
 * `wajibPositif = true` menolak nilai 0 (mis. untuk jumlah_bayar transaksi).
 */
export function validasiNominalInput(nilai: string, wajibPositif = false): boolean {
  const bersih = nilai.trim()
  if (!/^\d+(\.\d{1,2})?$/.test(bersih)) return false
  if (!wajibPositif) return true
  // Cek apakah ada minimal satu digit bukan nol tanpa mengandalkan operasi float
  return /[1-9]/.test(bersih)
}

/**
 * Melengkapi rincian bulanan dengan nilai nol ("0.00") pada bulan tanpa transaksi
 * agar grafik menampilkan urutan bulan yang utuh (docs/fe.md bagian 8 & 13.2).
 */
export function lengkapiRincianBulanan(
  rincian: readonly LaporanRincianBulanan[],
  tahun: number,
  bulanFilter?: number | null
): LaporanRincianBulanan[] {
  const peta = new Map<number, LaporanRincianBulanan>()
  for (const item of rincian) {
    peta.set(item.bulan, item)
  }

  if (bulanFilter && bulanFilter >= 1 && bulanFilter <= 12) {
    const ada = peta.get(bulanFilter)
    return [
      ada ?? {
        tahun,
        bulan: bulanFilter,
        nama_bulan: NAMA_BULAN_ID[bulanFilter - 1] ?? `Bulan ${bulanFilter}`,
        total_pemasukan: '0.00',
        jumlah_transaksi: 0
      }
    ]
  }

  return NAMA_BULAN_ID.map((namaBulan, indeks) => {
    const nomorBulan = indeks + 1
    return (
      peta.get(nomorBulan) ?? {
        tahun,
        bulan: nomorBulan,
        nama_bulan: namaBulan,
        total_pemasukan: '0.00',
        jumlah_transaksi: 0
      }
    )
  })
}
