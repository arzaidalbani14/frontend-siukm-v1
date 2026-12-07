<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Iuran Saya"
      deskripsi="Ringkasan kewajiban kas, status tagihan, dan riwayat bukti pembayaran pribadi Anda"
    />

    <!-- Keadaan khusus 403 ketika keanggotaan Anggota NONAKTIF -->
    <KeanggotaanNonaktif
      v-if="error && apakahKeanggotaanNonaktif(error)"
      :pesan="error.message"
    />

    <UAlert
      v-else-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Gagal memuat data iuran"
      :description="error.message"
      :actions="[{ label: 'Coba lagi', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <template v-else>
      <!-- Peringatan Tunggakan -->
      <UAlert
        v-if="ringkasan && ringkasan.jumlah_menunggak > 0"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        :title="`Terdapat ${ringkasan.jumlah_menunggak} tagihan melewati jatuh tempo`"
        :description="`Total sisa kewajiban iuran Anda saat ini sebesar ${rupiah(ringkasan.total_sisa)}. Silakan hubungi Bendahara untuk pencatatan pembayaran.`"
      />

      <!-- Kartu Ringkasan (dari data.ringkasan server, tanpa perhitungan float di klien) -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Tagihan"
          :nilai="rupiah(ringkasan?.total_tagihan)"
          deskripsi="Akumulasi sesuai filter aktif"
          ikon="i-lucide-receipt"
          warna="primary"
          :memuat="pending && !ringkasan"
        />
        <StatCard
          label="Total Dibayar"
          :nilai="rupiah(ringkasan?.total_dibayar)"
          deskripsi="Pembayaran yang telah tercatat"
          ikon="i-lucide-circle-check"
          warna="success"
          :memuat="pending && !ringkasan"
        />
        <StatCard
          label="Sisa Tagihan"
          :nilai="rupiah(ringkasan?.total_sisa)"
          :deskripsi="`${ringkasan?.jumlah_belum_lunas ?? 0} tagihan belum lunas`"
          ikon="i-lucide-wallet"
          :warna="(ringkasan?.jumlah_belum_lunas ?? 0) > 0 ? 'warning' : 'success'"
          :memuat="pending && !ringkasan"
        />
        <StatCard
          label="Tagihan Menunggak"
          :nilai="ringkasan?.jumlah_menunggak ?? 0"
          deskripsi="Melewati tanggal jatuh tempo"
          ikon="i-lucide-clock"
          :warna="(ringkasan?.jumlah_menunggak ?? 0) > 0 ? 'error' : 'neutral'"
          :memuat="pending && !ringkasan"
        />
      </div>

      <!-- Filter & Daftar Tagihan -->
      <UCard>
        <div class="space-y-4">
          <div class="flex flex-wrap items-center gap-2">
            <USelect
              v-model="filterStatus"
              :items="opsiStatus"
              value-key="value"
              label-key="label"
              class="w-full sm:w-48"
              aria-label="Filter status pembayaran"
            />
            <USelect
              v-model="filterTahun"
              :items="opsiTahun"
              value-key="value"
              label-key="label"
              class="w-full sm:w-40"
              aria-label="Filter tahun periode"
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
          </div>

          <div v-if="pending" class="space-y-3" aria-busy="true">
            <USkeleton v-for="n in 3" :key="n" class="h-32 w-full rounded-lg" />
          </div>

          <div
            v-else-if="daftarTagihan.length === 0"
            class="rounded-lg border border-dashed border-default p-10 text-center text-sm text-muted"
          >
            Belum ada tagihan iuran yang sesuai dengan filter.
          </div>

          <div v-else class="space-y-4">
            <div
              v-for="item in daftarTagihan"
              :key="item.id_tagihan"
              class="rounded-lg border border-default p-4 space-y-4"
            >
              <!-- Baris Atas: Nama Kategori, Periode, Jatuh Tempo & Status -->
              <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <h2 class="text-base font-semibold text-highlighted">
                      {{ item.nama_kategori }}
                    </h2>
                    <span class="text-sm text-muted">&bull; {{ item.nama_periode }}</span>
                  </div>
                  <p class="mt-0.5 text-xs text-muted">
                    Jatuh tempo: <strong class="text-default">{{ tanggal(item.tanggal_jatuh_tempo) }}</strong>
                  </p>
                </div>
                <StatusBadge :status="item.status_pembayaran" class="self-start" />
              </div>

              <!-- Ringkasan Nominal per Tagihan -->
              <dl class="grid grid-cols-1 gap-3 rounded-lg bg-latar-lembut p-3 text-sm ring-1 ring-inset ring-gray-200/80 sm:grid-cols-3">
                <div>
                  <dt class="text-xs text-muted">
                    Jumlah Tagihan
                  </dt>
                  <dd class="font-semibold text-highlighted">
                    {{ rupiah(item.jumlah_tagihan) }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs text-muted">
                    Sudah Dibayar
                  </dt>
                  <dd class="font-semibold text-success">
                    {{ rupiah(item.total_dibayar) }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs text-muted">
                    Sisa Tagihan
                  </dt>
                  <dd
                    class="font-semibold"
                    :class="item.status_pembayaran === 'LUNAS' ? 'text-muted' : 'text-error'"
                  >
                    {{ rupiah(item.sisa_tagihan) }}
                  </dd>
                </div>
              </dl>

              <!-- Riwayat Pembayaran per Tagihan -->
              <div class="space-y-2">
                <p class="text-xs font-medium uppercase tracking-wide text-muted">
                  Riwayat Pembayaran ({{ item.pembayaran.length }})
                </p>

                <p v-if="item.pembayaran.length === 0" class="text-xs text-muted">
                  Belum ada transaksi pembayaran tercatat pada tagihan ini.
                </p>

                <ul v-else class="divide-y divide-default rounded-md border border-default">
                  <li
                    v-for="bayar in item.pembayaran"
                    :key="bayar.id_transaksi"
                    class="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm"
                  >
                    <div class="space-y-0.5">
                      <p class="font-medium text-highlighted">
                        {{ rupiah(bayar.jumlah_bayar) }}
                      </p>
                      <p class="text-xs text-muted">
                        {{ tanggal(bayar.tanggal_bayar) }}
                        <template v-if="bayar.metode_bayar">
                          &bull; {{ bayar.metode_bayar }}
                        </template>
                      </p>
                    </div>

                    <UButton
                      v-if="bayar.ada_bukti"
                      color="primary"
                      variant="soft"
                      size="xs"
                      icon="i-lucide-file-search"
                      label="Lihat Bukti"
                      @click="bukaBukti(bayar.id_transaksi, `${item.nama_kategori} - ${item.nama_periode}`)"
                    />
                    <span v-else class="text-xs text-muted">
                      Tanpa lampiran bukti
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div v-if="meta && totalHalaman > 1" class="flex justify-center pt-2">
              <UPagination
                :page="meta.page"
                :items-per-page="meta.limit"
                :total="meta.total"
                @update:page="page = $event"
              />
            </div>
          </div>
        </div>
      </UCard>
    </template>

    <!-- Modal Penampil Bukti Pembayaran (Blob + Token) -->
    <ModalBuktiBayar
      v-model:open="modalBuktiTerbuka"
      :id-transaksi="idTransaksiAktif"
      :judul="judulBuktiAktif"
    />
  </div>
</template>

<script setup lang="ts">
import { iuranApi } from '~/api/iuran'
import KeanggotaanNonaktif from '~/components/KeanggotaanNonaktif.vue'
import ModalBuktiBayar from '~/components/ModalBuktiBayar.vue'
import { apakahKeanggotaanNonaktif } from '~/utils/galat'
import type { StatusPembayaran } from '#shared/types/entitas'

// KF-12.1: Tagihan dan riwayat pembayaran iuran pribadi Anggota.
definePageMeta({ permissions: ['IURAN_PRIBADI'] })
useHead({ title: 'Iuran Saya' })

const { rupiah, tanggal } = useFormat()

const filterStatus = ref<'SEMUA' | StatusPembayaran>('SEMUA')
const filterTahun = ref<string>('SEMUA')
const page = ref(1)
const limit = 20

const opsiStatus = [
  { label: 'Semua Status', value: 'SEMUA' },
  { label: 'Menunggak', value: 'MENUNGGAK' },
  { label: 'Belum Bayar', value: 'BELUM_BAYAR' },
  { label: 'Sebagian', value: 'SEBAGIAN' },
  { label: 'Lunas', value: 'LUNAS' }
]

const tahunSekarang = new Date().getFullYear()
const opsiTahun = [
  { label: 'Semua Tahun', value: 'SEMUA' },
  ...Array.from({ length: 5 }, (_, i) => {
    const thn = String(tahunSekarang + 1 - i)
    return { label: `Tahun ${thn}`, value: thn }
  })
]

const adaFilterAktif = computed(() =>
  filterStatus.value !== 'SEMUA' || filterTahun.value !== 'SEMUA'
)

function resetFilter() {
  filterStatus.value = 'SEMUA'
  filterTahun.value = 'SEMUA'
  page.value = 1
}

watch([filterStatus, filterTahun], () => {
  page.value = 1
})

const { data: hasil, pending, error, refresh } = await useApi(
  'iuran-saya',
  () => iuranApi.iuranSaya({
    status: filterStatus.value === 'SEMUA' ? undefined : filterStatus.value,
    tahun: filterTahun.value === 'SEMUA' ? undefined : Number(filterTahun.value),
    page: page.value,
    limit
  }),
  { watch: [filterStatus, filterTahun, page] }
)

const ringkasan = computed(() => hasil.value?.data.ringkasan ?? null)
const daftarTagihan = computed(() => hasil.value?.data.tagihan ?? [])
const meta = computed(() => hasil.value?.meta ?? null)
const totalHalaman = computed(() => {
  if (!meta.value) return 1
  return meta.value.total_halaman ?? Math.max(1, Math.ceil(meta.value.total / meta.value.limit))
})

const modalBuktiTerbuka = ref(false)
const idTransaksiAktif = ref<string | null>(null)
const judulBuktiAktif = ref('Bukti Pembayaran')

function bukaBukti(idTransaksi: string, infoTagihan: string) {
  idTransaksiAktif.value = idTransaksi
  judulBuktiAktif.value = `Bukti Pembayaran — ${infoTagihan}`
  modalBuktiTerbuka.value = true
}
</script>
