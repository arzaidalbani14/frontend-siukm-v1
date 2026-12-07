<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Rekap Kehadiran"
      deskripsi="Rekapitulasi kehadiran kegiatan berdasarkan rentang tanggal pelaksanaan"
    >
      <template #aksi>
        <PermissionGate :permissions="['LAPORAN_PRESENSI']">
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            icon="i-lucide-file-text"
            label="Unduh PDF"
            :loading="mengunduhFormat === 'pdf'"
            :disabled="!rentangValid || mengunduhFormat !== null"
            @click="unduhPeriode('pdf')"
          />
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            icon="i-lucide-file-spreadsheet"
            label="Unduh Excel"
            :loading="mengunduhFormat === 'xlsx'"
            :disabled="!rentangValid || mengunduhFormat !== null"
            @click="unduhPeriode('xlsx')"
          />
        </PermissionGate>
      </template>
    </HeaderHalaman>

    <!-- Filter Rentang Tanggal -->
    <UCard>
      <form class="flex flex-wrap items-end gap-3" @submit.prevent="terapkanRentang">
        <FormField name="awal" label="Tanggal awal" class="w-full sm:w-48">
          <UInput v-model="inputAwal" type="date" class="w-full" />
        </FormField>

        <FormField name="akhir" label="Tanggal akhir" class="w-full sm:w-48">
          <UInput v-model="inputAkhir" type="date" class="w-full" />
        </FormField>

        <div class="flex items-center gap-2">
          <UButton type="submit" icon="i-lucide-filter" label="Tampilkan" :loading="pending" />
          <UButton
            type="button"
            color="neutral"
            variant="outline"
            label="Bulan Ini"
            @click="setBulanIni"
          />
        </div>
      </form>

      <p v-if="pesanValidasiRentang" class="mt-2 text-xs text-error">
        {{ pesanValidasiRentang }}
      </p>
    </UCard>

    <UAlert
      v-if="galatUnduh"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :description="galatUnduh"
    />

    <!-- Ringkasan Periode -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label="Periode Rekap"
        :nilai="rekap ? `${tanggal(rekap.periode.awal)} - ${tanggal(rekap.periode.akhir)}` : '-'"
        deskripsi="Kegiatan dibatalkan tidak dihitung"
        ikon="i-lucide-calendar-range"
        warna="neutral"
        :memuat="pending && !rekap"
      />
      <StatCard
        label="Jumlah Kegiatan"
        :nilai="rekap?.ringkasan.jumlah_kegiatan ?? 0"
        deskripsi="Total kegiatan pada periode terpilih"
        ikon="i-lucide-calendar-check"
        warna="primary"
        :memuat="pending && !rekap"
      />
      <StatCard
        label="Rata-rata Kehadiran"
        :nilai="persen(rekap?.ringkasan.rata_rata_persentase_kehadiran)"
        deskripsi="Rata-rata persentase hadir per kegiatan"
        ikon="i-lucide-chart-column"
        warna="success"
        :memuat="pending && !rekap"
      />
    </div>

    <!-- Tabel Kegiatan dalam Periode -->
    <UCard>
      <DataTable
        :kolom="kolom"
        :baris="daftarBaris"
        :memuat="pending"
        :galat="error?.message ?? null"
        pesan-kosong="Tidak ada kegiatan pada rentang tanggal ini."
        kunci="id_kegiatan"
        @ulang="refresh"
      >
        <template #sel-nama_kegiatan="{ baris }">
          <NuxtLink
            :to="urlKegiatan(baris.nama_kegiatan as string, 'presensi')"
            class="font-semibold text-primary hover:underline"
            @click="ingatKegiatan(baris.nama_kegiatan as string, baris.id_kegiatan as string)"
          >
            {{ baris.nama_kegiatan }}
          </NuxtLink>
        </template>

        <template #sel-tanggal_mulai="{ baris }">
          {{ tanggalWaktu(baris.tanggal_mulai as string) }}
        </template>

        <template #sel-persentase_kehadiran="{ baris }">
          <span class="font-semibold text-primary">
            {{ persen(baris.persentase_kehadiran as number) }}
          </span>
        </template>

        <template #aksi="{ baris }">
          <UButton
            :to="urlKegiatan(baris.nama_kegiatan as string, 'presensi')"
            color="primary"
            variant="soft"
            size="xs"
            trailing-icon="i-lucide-arrow-right"
            label="Detail Presensi"
            @click="ingatKegiatan(baris.nama_kegiatan as string, baris.id_kegiatan as string)"
          />
        </template>
      </DataTable>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { presensiApi } from '~/api/presensi'
import { useIngatKegiatan } from '~/composables/useKegiatanDariNama'
import { urlKegiatan } from '~/utils/kegiatan'
import type { KolomTabel } from '~/components/DataTable.vue'
import type { FormatEkspor } from '#shared/types/entitas'

// KF-07.2, KF-14.1: Rekap presensi rentang tanggal dan ekspor PDF/Excel.
definePageMeta({ permissions: ['PRESENSI_KELOLA', 'LAPORAN_PRESENSI'] })
useHead({ title: 'Rekap Kehadiran' })

const { tanggal, tanggalWaktu, persen } = useFormat()
const ingatKegiatan = useIngatKegiatan()
const toast = useToast()

const defaultRentang = rentangBulanIniWib()
const inputAwal = ref(defaultRentang.awal)
const inputAkhir = ref(defaultRentang.akhir)

const awalAktif = ref(defaultRentang.awal)
const akhirAktif = ref(defaultRentang.akhir)
const pesanValidasiRentang = ref('')

const rentangValid = computed(() =>
  Boolean(awalAktif.value && akhirAktif.value && akhirAktif.value >= awalAktif.value)
)

function terapkanRentang() {
  if (!inputAwal.value || !inputAkhir.value) {
    pesanValidasiRentang.value = 'Tanggal awal dan tanggal akhir wajib diisi.'
    return
  }
  if (inputAkhir.value < inputAwal.value) {
    pesanValidasiRentang.value = 'Tanggal akhir tidak boleh sebelum tanggal awal.'
    return
  }
  pesanValidasiRentang.value = ''
  awalAktif.value = inputAwal.value
  akhirAktif.value = inputAkhir.value
}

function setBulanIni() {
  const baru = rentangBulanIniWib()
  inputAwal.value = baru.awal
  inputAkhir.value = baru.akhir
  terapkanRentang()
}

const kolom: KolomTabel[] = [
  { key: 'nama_kegiatan', label: 'Kegiatan' },
  { key: 'tanggal_mulai', label: 'Tanggal Pelaksanaan' },
  { key: 'jumlah_hadir', label: 'Hadir' },
  { key: 'jumlah_izin', label: 'Izin' },
  { key: 'jumlah_sakit', label: 'Sakit' },
  { key: 'jumlah_alpa', label: 'Alpa' },
  { key: 'persentase_kehadiran', label: 'Kehadiran' }
]

const { data: hasil, pending, error, refresh } = await useApi(
  'rekap-periode',
  () => presensiApi.rekapPeriode(awalAktif.value, akhirAktif.value),
  { watch: [awalAktif, akhirAktif] }
)

const rekap = computed(() => hasil.value?.data ?? null)
const daftarBaris = computed(() => (rekap.value?.kegiatan ?? []) as unknown as Record<string, unknown>[])

const mengunduhFormat = ref<FormatEkspor | null>(null)
const galatUnduh = ref('')

async function unduhPeriode(format: FormatEkspor) {
  if (!rentangValid.value) return
  mengunduhFormat.value = format
  galatUnduh.value = ''
  try {
    await presensiApi.ekspor({
      format,
      awal: awalAktif.value,
      akhir: akhirAktif.value
    })
    toast.add({ title: `Rekap periode (${format.toUpperCase()}) berhasil diunduh.`, color: 'success' })
  } catch (e) {
    galatUnduh.value = isApiError(e) ? e.message : 'Gagal mengunduh laporan rekap presensi.'
  } finally {
    mengunduhFormat.value = null
  }
}
</script>
