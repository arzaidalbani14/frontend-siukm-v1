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
      </template>
    </HeaderHalaman>

    <UAlert
      v-if="error"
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

      <!-- Kegiatan Mendatang & Pengumuman Terbaru -->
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

    <!-- Fallback ringkas untuk peran lain bila masuk ke / -->
    <template v-else-if="hasil?.data.peran === 'Bendahara'">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Pemasukan Bulan Ini"
          :nilai="rupiah(hasil.data.ringkasan.pemasukan_bulan_ini)"
          :deskripsi="`${hasil.data.ringkasan.jumlah_transaksi_bulan_ini} transaksi tercatat`"
          ikon="i-lucide-wallet"
          warna="success"
        />
        <StatCard
          label="Sisa Tagihan Belum Lunas"
          :nilai="rupiah(hasil.data.ringkasan.total_sisa_tagihan)"
          :deskripsi="`${hasil.data.ringkasan.jumlah_tagihan_belum_lunas} tagihan belum lunas`"
          ikon="i-lucide-receipt"
          warna="warning"
        />
        <StatCard
          label="Total Menunggak"
          :nilai="rupiah(hasil.data.ringkasan.total_menunggak)"
          :deskripsi="`${hasil.data.ringkasan.jumlah_menunggak} tagihan melewati jatuh tempo`"
          ikon="i-lucide-circle-alert"
          warna="error"
        />
      </div>
    </template>

    <template v-else-if="hasil?.data.peran === 'Anggota'">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Kehadiran Saya"
          :nilai="persen(hasil.data.ringkasan.persentase_kehadiran_saya)"
          :deskripsi="`${hasil.data.ringkasan.jumlah_hadir} dari ${hasil.data.ringkasan.jumlah_kegiatan_selesai} kegiatan`"
          ikon="i-lucide-clipboard-check"
          warna="primary"
        />
        <StatCard
          label="Sisa Iuran"
          :nilai="rupiah(hasil.data.ringkasan.sisa_iuran)"
          :deskripsi="`${hasil.data.ringkasan.jumlah_tagihan_belum_lunas} tagihan belum lunas`"
          ikon="i-lucide-hand-coins"
          :warna="hasil.data.ringkasan.ada_tunggakan ? 'error' : 'success'"
        />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { dashboardApi } from '~/api/dashboard'
import { useIngatKegiatan } from '~/composables/useKegiatanDariNama'
import { useIngatPengumuman } from '~/composables/usePengumumanDariJudul'
import { urlKegiatan } from '~/utils/kegiatan'
import { urlPengumuman } from '~/utils/pengumuman'
import type { DashboardAdmin } from '#shared/types/entitas'

// KF-13: Ringkasan beranda menyesuaikan peran pengguna.
definePageMeta({ permissions: ['DASHBOARD'] })
useHead({ title: 'Dashboard' })

const auth = useAuthStore()
const { rupiah, tanggalWaktu, persen } = useFormat()
const ingatKegiatan = useIngatKegiatan()
const ingatPengumuman = useIngatPengumuman()

const { data: hasil, pending, error, refresh } = await useApi(
  'dashboard-utama',
  () => dashboardApi.ambil()
)

const dataAdmin = computed<DashboardAdmin | null>(() =>
  hasil.value?.data.peran === 'Admin/Pengurus' ? hasil.value.data : null
)

const subjudulDashboard = computed(() => {
  const nama = auth.pengguna?.nama
  return nama
    ? `Selamat datang kembali, ${nama}. Berikut ringkasan komunitas terkini.`
    : 'Ringkasan aktivitas dan informasi komunitas terkini.'
})
</script>
