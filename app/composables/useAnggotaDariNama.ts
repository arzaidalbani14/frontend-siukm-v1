import type { MaybeRefOrGetter } from 'vue'
import { anggotaApi } from '~/api/anggota'
import { apakahUuid, samaNama, urlAnggota } from '~/utils/anggota'
import type { AnggotaDetail, AnggotaItem } from '#shared/types/entitas'

interface HasilCari {
  anggota: AnggotaDetail | null
  kandidat: AnggotaItem[]
}

const KUNCI_PILIHAN = 'anggota-pilihan'

/**
 * Mengingat pasangan nama -> id hanya di memori (useState), tidak di URL dan tidak di storage browser.
 */
export function useIngatAnggota() {
  const pilihan = useState<Record<string, string>>(KUNCI_PILIHAN, () => ({}))
  return (nama: string, id: string) => {
    pilihan.value = { ...pilihan.value, [nama.trim().toLowerCase()]: id }
  }
}

/**
 * Memuat detail anggota dari NAMA di URL (KF-03.1).
 * Bila pengguna membuka URL lama yang masih memuat UUID, otomatis diganti menjadi /anggota/:nama.
 */
export function useAnggotaDariNama(nama: MaybeRefOrGetter<string>, sub?: 'ubah') {
  const pilihan = useState<Record<string, string>>(KUNCI_PILIHAN, () => ({}))
  const ingat = useIngatAnggota()
  const target = computed(() => toValue(nama).trim().toLowerCase())

  const { data, pending, error, refresh } = useAsyncData<HasilCari>(
    () => `anggota-nama-${target.value}`,
    async () => {
      const mentah = toValue(nama).trim()

      // Jika URL di bilah alamat masih berupa UUID, muat detailnya lalu ganti URL ke nama.
      if (apakahUuid(mentah)) {
        try {
          const res = await anggotaApi.detail(mentah)
          ingat(res.data.nama, res.data.id_anggota)
          if (import.meta.client) {
            void navigateTo(urlAnggota(res.data.nama, sub), { replace: true })
          }
          return { anggota: res.data, kandidat: [] }
        } catch {
          return { anggota: null, kandidat: [] }
        }
      }

      const idTersimpan = pilihan.value[target.value]
      if (idTersimpan) {
        try {
          const res = await anggotaApi.detail(idTersimpan)
          if (samaNama(res.data.nama, target.value)) return { anggota: res.data, kandidat: [] }
        } catch {
          // id usang (anggota dihapus atau diganti nama): lanjut mencari lewat nama.
        }
      }

      const res = await anggotaApi.daftar({ q: mentah, limit: 50 })
      const cocok = res.data.filter(a => samaNama(a.nama, target.value))
      const satu = cocok.length === 1 ? cocok[0] : undefined
      if (satu) {
        ingat(satu.nama, satu.id_anggota)
        const detail = await anggotaApi.detail(satu.id_anggota)
        return { anggota: detail.data, kandidat: [] }
      }
      return { anggota: null, kandidat: cocok }
    },
    { watch: [target] }
  )

  const anggota = computed(() => data.value?.anggota ?? null)
  const kandidat = computed(() => data.value?.kandidat ?? [])
  const idAnggota = computed(() => anggota.value?.id_anggota ?? null)
  const tidakDitemukan = computed(() =>
    !pending.value && !error.value && !!data.value && !anggota.value && kandidat.value.length === 0
  )

  async function pilih(item: AnggotaItem) {
    ingat(item.nama, item.id_anggota)
    await refresh()
  }

  return { anggota, kandidat, idAnggota, tidakDitemukan, pending, error, refresh, pilih }
}
