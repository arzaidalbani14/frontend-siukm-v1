<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Periode Iuran"
      deskripsi="Kelola periode penagihan kas dan buat tagihan massal untuk seluruh anggota aktif"
    >
      <template #aksi>
        <UButton icon="i-lucide-calendar-plus" label="Tambah Periode" @click="bukaModalTambah" />
      </template>
    </HeaderHalaman>

    <UAlert
      v-if="galatAksi"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :description="galatAksi"
    />

    <UCard>
      <DataTable
        :kolom="kolom"
        :baris="daftarBaris"
        :memuat="pending"
        :galat="error?.message ?? null"
        :meta="hasil?.meta ?? null"
        pesan-kosong="Belum ada periode iuran pada filter ini."
        kunci="id_periode"
        @update:page="page = $event"
        @ulang="refresh"
      >
        <template #filter>
          <USelect
            v-model="filterTahun"
            :items="opsiTahun"
            value-key="value"
            label-key="label"
            class="w-full sm:w-44"
            aria-label="Filter tahun periode"
          />
          <UButton
            v-if="filterTahun !== 'SEMUA'"
            color="neutral"
            variant="ghost"
            size="sm"
            icon="i-lucide-x"
            label="Reset"
            @click="filterTahun = 'SEMUA'"
          />
        </template>

        <template #sel-nama_periode="{ baris }">
          <span class="font-semibold text-highlighted">{{ baris.nama_periode }}</span>
        </template>

        <template #sel-tanggal_mulai="{ baris }">
          {{ tanggal(baris.tanggal_mulai as string) }}
        </template>

        <template #sel-tanggal_jatuh_tempo="{ baris }">
          {{ tanggal(baris.tanggal_jatuh_tempo as string) }}
        </template>

        <template #aksi="{ baris }">
          <div class="flex flex-wrap items-center justify-end gap-1">
            <UButton
              color="primary"
              variant="soft"
              size="xs"
              icon="i-lucide-file-plus-2"
              label="Buat Tagihan"
              @click="bukaModalGenerate(baris as unknown as PeriodeIuran)"
            />
            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              icon="i-lucide-pencil"
              label="Ubah"
              @click="bukaModalUbah(baris as unknown as PeriodeIuran)"
            />
            <UButton
              color="error"
              variant="ghost"
              size="xs"
              icon="i-lucide-trash-2"
              aria-label="Hapus periode"
              :loading="menghapusId === baris.id_periode"
              @click="konfirmasiHapus(baris as unknown as PeriodeIuran)"
            />
          </div>
        </template>
      </DataTable>
    </UCard>

    <!-- Modal Tambah / Ubah Periode -->
    <UModal
      v-model:open="modalFormTerbuka"
      :title="periodeDiedit ? 'Ubah Periode Iuran' : 'Tambah Periode Iuran'"
      :description="periodeDiedit
        ? 'Mengubah tanggal jatuh tempo akan langsung mempengaruhi status MENUNGGAK pada tagihan periode ini.'
        : 'Tentukan nama periode, tanggal mulai, dan batas jatuh tempo pembayaran.'"
    >
      <template #body>
        <UAlert
          v-if="galatModalForm"
          class="mb-4"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :description="galatModalForm"
        />

        <UForm :schema="skemaPeriode" :state="statePeriode" class="space-y-4" @submit="simpanPeriode">
          <FormField
            name="nama_periode"
            label="Nama periode"
            required
            :error="galatServerForm.nama_periode"
          >
            <UInput
              v-model="statePeriode.nama_periode"
              placeholder="Contoh: Desember 2026"
              class="w-full"
            />
          </FormField>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              name="tanggal_mulai"
              label="Tanggal mulai"
              required
              :error="galatServerForm.tanggal_mulai"
            >
              <UInput v-model="statePeriode.tanggal_mulai" type="date" class="w-full" />
            </FormField>

            <FormField
              name="tanggal_jatuh_tempo"
              label="Tanggal jatuh tempo"
              required
              :error="galatServerForm.tanggal_jatuh_tempo"
            >
              <UInput v-model="statePeriode.tanggal_jatuh_tempo" type="date" class="w-full" />
            </FormField>
          </div>

          <div class="flex justify-end gap-2 border-t border-default pt-4">
            <UButton type="button" color="neutral" variant="outline" label="Batal" @click="modalFormTerbuka = false" />
            <UButton
              type="submit"
              icon="i-lucide-check"
              :label="periodeDiedit ? 'Simpan Perubahan' : 'Buat Periode'"
              :loading="menyimpanPeriode"
            />
          </div>
        </UForm>
      </template>
    </UModal>

    <!-- Modal Buat Tagihan Massal (POST /tagihan, docs/fe.md 12.6 & 13.2) -->
    <UModal
      v-model:open="modalGenerateTerbuka"
      title="Buat Tagihan Periode"
      :description="periodeTargetGenerate
        ? `Buat tagihan untuk seluruh anggota aktif pada periode ${periodeTargetGenerate.nama_periode}`
        : 'Pilih kategori iuran aktif'"
    >
      <template #body>
        <div class="space-y-4">
          <UAlert
            v-if="galatGenerate"
            color="error"
            variant="subtle"
            icon="i-lucide-circle-alert"
            :description="galatGenerate"
          />

          <UAlert
            v-if="hasilGenerate"
            color="success"
            variant="subtle"
            icon="i-lucide-circle-check"
            title="Pembuatan tagihan selesai"
            :description="`${hasilGenerate.tagihan_dibuat} tagihan baru berhasil dibuat (${hasilGenerate.tagihan_dilewati} sudah ada dan dilewati). Nominal per anggota: ${rupiah(hasilGenerate.jumlah_tagihan_per_anggota)}.`"
          />

          <div v-if="memuatKategoriAktif" class="space-y-2" aria-busy="true">
            <USkeleton class="h-10 w-full" />
          </div>

          <UAlert
            v-else-if="opsiKategoriAktif.length === 0"
            color="warning"
            variant="subtle"
            icon="i-lucide-triangle-alert"
            title="Belum ada kategori iuran aktif"
            description="Buat atau aktifkan minimal satu kategori iuran terlebih dahulu di halaman Kategori Iuran."
            :actions="[{ label: 'Ke Kategori Iuran', color: 'warning', variant: 'outline', to: '/iuran/kategori' }]"
          />

          <template v-else>
            <FormField
              name="id_kategori"
              label="Pilih kategori iuran aktif"
              required
              help="Aman dijalankan ulang; anggota yang sudah memiliki tagihan pada kombinasi periode & kategori ini otomatis dilewati."
            >
              <USelect
                v-model="idKategoriDipilih"
                :items="opsiKategoriAktif"
                value-key="value"
                label-key="label"
                class="w-full"
              />
            </FormField>
          </template>
        </div>
      </template>

      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Tutup" @click="modalGenerateTerbuka = false" />
          <UButton
            v-if="hasilGenerate"
            color="primary"
            variant="soft"
            trailing-icon="i-lucide-arrow-right"
            label="Lihat Status Tagihan"
            @click="bukaStatusTagihanPeriode"
          />
          <UButton
            v-else-if="opsiKategoriAktif.length > 0"
            color="primary"
            icon="i-lucide-file-plus-2"
            label="Generate Tagihan"
            :disabled="!idKategoriDipilih"
            :loading="menggenerate"
            @click="jalankanGenerateTagihan"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { iuranApi } from '~/api/iuran'
import type { KolomTabel } from '~/components/DataTable.vue'
import type { GenerateTagihanRespons, KategoriIuran, PeriodeIuran } from '#shared/types/entitas'

// KF-08.2 & KF-10: CRUD periode iuran + modal generate tagihan massal.
definePageMeta({ permissions: ['IURAN_KELOLA'] })
useHead({ title: 'Periode Iuran' })

const { tanggal, rupiah, keInputTanggalWib } = useFormat()
const { konfirmasi } = useConfirm()
const toast = useToast()

const filterTahun = ref('SEMUA')
const page = ref(1)
const limit = 20

const tahunSekarang = new Date().getFullYear()
const opsiTahun = [
  { label: 'Semua Tahun', value: 'SEMUA' },
  ...Array.from({ length: 5 }, (_, i) => {
    const thn = String(tahunSekarang + 1 - i)
    return { label: `Tahun ${thn}`, value: thn }
  })
]

watch(filterTahun, () => {
  page.value = 1
})

const kolom: KolomTabel[] = [
  { key: 'nama_periode', label: 'Nama Periode' },
  { key: 'tanggal_mulai', label: 'Tanggal Mulai' },
  { key: 'tanggal_jatuh_tempo', label: 'Jatuh Tempo' }
]

const { data: hasil, pending, error, refresh } = await useApi(
  'periode-iuran-daftar',
  () => iuranApi.daftarPeriode({
    tahun: filterTahun.value === 'SEMUA' ? undefined : Number(filterTahun.value),
    page: page.value,
    limit
  }),
  { watch: [filterTahun, page] }
)

const daftarBaris = computed(() => (hasil.value?.data ?? []) as unknown as Record<string, unknown>[])

// --- Modal Tambah / Ubah Periode ---
const modalFormTerbuka = ref(false)
const periodeDiedit = ref<PeriodeIuran | null>(null)
const menyimpanPeriode = ref(false)
const galatModalForm = ref('')
const galatServerForm = ref<Record<string, string>>({})

const skemaPeriode = z
  .object({
    nama_periode: z.string().trim().min(2, 'Nama periode minimal 2 karakter').max(100, 'Nama periode maksimal 100 karakter'),
    tanggal_mulai: z.string().min(1, 'Tanggal mulai wajib diisi'),
    tanggal_jatuh_tempo: z.string().min(1, 'Tanggal jatuh tempo wajib diisi')
  })
  .refine(
    d => !d.tanggal_mulai || !d.tanggal_jatuh_tempo || d.tanggal_jatuh_tempo >= d.tanggal_mulai,
    { path: ['tanggal_jatuh_tempo'], message: 'Tanggal jatuh tempo tidak boleh sebelum tanggal mulai' }
  )

type IsianPeriode = z.output<typeof skemaPeriode>

const statePeriode = reactive<IsianPeriode>({
  nama_periode: '',
  tanggal_mulai: '',
  tanggal_jatuh_tempo: ''
})

function bukaModalTambah() {
  periodeDiedit.value = null
  statePeriode.nama_periode = ''
  statePeriode.tanggal_mulai = keInputTanggalWib(new Date())
  statePeriode.tanggal_jatuh_tempo = ''
  galatModalForm.value = ''
  galatServerForm.value = {}
  modalFormTerbuka.value = true
}

function bukaModalUbah(item: PeriodeIuran) {
  periodeDiedit.value = item
  statePeriode.nama_periode = item.nama_periode
  statePeriode.tanggal_mulai = keInputTanggalWib(item.tanggal_mulai)
  statePeriode.tanggal_jatuh_tempo = keInputTanggalWib(item.tanggal_jatuh_tempo)
  galatModalForm.value = ''
  galatServerForm.value = {}
  modalFormTerbuka.value = true
}

async function simpanPeriode(_e: FormSubmitEvent<IsianPeriode>) {
  menyimpanPeriode.value = true
  galatModalForm.value = ''
  galatServerForm.value = {}
  try {
    if (periodeDiedit.value) {
      await iuranApi.ubahPeriode(periodeDiedit.value.id_periode, {
        nama_periode: statePeriode.nama_periode.trim(),
        tanggal_mulai: statePeriode.tanggal_mulai,
        tanggal_jatuh_tempo: statePeriode.tanggal_jatuh_tempo
      })
      toast.add({ title: 'Periode iuran berhasil diperbarui.', color: 'success' })
    } else {
      await iuranApi.tambahPeriode({
        nama_periode: statePeriode.nama_periode.trim(),
        tanggal_mulai: statePeriode.tanggal_mulai,
        tanggal_jatuh_tempo: statePeriode.tanggal_jatuh_tempo
      })
      toast.add({ title: 'Periode iuran baru berhasil dibuat.', color: 'success' })
    }
    modalFormTerbuka.value = false
    await refresh()
  } catch (e) {
    if (!isApiError(e)) {
      galatModalForm.value = 'Terjadi kesalahan tak terduga. Silakan coba lagi.'
      return
    }
    galatServerForm.value = e.galat
    if (Object.keys(e.galat).length === 0 || e.status !== 400) {
      galatModalForm.value = e.message
    }
  } finally {
    menyimpanPeriode.value = false
  }
}

// --- Hapus Periode (409 bila sudah memiliki tagihan) ---
const menghapusId = ref<string | null>(null)
const galatAksi = ref('')

async function konfirmasiHapus(item: PeriodeIuran) {
  const setuju = await konfirmasi({
    judul: 'Hapus Periode Iuran?',
    pesan: `Periode "${item.nama_periode}" akan dihapus. Periode yang sudah memiliki tagihan tidak dapat dihapus.`,
    labelYa: 'Ya, Hapus',
    jenis: 'bahaya'
  })
  if (!setuju) return

  menghapusId.value = item.id_periode
  galatAksi.value = ''
  try {
    const res = await iuranApi.hapusPeriode(item.id_periode)
    toast.add({ title: res.data.pesan || 'Periode berhasil dihapus.', color: 'success' })
    await refresh()
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal menghapus periode iuran.'
  } finally {
    menghapusId.value = null
  }
}

// --- Modal Buat Tagihan (POST /tagihan) ---
const modalGenerateTerbuka = ref(false)
const periodeTargetGenerate = ref<PeriodeIuran | null>(null)
const daftarKategoriAktif = ref<KategoriIuran[]>([])
const memuatKategoriAktif = ref(false)
const idKategoriDipilih = ref('')
const menggenerate = ref(false)
const galatGenerate = ref('')
const hasilGenerate = ref<GenerateTagihanRespons | null>(null)

const opsiKategoriAktif = computed(() =>
  daftarKategoriAktif.value.map(k => ({
    label: `${k.nama_kategori} — ${rupiah(k.nominal)} (${k.jenis_iuran})`,
    value: k.id_kategori
  }))
)

async function bukaModalGenerate(periode: PeriodeIuran) {
  periodeTargetGenerate.value = periode
  hasilGenerate.value = null
  galatGenerate.value = ''
  idKategoriDipilih.value = ''
  modalGenerateTerbuka.value = true

  memuatKategoriAktif.value = true
  try {
    const res = await iuranApi.daftarKategori({ aktif: true, limit: 100 })
    daftarKategoriAktif.value = res.data
    if (res.data.length > 0) {
      idKategoriDipilih.value = res.data[0]!.id_kategori
    }
  } catch (e) {
    galatGenerate.value = isApiError(e) ? e.message : 'Gagal memuat kategori iuran aktif.'
  } finally {
    memuatKategoriAktif.value = false
  }
}

async function jalankanGenerateTagihan() {
  if (!periodeTargetGenerate.value || !idKategoriDipilih.value) return
  menggenerate.value = true
  galatGenerate.value = ''
  try {
    const res = await iuranApi.generateTagihan({
      id_periode: periodeTargetGenerate.value.id_periode,
      id_kategori: idKategoriDipilih.value
    })
    hasilGenerate.value = res.data
    toast.add({
      title: `${res.data.tagihan_dibuat} tagihan dibuat (${res.data.tagihan_dilewati} dilewati).`,
      color: 'success'
    })
  } catch (e) {
    galatGenerate.value = isApiError(e) ? e.message : 'Gagal membuat tagihan periode.'
  } finally {
    menggenerate.value = false
  }
}

// Titipkan filter periode & kategori lewat memori (tanpa UUID di URL) saat menuju Status Pembayaran
const tagihanFilterAwal = useState<{ id_periode?: string, id_kategori?: string, status?: string, q?: string } | null>(
  'tagihan-filter-awal',
  () => null
)

async function bukaStatusTagihanPeriode() {
  if (hasilGenerate.value) {
    tagihanFilterAwal.value = {
      id_periode: hasilGenerate.value.id_periode,
      id_kategori: hasilGenerate.value.id_kategori
    }
  }
  modalGenerateTerbuka.value = false
  await navigateTo('/iuran/tagihan')
}
</script>
