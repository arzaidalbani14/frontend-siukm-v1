<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Transaksi Pembayaran Iuran"
      deskripsi="Catat pembayaran iuran anggota beserta unggah bukti, serta tinjau riwayat transaksi"
    />

    <!-- Pemilih Tab: Catat Pembayaran & Riwayat Transaksi -->
    <div class="flex flex-wrap gap-2 border-b border-default pb-3">
      <UButton
        :color="tabAktif === 'catat' ? 'primary' : 'neutral'"
        :variant="tabAktif === 'catat' ? 'solid' : 'ghost'"
        icon="i-lucide-file-plus"
        label="Catat Pembayaran"
        @click="tabAktif = 'catat'"
      />
      <UButton
        :color="tabAktif === 'riwayat' ? 'primary' : 'neutral'"
        :variant="tabAktif === 'riwayat' ? 'solid' : 'ghost'"
        icon="i-lucide-history"
        label="Riwayat Transaksi"
        @click="tabAktif = 'riwayat'"
      />
    </div>

    <!-- TAB 1: CATAT PEMBAYARAN (KF-09.1, KF-09.2) -->
    <div v-if="tabAktif === 'catat'" class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <!-- Kolom Kiri: Pencarian & Pemilihan Tagihan -->
      <div class="lg:col-span-6 space-y-4">
        <UCard>
          <template #header>
            <div>
              <h2 class="text-base font-semibold text-highlighted">
                1. Pilih Tagihan Anggota
              </h2>
              <p class="text-xs text-muted">
                Cari nama anggota atau filter periode untuk memilih tagihan yang belum lunas
              </p>
            </div>
          </template>

          <div class="space-y-3">
            <UInput
              v-model="qCariTagihan"
              icon="i-lucide-search"
              placeholder="Ketik nama anggota..."
              class="w-full"
            />
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <USelect
                v-model="filterPeriodeCari"
                :items="opsiPeriode"
                value-key="value"
                label-key="label"
                class="w-full"
                aria-label="Filter periode tagihan"
              />
              <USelect
                v-model="filterKategoriCari"
                :items="opsiKategori"
                value-key="value"
                label-key="label"
                class="w-full"
                aria-label="Filter kategori tagihan"
              />
            </div>

            <div v-if="memuatTagihanCari" class="space-y-2" aria-busy="true">
              <USkeleton v-for="n in 4" :key="n" class="h-14 w-full" />
            </div>

            <div
              v-else-if="daftarTagihanBelumLunas.length === 0"
              class="rounded-md border border-dashed border-default p-6 text-center text-sm text-muted"
            >
              Tidak ditemukan tagihan belum lunas pada pencarian ini.
            </div>

            <ul v-else class="max-h-96 divide-y divide-default overflow-y-auto rounded-md border border-default">
              <li
                v-for="t in daftarTagihanBelumLunas"
                :key="t.id_tagihan"
              >
                <button
                  type="button"
                  class="flex w-full items-start justify-between gap-3 p-3 text-left transition hover:bg-elevated"
                  :class="tagihanDipilih?.id_tagihan === t.id_tagihan ? 'bg-primary/5 ring-1 ring-inset ring-primary/30' : ''"
                  @click="pilihTagihan(t)"
                >
                  <div class="min-w-0 space-y-0.5">
                    <p class="font-semibold text-highlighted">
                      {{ t.nama }}
                    </p>
                    <p class="text-xs text-muted">
                      {{ t.nama_kategori }} &bull; {{ t.nama_periode }}
                    </p>
                    <p class="text-xs text-default">
                      Sisa: <strong class="text-error">{{ rupiah(t.sisa_tagihan) }}</strong>
                      <span class="text-muted">(dari {{ rupiah(t.jumlah_tagihan) }})</span>
                    </p>
                  </div>
                  <StatusBadge :status="t.status_pembayaran" class="shrink-0" />
                </button>
              </li>
            </ul>
          </div>
        </UCard>
      </div>

      <!-- Kolom Kanan: Formulir Pembayaran -->
      <div class="lg:col-span-6 space-y-4">
        <UCard>
          <template #header>
            <div>
              <h2 class="text-base font-semibold text-highlighted">
                2. Rincian Pembayaran &amp; Bukti
              </h2>
              <p class="text-xs text-muted">
                Transaksi yang sudah disimpan bersifat final (tidak dapat diubah atau dihapus)
              </p>
            </div>
          </template>

          <!-- Banner konfirmasi setelah transaksi sukses (status tagihan langsung dari respons server) -->
          <UAlert
            v-if="hasilTransaksiTerakhir"
            class="mb-4"
            color="success"
            variant="subtle"
            icon="i-lucide-circle-check"
            title="Pembayaran berhasil dicatat"
            :description="`Status tagihan saat ini: ${hasilTransaksiTerakhir.tagihan.status_pembayaran}. Sisa tagihan: ${rupiah(hasilTransaksiTerakhir.tagihan.sisa_tagihan)}.`"
          />

          <div
            v-if="!tagihanDipilih"
            class="rounded-md border border-dashed border-default p-8 text-center text-sm text-muted"
          >
            Pilih salah satu tagihan anggota di sebelah kiri terlebih dahulu untuk mencatat pembayaran.
          </div>

          <template v-else>
            <!-- Ringkasan Tagihan yang Dipilih -->
            <div class="mb-4 rounded-lg border border-samudra-200/80 bg-samudra-50/60 p-3.5 space-y-2 text-sm">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <p class="font-bold text-highlighted">
                    {{ tagihanDipilih.nama }}
                  </p>
                  <p class="text-xs text-muted">
                    {{ tagihanDipilih.nama_kategori }} &bull; {{ tagihanDipilih.nama_periode }}
                  </p>
                </div>
                <StatusBadge :status="tagihanDipilih.status_pembayaran" />
              </div>
              <div class="grid grid-cols-3 gap-2 border-t border-default pt-2 text-xs">
                <div>
                  <span class="block text-muted">Tagihan</span>
                  <strong class="text-default">{{ rupiah(tagihanDipilih.jumlah_tagihan) }}</strong>
                </div>
                <div>
                  <span class="block text-muted">Dibayar</span>
                  <strong class="text-success">{{ rupiah(tagihanDipilih.total_dibayar) }}</strong>
                </div>
                <div>
                  <span class="block text-muted">Sisa Tagihan</span>
                  <strong class="text-error">{{ rupiah(tagihanDipilih.sisa_tagihan) }}</strong>
                </div>
              </div>
            </div>

            <UAlert
              v-if="galatUmum"
              class="mb-4"
              color="error"
              variant="subtle"
              icon="i-lucide-circle-alert"
              :description="galatUmum"
            />

            <UForm :schema="skemaBayar" :state="stateBayar" class="space-y-4" @submit="simpanTransaksi">
              <FormField
                name="jumlah_bayar"
                label="Nominal pembayaran (Rp)"
                required
                help="Tanpa pemisah ribuan. Contoh: 20000"
                :error="galatServer.jumlah_bayar"
              >
                <div class="flex gap-2">
                  <UInput
                    v-model="stateBayar.jumlah_bayar"
                    inputmode="decimal"
                    placeholder="Contoh: 15000"
                    class="flex-1"
                  />
                  <UButton
                    v-if="tagihanDipilih.status_pembayaran !== 'LUNAS'"
                    type="button"
                    color="neutral"
                    variant="outline"
                    size="sm"
                    label="Lunasi Sisa"
                    @click="isiSesuaiSisa"
                  />
                </div>
              </FormField>

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  name="tanggal_bayar"
                  label="Tanggal bayar"
                  help="Tidak boleh tanggal masa depan."
                  :error="galatServer.tanggal_bayar"
                >
                  <UInput
                    v-model="stateBayar.tanggal_bayar"
                    type="date"
                    :max="hariIniWib"
                    class="w-full"
                  />
                </FormField>

                <FormField
                  name="metode_bayar"
                  label="Metode bayar"
                  help="Opsional (mis. Tunai, Transfer, QRIS)."
                  :error="galatServer.metode_bayar"
                >
                  <UInput
                    v-model="stateBayar.metode_bayar"
                    placeholder="Transfer / Tunai"
                    class="w-full"
                  />
                </FormField>
              </div>

              <FormField
                name="bukti"
                label="Unggah bukti pembayaran"
                :error="galatServer.bukti"
              >
                <FileUpload
                  v-model="berkasBukti"
                  :error="galatServer.bukti"
                  :disabled="menyimpan"
                />
              </FormField>

              <div class="flex items-center justify-end gap-2 border-t border-default pt-4">
                <UButton
                  type="button"
                  color="neutral"
                  variant="outline"
                  label="Ganti Tagihan"
                  :disabled="menyimpan"
                  @click="tagihanDipilih = null"
                />
                <UButton
                  type="submit"
                  icon="i-lucide-check"
                  label="Simpan Pembayaran"
                  :disabled="tagihanDipilih.status_pembayaran === 'LUNAS'"
                  :loading="menyimpan"
                />
              </div>
            </UForm>
          </template>
        </UCard>
      </div>
    </div>

    <!-- TAB 2: RIWAYAT TRANSAKSI (GET /transaksi & GET /transaksi/:id/bukti, tanpa ubah/hapus) -->
    <UCard v-else>
      <DataTable
        :kolom="kolomRiwayat"
        :baris="barisRiwayat"
        :memuat="memuatRiwayat"
        :galat="errorRiwayat?.message ?? null"
        :meta="hasilRiwayat?.meta ?? null"
        pesan-kosong="Belum ada riwayat transaksi pembayaran pada rentang tanggal ini."
        kunci="id_transaksi"
        @update:page="pageRiwayat = $event"
        @ulang="refreshRiwayat"
      >
        <template #filter>
          <UInput
            v-model="riwayatDari"
            type="date"
            class="w-full sm:w-44"
            aria-label="Dari tanggal bayar"
          />
          <UInput
            v-model="riwayatSampai"
            type="date"
            class="w-full sm:w-44"
            aria-label="Sampai tanggal bayar"
          />
          <UButton
            v-if="riwayatDari || riwayatSampai"
            color="neutral"
            variant="ghost"
            size="sm"
            icon="i-lucide-x"
            label="Reset Tanggal"
            @click="resetFilterRiwayat"
          />
        </template>

        <template #sel-tanggal_bayar="{ baris }">
          {{ tanggal(baris.tanggal_bayar as string) }}
        </template>

        <template #sel-nama_anggota="{ baris }">
          <span class="font-semibold text-highlighted">{{ baris.nama_anggota || '-' }}</span>
        </template>

        <template #sel-rincian="{ baris }">
          <span class="text-sm text-default">
            {{ baris.nama_kategori || '-' }} &bull; {{ baris.nama_periode || '-' }}
          </span>
        </template>

        <template #sel-jumlah_bayar="{ baris }">
          <span class="font-semibold text-success">{{ rupiah(baris.jumlah_bayar as string) }}</span>
        </template>

        <template #sel-metode_bayar="{ baris }">
          {{ baris.metode_bayar || '-' }}
        </template>

        <template #sel-dicatat_oleh="{ baris }">
          <span class="text-xs text-muted">
            {{ (baris.dicatat_oleh as { nama?: string } | undefined)?.nama ?? '-' }}
          </span>
        </template>

        <template #aksi="{ baris }">
          <UButton
            v-if="baris.ada_bukti"
            color="primary"
            variant="soft"
            size="xs"
            icon="i-lucide-file-search"
            label="Lihat Bukti"
            @click="bukaBukti(baris.id_transaksi as string, `${baris.nama_anggota || 'Anggota'} - ${baris.nama_periode || ''}`)"
          />
          <span v-else class="text-xs text-muted">Tanpa bukti</span>
        </template>
      </DataTable>
    </UCard>

    <!-- Modal Penampil Bukti Pembayaran -->
    <ModalBuktiBayar
      v-model:open="modalBuktiTerbuka"
      :id-transaksi="idTransaksiBukti"
      :judul="judulBukti"
    />
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import { refDebounced } from '@vueuse/core'
import type { FormSubmitEvent } from '@nuxt/ui'
import { iuranApi } from '~/api/iuran'
import ModalBuktiBayar from '~/components/ModalBuktiBayar.vue'
import { validasiNominalInput } from '~/utils/laporan'
import type { KolomTabel } from '~/components/DataTable.vue'
import type { CatatTransaksiRespons, TagihanItem } from '#shared/types/entitas'

// KF-09.1, KF-09.2: Catat pembayaran (multipart + bukti) & Riwayat Transaksi (tanpa ubah/hapus).
definePageMeta({ permissions: ['IURAN_KELOLA'] })
useHead({ title: 'Transaksi Pembayaran Iuran' })

const { rupiah, tanggal, keInputTanggalWib } = useFormat()
const toast = useToast()

const tabAktif = ref<'catat' | 'riwayat'>('catat')

// --- Tagihan titipan dari halaman Status Pembayaran (memori, tanpa UUID di URL) ---
const tagihanTerpilihState = useState<TagihanItem | null>('transaksi-tagihan-terpilih', () => null)
const tagihanAwal = tagihanTerpilihState.value
tagihanTerpilihState.value = null

const tagihanDipilih = ref<TagihanItem | null>(tagihanAwal)

// --- Pencarian Tagihan Belum Lunas ---
const qCariTagihan = ref('')
const qCariDebounced = refDebounced(qCariTagihan, 350)
const filterPeriodeCari = ref('SEMUA')
const filterKategoriCari = ref('SEMUA')

const [{ data: hasilPeriode }, { data: hasilKategori }] = await Promise.all([
  useApi('transaksi-opsi-periode', () => iuranApi.daftarPeriode({ limit: 100 })),
  useApi('transaksi-opsi-kategori', () => iuranApi.daftarKategori({ limit: 100 }))
])

const opsiPeriode = computed(() => [
  { label: 'Semua Periode', value: 'SEMUA' },
  ...(hasilPeriode.value?.data ?? []).map(p => ({ label: p.nama_periode, value: p.id_periode }))
])

const opsiKategori = computed(() => [
  { label: 'Semua Kategori', value: 'SEMUA' },
  ...(hasilKategori.value?.data ?? []).map(k => ({ label: k.nama_kategori, value: k.id_kategori }))
])

const { data: hasilCariTagihan, pending: memuatTagihanCari, refresh: refreshCariTagihan } = await useApi(
  'transaksi-cari-tagihan',
  () => iuranApi.daftarStatusTagihan({
    q: qCariDebounced.value.trim() || undefined,
    id_periode: filterPeriodeCari.value === 'SEMUA' ? undefined : filterPeriodeCari.value,
    id_kategori: filterKategoriCari.value === 'SEMUA' ? undefined : filterKategoriCari.value,
    limit: 30
  }),
  { watch: [qCariDebounced, filterPeriodeCari, filterKategoriCari] }
)

const daftarTagihanBelumLunas = computed(() =>
  (hasilCariTagihan.value?.data ?? []).filter(t => t.status_pembayaran !== 'LUNAS')
)

// --- Formulir Pembayaran ---
const hariIniWib = keInputTanggalWib(new Date())

const skemaBayar = z.object({
  jumlah_bayar: z.string().trim().refine(
    v => validasiNominalInput(v, true),
    'Masukkan nominal lebih dari 0 tanpa titik/koma ribuan (maks. 2 desimal)'
  ),
  tanggal_bayar: z.string().trim(),
  metode_bayar: z.string().trim().max(50, 'Metode bayar maksimal 50 karakter')
})
type IsianBayar = z.output<typeof skemaBayar>

const stateBayar = reactive<IsianBayar>({
  jumlah_bayar: tagihanAwal ? tagihanAwal.sisa_tagihan.replace(/\.00$/, '') : '',
  tanggal_bayar: hariIniWib,
  metode_bayar: ''
})

const berkasBukti = ref<File | null>(null)
const menyimpan = ref(false)
const galatUmum = ref('')
const galatServer = ref<Record<string, string>>({})
const hasilTransaksiTerakhir = ref<CatatTransaksiRespons | null>(null)

function pilihTagihan(item: TagihanItem) {
  tagihanDipilih.value = item
  hasilTransaksiTerakhir.value = null
  galatUmum.value = ''
  galatServer.value = {}
  stateBayar.jumlah_bayar = item.sisa_tagihan.replace(/\.00$/, '')
}

function isiSesuaiSisa() {
  if (!tagihanDipilih.value) return
  stateBayar.jumlah_bayar = tagihanDipilih.value.sisa_tagihan.replace(/\.00$/, '')
}

async function simpanTransaksi(_e: FormSubmitEvent<IsianBayar>) {
  if (!tagihanDipilih.value) return

  menyimpan.value = true
  galatUmum.value = ''
  galatServer.value = {}
  hasilTransaksiTerakhir.value = null

  try {
    const fd = new FormData()
    fd.append('id_tagihan', tagihanDipilih.value.id_tagihan)
    fd.append('jumlah_bayar', stateBayar.jumlah_bayar.trim())
    if (stateBayar.tanggal_bayar.trim()) {
      fd.append('tanggal_bayar', stateBayar.tanggal_bayar.trim())
    }
    if (stateBayar.metode_bayar.trim()) {
      fd.append('metode_bayar', stateBayar.metode_bayar.trim())
    }
    if (berkasBukti.value) {
      fd.append('bukti', berkasBukti.value)
    }

    const res = await iuranApi.catatTransaksi(fd)
    hasilTransaksiTerakhir.value = res.data

    // Perbarui status & sisa tagihan dari respons server (jangan dihitung sendiri di front-end!)
    tagihanDipilih.value = {
      ...tagihanDipilih.value,
      jumlah_tagihan: res.data.tagihan.jumlah_tagihan,
      total_dibayar: res.data.tagihan.total_dibayar,
      sisa_tagihan: res.data.tagihan.sisa_tagihan,
      status_pembayaran: res.data.tagihan.status_pembayaran
    }

    stateBayar.jumlah_bayar = res.data.tagihan.status_pembayaran === 'LUNAS'
      ? ''
      : res.data.tagihan.sisa_tagihan.replace(/\.00$/, '')
    berkasBukti.value = null

    toast.add({ title: 'Transaksi pembayaran berhasil dicatat.', color: 'success' })
    await Promise.all([refreshCariTagihan(), refreshRiwayat()])
  } catch (e) {
    if (!isApiError(e)) {
      galatUmum.value = 'Terjadi kesalahan tak terduga. Silakan coba lagi.'
      return
    }
    galatServer.value = { ...e.galat }
    // KF-09.2 & docs/fe.md 13.2: Galat 422 (nominal melebihi sisa tagihan) wajib tampil di dekat field jumlah_bayar
    if (e.status === 422) {
      galatServer.value.jumlah_bayar = e.message
      return
    }
    if (Object.keys(e.galat).length === 0 || e.status !== 400) {
      galatUmum.value = e.message
    }
  } finally {
    menyimpan.value = false
  }
}

// --- TAB 2: Riwayat Transaksi ---
const riwayatDari = ref('')
const riwayatSampai = ref('')
const pageRiwayat = ref(1)
const limitRiwayat = 20

function resetFilterRiwayat() {
  riwayatDari.value = ''
  riwayatSampai.value = ''
  pageRiwayat.value = 1
}

watch([riwayatDari, riwayatSampai], () => {
  pageRiwayat.value = 1
})

const kolomRiwayat: KolomTabel[] = [
  { key: 'tanggal_bayar', label: 'Tanggal Bayar' },
  { key: 'nama_anggota', label: 'Anggota' },
  { key: 'rincian', label: 'Tagihan' },
  { key: 'jumlah_bayar', label: 'Nominal' },
  { key: 'metode_bayar', label: 'Metode' },
  { key: 'dicatat_oleh', label: 'Dicatat Oleh' }
]

const {
  data: hasilRiwayat,
  pending: memuatRiwayat,
  error: errorRiwayat,
  refresh: refreshRiwayat
} = await useApi(
  'transaksi-riwayat',
  () => iuranApi.daftarTransaksi({
    dari: riwayatDari.value || undefined,
    sampai: riwayatSampai.value || undefined,
    page: pageRiwayat.value,
    limit: limitRiwayat
  }),
  { watch: [riwayatDari, riwayatSampai, pageRiwayat] }
)

const barisRiwayat = computed(() => (hasilRiwayat.value?.data ?? []) as unknown as Record<string, unknown>[])

// --- Penampil Bukti Pembayaran ---
const modalBuktiTerbuka = ref(false)
const idTransaksiBukti = ref<string | null>(null)
const judulBukti = ref('Bukti Pembayaran')

function bukaBukti(idTransaksi: string, keterangan: string) {
  idTransaksiBukti.value = idTransaksi
  judulBukti.value = `Bukti Pembayaran — ${keterangan}`
  modalBuktiTerbuka.value = true
}
</script>
