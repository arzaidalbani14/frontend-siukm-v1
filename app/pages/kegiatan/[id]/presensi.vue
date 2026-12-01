<template>
  <div class="space-y-6">
    <HeaderHalaman
      :judul="rekap ? `Presensi: ${rekap.kegiatan.nama_kegiatan}` : 'Presensi Kegiatan'"
      :deskripsi="rekap ? `Pelaksanaan: ${tanggalWaktu(rekap.kegiatan.tanggal_mulai)}` : 'Catat, koreksi, dan unduh rekap kehadiran anggota aktif'"
      :breadcrumb="[
        { label: 'Daftar Kegiatan', to: '/kegiatan' },
        { label: rekap?.kegiatan.nama_kegiatan ?? 'Detail Kegiatan', to: `/kegiatan/${idKegiatan}` },
        { label: 'Presensi' }
      ]"
    >
      <template v-if="rekap" #aksi>
        <PermissionGate :permissions="['LAPORAN_PRESENSI']">
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            icon="i-lucide-file-text"
            label="Unduh PDF"
            :loading="mengunduhFormat === 'pdf'"
            :disabled="mengunduhFormat !== null"
            @click="unduhRekap('pdf')"
          />
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            icon="i-lucide-file-spreadsheet"
            label="Unduh Excel"
            :loading="mengunduhFormat === 'xlsx'"
            :disabled="mengunduhFormat !== null"
            @click="unduhRekap('xlsx')"
          />
        </PermissionGate>
      </template>
    </HeaderHalaman>

    <UAlert
      v-if="galatAksi"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :description="galatAksi"
    />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Gagal memuat data presensi kegiatan"
      :description="error.message"
      :actions="[{ label: 'Coba lagi', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <template v-else-if="pending && !rekap">
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <StatCard v-for="n in 5" :key="n" label="" nilai="" memuat />
      </div>
      <UCard><USkeleton class="h-64 w-full" /></UCard>
    </template>

    <template v-else-if="rekap">
      <!-- Ringkasan Kehadiran -->
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Hadir"
          :nilai="rekap.ringkasan.jumlah_hadir"
          :deskripsi="`dari ${rekap.ringkasan.total_anggota_aktif} anggota aktif`"
          ikon="i-lucide-user-check"
          warna="success"
        />
        <StatCard
          label="Izin"
          :nilai="rekap.ringkasan.jumlah_izin"
          ikon="i-lucide-info"
          warna="info"
        />
        <StatCard
          label="Sakit"
          :nilai="rekap.ringkasan.jumlah_sakit"
          ikon="i-lucide-thermometer"
          warna="warning"
        />
        <StatCard
          label="Alpa"
          :nilai="rekap.ringkasan.jumlah_alpa"
          ikon="i-lucide-user-x"
          warna="error"
        />
        <StatCard
          class="col-span-2 sm:col-span-1"
          label="Persentase Hadir"
          :nilai="persen(rekap.ringkasan.persentase_kehadiran)"
          :deskripsi="`${belumTercatat} belum tercatat`"
          ikon="i-lucide-percent"
          warna="primary"
        />
      </div>

      <!-- Tabel Pencatatan & Koreksi Presensi -->
      <UCard>
        <DataTable
          :kolom="kolom"
          :baris="barisTersaring"
          pencarian
          :q="qCari"
          placeholder-cari="Cari nama atau nomor anggota..."
          pesan-kosong="Tidak ada anggota yang sesuai dengan filter."
          kunci="id_anggota"
          @update:q="qCari = $event"
        >
          <template #filter>
            <USelect
              v-model="filterKehadiran"
              :items="opsiFilterKehadiran"
              value-key="value"
              label-key="label"
              class="w-full sm:w-48"
              aria-label="Filter status kehadiran"
            />
          </template>

          <template #sel-nama="{ baris }">
            <div>
              <p class="font-medium text-highlighted">
                {{ baris.nama }}
              </p>
              <p class="text-xs text-muted">
                {{ baris.nomor_anggota || 'Tanpa nomor anggota' }}
              </p>
            </div>
          </template>

          <template #sel-status="{ baris }">
            <StatusBadge
              v-if="(baris as unknown as RekapKegiatanAnggotaItem).presensi"
              :status="(baris as unknown as RekapKegiatanAnggotaItem).presensi!.status_kehadiran"
            />
            <UBadge v-else color="neutral" variant="outline" label="Belum tercatat" />
          </template>

          <template #sel-metode="{ baris }">
            <template v-if="(baris as unknown as RekapKegiatanAnggotaItem).presensi">
              <span class="text-xs text-default">
                {{ (baris as unknown as RekapKegiatanAnggotaItem).presensi!.metode_presensi === 'MANDIRI' ? 'Mandiri' : 'Manual Admin' }}
              </span>
              <p class="text-xs text-muted">
                {{ tanggalWaktu((baris as unknown as RekapKegiatanAnggotaItem).presensi!.waktu_presensi) }}
              </p>
            </template>
            <span v-else class="text-xs text-muted">-</span>
          </template>

          <template v-if="punya('PRESENSI_KELOLA')" #aksi="{ baris }">
            <div class="flex flex-wrap items-center justify-end gap-1">
              <UButton
                v-for="opsi in tombolStatus"
                :key="opsi.nilai"
                size="xs"
                :color="statusSaatIni(baris as unknown as RekapKegiatanAnggotaItem) === opsi.nilai ? opsi.warna : 'neutral'"
                :variant="statusSaatIni(baris as unknown as RekapKegiatanAnggotaItem) === opsi.nilai ? 'solid' : 'outline'"
                :loading="menyimpanId === baris.id_anggota && statusSedangDisimpan === opsi.nilai"
                :disabled="menyimpanId === baris.id_anggota || statusSaatIni(baris as unknown as RekapKegiatanAnggotaItem) === opsi.nilai"
                :label="opsi.label"
                @click="simpanPresensi(baris as unknown as RekapKegiatanAnggotaItem, opsi.nilai)"
              />
            </div>
          </template>
        </DataTable>
      </UCard>
    </template>
  </div>
</template>

<script setup lang="ts">
import { presensiApi } from '~/api/presensi'
import type { KolomTabel } from '~/components/DataTable.vue'
import type {
  FormatEkspor,
  RekapKegiatanAnggotaItem,
  StatusKehadiran
} from '#shared/types/entitas'

// KF-06.2, KF-07.1, KF-14.1: Rekap presensi satu kegiatan, catat manual, koreksi, dan ekspor.
definePageMeta({ permissions: ['PRESENSI_KELOLA', 'LAPORAN_PRESENSI'] })

const route = useRoute()
const idKegiatan = computed(() => String(route.params.id))

const { tanggalWaktu, persen, keInputTanggalWib } = useFormat()
const { punya } = usePermission()
const toast = useToast()

const { data: hasil, pending, error, refresh } = await useApi(
  () => `rekap-kegiatan-${idKegiatan.value}`,
  () => presensiApi.rekapKegiatan(idKegiatan.value),
  { watch: [idKegiatan] }
)

const rekap = computed(() => hasil.value?.data ?? null)

useHead({
  title: computed(() => (rekap.value ? `Presensi ${rekap.value.kegiatan.nama_kegiatan}` : 'Presensi Kegiatan'))
})

const belumTercatat = computed(() => {
  if (!rekap.value) return 0
  return rekap.value.daftar.filter(item => item.presensi === null).length
})

const qCari = ref('')
const filterKehadiran = ref<'SEMUA' | 'BELUM' | StatusKehadiran>('SEMUA')

const opsiFilterKehadiran = [
  { label: 'Semua Anggota', value: 'SEMUA' },
  { label: 'Belum Tercatat', value: 'BELUM' },
  { label: 'Hadir', value: 'HADIR' },
  { label: 'Izin', value: 'IZIN' },
  { label: 'Sakit', value: 'SAKIT' },
  { label: 'Alpa', value: 'ALPA' }
]

const kolom: KolomTabel[] = [
  { key: 'nama', label: 'Anggota' },
  { key: 'status', label: 'Status Kehadiran' },
  { key: 'metode', label: 'Metode & Waktu' }
]

const barisTersaring = computed(() => {
  const daftar = rekap.value?.daftar ?? []
  const kata = qCari.value.trim().toLowerCase()

  return daftar
    .filter((item) => {
      if (filterKehadiran.value === 'BELUM' && item.presensi !== null) return false
      if (
        filterKehadiran.value !== 'SEMUA'
        && filterKehadiran.value !== 'BELUM'
        && item.presensi?.status_kehadiran !== filterKehadiran.value
      ) {
        return false
      }
      if (!kata) return true
      return (
        item.nama.toLowerCase().includes(kata)
        || (item.nomor_anggota ?? '').toLowerCase().includes(kata)
      )
    }) as unknown as Record<string, unknown>[]
})

const tombolStatus: {
  nilai: StatusKehadiran
  label: string
  warna: 'success' | 'info' | 'warning' | 'error'
}[] = [
  { nilai: 'HADIR', label: 'Hadir', warna: 'success' },
  { nilai: 'IZIN', label: 'Izin', warna: 'info' },
  { nilai: 'SAKIT', label: 'Sakit', warna: 'warning' },
  { nilai: 'ALPA', label: 'Alpa', warna: 'error' }
]

function statusSaatIni(item: RekapKegiatanAnggotaItem): StatusKehadiran | null {
  return item.presensi?.status_kehadiran ?? null
}

const menyimpanId = ref<string | null>(null)
const statusSedangDisimpan = ref<StatusKehadiran | null>(null)
const galatAksi = ref('')

async function simpanPresensi(item: RekapKegiatanAnggotaItem, statusBaru: StatusKehadiran) {
  if (item.presensi?.status_kehadiran === statusBaru) return

  menyimpanId.value = item.id_anggota
  statusSedangDisimpan.value = statusBaru
  galatAksi.value = ''

  try {
    if (item.presensi === null) {
      await presensiApi.catat(idKegiatan.value, {
        id_anggota: item.id_anggota,
        status_kehadiran: statusBaru
      })
    } else {
      await presensiApi.koreksi(idKegiatan.value, {
        id_anggota: item.id_anggota,
        status_kehadiran: statusBaru
      })
    }
    await refresh()
  } catch (e) {
    // Bila 409 (mis. anggota baru saja check-in mandiri), muat ulang daftar
    if (isApiError(e) && e.status === 409) {
      await refresh()
    } else {
      galatAksi.value = isApiError(e) ? e.message : 'Gagal menyimpan presensi anggota.'
    }
  } finally {
    menyimpanId.value = null
    statusSedangDisimpan.value = null
  }
}

const mengunduhFormat = ref<FormatEkspor | null>(null)

async function unduhRekap(format: FormatEkspor) {
  if (!rekap.value) return
  mengunduhFormat.value = format
  galatAksi.value = ''
  try {
    // docs/fe.md 12.2: `awal` dan `akhir` tetap wajib dikirim meskipun `id_kegiatan` diisi.
    const tgl = keInputTanggalWib(rekap.value.kegiatan.tanggal_mulai) || keInputTanggalWib(new Date())
    await presensiApi.ekspor({
      format,
      id_kegiatan: idKegiatan.value,
      awal: tgl,
      akhir: tgl
    })
    toast.add({ title: `Rekap presensi (${format.toUpperCase()}) berhasil diunduh.`, color: 'success' })
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal mengunduh berkas rekap presensi.'
  } finally {
    mengunduhFormat.value = null
  }
}
</script>
