<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Daftar Kegiatan"
      :deskripsi="punya('KEGIATAN_KELOLA')
        ? 'Kelola jadwal kegiatan komunitas, sesi presensi, dan pembaruan status pelaksanaan'
        : 'Jadwal kegiatan komunitas dan presensi kehadiran mandiri'"
    >
      <template #aksi>
        <PermissionGate :permissions="['KEGIATAN_KELOLA']">
          <UButton to="/kegiatan/tambah" icon="i-lucide-calendar-plus" label="Tambah Kegiatan" />
        </PermissionGate>
      </template>
    </HeaderHalaman>

    <KeanggotaanNonaktif
      v-if="auth.pengguna?.status_keanggotaan === 'NONAKTIF'"
      ringkas
      pesan="Keanggotaan Anda sedang tidak aktif. Anda tetap dapat melihat daftar kegiatan, namun check-in kehadiran tidak dapat dilakukan."
    />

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
        pencarian
        :q="qInput"
        placeholder-cari="Cari nama atau lokasi kegiatan..."
        pesan-kosong="Belum ada kegiatan yang sesuai dengan filter."
        kunci="id_kegiatan"
        @update:q="qInput = $event"
        @update:page="page = $event"
        @ulang="refresh"
      >
        <template #filter>
          <USelect
            v-model="filterStatus"
            :items="opsiStatus"
            value-key="value"
            label-key="label"
            class="w-full sm:w-44"
            aria-label="Filter status kegiatan"
          />
          <UInput
            v-model="filterDari"
            type="date"
            class="w-full sm:w-40"
            aria-label="Dari tanggal"
          />
          <UInput
            v-model="filterSampai"
            type="date"
            class="w-full sm:w-40"
            aria-label="Sampai tanggal"
          />
          <USelect
            v-model="urut"
            :items="opsiUrut"
            value-key="value"
            label-key="label"
            class="w-full sm:w-36"
            aria-label="Urutan kegiatan"
          />
          <UButton
            v-if="adaFilterAktif"
            color="neutral"
            variant="ghost"
            size="sm"
            icon="i-lucide-x"
            label="Reset"
            @click="resetFilter"
          />
        </template>

        <template #sel-nama_kegiatan="{ baris }">
          <div class="space-y-0.5">
            <NuxtLink
              :to="urlKegiatan(baris.nama_kegiatan as string)"
              class="font-semibold text-primary hover:underline"
              @click="ingatKegiatan(baris.nama_kegiatan as string, baris.id_kegiatan as string)"
            >
              {{ baris.nama_kegiatan }}
            </NuxtLink>
            <p class="text-xs text-muted">
              {{ baris.lokasi || 'Lokasi belum ditentukan' }}
            </p>
          </div>
        </template>

        <template #sel-jadwal="{ baris }">
          <div class="text-xs sm:text-sm">
            <p class="text-default">
              {{ tanggalWaktu(baris.tanggal_mulai as string) }}
            </p>
            <p class="text-xs text-muted">
              s.d. {{ tanggalWaktu(baris.tanggal_selesai as string) }}
            </p>
          </div>
        </template>

        <template #sel-status_kegiatan="{ baris }">
          <div class="flex flex-wrap items-center gap-1.5">
            <StatusBadge :status="baris.status_kegiatan as string" />
            <UBadge
              v-if="baris.sudah_presensi === true || sudahCheckinIds.has(baris.id_kegiatan as string)"
              color="success"
              variant="subtle"
              size="xs"
              label="Sudah Presensi"
            />
            <UBadge
              v-else-if="baris.sesi_presensi_dibuka"
              color="success"
              variant="outline"
              size="xs"
              label="Presensi Dibuka"
            />
          </div>
        </template>

        <template #sel-dibuat_oleh="{ baris }">
          <span class="text-xs text-muted">
            {{ (baris.dibuat_oleh as { nama?: string } | undefined)?.nama ?? '-' }}
          </span>
        </template>

        <template #aksi="{ baris }">
          <div class="flex flex-wrap items-center justify-end gap-1">
            <PermissionGate :permissions="['PRESENSI_MANDIRI']">
              <UButton
                v-if="baris.sesi_presensi_dibuka && !baris.sudah_presensi && !sudahCheckinIds.has(baris.id_kegiatan as string)"
                color="primary"
                size="xs"
                icon="i-lucide-check"
                label="Check-in"
                :loading="checkinId === baris.id_kegiatan"
                :disabled="checkinId !== null || auth.pengguna?.status_keanggotaan === 'NONAKTIF'"
                @click="checkinCepat(baris.id_kegiatan as string)"
              />
            </PermissionGate>
            <UButton
              :to="urlKegiatan(baris.nama_kegiatan as string)"
              color="neutral"
              variant="ghost"
              size="xs"
              icon="i-lucide-eye"
              label="Detail"
              @click="ingatKegiatan(baris.nama_kegiatan as string, baris.id_kegiatan as string)"
            />
            <PermissionGate :permissions="['PRESENSI_KELOLA', 'LAPORAN_PRESENSI']">
              <UButton
                :to="urlKegiatan(baris.nama_kegiatan as string, 'presensi')"
                color="primary"
                variant="soft"
                size="xs"
                icon="i-lucide-clipboard-check"
                label="Presensi"
                @click="ingatKegiatan(baris.nama_kegiatan as string, baris.id_kegiatan as string)"
              />
            </PermissionGate>
            <PermissionGate :permissions="['KEGIATAN_KELOLA']">
              <UButton
                :to="urlKegiatan(baris.nama_kegiatan as string, 'ubah')"
                color="neutral"
                variant="ghost"
                size="xs"
                icon="i-lucide-pencil"
                aria-label="Ubah kegiatan"
                @click="ingatKegiatan(baris.nama_kegiatan as string, baris.id_kegiatan as string)"
              />
              <UButton
                color="error"
                variant="ghost"
                size="xs"
                icon="i-lucide-trash-2"
                :loading="menghapusId === baris.id_kegiatan"
                aria-label="Hapus kegiatan"
                @click="konfirmasiHapus(baris as unknown as KegiatanItem)"
              />
            </PermissionGate>
          </div>
        </template>
      </DataTable>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import { kegiatanApi } from '~/api/kegiatan'
import { presensiApi } from '~/api/presensi'
import KeanggotaanNonaktif from '~/components/KeanggotaanNonaktif.vue'
import { useIngatKegiatan } from '~/composables/useKegiatanDariNama'
import { urlKegiatan } from '~/utils/kegiatan'
import type { KolomTabel } from '~/components/DataTable.vue'
import type { KegiatanItem, StatusKegiatan } from '#shared/types/entitas'

// KF-04.1, KF-04.2, KF-04.3, KF-06.1: Daftar kegiatan (Admin & Anggota) beserta check-in cepat.
definePageMeta({ permissions: ['KEGIATAN_LIHAT', 'KEGIATAN_KELOLA'] })
useHead({ title: 'Daftar Kegiatan' })

const auth = useAuthStore()
const { tanggalWaktu } = useFormat()
const { punya } = usePermission()
const ingatKegiatan = useIngatKegiatan()
const { konfirmasi } = useConfirm()
const toast = useToast()

const qInput = ref('')
const qDebounced = refDebounced(qInput, 350)
const filterStatus = ref<'SEMUA' | StatusKegiatan>('SEMUA')
const filterDari = ref('')
const filterSampai = ref('')
const urut = ref<'terbaru' | 'terlama'>('terbaru')
const page = ref(1)
const limit = 20

const opsiStatus = [
  { label: 'Semua Status', value: 'SEMUA' },
  { label: 'Terjadwal', value: 'TERJADWAL' },
  { label: 'Berlangsung', value: 'BERLANGSUNG' },
  { label: 'Selesai', value: 'SELESAI' },
  { label: 'Dibatalkan', value: 'DIBATALKAN' }
]

const opsiUrut = [
  { label: 'Terbaru', value: 'terbaru' },
  { label: 'Terlama', value: 'terlama' }
]

const adaFilterAktif = computed(() =>
  Boolean(qInput.value.trim() || filterStatus.value !== 'SEMUA' || filterDari.value || filterSampai.value || urut.value !== 'terbaru')
)

function resetFilter() {
  qInput.value = ''
  filterStatus.value = 'SEMUA'
  filterDari.value = ''
  filterSampai.value = ''
  urut.value = 'terbaru'
  page.value = 1
}

watch([qDebounced, filterStatus, filterDari, filterSampai, urut], () => {
  page.value = 1
})

const kolom = computed<KolomTabel[]>(() => [
  { key: 'nama_kegiatan', label: 'Kegiatan' },
  { key: 'jadwal', label: 'Jadwal (WIB)' },
  { key: 'status_kegiatan', label: 'Status' },
  ...(punya('KEGIATAN_KELOLA') ? [{ key: 'dibuat_oleh', label: 'Pembuat' }] : [])
])

const { data: hasil, pending, error, refresh } = await useApi(
  'kegiatan-daftar',
  () => kegiatanApi.daftar({
    q: qDebounced.value.trim() || undefined,
    status: filterStatus.value === 'SEMUA' ? undefined : filterStatus.value,
    dari: filterDari.value || undefined,
    sampai: filterSampai.value || undefined,
    urut: urut.value,
    page: page.value,
    limit
  }),
  { watch: [qDebounced, filterStatus, filterDari, filterSampai, urut, page] }
)

const daftarBaris = computed(() => (hasil.value?.data ?? []) as unknown as Record<string, unknown>[])

const menghapusId = ref<string | null>(null)
const checkinId = ref<string | null>(null)
const sudahCheckinIds = ref(new Set<string>())
const galatAksi = ref('')

async function checkinCepat(idKegiatan: string) {
  checkinId.value = idKegiatan
  galatAksi.value = ''
  try {
    await presensiApi.checkin(idKegiatan)
    const baru = new Set(sudahCheckinIds.value)
    baru.add(idKegiatan)
    sudahCheckinIds.value = baru
    toast.add({ title: 'Check-in kehadiran berhasil dicatat.', color: 'success' })
    await refresh()
  } catch (e) {
    if (isApiError(e) && e.status === 409) {
      const baru = new Set(sudahCheckinIds.value)
      baru.add(idKegiatan)
      sudahCheckinIds.value = baru
      await refresh()
    } else {
      galatAksi.value = isApiError(e) ? e.message : 'Gagal melakukan check-in kehadiran.'
    }
  } finally {
    checkinId.value = null
  }
}

async function konfirmasiHapus(kegiatan: KegiatanItem) {
  const setuju = await konfirmasi({
    judul: 'Hapus Kegiatan?',
    pesan: `Kegiatan "${kegiatan.nama_kegiatan}" akan dihapus permanen. Jika sudah memiliki presensi, ubah status menjadi Dibatalkan.`,
    labelYa: 'Ya, Hapus',
    jenis: 'bahaya'
  })
  if (!setuju) return

  menghapusId.value = kegiatan.id_kegiatan
  galatAksi.value = ''
  try {
    const res = await kegiatanApi.hapus(kegiatan.id_kegiatan)
    toast.add({ title: res.data.pesan || 'Kegiatan berhasil dihapus.', color: 'success' })
    await refresh()
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal menghapus kegiatan.'
  } finally {
    menghapusId.value = null
  }
}
</script>
