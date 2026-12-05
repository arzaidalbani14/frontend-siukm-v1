import type { MaybeRefOrGetter } from 'vue'
import { pengumumanApi } from '~/api/pengumuman'
import { apakahUuid, samaNama } from '~/utils/anggota'
import { urlPengumuman } from '~/utils/pengumuman'
import type { PengumumanDetail, PengumumanItem } from '#shared/types/entitas'

interface HasilCariPengumuman {
  pengumuman: PengumumanDetail | null
  kandidat: PengumumanItem[]
}

const KUNCI_PILIHAN_PENGUMUMAN = 'pengumuman-pilihan'

/**
 * Mengingat pasangan judul -> id_pengumuman hanya di memori (useState),
 * tanpa menampilkan id di URL maupun menyimpannya di storage browser.
 */
export function useIngatPengumuman() {
  const pilihan = useState<Record<string, string>>(KUNCI_PILIHAN_PENGUMUMAN, () => ({}))
  return (judul: string, idPengumuman: string) => {
    pilihan.value = { ...pilihan.value, [judul.trim().toLowerCase()]: idPengumuman }
  }
}

/**
 * Memuat detail pengumuman dari parameter `:judul` di URL (KF-05.2).
 * Bila bilah alamat browser masih memuat UUID, otomatis diganti menjadi `/pengumuman/:judul`.
 */
export function usePengumumanDariJudul(judul: MaybeRefOrGetter<string>, sub?: 'ubah') {
  const pilihan = useState<Record<string, string>>(KUNCI_PILIHAN_PENGUMUMAN, () => ({}))
  const ingat = useIngatPengumuman()
  const target = computed(() => toValue(judul).trim().toLowerCase())

  const { data, pending, error, refresh } = useAsyncData<HasilCariPengumuman>(
    () => `pengumuman-judul-${target.value}`,
    async () => {
      const mentah = toValue(judul).trim()

      // Jika URL di browser masih berupa UUID, muat detail lalu ganti URL ke judul.
      if (apakahUuid(mentah)) {
        try {
          const res = await pengumumanApi.detail(mentah)
          ingat(res.data.judul, res.data.id_pengumuman)
          if (import.meta.client) {
            void navigateTo(urlPengumuman(res.data.judul, sub), { replace: true })
          }
          return { pengumuman: res.data, kandidat: [] }
        } catch {
          return { pengumuman: null, kandidat: [] }
        }
      }

      const idTersimpan = pilihan.value[target.value]
      if (idTersimpan) {
        try {
          const res = await pengumumanApi.detail(idTersimpan)
          if (samaNama(res.data.judul, target.value)) {
            return { pengumuman: res.data, kandidat: [] }
          }
        } catch {
          // id usang: lanjut cari lewat daftar pengumuman.
        }
      }

      // GET /pengumuman berpaginasi tanpa parameter `q`; pindai halaman (maks. 5 halaman x 100).
      const cocok: PengumumanItem[] = []
      let halaman = 1
      let totalHalaman = 1
      while (halaman <= totalHalaman && halaman <= 5) {
        const res = await pengumumanApi.daftar({ page: halaman, limit: 100 })
        for (const item of res.data) {
          if (samaNama(item.judul, target.value)) cocok.push(item)
        }
        const meta = res.meta
        totalHalaman = meta
          ? (meta.total_halaman ?? Math.max(1, Math.ceil(meta.total / meta.limit)))
          : 1
        halaman += 1
      }

      const satu = cocok.length === 1 ? cocok[0] : undefined
      if (satu) {
        ingat(satu.judul, satu.id_pengumuman)
        const detail = await pengumumanApi.detail(satu.id_pengumuman)
        return { pengumuman: detail.data, kandidat: [] }
      }
      return { pengumuman: null, kandidat: cocok }
    },
    { watch: [target] }
  )

  const pengumuman = computed(() => data.value?.pengumuman ?? null)
  const kandidat = computed(() => data.value?.kandidat ?? [])
  const idPengumuman = computed(() => pengumuman.value?.id_pengumuman ?? null)
  const tidakDitemukan = computed(() =>
    !pending.value && !error.value && !!data.value && !pengumuman.value && kandidat.value.length === 0
  )

  async function pilih(item: PengumumanItem) {
    ingat(item.judul, item.id_pengumuman)
    await refresh()
  }

  return { pengumuman, kandidat, idPengumuman, tidakDitemukan, pending, error, refresh, pilih }
}
