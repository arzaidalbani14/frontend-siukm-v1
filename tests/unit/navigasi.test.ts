import { describe, expect, it } from 'vitest'
import { inisial, judulHalaman, menuUntuk } from '../../app/utils/navigasi'
import { punyaAkses } from '../../app/utils/izin'

// punyaAkses adalah auto-import Nuxt di app; di Vitest disediakan manual.
;(globalThis as Record<string, unknown>).punyaAkses = punyaAkses

const label = (kode: string[]) => menuUntuk(kode).flatMap(g => g.item.map(m => m.label))

describe('KF-15: menu sidebar mengikuti kode hak akses', () => {
  it('Admin melihat menu keanggotaan dan kegiatan, bukan keuangan', () => {
    const l = label(['ANGGOTA_KELOLA', 'ROLE_KELOLA', 'KEGIATAN_LIHAT', 'PENGUMUMAN_LIHAT', 'PRESENSI_KELOLA', 'DASHBOARD'])
    expect(l).toContain('Daftar Anggota')
    expect(l).toContain('Rekap Kehadiran')
    expect(l).not.toContain('Transaksi')
  })

  it('Bendahara melihat menu keuangan, bukan keanggotaan', () => {
    const l = label(['IURAN_KELOLA', 'LAPORAN_KEUANGAN', 'DASHBOARD'])
    expect(l).toContain('Transaksi')
    expect(l).toContain('Arus Kas')
    expect(l).not.toContain('Daftar Anggota')
  })

  it('grup tanpa item dibuang dan tidak ada menu verifikasi pendaftaran', () => {
    const g = menuUntuk(['IURAN_PRIBADI'])
    expect(g.map(x => x.judul)).toEqual(['Keuangan'])
    expect(label(['ANGGOTA_KELOLA'])).not.toContain('Verifikasi Pendaftaran')
  })
})

describe('judul topbar dan inisial', () => {
  it('judulHalaman memakai awalan terpanjang', () => {
    expect(judulHalaman('/dashboard')).toBe('Dashboard')
    expect(judulHalaman('/anggota/12')).toBe('Daftar Anggota')
    expect(judulHalaman('/tidak-ada')).toBe('')
  })

  it('inisial maks. 2 huruf', () => {
    expect(inisial('Dimas Pratama')).toBe('DP')
    expect(inisial('dimas')).toBe('D')
    expect(inisial(null)).toBe('?')
  })
})
