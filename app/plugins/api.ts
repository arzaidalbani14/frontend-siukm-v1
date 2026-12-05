import type { FetchOptions } from 'ofetch'
import type { ApiResult } from '#shared/types/api'
import { HEADER_TOKEN_BARU, SKEMA_AUTH } from '~/api/contract'
import { apakahKeanggotaanNonaktif } from '~/utils/galat'

export interface ApiOptions extends Omit<FetchOptions<'json' | 'blob'>, 'baseURL' | 'onRequest' | 'onResponse' | 'onResponseError'> {
  /** Jangan alihkan ke /login saat 401 (login gagal, logout). */
  tanpaAlihan401?: boolean
  /** Jangan tampilkan toast otomatis; penanganan galat diserahkan ke pemanggil. */
  senyap?: boolean
}

export type QueryUnduh = Record<string, string | number | boolean | null | undefined>

export interface HasilBlob {
  blob: Blob
  contentType: string
  namaBerkas: string
}

function bentukEnvelope(nilai: unknown): nilai is { sukses: boolean, data?: unknown, meta?: unknown, pesan?: string, galat?: GalatItem[] } {
  return typeof nilai === 'object' && nilai !== null && 'sukses' in nilai
}

function ekstrakNamaBerkas(header: string | null, bawaan: string): string {
  if (!header) return bawaan
  const utf8 = /filename\*=UTF-8''([^;\s]+)/i.exec(header)
  if (utf8?.[1]) {
    try {
      return decodeURIComponent(utf8[1])
    } catch {
      return utf8[1]
    }
  }
  const biasa = /filename="?([^";]+)"?/i.exec(header)
  return biasa?.[1]?.trim() || bawaan
}

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const toast = useToast()

  const klien = $fetch.create({
    baseURL: config.public.apiBase,
    onRequest({ options }) {
      const auth = useAuthStore()
      if (auth.token) {
        const headers = new Headers(options.headers)
        headers.set('Authorization', `${SKEMA_AUTH} ${auth.token}`)
        options.headers = headers
      }
    },
    onResponse({ response }) {
      // Sliding expiration dari header X-Token-Baru (docs/fe.md bagian 0).
      const tokenBaru = response.headers.get(HEADER_TOKEN_BARU)
      if (tokenBaru) useAuthStore().setToken(tokenBaru)

      // Buka envelope; respons biner (blob) dibiarkan.
      if (response.ok && bentukEnvelope(response._data) && response._data.sukses) {
        response._data = { data: response._data.data, meta: response._data.meta }
      }
    }
  })

  async function api<T = unknown, M = unknown>(url: string, opsi: ApiOptions = {}): Promise<ApiResult<T, M>> {
    const { tanpaAlihan401, senyap, ...opsiFetch } = opsi
    try {
      return await klien<ApiResult<T, M>>(url, opsiFetch as Parameters<typeof klien>[1])
    } catch (e) {
      throw tangani(e, { tanpaAlihan401, senyap })
    }
  }

  /**
   * Mengambil berkas biner terautentikasi (bukti pembayaran JPG/PNG/PDF atau ekspor laporan)
   * sebagai Blob beserta tipe MIME dan nama berkas dari header Content-Disposition.
   */
  async function ambilBlob(path: string, query?: QueryUnduh, namaBawaan = 'berkas'): Promise<HasilBlob> {
    const auth = useAuthStore()
    const qs = new URLSearchParams()
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
      }
    }
    const dasar = config.public.apiBase.replace(/\/$/, '')
    const bersihPath = path.startsWith('/') ? path : `/${path}`
    const urlLengkap = qs.size > 0 ? `${dasar}${bersihPath}?${qs.toString()}` : `${dasar}${bersihPath}`

    const headers = new Headers()
    if (auth.token) headers.set('Authorization', `${SKEMA_AUTH} ${auth.token}`)

    let res: Response
    try {
      res = await fetch(urlLengkap, { headers })
    } catch {
      const err = new ApiError(0, pesanBawaanStatus(0))
      toast.add({ title: err.message, color: 'error' })
      throw err
    }

    const tokenBaru = res.headers.get(HEADER_TOKEN_BARU)
    if (tokenBaru) auth.setToken(tokenBaru)

    if (!res.ok) {
      const dataGalat = await res.json().catch(() => null)
      throw tangani({ response: { status: res.status, _data: dataGalat } }, {})
    }

    const blob = await res.blob()
    const contentType = res.headers.get('Content-Type')?.split(';')[0]?.trim() || blob.type || 'application/octet-stream'
    const namaBerkas = ekstrakNamaBerkas(res.headers.get('Content-Disposition'), namaBawaan)
    return { blob, contentType, namaBerkas }
  }

  /**
   * Mengunduh berkas biner terautentikasi (PDF/Excel) sebagai blob dan memicu penyimpanan browser
   * (docs/fe.md bagian 0 dan 8, CLAUDE.md bagian 10).
   */
  async function unduh(path: string, query?: QueryUnduh, namaBawaan = 'unduhan'): Promise<void> {
    const { blob, namaBerkas } = await ambilBlob(path, query, namaBawaan)
    const objekUrl = URL.createObjectURL(blob)
    try {
      const tautan = document.createElement('a')
      tautan.href = objekUrl
      tautan.download = namaBerkas
      document.body.appendChild(tautan)
      tautan.click()
      tautan.remove()
    } finally {
      setTimeout(() => URL.revokeObjectURL(objekUrl), 1000)
    }
  }

  function tangani(e: unknown, o: { tanpaAlihan401?: boolean, senyap?: boolean }): ApiError {
    const respons = (e as { response?: { status: number, _data?: unknown } }).response
    if (!respons) {
      const err = new ApiError(0, pesanBawaanStatus(0))
      if (!o.senyap) toast.add({ title: err.message, color: 'error' })
      return err
    }

    const status = respons.status
    const badan = bentukEnvelope(respons._data) ? respons._data : null
    const pesan = pesanUntukPengguna(status, badan?.pesan)
    const galat = petakanGalat(badan?.galat)
    const err = new ApiError(status, pesan, galat)
    const adaGalatField = Object.keys(galat).length > 0

    switch (status) {
      case 401:
        if (!o.tanpaAlihan401) {
          useAuthStore().bersihkanSesi()
          keHalamanLogin('berakhir')
        }
        break
      case 403:
        if (apakahKeanggotaanNonaktif(err)) {
          // Anggota berstatus NONAKTIF: tandai di sesi dan biarkan halaman menampilkan state khusus
          useAuthStore().tandaiKeanggotaanNonaktif()
        } else if (!o.senyap) {
          void navigateTo(HALAMAN_AKSES_DITOLAK)
        }
        break
      case 409:
        if (!o.senyap && !adaGalatField) toast.add({ title: pesan, color: 'warning' })
        break
      case 429:
        if (!o.senyap) toast.add({ title: pesan, color: 'warning' })
        break
      default:
        if (status >= 500 && !o.senyap) toast.add({ title: pesan, color: 'error' })
    }
    // 400, 404, 422, dan 403-nonaktif: ditampilkan oleh pemanggil.
    return err
  }

  return { provide: { api, unduh, ambilBlob } }
})
