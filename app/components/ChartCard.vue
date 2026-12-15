<template>
  <UCard class="h-full">
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-base font-semibold text-highlighted">
            {{ judul }}
          </h2>
          <p v-if="deskripsi" class="text-xs text-muted">
            {{ deskripsi }}
          </p>
        </div>
        <slot name="aksi" />
      </div>
    </template>

    <div v-if="memuat" class="space-y-3" aria-busy="true">
      <USkeleton class="h-64 w-full rounded-lg" />
    </div>

    <div
      v-else-if="labels.length === 0 || semuaNol"
      class="flex h-64 items-center justify-center rounded-md border border-dashed border-default p-6 text-center text-sm text-muted"
    >
      {{ pesanKosong }}
    </div>

    <div v-else class="relative h-64 sm:h-72 w-full">
      <Line v-if="jenis === 'line'" :data="dataLine" :options="opsiLine" />
      <Bar v-else :data="dataBar" :options="opsiBar" />
    </div>
  </UCard>
</template>

<script setup lang="ts">
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  type ChartData,
  type ChartOptions
} from 'chart.js'
import { Bar, Line } from 'vue-chartjs'

// Dimuat secara lazy lewat <LazyChartCard /> (CLAUDE.md bagian 10 & 13, docs/fe.md 13.3).
ChartJS.register(
  Title,
  Tooltip,
  Legend,
  BarElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Filler
)

ChartJS.defaults.font.family = '\'Xmind\', ui-sans-serif, system-ui, sans-serif'

const props = withDefaults(defineProps<{
  judul: string
  deskripsi?: string
  labels: string[]
  nilai: number[]
  labelDataset?: string
  jenis?: 'bar' | 'line'
  satuan?: 'rupiah' | 'persen' | 'angka'
  memuat?: boolean
  pesanKosong?: string
  tampilMeskiNol?: boolean
}>(), {
  deskripsi: undefined,
  labelDataset: 'Nilai',
  jenis: 'bar',
  satuan: 'rupiah',
  memuat: false,
  pesanKosong: 'Belum ada data untuk ditampilkan pada grafik.',
  tampilMeskiNol: false
})

const { rupiah, persen } = useFormat()

const semuaNol = computed(() =>
  !props.tampilMeskiNol && props.nilai.every(n => !Number.isFinite(n) || n === 0)
)

function formatNilaiSumbu(angka: number): string {
  if (props.satuan === 'rupiah') return rupiah(angka)
  if (props.satuan === 'persen') return persen(angka)
  return new Intl.NumberFormat('id-ID').format(angka)
}

const dataBar = computed<ChartData<'bar'>>(() => ({
  labels: props.labels,
  datasets: [
    {
      label: props.labelDataset,
      data: props.nilai,
      backgroundColor: 'rgba(29, 93, 155, 0.88)',
      hoverBackgroundColor: '#75C2F6',
      borderColor: '#1D5D9B',
      borderWidth: 1,
      borderRadius: 6,
      maxBarThickness: 44
    }
  ]
}))

const dataLine = computed<ChartData<'line'>>(() => ({
  labels: props.labels,
  datasets: [
    {
      label: props.labelDataset,
      data: props.nilai,
      borderColor: '#1D5D9B',
      backgroundColor: 'rgba(117, 194, 246, 0.22)',
      pointBackgroundColor: '#F4D160',
      pointBorderColor: '#1D5D9B',
      pointBorderWidth: 2,
      pointHoverBackgroundColor: '#FBEEAC',
      pointHoverBorderColor: '#1D5D9B',
      pointRadius: 4.5,
      pointHoverRadius: 6,
      tension: 0.3,
      fill: true
    }
  ]
}))

const opsiDasar = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx: { parsed: { y: number | null } }) =>
          `${props.labelDataset}: ${formatNilaiSumbu(ctx.parsed.y ?? 0)}`
      }
    }
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: '#4B5563', font: { size: 11 } }
    },
    y: {
      beginAtZero: true,
      grid: { color: '#E5E7EB' },
      ticks: {
        color: '#4B5563',
        font: { size: 11 },
        callback: (val: string | number) => formatNilaiSumbu(Number(val))
      }
    }
  }
}))

const opsiBar = computed<ChartOptions<'bar'>>(() => opsiDasar.value)
const opsiLine = computed<ChartOptions<'line'>>(() => opsiDasar.value)
</script>
