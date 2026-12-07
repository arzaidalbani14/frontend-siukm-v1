import { describe, expect, it } from 'vitest'
import {
  dariInputDateTimeWib,
  formatPersen,
  formatRupiah,
  formatTanggal,
  formatTanggalWaktu,
  keInputDateTimeWib,
  keInputTanggalWib
} from '../../app/utils/format'

describe('format Rupiah', () => {
  it('KF-09: memformat string NUMERIC tanpa float', () => {
    expect(formatRupiah('50000.00').replace(/\s/g, ' ')).toBe('Rp 50.000')
    expect(formatRupiah('1250000.50').replace(/\s/g, ' ')).toBe('Rp 1.250.000,5')
  })
  it('menerima angka', () => {
    expect(formatRupiah(10000).replace(/\s/g, ' ')).toBe('Rp 10.000')
  })
  it('nilai kosong atau tidak valid menjadi "-"', () => {
    expect(formatRupiah(null)).toBe('-')
    expect(formatRupiah(undefined)).toBe('-')
    expect(formatRupiah('')).toBe('-')
    expect(formatRupiah('bukan angka')).toBe('-')
  })
})

describe('format tanggal WIB', () => {
  it('KF-04: mengonversi timestamptz UTC ke Asia/Jakarta (lintas hari)', () => {
    expect(formatTanggal('2026-11-23T20:00:00Z')).toBe('24/11/2026')
    expect(formatTanggalWaktu('2026-11-23T20:05:00Z')).toBe('24/11/2026 03:05 WIB')
  })
  it('tanggal murni (DATE) tidak bergeser', () => {
    expect(formatTanggal('2026-11-24')).toBe('24/11/2026')
    expect(keInputTanggalWib('2026-11-24')).toBe('2026-11-24')
  })
  it('tengah malam WIB tampil 00:00, bukan 24:00', () => {
    expect(formatTanggalWaktu('2026-11-23T17:00:00Z')).toBe('24/11/2026 00:00 WIB')
  })
  it('KF-04.1: konversi bolak-balik datetime-local WIB dan ISO +07:00', () => {
    expect(keInputDateTimeWib('2026-11-14T12:00:00.000Z')).toBe('2026-11-14T19:00')
    expect(dariInputDateTimeWib('2026-11-14T19:00')).toBe('2026-11-14T19:00:00+07:00')
  })
  it('KF-07: format persentase kehadiran', () => {
    expect(formatPersen(81.4)).toBe('81,4%')
    expect(formatPersen(null)).toBe('-')
  })
  it('nilai kosong atau tidak valid menjadi "-"', () => {
    expect(formatTanggal(null)).toBe('-')
    expect(formatTanggal('xyz')).toBe('-')
  })
})
