<template>
  <div class="space-y-6">
    <HeaderHalaman
      :judul="kegiatan?.nama_kegiatan ?? (apakahUuid(namaKegiatan) ? 'Detail Kegiatan' : namaKegiatan)"
      deskripsi="Informasi jadwal, ringkasan kehadiran, dan pengumuman terkait kegiatan"
      :breadcrumb="[
        { label: 'Daftar Kegiatan', to: '/kegiatan' },
        { label: kegiatan?.nama_kegiatan ?? (apakahUuid(namaKegiatan) ? 'Detail Kegiatan' : namaKegiatan) }
      ]"
    >
      <template v-if="kegiatan" #aksi>
        <PermissionGate :permissions="['PRESENSI_KELOLA', 'LAPORAN_PRESENSI']">
          <UButton
            :to="urlKegiatan(kegiatan.nama_kegiatan, 'presensi')"
            icon="i-lucide-clipboard-check"
            label="Kelola Presensi"
            size="sm"
          />
        </PermissionGate>
        <PermissionGate :permissions="['KEGIATAN_KELOLA']">
          <UButton
            :to="urlKegiatan(kegiatan.nama_kegiatan, 'ubah')"
            color="neutral"
            variant="outline"
            icon="i-lucide-pencil"
            label="Ubah"
            size="sm"
          />
          <UButton
            color="error"
            variant="soft"
            icon="i-lucide-trash-2"
            label="Hapus"
            size="sm"
            :loading="menghapus"
            @click="hapusKegiatan"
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
      title="Gagal memuat detail kegiatan"
      :description="error.message"
      :actions="[{ label: 'Coba lagi', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <UCard v-else-if="pending && !kegiatan">
      <div class="space-y-4" aria-busy="true">
        <USkeleton class="h-7 w-64" />
        <USkeleton class="h-28 w-full" />
      </div>
    </UCard>

    <PilihKegiatanSama v-else-if="kandidat.length > 0" :kandidat="kandidat" @pilih="pilih" />

    <UAlert
      v-else-if="tidakDitemukan"
      color="warning"
      variant="subtle"
      icon="i-lucide-calendar-x"
      title="Kegiatan tidak ditemukan"
      description="Tidak ada kegiatan dengan nama tersebut. Periksa kembali alamat halaman."
      :actions="[{ label: 'Kembali ke daftar', color: 'warning', variant: 'outline', to: '/kegiatan' }]"
    />

    <UCard v-else-if="kegiatan">
      <div class="space-y-6">
        <!-- Info Utama Kegiatan -->
        <div>
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-default pb-4">
            <div class="flex flex-wrap items-center gap-2">
              <StatusBadge :status="kegiatan.status_kegiatan" />
              <UBadge
                :color="kegiatan.sesi_presensi_dibuka ? 'success' : 'neutral'"
                variant="outline"
                :label="kegiatan.sesi_presensi_dibuka ? 'Sesi Presensi Terbuka' : 'Sesi Presensi Tertutup'"
              />
            </div>

            <!-- Ubah status cepat untuk Admin -->
            <PermissionGate :permissions="['KEGIATAN_KELOLA']">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs text-muted mr-1">Ubah status cepat:</span>
                <UButton
                  v-for="st in daftarStatusCepat"
                  :key="st.value"
                  size="xs"
                  :color="kegiatan.status_kegiatan === st.value ? 'primary' : 'neutral'"
                  :variant="kegiatan.status_kegiatan === st.value ? 'solid' : 'outline'"
                  :disabled="kegiatan.status_kegiatan === st.value || mengubahStatus"
                  :label="st.label"
                  @click="ubahStatusCepat(st.value)"
                />
              </div>
            </PermissionGate>
          </div>

          <dl class="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 text-sm">
            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-muted">
                Waktu Mulai
              </dt>
              <dd class="mt-1 font-medium text-default">
                {{ tanggalWaktu(kegiatan.tanggal_mulai) }}
              </dd>
            </div>

            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-muted">
                Waktu Selesai
              </dt>
              <dd class="mt-1 font-medium text-default">
                {{ tanggalWaktu(kegiatan.tanggal_selesai) }}
              </dd>
            </div>

            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-muted">
                Lokasi
              </dt>
              <dd class="mt-1 font-medium text-default">
                {{ kegiatan.lokasi || '-' }}
              </dd>
            </div>

            <div v-if="kegiatan.dibuat_oleh">
              <dt class="text-xs font-medium uppercase tracking-wide text-muted">
                Dibuat Oleh
              </dt>
              <dd class="mt-1 font-medium text-default">
                {{ kegiatan.dibuat_oleh.nama }}
              </dd>
            </div>

            <div class="sm:col-span-2">
              <dt class="text-xs font-medium uppercase tracking-wide text-muted">
                Deskripsi Kegiatan
              </dt>
              <dd class="mt-1 whitespace-pre-line text-default">
                {{ kegiatan.deskripsi || 'Tidak ada deskripsi tambahan.' }}
              </dd>
            </div>
          </dl>

          <!-- Check-in mandiri bila diakses oleh Anggota -->
          <PermissionGate :permissions="['PRESENSI_MANDIRI']">
            <div v-if="kegiatan.presensi_saya" class="mt-5 border-t border-default pt-4 space-y-3">
              <KeanggotaanNonaktif
                v-if="auth.pengguna?.status_keanggotaan === 'NONAKTIF'"
                ringkas
                pesan="Keanggotaan Anda sedang tidak aktif sehingga check-in kehadiran tidak dapat dilakukan."
              />
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div v-if="kegiatan.presensi_saya.tercatat" class="flex items-center gap-2 text-sm">
                  <UIcon name="i-lucide-circle-check" class="size-5 text-success" />
                  <span>
                    Presensi Anda sudah tercatat:
                    <strong>{{ kegiatan.presensi_saya.status_kehadiran }}</strong>
                    ({{ tanggalWaktu(kegiatan.presensi_saya.waktu_presensi) }})
                  </span>
                </div>
                <div v-else class="text-sm text-muted">
                  {{ kegiatan.sesi_presensi_dibuka ? 'Sesi presensi sedang dibuka. Silakan lakukan check-in.' : 'Sesi presensi belum dibuka atau telah berakhir.' }}
                </div>

                <UButton
                  v-if="!kegiatan.presensi_saya.tercatat"
                  icon="i-lucide-check"
                  label="Check-in Kehadiran"
                  :disabled="!kegiatan.sesi_presensi_dibuka || sudahCheckinLokal || auth.pengguna?.status_keanggotaan === 'NONAKTIF'"
                  :loading="melakukanCheckin"
                  @click="lakukanCheckin"
                />
              </div>
            </div>
          </PermissionGate>
        </div>

        <!-- Ringkasan Kehadiran (Admin: GET /rekap/kegiatan/:id) -->
        <PermissionGate :permissions="['PRESENSI_KELOLA', 'LAPORAN_PRESENSI']">
          <div class="border-t border-default pt-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="text-base font-semibold text-highlighted">
                  Ringkasan Kehadiran
                </h2>
                <p class="text-xs text-muted">
                  Rekap partisipasi dari total {{ ringkasanRekap?.total_anggota_aktif ?? 0 }} anggota aktif
                </p>
              </div>
              <UButton
                :to="urlKegiatan(kegiatan.nama_kegiatan, 'presensi')"
                color="primary"
                variant="soft"
                size="xs"
                trailing-icon="i-lucide-arrow-right"
                label="Buka Rekap & Catat Presensi"
              />
            </div>

            <div v-if="memuatRekap" class="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <USkeleton v-for="n in 5" :key="n" class="h-16 w-full" />
            </div>

            <div v-else-if="ringkasanRekap" class="grid grid-cols-2 gap-3 sm:grid-cols-5 text-center">
              <div class="rounded-lg border border-default p-3">
                <p class="text-xs text-muted">
                  Hadir
                </p>
                <p class="mt-1 text-xl font-bold text-success">
                  {{ ringkasanRekap.jumlah_hadir }}
                </p>
              </div>
              <div class="rounded-lg border border-default p-3">
                <p class="text-xs text-muted">
                  Izin
                </p>
                <p class="mt-1 text-xl font-bold text-info">
                  {{ ringkasanRekap.jumlah_izin }}
                </p>
              </div>
              <div class="rounded-lg border border-default p-3">
                <p class="text-xs text-muted">
                  Sakit
                </p>
                <p class="mt-1 text-xl font-bold text-warning">
                  {{ ringkasanRekap.jumlah_sakit }}
                </p>
              </div>
              <div class="rounded-lg border border-default p-3">
                <p class="text-xs text-muted">
                  Alpa
                </p>
                <p class="mt-1 text-xl font-bold text-error">
                  {{ ringkasanRekap.jumlah_alpa }}
                </p>
              </div>
              <div class="col-span-2 sm:col-span-1 rounded-lg border border-default bg-elevated p-3">
                <p class="text-xs text-muted">
                  Persentase
                </p>
                <p class="mt-1 text-xl font-bold text-primary">
                  {{ persen(ringkasanRekap.persentase_kehadiran) }}
                </p>
              </div>
            </div>
          </div>
        </PermissionGate>

        <!-- Pengumuman Terkait Kegiatan -->
        <PermissionGate :permissions="['PENGUMUMAN_LIHAT', 'PENGUMUMAN_KELOLA']">
          <div class="border-t border-default pt-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-base font-semibold text-highlighted">
                Pengumuman Terkait Kegiatan Ini
              </h2>
              <PermissionGate :permissions="['PENGUMUMAN_KELOLA']">
                <UButton
                  color="neutral"
                  variant="outline"
                  size="xs"
                  icon="i-lucide-plus"
                  label="Buat Pengumuman Terkait"
                  @click="buatPengumumanTerkait"
                />
              </PermissionGate>
            </div>

            <div v-if="memuatPengumuman" class="space-y-2">
              <USkeleton class="h-12 w-full" />
            </div>

            <div
              v-else-if="daftarPengumuman.length === 0"
              class="rounded-md border border-dashed border-default p-6 text-center text-sm text-muted"
            >
              Belum ada pengumuman yang dikaitkan dengan kegiatan ini.
            </div>

            <ul v-else class="divide-y divide-default">
              <li
                v-for="p in daftarPengumuman"
                :key="p.id_pengumuman"
                class="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
              >
                <div class="min-w-0 space-y-1">
                  <NuxtLink
                    :to="urlPengumuman(p.judul)"
                    class="font-medium text-primary hover:underline"
                    @click="ingatPengumuman(p.judul, p.id_pengumuman)"
                  >
                    {{ p.judul }}
                  </NuxtLink>
                  <p class="text-xs text-muted line-clamp-2">
                    {{ p.isi }}
                  </p>
                </div>
                <StatusBadge v-if="p.status" :status="p.status" class="shrink-0" />
              </li>
            </ul>
          </div>
        </PermissionGate>
      </div>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { kegiatanApi } from '~/api/kegiatan'
import { presensiApi } from '~/api/presensi'
import { pengumumanApi } from '~/api/pengumuman'
import KeanggotaanNonaktif from '~/components/KeanggotaanNonaktif.vue'
import { useKegiatanDariNama } from '~/composables/useKegiatanDariNama'
import { useIngatPengumuman } from '~/composables/usePengumumanDariJudul'
import { apakahUuid } from '~/utils/anggota'
import { urlKegiatan } from '~/utils/kegiatan'
import { urlPengumuman } from '~/utils/pengumuman'
import type { PengumumanItem, RekapKegiatanRespons, StatusKegiatan } from '#shared/types/entitas'

// KF-04.3, KF-06, KF-07: Detail kegiatan memakai parameter :namaKegiatan tanpa UUID di URL.
definePageMeta({ permissions: ['KEGIATAN_LIHAT', 'KEGIATAN_KELOLA'] })

const auth = useAuthStore()
const route = useRoute()
const namaKegiatan = computed(() => String(route.params.namaKegiatan))

const { tanggalWaktu, persen } = useFormat()
const { punya } = usePermission()
const ingatPengumuman = useIngatPengumuman()
const { konfirmasi } = useConfirm()
const toast = useToast()

const { kegiatan, kandidat, idKegiatan, tidakDitemukan, pending, error, refresh, pilih }
  = useKegiatanDariNama(namaKegiatan)

useHead({
  title: computed(() => (kegiatan.value ? `${kegiatan.value.nama_kegiatan} - Kegiatan` : 'Detail Kegiatan'))
})

// Titipkan id kegiatan di memori saat membuka Buat Pengumuman, tanpa menaruh UUID di URL.
const pengumumanKegiatanAwal = useState<string | null>('pengumuman-kegiatan-awal', () => null)
async function buatPengumumanTerkait() {
  if (!idKegiatan.value) return
  pengumumanKegiatanAwal.value = idKegiatan.value
  await navigateTo('/pengumuman/buat')
}

const memuatRekap = ref(false)
const ringkasanRekap = ref<RekapKegiatanRespons['ringkasan'] | null>(null)

async function muatRingkasanRekap(id: string) {
  if (!punya(['PRESENSI_KELOLA', 'LAPORAN_PRESENSI'])) return
  memuatRekap.value = true
  try {
    const res = await presensiApi.rekapKegiatan(id)
    ringkasanRekap.value = res.data.ringkasan
  } catch {
    ringkasanRekap.value = null
  } finally {
    memuatRekap.value = false
  }
}

const memuatPengumuman = ref(false)
const daftarPengumuman = ref<PengumumanItem[]>([])

async function muatPengumumanTerkait(id: string) {
  if (!punya(['PENGUMUMAN_LIHAT', 'PENGUMUMAN_KELOLA'])) return
  memuatPengumuman.value = true
  try {
    const res = await pengumumanApi.daftar({ id_kegiatan: id, limit: 10 })
    daftarPengumuman.value = res.data
  } catch {
    daftarPengumuman.value = []
  } finally {
    memuatPengumuman.value = false
  }
}

watch(idKegiatan, (id) => {
  if (!id) {
    ringkasanRekap.value = null
    daftarPengumuman.value = []
    return
  }
  void muatRingkasanRekap(id)
  void muatPengumumanTerkait(id)
}, { immediate: true })

const daftarStatusCepat: { label: string, value: StatusKegiatan }[] = [
  { label: 'Terjadwal', value: 'TERJADWAL' },
  { label: 'Berlangsung', value: 'BERLANGSUNG' },
  { label: 'Selesai', value: 'SELESAI' },
  { label: 'Dibatalkan', value: 'DIBATALKAN' }
]

const mengubahStatus = ref(false)
const menghapus = ref(false)
const galatAksi = ref('')

async function ubahStatusCepat(statusBaru: StatusKegiatan) {
  if (!kegiatan.value || !idKegiatan.value || kegiatan.value.status_kegiatan === statusBaru) return

  if (statusBaru === 'DIBATALKAN') {
    const setuju = await konfirmasi({
      judul: 'Batalkan Kegiatan?',
      pesan: `Ubah status "${kegiatan.value.nama_kegiatan}" menjadi DIBATALKAN? Kegiatan yang dibatalkan tidak menerima pencatatan presensi.`,
      labelYa: 'Ya, Batalkan Kegiatan',
      jenis: 'bahaya'
    })
    if (!setuju) return
  }

  mengubahStatus.value = true
  galatAksi.value = ''
  try {
    await kegiatanApi.ubah(idKegiatan.value, { status_kegiatan: statusBaru })
    toast.add({ title: `Status kegiatan diubah menjadi ${statusBaru}.`, color: 'success' })
    await refresh()
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal memperbarui status kegiatan.'
  } finally {
    mengubahStatus.value = false
  }
}

async function hapusKegiatan() {
  if (!kegiatan.value || !idKegiatan.value) return
  const setuju = await konfirmasi({
    judul: 'Hapus Kegiatan?',
    pesan: `Kegiatan "${kegiatan.value.nama_kegiatan}" akan dihapus permanen. Lanjutkan?`,
    labelYa: 'Ya, Hapus',
    jenis: 'bahaya'
  })
  if (!setuju) return

  menghapus.value = true
  galatAksi.value = ''
  try {
    const res = await kegiatanApi.hapus(idKegiatan.value)
    toast.add({ title: res.data.pesan || 'Kegiatan berhasil dihapus.', color: 'success' })
    await navigateTo('/kegiatan')
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal menghapus kegiatan.'
  } finally {
    menghapus.value = false
  }
}

const melakukanCheckin = ref(false)
const sudahCheckinLokal = ref(false)

async function lakukanCheckin() {
  if (!idKegiatan.value) return
  melakukanCheckin.value = true
  galatAksi.value = ''
  try {
    await presensiApi.checkin(idKegiatan.value)
    sudahCheckinLokal.value = true
    toast.add({ title: 'Check-in kehadiran berhasil dicatat.', color: 'success' })
    await refresh()
  } catch (e) {
    if (isApiError(e) && e.status === 409) {
      sudahCheckinLokal.value = true
      await refresh()
    } else {
      galatAksi.value = isApiError(e) ? e.message : 'Gagal melakukan check-in.'
    }
  } finally {
    melakukanCheckin.value = false
  }
}
</script>
