import { describe, expect, it } from 'vitest'
import { amankanRedirect, halamanPublik, punyaAkses, tentukanAlihan } from '../../app/utils/izin'
import { normalisasiSesi } from '../../app/api/contract'

const ANGGOTA = ['ANGGOTA_PROFIL', 'KEGIATAN_LIHAT', 'DASHBOARD']

describe('guard hak akses', () => {
  it('KF-15.2: lolos bila memiliki salah satu kode', () => {
    expect(punyaAkses(ANGGOTA, ['ANGGOTA_KELOLA', 'DASHBOARD'])).toBe(true)
    expect(punyaAkses(ANGGOTA, ['ANGGOTA_KELOLA'])).toBe(false)
  })
  it('tanpa kode yang dibutuhkan, semua pengguna login lolos', () => {
    expect(punyaAkses([], undefined)).toBe(true)
    expect(punyaAkses([], [])).toBe(true)
  })
  it('KF-01: belum login diarahkan ke /login', () => {
    expect(tentukanAlihan({ path: '/anggota', sudahLogin: false, hakAkses: [] })).toBe('/login')
  })
  it('halaman publik terbuka tanpa login; sudah login diarahkan ke /', () => {
    expect(halamanPublik('/login')).toBe(true)
    expect(tentukanAlihan({ path: '/login', sudahLogin: false, hakAkses: [] })).toBeNull()
    expect(tentukanAlihan({ path: '/daftar', sudahLogin: true, hakAkses: ANGGOTA })).toBe('/dashboard')
  })
  it('KF-15.2: Anggota ke halaman Admin -> /akses-ditolak', () => {
    expect(tentukanAlihan({ path: '/anggota', sudahLogin: true, hakAkses: ANGGOTA, dibutuhkan: ['ANGGOTA_KELOLA'] }))
      .toBe('/akses-ditolak')
  })
  it('/akses-ditolak hanya butuh login', () => {
    expect(tentukanAlihan({ path: '/akses-ditolak', sudahLogin: true, hakAkses: [], dibutuhkan: ['X'] })).toBeNull()
  })
})

describe('redirect aman', () => {
  it('menerima path internal', () => {
    expect(amankanRedirect('/kegiatan?x=1')).toBe('/kegiatan?x=1')
  })
  it('menolak URL eksternal dan halaman publik', () => {
    expect(amankanRedirect('https://jahat.example')).toBe('/dashboard')
    expect(amankanRedirect('//jahat.example')).toBe('/dashboard')
    expect(amankanRedirect('/\\jahat.example')).toBe('/dashboard')
    expect(amankanRedirect('/login')).toBe('/dashboard')
    expect(amankanRedirect(undefined)).toBe('/dashboard')
  })
})

describe('KF-01 & KF-15: normalisasi sesi sesuai kontrak docs/fe.md', () => {
  it('membaca respons POST /auth/login dengan hak_akses di dalam pengguna', () => {
    const s = normalisasiSesi({
      token: 'jwt-token',
      tipe: 'Bearer',
      berlaku: '1h',
      pengguna: {
        id_pengguna: '0136369d-f625-5ac7-854d-f28a94c51412',
        email: 'ketua@contoh.ac.id',
        nama: 'Ketua UKM',
        peran: 'Admin/Pengurus',
        status_keanggotaan: null,
        hak_akses: ['DASHBOARD', 'ANGGOTA_KELOLA']
      }
    })
    expect(s).toEqual({
      token: 'jwt-token',
      pengguna: {
        id_pengguna: '0136369d-f625-5ac7-854d-f28a94c51412',
        email: 'ketua@contoh.ac.id',
        nama: 'Ketua UKM',
        peran: 'Admin/Pengurus',
        status_keanggotaan: null
      },
      hakAkses: ['DASHBOARD', 'ANGGOTA_KELOLA']
    })
  })

  it('membaca respons GET /auth/me beserta status_keanggotaan Anggota', () => {
    const s = normalisasiSesi({
      id_pengguna: '090a3692-cccd-557d-a83e-7fe3bca11cc9',
      email: 'siti@contoh.ac.id',
      nama: 'Siti',
      peran: 'Anggota',
      status_keanggotaan: 'NONAKTIF',
      hak_akses: ['ANGGOTA_PROFIL', 'DASHBOARD']
    })
    expect(s.token).toBeNull()
    expect(s.pengguna.status_keanggotaan).toBe('NONAKTIF')
    expect(s.hakAkses).toEqual(['ANGGOTA_PROFIL', 'DASHBOARD'])
  })
})
