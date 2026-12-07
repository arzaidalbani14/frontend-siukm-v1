import type { MaybeRefOrGetter } from 'vue'
import { kegiatanApi } from '~/api/kegiatan'
import { apakahUuid, samaNama } from '~/utils/anggota'
import { urlKegiatan } from '~/utils/kegiatan'
import type { KegiatanDetail, KegiatanItem } from '#shared/types/entitas'

interface HasilCariKegiatan {
  kegiatan: KegiatanDetail | null
  kandidat: KegiatanItem[]
}

const KUNCI_PILIHAN_KEGIATAN = 'kegiatan-pilihan'

/**
 * Mengingat pasangan nama_kegiatan -> id_kegiatan hanya di memori (useState),
 * tanpa menampilkan id di URL maupun menyimpannya di storage browser.
 */
export function useIngatKegiatan() {
  const pilihan = useState<Record<string, string>>(KUNCI_PILIHAN_KEGIATAN, () => ({}))
  return (namaKegiatan: string, idKegiatan: string) => {
    pilihan.value = { ...pilihan.value, [namaKegiatan.trim().toLowerCase()]: idKegiatan }
  }
}

/**
 * Memuat detail kegiatan dari parameter `:namaKegiatan` di URL (KF-04.3).
 * Bila bilah alamat browser masih memuat UUID (mis. dari riwayat/tab lama),
 * otomatis memuat kegiatan tersebut dan mengganti URL di browser menjadi `/kegiatan/:namaKegiatan`.
 */
export function useKegiatanDariNama(namaKegiatan: MaybeRefOrGetter<string>, sub?: 'ubah' | 'presensi') {
  const pilihan = useState<Record<string, string>>(KUNCI_PILIHAN_KEGIATAN, () => ({}))
  const ingat = useIngatKegiatan()
  const target = computed(() => toValue(namaKegiatan).trim().toLowerCase())

  const { data, pending, error, refresh } = useAsyncData<HasilCariKegiatan>(
    () => `kegiatan-nama-${target.value}`,
    async () => {
      const mentah = toValue(namaKegiatan).trim()

      // Jika URL di browser masih berupa UUID (mis. /kegiatan/cd054475-...), ganti otomatis ke nama kegiatan.
      if (apakahUuid(mentah)) {
        try {
          const res = await kegiatanApi.detail(mentah)
          ingat(res.data.nama_kegiatan, res.data.id_kegiatan)
          if (import.meta.client) {
            void navigateTo(urlKegiatan(res.data.nama_kegiatan, sub), { replace: true })
          }
          return { kegiatan: res.data, kandidat: [] }
        } catch {
          return { kegiatan: null, kandidat: [] }
        }
      }

      const idTersimpan = pilihan.value[target.value]
      if (idTersimpan) {
        try {
          const res = await kegiatanApi.detail(idTersimpan)
          if (samaNama(res.data.nama_kegiatan, target.value)) {
            return { kegiatan: res.data, kandidat: [] }
          }
        } catch {
          // id usang (kegiatan dihapus atau diganti nama): lanjut cari lewat nama_kegiatan.
        }
      }

      const res = await kegiatanApi.daftar({ q: mentah, limit: 50 })
      const cocok = res.data.filter(k => samaNama(k.nama_kegiatan, target.value))
      const satu = cocok.length === 1 ? cocok[0] : undefined
      if (satu) {
        ingat(satu.nama_kegiatan, satu.id_kegiatan)
        const detail = await kegiatanApi.detail(satu.id_kegiatan)
        return { kegiatan: detail.data, kandidat: [] }
      }
      return { kegiatan: null, kandidat: cocok }
    },
    { watch: [target] }
  )

  const kegiatan = computed(() => data.value?.kegiatan ?? null)
  const kandidat = computed(() => data.value?.kandidat ?? [])
  const idKegiatan = computed(() => kegiatan.value?.id_kegiatan ?? null)
  const tidakDitemukan = computed(() =>
    !pending.value && !error.value && !!data.value && !kegiatan.value && kandidat.value.length === 0
  )

  async function pilih(item: KegiatanItem) {
    ingat(item.nama_kegiatan, item.id_kegiatan)
    await refresh()
  }

  return { kegiatan, kandidat, idKegiatan, tidakDitemukan, pending, error, refresh, pilih }
}
