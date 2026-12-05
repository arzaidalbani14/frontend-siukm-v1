<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Dashboard"
      :deskripsi="subjudulDashboard"
    >
      <template #aksi>
        <PermissionGate :permissions="['KEGIATAN_KELOLA']">
          <UButton to="/kegiatan/tambah" icon="i-lucide-plus" label="Tambah Kegiatan" size="sm" />
        </PermissionGate>
        <PermissionGate :permissions="['PENGUMUMAN_KELOLA']">
          <UButton
            to="/pengumuman/buat"
            color="neutral"
            variant="outline"
            icon="i-lucide-megaphone"
            label="Buat Pengumuman"
            size="sm"
          />
        </PermissionGate>
        <PermissionGate :permissions="['IURAN_KELOLA']">
          <UButton to="/iuran/transaksi" icon="i-lucide-wallet" label="Catat Pembayaran" size="sm" />
        </PermissionGate>
        <PermissionGate :permissions="['LAPORAN_KEUANGAN']">
          <UButton
            to="/laporan/arus-kas"
            color="neutral"
            variant="outline"
            icon="i-lucide-chart-column"
            label="Laporan Arus Kas"
            size="sm"
          />
        </PermissionGate>
      </template>
    </HeaderHalaman>

    <!-- Keadaan khusus 403 ketika Anggota berstatus NONAKTIF (docs/fe.md 13.1) -->
    <KeanggotaanNonaktif
      v-if="error && apakahKeanggotaanNonaktif(error)"
      :pesan="error.message"
    />

    <UAlert
      v-else-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Gagal memuat dashboard"
      :description="error.message"
      :actions="[{ label: 'Muat ulang', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <!-- Skeleton saat memuat awal -->
    <template v-else-if="pending && !hasil">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard v-for="n in 4" :key="n" label="" nilai="" memuat />
      </div>
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <UCard><USkeleton class="h-56 w-full" /></UCard>
        <UCard><USkeleton class="h-56 w-full" /></UCard>
      </div>
    </template>

    <!-- Dashboard Admin/Pengurus (KF-13) -->
    <template v-else-if="dataAdmin">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Anggota Aktif"
          :nilai="dataAdmin.ringkasan.total_anggota_aktif"
          deskripsi="Anggota berstatus aktif saat ini"
          ikon="i-lucide-users"
          warna="primary"
        />
        <StatCard
          label="Kegiatan Bulan Ini"
          :nilai="dataAdmin.ringkasan.kegiatan_bulan_ini"
          deskripsi="Terjadwal, berlangsung & selesai"
          ikon="i-lucide-calendar-days"
          warna="info"
        />
        <StatCard
          label="Kegiatan Berlangsung"
          :nilai="dataAdmin.ringkasan.kegiatan_berlangsung"
          deskripsi="Sedang berjalan saat ini"
          ikon="i-lucide-radio"
          warna="success"
        />
        <StatCard
          label="Rata-rata Kehadiran"
          :nilai="persen(dataAdmin.ringkasan.rata_rata_kehadiran)"
          deskripsi="Tingkat partisipasi kegiatan"
          ikon="i-lucide-clipboard-check"
          warna="warning"
        />
      </div>

      <!-- Tren Kehadiran -->
      <UCard>
        <template #header>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-semibold text-highlighted">
                Tren Kehadiran Kegiatan
              </h2>
              <p class="text-xs text-muted">
                Persentase kehadiran anggota aktif pada kegiatan terakhir
              </p>
            </div>
            <PermissionGate :permissions="['PRESENSI_KELOLA', 'LAPORAN_PRESENSI']">
              <UButton
                to="/presensi/rekap"
                color="neutral"
                variant="ghost"
                size="xs"
                trailing-icon="i-lucide-arrow-right"
                label="Rekap Lengkap"
              />
            </PermissionGate>
          </div>
        </template>

        <div
          v-if="dataAdmin.tren_kehadiran.length === 0"
          class="rounded-md border border-dashed border-default p-8 text-center text-sm text-muted"
        >
          Belum ada data tren kehadiran kegiatan.
        </div>

        <div v-else class="space-y-4">
          <NuxtLink
            v-for="item in dataAdmin.tren_kehadiran"
            :key="item.id_kegiatan"
            :to="urlKegiatan(item.nama_kegiatan, 'presensi')"
            class="block rounded-lg border border-default p-3 transition hover:bg-elevated"
            @click="ingatKegiatan(item.nama_kegiatan, item.id_kegiatan)"
          >
            <div class="flex items-center justify-between gap-3 text-sm">
              <div class="min-w-0">
                <p class="truncate font-medium text-highlighted">
                  {{ item.nama_kegiatan }}
                </p>
                <p class="text-xs text-muted">
                  {{ tanggalWaktu(item.tanggal_mulai) }}
                </p>
              </div>
              <span class="shrink-0 text-sm font-bold text-primary">
                {{ persen(item.persentase_kehadiran) }}
              </span>
            </div>
            <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-elevated">
              <div
                class="h-full rounded-full bg-primary transition-all"
                :style="{ width: `${Math.min(100, Math.max(0, item.persentase_kehadiran))}%` }"
              />
            </div>
          </NuxtLink>
        </div>
      </UCard>

      <!-- Kegiatan Mendatang & Pengumuman Terbaru (Admin) -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <UCard>
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-base font-semibold text-highlighted">
                Kegiatan Mendatang &amp; Berlangsung
              </h2>
              <UButton
                to="/kegiatan"
                color="neutral"
                variant="ghost"
                size="xs"
                trailing-icon="i-lucide-arrow-right"
                label="Semua"
              />
            </div>
          </template>

          <div
            v-if="dataAdmin.kegiatan_mendatang.length === 0"
            class="rounded-md border border-dashed border-default p-6 text-center text-sm text-muted"
          >
            Belum ada kegiatan terjadwal atau berlangsung.
          </div>

          <ul v-else class="divide-y divide-default">
            <li
              v-for="k in dataAdmin.kegiatan_mendatang"
              :key="k.id_kegiatan"
              class="py-3 first:pt-0 last:pb-0"
            >
              <NuxtLink
                :to="urlKegiatan(k.nama_kegiatan)"
                class="flex items-start justify-between gap-3 rounded-md p-1.5 -m-1.5 hover:bg-elevated"
                @click="ingatKegiatan(k.nama_kegiatan, k.id_kegiatan)"
              >
                <div class="min-w-0 space-y-1">
                  <p class="truncate text-sm font-semibold text-highlighted">
                    {{ k.nama_kegiatan }}
                  </p>
                  <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span class="inline-flex items-center gap-1">
                      <UIcon name="i-lucide-clock" class="size-3.5" />
                      {{ tanggalWaktu(k.tanggal_mulai) }}
                    </span>
                    <span v-if="k.lokasi" class="inline-flex items-center gap-1">
                      <UIcon name="i-lucide-map-pin" class="size-3.5" />
                      {{ k.lokasi }}
                    </span>
                  </div>
                </div>
                <StatusBadge :status="k.status_kegiatan" class="shrink-0" />
              </NuxtLink>
            </li>
          </ul>
        </UCard>

        <UCard>
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-base font-semibold text-highlighted">
                Pengumuman Terbaru
              </h2>
              <UButton
                to="/pengumuman"
                color="neutral"
                variant="ghost"
                size="xs"
                trailing-icon="i-lucide-arrow-right"
                label="Semua"
              />
            </div>
          </template>

          <div
            v-if="dataAdmin.pengumuman_terbaru.length === 0"
            class="rounded-md border border-dashed border-default p-6 text-center text-sm text-muted"
          >
            Belum ada pengumuman yang diterbitkan.
          </div>

          <ul v-else class="divide-y divide-default">
            <li
              v-for="p in dataAdmin.pengumuman_terbaru"
              :key="p.id_pengumuman"
              class="py-3 first:pt-0 last:pb-0"
            >
              <NuxtLink
                :to="urlPengumuman(p.judul)"
                class="flex items-start justify-between gap-3 rounded-md p-1.5 -m-1.5 hover:bg-elevated"
                @click="ingatPengumuman(p.judul, p.id_pengumuman)"
              >
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-semibold text-highlighted">
                    {{ p.judul }}
                  </p>
                  <p class="text-xs text-muted">
                    Diterbitkan {{ tanggalWaktu(p.tanggal_terbit) }}
                  </p>
                </div>
                <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-muted mt-1" />
              </NuxtLink>
            </li>
          </ul>
        </UCard>
      </div>
    </template>

    <!-- Dashboard Anggota Lengkap (KF-13, KF-06.1, docs/fe.md 13.1) -->
    <template v-else-if="dataAnggota">
      <!-- Peringatan Tunggakan Iuran -->
      <UAlert
        v-if="dataAnggota.ringkasan.ada_tunggakan"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Anda memiliki tunggakan iuran yang telah melewati jatuh tempo"
        :description="`Total sisa tagihan belum lunas: ${rupiah(dataAnggota.ringkasan.sisa_iuran)}. Silakan periksa rincian tagihan Anda.`"
        :actions="[{ label: 'Lihat Iuran Saya', color: 'error', variant: 'soft', to: '/iuran/saya' }]"
      />

      <!-- Kartu Ringkasan Anggota -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Kehadiran Saya"
          :nilai="persen(dataAnggota.ringkasan.persentase_kehadiran_saya)"
          :deskripsi="`${dataAnggota.ringkasan.jumlah_hadir} hadir dari ${dataAnggota.ringkasan.jumlah_kegiatan_selesai} kegiatan selesai`"
          ikon="i-lucide-clipboard-check"
          warna="primary"
        />
        <StatCard
          label="Sisa Tagihan Iuran"
          :nilai="rupiah(dataAnggota.ringkasan.sisa_iuran)"
          :deskripsi="`${dataAnggota.ringkasan.jumlah_tagihan_belum_lunas} tagihan belum lunas`"
          ikon="i-lucide-hand-coins"
          :warna="dataAnggota.ringkasan.ada_tunggakan ? 'error' : (dataAnggota.ringkasan.jumlah_tagihan_belum_lunas > 0 ? 'warning' : 'success')"
        />
        <StatCard
          label="Status Kewajiban Kas"
          :nilai="dataAnggota.ringkasan.ada_tunggakan ? 'Ada Tunggakan' : (dataAnggota.ringkasan.jumlah_tagihan_belum_lunas > 0 ? 'Belum Lunas' : 'Lunas')"
          deskripsi="Pantau rincian di menu Iuran Saya"
          ikon="i-lucide-shield-check"
          :warna="dataAnggota.ringkasan.ada_tunggakan ? 'error' : (dataAnggota.ringkasan.jumlah_tagihan_belum_lunas > 0 ? 'warning' : 'success')"
        />
      </div>

      <UAlert
        v-if="galatCheckin"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        :description="galatCheckin"
      />

      <!-- Kegiatan Mendatang (dengan Check-in Cepat) & Pengumuman Terbaru -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <UCard>
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <div>
                <h2 class="text-base font-semibold text-highlighted">
                  Kegiatan Mendatang &amp; Presensi Cepat
                </h2>
                <p class="text-xs text-muted">
                  Lakukan check-in langsung saat sesi presensi dibuka
                </p>
              </div>
              <UButton
                to="/kegiatan"
                color="neutral"
                variant="ghost"
                size="xs"
                trailing-icon="i-lucide-arrow-right"
                label="Semua"
              />
            </div>
          </template>

          <div
            v-if="dataAnggota.kegiatan_mendatang.length === 0"
            class="rounded-md border border-dashed border-default p-6 text-center text-sm text-muted"
          >
            Belum ada kegiatan terjadwal atau sedang berlangsung.
          </div>

          <ul v-else class="divide-y divide-default">
            <li
              v-for="k in dataAnggota.kegiatan_mendatang"
              :key="k.id_kegiatan"
              class="py-3.5 first:pt-0 last:pb-0 space-y-2.5"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0 space-y-1">
                  <NuxtLink
                    :to="urlKegiatan(k.nama_kegiatan)"
                    class="block truncate text-sm font-semibold text-primary hover:underline"
                    @click="ingatKegiatan(k.nama_kegiatan, k.id_kegiatan)"
                  >
                    {{ k.nama_kegiatan }}
                  </NuxtLink>
                  <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span class="inline-flex items-center gap-1">
                      <UIcon name="i-lucide-clock" class="size-3.5" />
                      {{ tanggalWaktu(k.tanggal_mulai) }}
                    </span>
                    <span v-if="k.lokasi" class="inline-flex items-center gap-1">
                      <UIcon name="i-lucide-map-pin" class="size-3.5" />
                      {{ k.lokasi }}
                    </span>
                  </div>
                </div>
                <StatusBadge :status="k.status_kegiatan" class="shrink-0" />
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2">
                <span
                  v-if="k.sudah_presensi || sudahCheckinIds.has(k.id_kegiatan)"
                  class="inline-flex items-center gap-1.5 text-xs font-medium text-success"
                >
                  <UIcon name="i-lucide-circle-check" class="size-4" />
                  Presensi sudah tercatat
                </span>
                <span v-else-if="k.sesi_presensi_dibuka" class="text-xs font-medium text-primary">
                  Sesi presensi sedang dibuka
                </span>
                <span v-else class="text-xs text-muted">
                  Sesi presensi belum dibuka
                </span>

                <UButton
                  v-if="k.sesi_presensi_dibuka && !k.sudah_presensi && !sudahCheckinIds.has(k.id_kegiatan)"
                  size="xs"
                  color="primary"
                  icon="i-lucide-check"
                  label="Check-in Sekarang"
                  :loading="checkinId === k.id_kegiatan"
                  :disabled="checkinId !== null"
                  @click="checkinCepat(k.id_kegiatan)"
                />
              </div>
            </li>
          </ul>
        </UCard>

        <UCard>
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-base font-semibold text-highlighted">
                Pengumuman Terbaru
              </h2>
              <UButton
                to="/pengumuman"
                color="neutral"
                variant="ghost"
                size="xs"
                trailing-icon="i-lucide-arrow-right"
                label="Semua"
              />
            </div>
          </template>

          <div
            v-if="dataAnggota.pengumuman_terbaru.length === 0"
            class="rounded-md border border-dashed border-default p-6 text-center text-sm text-muted"
          >
            Belum ada pengumuman yang diterbitkan.
          </div>

          <ul v-else class="divide-y divide-default">
            <li
              v-for="p in dataAnggota.pengumuman_terbaru"
              :key="p.id_pengumuman"
              class="py-3 first:pt-0 last:pb-0"
            >
              <NuxtLink
                :to="urlPengumuman(p.judul)"
                class="flex items-start justify-between gap-3 rounded-md p-1.5 -m-1.5 hover:bg-elevated"
                @click="ingatPengumuman(p.judul, p.id_pengumuman)"
              >
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-semibold text-highlighted">
                    {{ p.judul }}
                  </p>
                  <p class="text-xs text-muted">
                    Diterbitkan {{ tanggalWaktu(p.tanggal_terbit) }}
                  </p>
                </div>
                <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-muted mt-1" />
              </NuxtLink>
            </li>
          </ul>
        </UCard>
      </div>
    </template>

    <!-- Dashboard Bendahara Lengkap (KF-13, docs/fe.md 13.2) -->
    <template v-else-if="dataBendahara">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Pemasukan Bulan Ini"
          :nilai="rupiah(dataBendahara.ringkasan.pemasukan_bulan_ini)"
          :deskripsi="`${dataBendahara.ringkasan.jumlah_transaksi_bulan_ini} transaksi tercatat`"
          ikon="i-lucide-wallet"
          warna="success"
        />
        <StatCard
          label="Sisa Tagihan Belum Lunas"
          :nilai="rupiah(dataBendahara.ringkasan.total_sisa_tagihan)"
          :deskripsi="`${dataBendahara.ringkasan.jumlah_tagihan_belum_lunas} tagihan belum lunas`"
          ikon="i-lucide-receipt"
          warna="warning"
        />
        <StatCard
          label="Total Menunggak"
          :nilai="rupiah(dataBendahara.ringkasan.total_menunggak)"
          :deskripsi="`${dataBendahara.ringkasan.jumlah_menunggak} tagihan melewati jatuh tempo`"
          ikon="i-lucide-circle-alert"
          :warna="dataBendahara.ringkasan.jumlah_menunggak > 0 ? 'error' : 'neutral'"
        />
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div class="lg:col-span-7">
          <LazyChartCard
            judul="Arus Kas Pemasukan Bulanan"
            deskripsi="Perkembangan pemasukan kas iuran per bulan"
            :labels="grafikBendahara.labels"
            :nilai="grafikBendahara.nilai"
            label-dataset="Pemasukan"
            jenis="bar"
            satuan="rupiah"
            pesan-kosong="Belum ada riwayat pemasukan bulanan yang tercatat."
          >
            <template #aksi>
              <PermissionGate :permissions="['LAPORAN_KEUANGAN']">
                <UButton
                  to="/laporan/arus-kas"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  trailing-icon="i-lucide-arrow-right"
                  label="Laporan Lengkap"
                />
              </PermissionGate>
            </template>
          </LazyChartCard>
        </div>

        <div class="lg:col-span-5">
          <UCard class="h-full">
            <template #header>
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h2 class="text-base font-semibold text-highlighted">
                    Tunggakan Teratas
                  </h2>
                  <p class="text-xs text-muted">
                    Anggota dengan sisa tagihan melewati jatuh tempo terbesar
                  </p>
                </div>
                <UButton
                  to="/iuran/tagihan"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  trailing-icon="i-lucide-arrow-right"
                  label="Semua Tagihan"
                />
              </div>
            </template>

            <div
              v-if="dataBendahara.tunggakan_teratas.length === 0"
              class="rounded-md border border-dashed border-default p-8 text-center text-sm text-muted"
            >
              Tidak ada anggota yang menunggak saat ini.
            </div>

            <ul v-else class="divide-y divide-default">
              <li
                v-for="t in dataBendahara.tunggakan_teratas"
                :key="t.id_anggota"
                class="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div class="min-w-0 space-y-0.5">
                  <p class="truncate text-sm font-semibold text-highlighted">
                    {{ t.nama }}
                  </p>
                  <p class="text-xs text-muted">
                    {{ t.jumlah_tagihan_menunggak }} tagihan menunggak &bull;
                    <strong class="text-error">{{ rupiah(t.total_sisa) }}</strong>
                  </p>
                </div>

                <UButton
                  color="primary"
                  variant="soft"
                  size="xs"
                  label="Lihat Tagihan"
                  @click="bukaTagihanMenunggak(t.nama)"
                />
              </li>
            </ul>
          </UCard>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { dashboardApi } from '~/api/dashboard'
import { presensiApi } from '~/api/presensi'
import KeanggotaanNonaktif from '~/components/KeanggotaanNonaktif.vue'
import { useIngatKegiatan } from '~/composables/useKegiatanDariNama'
import { useIngatPengumuman } from '~/composables/usePengumumanDariJudul'
import { apakahKeanggotaanNonaktif } from '~/utils/galat'
import { urlKegiatan } from '~/utils/kegiatan'
import { urlPengumuman } from '~/utils/pengumuman'
import type { DashboardAdmin, DashboardAnggota, DashboardBendahara, StatusPembayaran } from '#shared/types/entitas'

// KF-13, KF-06.1: Ringkasan beranda sesuai peran dan check-in cepat bagi Anggota.
definePageMeta({ permissions: ['DASHBOARD'] })
useHead({ title: 'Dashboard' })

const auth = useAuthStore()
const { rupiah, tanggalWaktu, persen } = useFormat()
const ingatKegiatan = useIngatKegiatan()
const ingatPengumuman = useIngatPengumuman()
const toast = useToast()

const { data: hasil, pending, error, refresh } = await useApi(
  'dashboard-utama',
  () => dashboardApi.ambil()
)

const dataAdmin = computed<DashboardAdmin | null>(() =>
  hasil.value?.data.peran === 'Admin/Pengurus' ? hasil.value.data : null
)

const dataAnggota = computed<DashboardAnggota | null>(() =>
  hasil.value?.data.peran === 'Anggota' ? hasil.value.data : null
)

const dataBendahara = computed<DashboardBendahara | null>(() =>
  hasil.value?.data.peran === 'Bendahara' ? hasil.value.data : null
)

const grafikBendahara = computed(() => {
  const daftar = dataBendahara.value?.arus_kas_bulanan ?? []
  return {
    labels: daftar.map(item => `${item.nama_bulan.slice(0, 3)} ${item.tahun}`),
    nilai: daftar.map(item => Number(item.total_pemasukan))
  }
})

const tagihanFilterAwal = useState<{ id_periode?: string, id_kategori?: string, status?: StatusPembayaran, q?: string } | null>(
  'tagihan-filter-awal',
  () => null
)

async function bukaTagihanMenunggak(namaAnggota: string) {
  tagihanFilterAwal.value = { q: namaAnggota, status: 'MENUNGGAK' }
  await navigateTo('/iuran/tagihan')
}

const subjudulDashboard = computed(() => {
  const nama = auth.pengguna?.nama
  return nama
    ? `Selamat datang kembali, ${nama}. Berikut ringkasan komunitas terkini.`
    : 'Ringkasan aktivitas dan informasi komunitas terkini.'
})

const checkinId = ref<string | null>(null)
const sudahCheckinIds = ref(new Set<string>())
const galatCheckin = ref('')

async function checkinCepat(idKegiatan: string) {
  checkinId.value = idKegiatan
  galatCheckin.value = ''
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
      galatCheckin.value = isApiError(e) ? e.message : 'Gagal melakukan check-in kehadiran.'
    }
  } finally {
    checkinId.value = null
  }
}
</script>
