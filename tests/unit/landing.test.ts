import { describe, expect, it } from 'vitest'
import {
  ALUR_LANDING,
  FITUR_LANDING,
  NAVIGASI_LANDING,
  PERAN_LANDING,
  hitungProgresScroll,
  interpolasiAngka,
  statusStatistikPublik,
  tampilAngka,
  tampilPersenPublik
} from '../../app/utils/landing'
import { halamanPublik, tentukanAlihan } from '../../app/utils/izin'

describe('landing publik', () => {
  it('tampilAngka & tampilPersenPublik: angka valid diformat id-ID, data belum ada tampil "-" tanpa dummy', () => {
    expect(tampilAngka(0)).toBe('0')
    expect(tampilAngka(42)).toBe('42')
    expect(tampilAngka(1250)).toBe('1.250')
    expect(tampilAngka(undefined)).toBe('-')
    expect(tampilAngka(null)).toBe('-')
    expect(tampilAngka(Number.NaN)).toBe('-')

    expect(tampilPersenPublik(84.5)).toBe('84,5%')
    expect(tampilPersenPublik(null)).toBe('-')
    expect(tampilPersenPublik(undefined)).toBe('-')
  })

  it('interpolasiAngka: mengembalikan null bila data back-end belum ada, dan menginterpolasi angka asli saat ada', () => {
    expect(interpolasiAngka(null, 0.5)).toBeNull()
    expect(interpolasiAngka(undefined, 1)).toBeNull()
    expect(interpolasiAngka(Number.NaN, 1)).toBeNull()

    expect(interpolasiAngka(100, 0)).toBe(0)
    expect(interpolasiAngka(100, 1)).toBe(100)
    const tengah = interpolasiAngka(100, 0.5)
    expect(tengah).not.toBeNull()
    expect(tengah!).toBeGreaterThan(50)
    expect(tengah!).toBeLessThan(100)
  })

  it('hitungProgresScroll: menjaga nilai progres dalam rentang 0..100', () => {
    expect(hitungProgresScroll(0, 2000, 800)).toBe(0)
    expect(hitungProgresScroll(600, 2000, 800)).toBe(50)
    expect(hitungProgresScroll(1500, 2000, 800)).toBe(100)
    expect(hitungProgresScroll(100, 600, 800)).toBe(0)
  })

  it('statusStatistikPublik: membedakan status memuat, data tersedia, dan menunggu endpoint publik', () => {
    expect(statusStatistikPublik({ memuat: true, adaData: false }).warna).toBe('info')
    expect(statusStatistikPublik({ memuat: false, adaData: true }).warna).toBe('success')
    expect(statusStatistikPublik({ memuat: false, adaData: false }).warna).toBe('neutral')
  })

  it('struktur konten landing lengkap untuk navigasi, 6 fitur, 3 peran, dan 4 langkah alur', () => {
    expect(NAVIGASI_LANDING.map(n => n.id)).toEqual(['fitur', 'peran', 'alur'])
    expect(FITUR_LANDING).toHaveLength(6)
    expect(PERAN_LANDING.map(p => p.kunci)).toEqual(['anggota', 'pengurus', 'bendahara'])
    expect(ALUR_LANDING).toHaveLength(4)
  })

  it('KNF-01 / KF-01: "/" publik tanpa login, pengguna yang sudah login dialihkan ke /dashboard', () => {
    expect(halamanPublik('/')).toBe(true)
    expect(tentukanAlihan({ path: '/', sudahLogin: false, hakAkses: [] })).toBeNull()
    expect(tentukanAlihan({ path: '/', sudahLogin: true, hakAkses: [] })).toBe('/dashboard')
  })
})
