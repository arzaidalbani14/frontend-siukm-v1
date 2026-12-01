import type { MaybeRefOrGetter } from 'vue'
import { anggotaApi } from '~/api/anggota'
import type { AnggotaDetail, AnggotaItem } from '#shared/types/entitas'

interface HasilCari {
  anggota: AnggotaDetail | null
  kandidat: AnggotaItem[]
}

const KUNCI_PILIHAN = 'anggota-pilihan'

/**
 * Mengingat pasangan nama -> id hanya di memori (useState), tidak di URL dan tidak di storage browser.
 * Dipanggil saat pengguna membuka anggota dari daftar, supaya nama kembar tidak perlu dipilih ulang.
 */
export function useIngatAnggota() {
  const pilihan = useState<Record<string, string>>(KUNCI_PILIHAN, () => ({}))
  return (nama: string, id: string) => {
    pilihan.value = { ...pilihan.value, [nama.trim().toLowerCase()]: id }
  }
}

/**
 * Memuat detail anggota dari NAMA di URL (KF-03.1). Urutan:
 * 1. id yang diingat di memori (dari daftar/tambah/ubah);
 * 2. pencarian ke back-end (`GET /anggota?q=nama`) lalu cocokkan nama persis.
 * Bila ada beberapa anggota bernama sama, `kandidat` terisi dan pengguna memilih satu.
 */
export function useAnggotaDariNama(nama: MaybeRefOrGetter<string>) {
  const pilihan = useState<Record<string, string>>(KUNCI_PILIHAN, () => ({}))
  const ingat = useIngatAnggota()
  const target = computed(() => toValue(nama).trim().toLowerCase())

  const { data, pending, error, refresh } = useAsyncData<HasilCari>(
    () => `anggota-nama-${target.value}`,
    async () => {
      const idTersimpan = pilihan.value[target.value]
      if (idTersimpan) {
        try {
          const res = await anggotaApi.detail(idTersimpan)
          if (samaNama(res.data.nama, target.value)) return { anggota: res.data, kandidat: [] }
        } catch {
          // id usang (anggota dihapus atau diganti nama): lanjut mencari lewat nama.
        }
      }

      const res = await anggotaApi.daftar({ q: toValue(nama).trim(), limit: 50 })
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
  // Hanya dipakai di dalam kode (panggilan API), tidak pernah ditampilkan.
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
