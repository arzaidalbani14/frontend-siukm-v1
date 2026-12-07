<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Status Pembayaran Tagihan"
      deskripsi="Pantau status pembayaran real-time seluruh anggota (Lunas, Sebagian, Menunggak, Belum Bayar)"
    >
      <template #aksi>
        <UButton
          to="/iuran/periode"
          color="neutral"
          variant="outline"
          size="sm"
          icon="i-lucide-file-plus-2"
          label="Buat Tagihan di Periode"
        />
        <UButton
          to="/iuran/transaksi"
          icon="i-lucide-wallet"
          size="sm"
          label="Catat Pembayaran"
        />
      </template>
    </HeaderHalaman>

    <!-- Kartu Ringkasan dari meta.ringkasan (seluruh hasil yang cocok filter, tanpa float klien) -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label="Total Nilai Tagihan"
        :nilai="rupiah(ringkasanMeta?.total_tagihan)"
        :deskripsi="`${hasil?.meta?.total ?? 0} data tagihan cocok filter`"
        ikon="i-lucide-receipt"
        warna="primary"
        :memuat="pending && !hasil"
      />
      <StatCard
        label="Total Sudah Dibayar"
        :nilai="rupiah(ringkasanMeta?.total_dibayar)"
        deskripsi="Akumulasi pembayaran masuk"
        ikon="i-lucide-circle-check"
        warna="success"
        :memuat="pending && !hasil"
      />
      <StatCard
        label="Total Sisa Tagihan"
        :nilai="rupiah(ringkasanMeta?.total_sisa)"
        deskripsi="Belum terbayar / menunggak"
        ikon="i-lucide-clock"
        warna="warning"
        :memuat="pending && !hasil"
      />
    </div>

    <UCard>
      <DataTable
        :kolom="kolom"
        :baris="daftarBaris"
        :memuat="pending"
        :galat="error?.message ?? null"
        :meta="hasil?.meta ?? null"
        pencarian
        :q="qInput"
        placeholder-cari="Cari nama anggota..."
        pesan-kosong="Belum ada data tagihan yang sesuai dengan filter."
        kunci="id_tagihan"
        @update:q="qInput = $event"
        @update:page="page = $event"
        @ulang="refresh"
      >
        <template #filter>
          <USelect
            v-model="filterPeriode"
            :items="opsiPeriode"
            value-key="value"
            label-key="label"
            class="w-full sm:w-48"
            aria-label="Filter periode iuran"
          />
          <USelect
            v-model="filterKategori"
            :items="opsiKategori"
            value-key="value"
            label-key="label"
            class="w-full sm:w-48"
            aria-label="Filter kategori iuran"
          />
          <USelect
            v-model="filterStatus"
            :items="opsiStatus"
            value-key="value"
            label-key="label"
            class="w-full sm:w-44"
            aria-label="Filter status pembayaran"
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

        <template #sel-nama="{ baris }">
          <span class="font-semibold text-highlighted">{{ baris.nama }}</span>
        </template>

        <template #sel-rincian="{ baris }">
          <div>
            <p class="font-medium text-default">
              {{ baris.nama_kategori }} &bull; {{ baris.nama_periode }}
            </p>
            <p class="text-xs text-muted">
              Jatuh tempo: {{ tanggal(baris.tanggal_jatuh_tempo as string) }}
            </p>
          </div>
        </template>

        <template #sel-jumlah_tagihan="{ baris }">
          {{ rupiah(baris.jumlah_tagihan as string) }}
        </template>

        <template #sel-total_dibayar="{ baris }">
          <span class="text-success font-medium">{{ rupiah(baris.total_dibayar as string) }}</span>
        </template>

        <template #sel-sisa_tagihan="{ baris }">
          <span :class="baris.status_pembayaran === 'LUNAS' ? 'text-muted' : 'font-semibold text-error'">
            {{ rupiah(baris.sisa_tagihan as string) }}
          </span>
        </template>

        <template #sel-status_pembayaran="{ baris }">
          <StatusBadge :status="baris.status_pembayaran as string" />
        </template>

        <template #aksi="{ baris }">
          <UButton
            v-if="baris.status_pembayaran !== 'LUNAS'"
            color="primary"
            variant="soft"
            size="xs"
            icon="i-lucide-wallet"
            label="Bayar"
            @click="bawaKeTransaksi(baris as unknown as TagihanItem)"
          />
          <span v-else class="text-xs text-muted">Selesai</span>
        </template>
      </DataTable>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import { iuranApi } from '~/api/iuran'
import type { KolomTabel } from '~/components/DataTable.vue'
import type { StatusPembayaran, TagihanItem } from '#shared/types/entitas'

// KF-10.2: Daftar status pembayaran tagihan real-time beserta ringkasan dan pintasan bayar.
definePageMeta({ permissions: ['IURAN_KELOLA'] })
useHead({ title: 'Status Pembayaran Tagihan' })

const { rupiah, tanggal } = useFormat()

// Baca filter titipan dari memori (mis. dari Periode Iuran atau Dashboard Bendahara) tanpa UUID di URL
const tagihanFilterAwal = useState<{ id_periode?: string, id_kategori?: string, status?: StatusPembayaran, q?: string } | null>(
  'tagihan-filter-awal',
  () => null
)
const titipan = tagihanFilterAwal.value
tagihanFilterAwal.value = null

const qInput = ref(titipan?.q ?? '')
const qDebounced = refDebounced(qInput, 350)
const filterPeriode = ref(titipan?.id_periode || 'SEMUA')
const filterKategori = ref(titipan?.id_kategori || 'SEMUA')
const filterStatus = ref<'SEMUA' | StatusPembayaran>(titipan?.status ?? 'SEMUA')
const page = ref(1)
const limit = 20

const opsiStatus = [
  { label: 'Semua Status', value: 'SEMUA' },
  { label: 'Menunggak', value: 'MENUNGGAK' },
  { label: 'Belum Bayar', value: 'BELUM_BAYAR' },
  { label: 'Sebagian', value: 'SEBAGIAN' },
  { label: 'Lunas', value: 'LUNAS' }
]

const [{ data: hasilPeriode }, { data: hasilKategori }] = await Promise.all([
  useApi('tagihan-opsi-periode', () => iuranApi.daftarPeriode({ limit: 100 })),
  useApi('tagihan-opsi-kategori', () => iuranApi.daftarKategori({ limit: 100 }))
])

const opsiPeriode = computed(() => [
  { label: 'Semua Periode', value: 'SEMUA' },
  ...(hasilPeriode.value?.data ?? []).map(p => ({
    label: p.nama_periode,
    value: p.id_periode
  }))
])

const opsiKategori = computed(() => [
  { label: 'Semua Kategori', value: 'SEMUA' },
  ...(hasilKategori.value?.data ?? []).map(k => ({
    label: k.nama_kategori,
    value: k.id_kategori
  }))
])

const adaFilterAktif = computed(() =>
  Boolean(
    qInput.value.trim()
    || filterPeriode.value !== 'SEMUA'
    || filterKategori.value !== 'SEMUA'
    || filterStatus.value !== 'SEMUA'
  )
)

function resetFilter() {
  qInput.value = ''
  filterPeriode.value = 'SEMUA'
  filterKategori.value = 'SEMUA'
  filterStatus.value = 'SEMUA'
  page.value = 1
}

watch([qDebounced, filterPeriode, filterKategori, filterStatus], () => {
  page.value = 1
})

const kolom: KolomTabel[] = [
  { key: 'nama', label: 'Anggota' },
  { key: 'rincian', label: 'Kategori & Periode' },
  { key: 'jumlah_tagihan', label: 'Tagihan' },
  { key: 'total_dibayar', label: 'Dibayar' },
  { key: 'sisa_tagihan', label: 'Sisa' },
  { key: 'status_pembayaran', label: 'Status' }
]

const { data: hasil, pending, error, refresh } = await useApi(
  'tagihan-status-daftar',
  () => iuranApi.daftarStatusTagihan({
    q: qDebounced.value.trim() || undefined,
    id_periode: filterPeriode.value === 'SEMUA' ? undefined : filterPeriode.value,
    id_kategori: filterKategori.value === 'SEMUA' ? undefined : filterKategori.value,
    status: filterStatus.value === 'SEMUA' ? undefined : filterStatus.value,
    page: page.value,
    limit
  }),
  { watch: [qDebounced, filterPeriode, filterKategori, filterStatus, page] }
)

const daftarBaris = computed(() => (hasil.value?.data ?? []) as unknown as Record<string, unknown>[])
const ringkasanMeta = computed(() => hasil.value?.meta?.ringkasan ?? null)

// Titipkan objek tagihan di memori (tanpa UUID di URL) ke halaman Catat Pembayaran
const tagihanTerpilihState = useState<TagihanItem | null>('transaksi-tagihan-terpilih', () => null)

async function bawaKeTransaksi(item: TagihanItem) {
  tagihanTerpilihState.value = item
  await navigateTo('/iuran/transaksi')
}
</script>
