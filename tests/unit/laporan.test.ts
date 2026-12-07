import { describe, expect, it } from 'vitest'
import { lengkapiRincianBulanan, validasiNominalInput } from '../../app/utils/laporan'

describe('KF-08 & KF-09: validasi input nominal desimal tanpa pemisah ribuan', () => {
  it('menerima angka bulat atau desimal maksimal 2 digit', () => {
    expect(validasiNominalInput('20000')).toBe(true)
    expect(validasiNominalInput('20000.00')).toBe(true)
    expect(validasiNominalInput('0', false)).toBe(true)
  })

  it('menolak nilai nol bila wajib positif (jumlah_bayar transaksi)', () => {
    expect(validasiNominalInput('0', true)).toBe(false)
    expect(validasiNominalInput('0.00', true)).toBe(false)
    expect(validasiNominalInput('5000.50', true)).toBe(true)
  })

  it('menolak pemisah ribuan, negatif, atau lebih dari 2 desimal', () => {
    expect(validasiNominalInput('20.000')).toBe(false)
    expect(validasiNominalInput('20,000')).toBe(false)
    expect(validasiNominalInput('-1000')).toBe(false)
    expect(validasiNominalInput('1000.123')).toBe(false)
  })
})

describe('KF-11.1: pelengkap rincian arus kas bulanan', () => {
  it('mengisi 12 bulan dengan "0.00" untuk bulan tanpa transaksi', () => {
    const hasil = lengkapiRincianBulanan([
      { tahun: 2026, bulan: 11, nama_bulan: 'November', total_pemasukan: '1720000.00', jumlah_transaksi: 86 }
    ], 2026)
    expect(hasil).toHaveLength(12)
    expect(hasil[0]).toEqual({
      tahun: 2026,
      bulan: 1,
      nama_bulan: 'Januari',
      total_pemasukan: '0.00',
      jumlah_transaksi: 0
    })
    expect(hasil[10]?.total_pemasukan).toBe('1720000.00')
    expect(hasil[10]?.jumlah_transaksi).toBe(86)
  })

  it('mengembalikan 1 bulan saja bila filter bulan spesifik dipilih', () => {
    const hasil = lengkapiRincianBulanan([], 2026, 3)
    expect(hasil).toEqual([
      { tahun: 2026, bulan: 3, nama_bulan: 'Maret', total_pemasukan: '0.00', jumlah_transaksi: 0 }
    ])
  })
})
