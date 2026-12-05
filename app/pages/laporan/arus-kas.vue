<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Laporan Arus Kas"
      deskripsi="Rekapitulasi pemasukan iuran anggota secara bulanan maupun tahunan beserta ekspor laporan"
    >
      <template #aksi>
        <UButton
          color="neutral"
          variant="outline"
          size="sm"
          icon="i-lucide-file-text"
          label="Unduh PDF"
          :loading="mengunduhFormat === 'pdf'"
          :disabled="mengunduhFormat !== null"
          @click="unduhLaporan('pdf')"
        />
        <UButton
          color="neutral"
          variant="outline"
          size="sm"
          icon="i-lucide-file-spreadsheet"
          label="Unduh Excel"
          :loading="mengunduhFormat === 'xlsx'"
          :disabled="mengunduhFormat !== null"
          @click="unduhLaporan('xlsx')"
        />
      </template>
    </HeaderHalaman>

    <!-- Filter Jenis Laporan, Tahun, dan Bulan -->
    <UCard>
      <div class="flex flex-wrap items-end gap-3">
        <FormField name="jenis" label="Jenis laporan" class="w-full sm:w-44">
          <USelect
            v-model="jenis"
            :items="opsiJenis"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </FormField>

        <FormField
          v-if="jenis === 'bulanan'"
          name="tahun"
          label="Tahun"
          class="w-full sm:w-40"
        >
          <USelect
            v-model="tahunDipilih"
            :items="opsiTahun"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </FormField>

        <FormField
          v-if="jenis === 'bulanan'"
          name="bulan"
          label="Bulan"
          class="w-full sm:w-52"
        >
          <USelect
            v-model="bulanDipilih"
            :items="opsiBulan"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </FormField>
      </div>
    </UCard>

    <UAlert
      v-if="galatUnduh"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :description="galatUnduh"
    />

    <!-- Kartu Ringkasan (langsung dari data.ringkasan back-end, tanpa kalkulasi float) -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <StatCard
        label="Total Pemasukan Kas"
        :nilai="rupiah(laporan?.ringkasan.total_pemasukan)"
        :deskripsi="deskripsiPeriodeAktif"
        ikon="i-lucide-trending-up"
        warna="success"
        :memuat="pending && !laporan"
      />
      <StatCard
        label="Jumlah Transaksi Masuk"
        :nilai="laporan?.ringkasan.jumlah_transaksi ?? 0"
        deskripsi="Total transaksi pembayaran tercatat"
        ikon="i-lucide-receipt"
        warna="primary"
        :memuat="pending && !laporan"
      />
    </div>

    <!-- Grafik Arus Kas (Lazy-loaded Chart.js, bulan kosong diisi 0 di klien) -->
    <LazyChartCard
      :judul="jenis === 'bulanan' ? `Grafik Pemasukan Bulanan (${tahunDipilih})` : 'Grafik Pemasukan Tahunan'"
      deskripsi="Bulan tanpa transaksi ditampilkan bernilai Rp 0"
      :labels="dataGrafik.labels"
      :nilai="dataGrafik.nilai"
      label-dataset="Pemasukan"
      jenis="bar"
      satuan="rupiah"
      :memuat="pending && !laporan"
      :tampil-meski-nol="jenis === 'bulanan'"
      pesan-kosong="Belum ada transaksi pemasukan yang tercatat."
    />

    <!-- Tabel Rincian Pemasukan -->
    <UCard>
      <template #header>
        <div>
          <h2 class="text-base font-semibold text-highlighted">
            Rincian Pemasukan {{ jenis === 'bulanan' ? 'Bulanan' : 'Tahunan' }}
          </h2>
          <p class="text-xs text-muted">
            Catatan: laporan saat ini hanya mencakup pemasukan kas iuran (pengeluaran &amp; saldo awal belum termasuk)
          </p>
        </div>
      </template>

      <DataTable
        :kolom="kolomTabel"
        :baris="barisTabel"
        :memuat="pending"
        :galat="error?.message ?? null"
        pesan-kosong="Belum ada rincian pemasukan pada periode ini."
        kunci="kunci"
        @ulang="refresh"
      >
        <template #sel-periode="{ baris }">
          <span class="font-semibold text-highlighted">{{ baris.periode }}</span>
        </template>

        <template #sel-jumlah_transaksi="{ baris }">
          {{ baris.jumlah_transaksi }} transaksi
        </template>

        <template #sel-total_pemasukan="{ baris }">
          <span
            class="font-semibold"
            :class="baris.jumlah_transaksi === 0 ? 'text-muted' : 'text-success'"
          >
            {{ rupiah(baris.total_pemasukan as string) }}
          </span>
        </template>
      </DataTable>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { laporanApi } from '~/api/laporan'
import { lengkapiRincianBulanan, NAMA_BULAN_ID } from '~/utils/laporan'
import type { KolomTabel } from '~/components/DataTable.vue'
import type { FormatEkspor, JenisLaporan } from '#shared/types/entitas'

// KF-11.1 & KF-14.1: Laporan arus kas bulanan/tahunan, grafik Chart.js lazy, dan ekspor PDF/Excel.
definePageMeta({ permissions: ['LAPORAN_KEUANGAN'] })
useHead({ title: 'Laporan Arus Kas' })

const { rupiah } = useFormat()
const toast = useToast()

const tahunSekarang = new Date().getFullYear()

const jenis = ref<JenisLaporan>('bulanan')
const tahunDipilih = ref(String(tahunSekarang))
const bulanDipilih = ref('SEMUA')

const opsiJenis: { label: string, value: JenisLaporan }[] = [
  { label: 'Bulanan', value: 'bulanan' },
  { label: 'Tahunan', value: 'tahunan' }
]

const opsiTahun = Array.from({ length: 5 }, (_, i) => {
  const thn = String(tahunSekarang - i)
  return { label: `Tahun ${thn}`, value: thn }
})

const opsiBulan = [
  { label: 'Semua Bulan (12 Bulan)', value: 'SEMUA' },
  ...NAMA_BULAN_ID.map((nama, idx) => ({
    label: nama,
    value: String(idx + 1)
  }))
]

const queryAktif = computed(() => {
  if (jenis.value === 'tahunan') {
    return { jenis: 'tahunan' as const }
  }
  return {
    jenis: 'bulanan' as const,
    tahun: Number(tahunDipilih.value),
    ...(bulanDipilih.value !== 'SEMUA' ? { bulan: Number(bulanDipilih.value) } : {})
  }
})

const { data: hasil, pending, error, refresh } = await useApi(
  'laporan-arus-kas',
  () => laporanApi.arusKas(queryAktif.value),
  { watch: [queryAktif] }
)

const laporan = computed(() => hasil.value?.data ?? null)

const deskripsiPeriodeAktif = computed(() => {
  if (jenis.value === 'tahunan') return 'Akumulasi seluruh tahun berjalan'
  if (bulanDipilih.value === 'SEMUA') return `Tahun ${tahunDipilih.value} (12 bulan)`
  const namaBln = NAMA_BULAN_ID[Number(bulanDipilih.value) - 1] ?? ''
  return `${namaBln} ${tahunDipilih.value}`
})

// Lengkapi bulan tanpa transaksi dengan nilai "0.00" di klien (docs/fe.md bagian 8 & 13.2)
const rincianLengkapBulanan = computed(() => {
  if (!laporan.value || laporan.value.jenis !== 'bulanan') return []
  const filterBln = bulanDipilih.value === 'SEMUA' ? null : Number(bulanDipilih.value)
  return lengkapiRincianBulanan(laporan.value.rincian, Number(tahunDipilih.value), filterBln)
})

const dataGrafik = computed(() => {
  if (!laporan.value) return { labels: [] as string[], nilai: [] as number[] }
  if (laporan.value.jenis === 'bulanan') {
    return {
      labels: rincianLengkapBulanan.value.map(r => r.nama_bulan.slice(0, 3)),
      nilai: rincianLengkapBulanan.value.map(r => Number(r.total_pemasukan))
    }
  }
  return {
    labels: laporan.value.rincian.map(r => String(r.tahun)),
    nilai: laporan.value.rincian.map(r => Number(r.total_pemasukan))
  }
})

const kolomTabel: KolomTabel[] = [
  { key: 'periode', label: 'Periode' },
  { key: 'jumlah_transaksi', label: 'Jumlah Transaksi' },
  { key: 'total_pemasukan', label: 'Total Pemasukan' }
]

const barisTabel = computed<Record<string, unknown>[]>(() => {
  if (!laporan.value) return []
  if (laporan.value.jenis === 'bulanan') {
    return rincianLengkapBulanan.value.map(r => ({
      kunci: `${r.tahun}-${r.bulan}`,
      periode: `${r.nama_bulan} ${r.tahun}`,
      jumlah_transaksi: r.jumlah_transaksi,
      total_pemasukan: r.total_pemasukan
    }))
  }
  return laporan.value.rincian.map(r => ({
    kunci: String(r.tahun),
    periode: `Tahun ${r.tahun}`,
    jumlah_transaksi: r.jumlah_transaksi,
    total_pemasukan: r.total_pemasukan
  }))
})

const mengunduhFormat = ref<FormatEkspor | null>(null)
const galatUnduh = ref('')

async function unduhLaporan(format: FormatEkspor) {
  mengunduhFormat.value = format
  galatUnduh.value = ''
  try {
    await laporanApi.eksporKeuangan({
      format,
      ...queryAktif.value
    })
    toast.add({ title: `Laporan arus kas (${format.toUpperCase()}) berhasil diunduh.`, color: 'success' })
  } catch (e) {
    galatUnduh.value = isApiError(e) ? e.message : 'Gagal mengunduh berkas laporan keuangan.'
  } finally {
    mengunduhFormat.value = null
  }
}
</script>
