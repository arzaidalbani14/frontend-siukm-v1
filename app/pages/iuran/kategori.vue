<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Kategori Iuran"
      deskripsi="Kelola jenis dan besaran nominal iuran komunitas (kategori tidak dapat dihapus, cukup dinonaktifkan)"
    >
      <template #aksi>
        <UButton icon="i-lucide-plus" label="Tambah Kategori" @click="bukaModalTambah" />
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
        pesan-kosong="Belum ada kategori iuran yang sesuai dengan filter."
        kunci="id_kategori"
        @update:page="page = $event"
        @ulang="refresh"
      >
        <template #filter>
          <USelect
            v-model="filterJenis"
            :items="opsiFilterJenis"
            value-key="value"
            label-key="label"
            class="w-full sm:w-44"
            aria-label="Filter jenis iuran"
          />
          <USelect
            v-model="filterAktif"
            :items="opsiFilterAktif"
            value-key="value"
            label-key="label"
            class="w-full sm:w-44"
            aria-label="Filter status kategori"
          />
          <UButton
            v-if="filterJenis !== 'SEMUA' || filterAktif !== 'SEMUA'"
            color="neutral"
            variant="ghost"
            size="sm"
            icon="i-lucide-x"
            label="Reset"
            @click="resetFilter"
          />
        </template>

        <template #sel-nama_kategori="{ baris }">
          <div>
            <p class="font-semibold text-highlighted">
              {{ baris.nama_kategori }}
            </p>
            <p class="text-xs text-muted">
              {{ baris.deskripsi || 'Tanpa deskripsi' }}
            </p>
          </div>
        </template>

        <template #sel-jenis_iuran="{ baris }">
          <UBadge color="info" variant="subtle" :label="labelJenis(baris.jenis_iuran as JenisIuran)" />
        </template>

        <template #sel-nominal="{ baris }">
          <span class="font-semibold text-default">
            {{ rupiah(baris.nominal as string) }}
          </span>
        </template>

        <template #sel-status_aktif="{ baris }">
          <StatusBadge :status="baris.status_aktif ? 'AKTIF' : 'NONAKTIF'" />
        </template>

        <!-- KF-08.1: Kategori hanya diubah atau dinonaktifkan/diaktifkan, tanpa tombol hapus -->
        <template #aksi="{ baris }">
          <div class="flex flex-wrap items-center justify-end gap-1">
            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              icon="i-lucide-pencil"
              label="Ubah"
              @click="bukaModalUbah(baris as unknown as KategoriIuran)"
            />
            <UButton
              :color="baris.status_aktif ? 'warning' : 'success'"
              variant="soft"
              size="xs"
              :icon="baris.status_aktif ? 'i-lucide-ban' : 'i-lucide-circle-check'"
              :label="baris.status_aktif ? 'Nonaktifkan' : 'Aktifkan'"
              :loading="mengubahStatusId === baris.id_kategori"
              @click="konfirmasiAlihStatus(baris as unknown as KategoriIuran)"
            />
          </div>
        </template>
      </DataTable>
    </UCard>

    <!-- Modal Tambah / Ubah Kategori Iuran -->
    <UModal
      v-model:open="modalTerbuka"
      :title="kategoriDiedit ? 'Ubah Kategori Iuran' : 'Tambah Kategori Iuran'"
      :description="kategoriDiedit
        ? 'Mengubah nominal tidak mengubah tagihan yang sudah dibuat sebelumnya.'
        : 'Tentukan nama, jenis, dan nominal iuran baru.'"
    >
      <template #body>
        <UAlert
          v-if="galatModal"
          class="mb-4"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :description="galatModal"
        />

        <UForm :schema="skema" :state="state" class="space-y-4" @submit="simpanKategori">
          <FormField
            name="nama_kategori"
            label="Nama kategori"
            required
            :error="galatServer.nama_kategori"
          >
            <UInput
              v-model="state.nama_kategori"
              placeholder="Contoh: Iuran Bulanan"
              class="w-full"
            />
          </FormField>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              name="jenis_iuran"
              label="Jenis iuran"
              required
              :error="galatServer.jenis_iuran"
            >
              <USelect
                v-model="state.jenis_iuran"
                :items="opsiJenis"
                value-key="value"
                label-key="label"
                class="w-full"
              />
            </FormField>

            <FormField
              name="nominal"
              label="Nominal (Rp)"
              required
              help="Tanpa titik/koma ribuan. Contoh: 20000"
              :error="galatServer.nominal"
            >
              <UInput
                v-model="state.nominal"
                inputmode="decimal"
                placeholder="20000"
                class="w-full"
              />
            </FormField>
          </div>

          <FormField
            name="deskripsi"
            label="Deskripsi"
            help="Opsional."
            :error="galatServer.deskripsi"
          >
            <UTextarea
              v-model="state.deskripsi"
              :rows="3"
              placeholder="Penjelasan singkat peruntukan iuran..."
              class="w-full"
            />
          </FormField>

          <div class="flex justify-end gap-2 border-t border-default pt-4">
            <UButton type="button" color="neutral" variant="outline" label="Batal" @click="modalTerbuka = false" />
            <UButton
              type="submit"
              icon="i-lucide-check"
              :label="kategoriDiedit ? 'Simpan Perubahan' : 'Buat Kategori'"
              :loading="menyimpan"
            />
          </div>
        </UForm>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { iuranApi } from '~/api/iuran'
import { validasiNominalInput } from '~/utils/laporan'
import type { KolomTabel } from '~/components/DataTable.vue'
import type { JenisIuran, KategoriIuran } from '#shared/types/entitas'

// KF-08.1: CRUD kategori iuran lewat modal; kategori dinonaktifkan, bukan dihapus.
definePageMeta({ permissions: ['IURAN_KELOLA'] })
useHead({ title: 'Kategori Iuran' })

const { rupiah } = useFormat()
const { konfirmasi } = useConfirm()
const toast = useToast()

const filterJenis = ref<'SEMUA' | JenisIuran>('SEMUA')
const filterAktif = ref<'SEMUA' | 'AKTIF' | 'NONAKTIF'>('SEMUA')
const page = ref(1)
const limit = 20

const opsiJenis: { label: string, value: JenisIuran }[] = [
  { label: 'Bulanan', value: 'BULANAN' },
  { label: 'Tahunan', value: 'TAHUNAN' },
  { label: 'Insidental', value: 'INSIDENTAL' }
]

const opsiFilterJenis = [
  { label: 'Semua Jenis', value: 'SEMUA' },
  ...opsiJenis
]

const opsiFilterAktif = [
  { label: 'Semua Status', value: 'SEMUA' },
  { label: 'Aktif', value: 'AKTIF' },
  { label: 'Nonaktif', value: 'NONAKTIF' }
]

function labelJenis(jenis: JenisIuran): string {
  if (jenis === 'BULANAN') return 'Bulanan'
  if (jenis === 'TAHUNAN') return 'Tahunan'
  return 'Insidental'
}

function resetFilter() {
  filterJenis.value = 'SEMUA'
  filterAktif.value = 'SEMUA'
  page.value = 1
}

watch([filterJenis, filterAktif], () => {
  page.value = 1
})

const kolom: KolomTabel[] = [
  { key: 'nama_kategori', label: 'Kategori Iuran' },
  { key: 'jenis_iuran', label: 'Jenis' },
  { key: 'nominal', label: 'Nominal' },
  { key: 'status_aktif', label: 'Status' }
]

const { data: hasil, pending, error, refresh } = await useApi(
  'kategori-iuran-daftar',
  () => iuranApi.daftarKategori({
    jenis: filterJenis.value === 'SEMUA' ? undefined : filterJenis.value,
    aktif: filterAktif.value === 'SEMUA' ? undefined : filterAktif.value === 'AKTIF',
    page: page.value,
    limit
  }),
  { watch: [filterJenis, filterAktif, page] }
)

const daftarBaris = computed(() => (hasil.value?.data ?? []) as unknown as Record<string, unknown>[])

const modalTerbuka = ref(false)
const kategoriDiedit = ref<KategoriIuran | null>(null)
const menyimpan = ref(false)
const galatModal = ref('')
const galatServer = ref<Record<string, string>>({})

const skema = z.object({
  nama_kategori: z.string().trim().min(2, 'Nama kategori minimal 2 karakter').max(100, 'Nama kategori maksimal 100 karakter'),
  jenis_iuran: z.enum(['BULANAN', 'TAHUNAN', 'INSIDENTAL']),
  nominal: z.string().trim().refine(
    v => validasiNominalInput(v, false),
    'Masukkan angka valid tanpa titik/koma ribuan (maks. 2 desimal)'
  ),
  deskripsi: z.string().trim().max(500, 'Deskripsi maksimal 500 karakter')
})
type Isian = z.output<typeof skema>

const state = reactive<Isian>({
  nama_kategori: '',
  jenis_iuran: 'BULANAN',
  nominal: '',
  deskripsi: ''
})

function bukaModalTambah() {
  kategoriDiedit.value = null
  state.nama_kategori = ''
  state.jenis_iuran = 'BULANAN'
  state.nominal = ''
  state.deskripsi = ''
  galatModal.value = ''
  galatServer.value = {}
  modalTerbuka.value = true
}

function bukaModalUbah(item: KategoriIuran) {
  kategoriDiedit.value = item
  state.nama_kategori = item.nama_kategori
  state.jenis_iuran = item.jenis_iuran
  // Hilangkan .00 di ujung untuk kemudahan edit, tetap kirim format desimal valid
  state.nominal = item.nominal.replace(/\.00$/, '')
  state.deskripsi = item.deskripsi ?? ''
  galatModal.value = ''
  galatServer.value = {}
  modalTerbuka.value = true
}

async function simpanKategori(_e: FormSubmitEvent<Isian>) {
  menyimpan.value = true
  galatModal.value = ''
  galatServer.value = {}
  try {
    if (kategoriDiedit.value) {
      await iuranApi.ubahKategori(kategoriDiedit.value.id_kategori, {
        nama_kategori: state.nama_kategori.trim(),
        jenis_iuran: state.jenis_iuran,
        nominal: state.nominal.trim(),
        deskripsi: state.deskripsi.trim() || null
      })
      toast.add({ title: 'Kategori iuran berhasil diperbarui.', color: 'success' })
    } else {
      await iuranApi.tambahKategori({
        nama_kategori: state.nama_kategori.trim(),
        jenis_iuran: state.jenis_iuran,
        nominal: state.nominal.trim(),
        ...(state.deskripsi.trim() ? { deskripsi: state.deskripsi.trim() } : {})
      })
      toast.add({ title: 'Kategori iuran baru berhasil dibuat.', color: 'success' })
    }
    modalTerbuka.value = false
    await refresh()
  } catch (e) {
    if (!isApiError(e)) {
      galatModal.value = 'Terjadi kesalahan tak terduga. Silakan coba lagi.'
      return
    }
    galatServer.value = e.galat
    if (Object.keys(e.galat).length === 0 || e.status !== 400) {
      galatModal.value = e.message
    }
  } finally {
    menyimpan.value = false
  }
}

const mengubahStatusId = ref<string | null>(null)
const galatAksi = ref('')

async function konfirmasiAlihStatus(item: KategoriIuran) {
  const statusBaru = !item.status_aktif
  const setuju = await konfirmasi({
    judul: statusBaru ? 'Aktifkan Kategori Iuran?' : 'Nonaktifkan Kategori Iuran?',
    pesan: statusBaru
      ? `Kategori "${item.nama_kategori}" akan diaktifkan kembali dan dapat dipakai untuk membuat tagihan baru.`
      : `Kategori "${item.nama_kategori}" tidak akan bisa dipakai untuk generate tagihan baru. Tagihan yang sudah ada tetap berjalan.`,
    labelYa: statusBaru ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
    jenis: statusBaru ? 'biasa' : 'bahaya'
  })
  if (!setuju) return

  mengubahStatusId.value = item.id_kategori
  galatAksi.value = ''
  try {
    await iuranApi.ubahKategori(item.id_kategori, { status_aktif: statusBaru })
    toast.add({
      title: statusBaru ? 'Kategori iuran diaktifkan.' : 'Kategori iuran dinonaktifkan.',
      color: 'success'
    })
    await refresh()
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal mengubah status kategori.'
  } finally {
    mengubahStatusId.value = null
  }
}
</script>
