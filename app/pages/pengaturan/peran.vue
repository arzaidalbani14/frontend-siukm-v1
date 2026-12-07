<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Peran &amp; Hak Akses"
      deskripsi="Kelola peran pengguna komunitas (Admin/Pengurus, Bendahara, Anggota) dan tinjau cakupan hak akses"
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
        placeholder-cari="Cari nama atau email pengguna..."
        pesan-kosong="Tidak ada pengguna yang cocok dengan filter."
        kunci="id_pengguna"
        @update:q="qInput = $event"
        @update:page="page = $event"
        @ulang="refresh"
      >
        <template #filter>
          <USelect
            v-model="filterPeran"
            :items="opsiFilterPeran"
            value-key="value"
            label-key="label"
            class="w-full sm:w-52"
            aria-label="Filter peran pengguna"
          />
        </template>

        <template #sel-nama="{ baris }">
          <div class="flex items-center gap-2">
            <span class="font-medium text-highlighted">{{ baris.nama }}</span>
            <UBadge
              v-if="auth.pengguna?.id_pengguna && baris.id_pengguna === auth.pengguna.id_pengguna"
              color="info"
              variant="subtle"
              size="xs"
              label="Anda"
            />
          </div>
        </template>

        <template #sel-peran="{ baris }">
          <UBadge
            :color="warnaPeran(baris.peran as string)"
            variant="subtle"
            :label="String(baris.peran)"
          />
        </template>

        <template #sel-status_akun="{ baris }">
          <StatusBadge :status="baris.status_akun as string" />
        </template>

        <template #aksi="{ baris }">
          <UButton
            color="primary"
            variant="soft"
            size="xs"
            icon="i-lucide-shield-check"
            label="Atur Peran"
            @click="bukaModalPeran(baris.id_pengguna as string)"
          />
        </template>
      </DataTable>
    </UCard>

    <!-- Matriks Referensi Hak Akses Per Peran (CLAUDE.md bagian 7.2 & docs/fe.md 12.5) -->
    <UCard>
      <template #header>
        <div>
          <h2 class="text-base font-semibold text-highlighted">
            Acuan Matriks Hak Akses per Peran
          </h2>
          <p class="text-xs text-muted">
            Perubahan peran berlaku seketika pada permintaan pengguna berikutnya.
          </p>
        </div>
      </template>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-3 text-sm">
        <div
          v-for="info in matriksPeran"
          :key="info.peran"
          class="rounded-lg border border-default p-4 space-y-2.5"
        >
          <div class="flex items-center justify-between">
            <span class="font-semibold text-highlighted">{{ info.peran }}</span>
            <UBadge :color="warnaPeran(info.peran)" variant="subtle" size="xs" :label="`${info.kode.length} hak`" />
          </div>
          <p class="text-xs text-muted">
            {{ info.ringkasan }}
          </p>
          <div class="flex flex-wrap gap-1 pt-1">
            <UBadge
              v-for="k in info.kode"
              :key="k"
              color="neutral"
              variant="outline"
              size="xs"
              :label="k"
            />
          </div>
        </div>
      </div>
    </UCard>

    <!-- Modal Pengaturan Peran Satu Pengguna -->
    <UModal
      v-model:open="modalTerbuka"
      title="Atur Peran Pengguna"
      description="Pilih peran yang sesuai untuk pengguna ini."
    >
      <template #body>
        <div v-if="memuatDetail" class="space-y-3" aria-busy="true">
          <USkeleton class="h-5 w-44" />
          <USkeleton class="h-10 w-full" />
          <USkeleton class="h-20 w-full" />
        </div>

        <UAlert
          v-else-if="galatDetail && !detailPeran"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :description="galatDetail"
        />

        <div v-else-if="detailPeran" class="space-y-4">
          <UAlert
            v-if="galatDetail"
            color="error"
            variant="subtle"
            icon="i-lucide-circle-alert"
            :description="galatDetail"
          />

          <div class="rounded-lg bg-elevated p-3 text-sm">
            <p class="font-semibold text-highlighted">
              {{ detailPeran.nama }}
            </p>
            <p class="mt-0.5 text-xs text-muted">
              Peran saat ini: <strong>{{ detailPeran.peran.nama_peran }}</strong>
            </p>
          </div>

          <FormField name="id_peran" label="Pilih peran baru" required>
            <URadioGroup
              v-model="idPeranDipilih"
              :items="opsiRadioPeran"
              value-key="value"
              label-key="label"
              description-key="description"
              variant="card"
            />
          </FormField>

          <div class="space-y-1.5">
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              Hak Akses Aktif Saat Ini ({{ detailPeran.hak_akses.length }})
            </p>
            <div class="flex flex-wrap gap-1.5">
              <UBadge
                v-for="kode in detailPeran.hak_akses"
                :key="kode"
                color="neutral"
                variant="subtle"
                size="xs"
                :label="kode"
              />
              <span v-if="detailPeran.hak_akses.length === 0" class="text-xs text-muted">
                Tidak ada hak akses tercatat.
              </span>
            </div>
          </div>
        </div>
      </template>

      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <template v-if="menungguKonfirmasi && detailPeran">
            <p class="mr-auto self-center text-sm text-muted">
              Ubah peran menjadi <strong>{{ namaPeranDipilih }}</strong>?
            </p>
            <UButton
              color="neutral"
              variant="outline"
              label="Batal"
              :disabled="menyimpanPeran"
              @click="menungguKonfirmasi = false"
            />
            <UButton
              icon="i-lucide-check"
              label="Ya, Ubah Peran"
              :loading="menyimpanPeran"
              @click="simpanPeran"
            />
          </template>
          <template v-else>
            <UButton color="neutral" variant="outline" label="Tutup" @click="modalTerbuka = false" />
            <UButton
              v-if="detailPeran"
              icon="i-lucide-check"
              label="Simpan Peran"
              :disabled="!idPeranDipilih || idPeranDipilih === detailPeran.peran.id_peran"
              @click="menungguKonfirmasi = true"
            />
          </template>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import { penggunaApi } from '~/api/pengguna'
import type { KolomTabel } from '~/components/DataTable.vue'
import type { PenggunaPeranDetail } from '#shared/types/entitas'

// KF-15.1: Manajemen peran pengguna oleh Admin/Pengurus.
definePageMeta({ permissions: ['ROLE_KELOLA'] })
useHead({ title: 'Peran & Hak Akses' })

const auth = useAuthStore()
const toast = useToast()

const qInput = ref('')
const qDebounced = refDebounced(qInput, 350)
const filterPeran = ref('SEMUA')
const page = ref(1)
const limit = 20

const opsiFilterPeran = [
  { label: 'Semua Peran', value: 'SEMUA' },
  { label: 'Admin/Pengurus', value: 'Admin/Pengurus' },
  { label: 'Bendahara', value: 'Bendahara' },
  { label: 'Anggota', value: 'Anggota' }
]

watch([qDebounced, filterPeran], () => {
  page.value = 1
})

const kolom: KolomTabel[] = [
  { key: 'nama', label: 'Nama Pengguna' },
  { key: 'email', label: 'Email' },
  { key: 'peran', label: 'Peran' },
  { key: 'status_akun', label: 'Status Akun' }
]

const { data: hasil, pending, error, refresh } = await useApi(
  'pengguna-daftar',
  () => penggunaApi.daftar({
    q: qDebounced.value.trim() || undefined,
    peran: filterPeran.value === 'SEMUA' ? undefined : filterPeran.value,
    page: page.value,
    limit
  }),
  { watch: [qDebounced, filterPeran, page] }
)

const daftarBaris = computed(() => (hasil.value?.data ?? []) as unknown as Record<string, unknown>[])

function warnaPeran(peran: string) {
  if (peran === 'Admin/Pengurus') return 'primary' as const
  if (peran === 'Bendahara') return 'warning' as const
  return 'neutral' as const
}

const matriksPeran = [
  {
    peran: 'Admin/Pengurus',
    ringkasan: 'Mengelola keanggotaan, peran pengguna, kegiatan, pengumuman, serta presensi dan rekap kehadiran.',
    kode: [
      'ANGGOTA_KELOLA',
      'ROLE_KELOLA',
      'KEGIATAN_KELOLA',
      'KEGIATAN_LIHAT',
      'PENGUMUMAN_KELOLA',
      'PENGUMUMAN_LIHAT',
      'PRESENSI_KELOLA',
      'LAPORAN_PRESENSI',
      'DASHBOARD'
    ]
  },
  {
    peran: 'Bendahara',
    ringkasan: 'Mengelola kategori & periode iuran, generate tagihan, mencatat pembayaran, dan laporan arus kas.',
    kode: ['IURAN_KELOLA', 'LAPORAN_KEUANGAN', 'ANGGOTA_LIHAT', 'DASHBOARD']
  },
  {
    peran: 'Anggota',
    ringkasan: 'Melihat kegiatan & pengumuman, melakukan presensi mandiri (check-in), melihat iuran pribadi, dan profil.',
    kode: ['ANGGOTA_PROFIL', 'KEGIATAN_LIHAT', 'PENGUMUMAN_LIHAT', 'PRESENSI_MANDIRI', 'IURAN_PRIBADI', 'DASHBOARD']
  }
]

const modalTerbuka = ref(false)
const memuatDetail = ref(false)
const menyimpanPeran = ref(false)
const galatDetail = ref('')
const detailPeran = ref<PenggunaPeranDetail | null>(null)
const idPeranDipilih = ref('')
// Konfirmasi di dalam modal yang sama (bukan modal bertumpuk) agar overlay tidak menyangkut.
const menungguKonfirmasi = ref(false)
const namaPeranDipilih = computed(() =>
  detailPeran.value?.peran_tersedia.find(p => p.id_peran === idPeranDipilih.value)?.nama_peran ?? 'peran baru'
)
watch(modalTerbuka, (buka) => {
  if (!buka) menungguKonfirmasi.value = false
})
watch(idPeranDipilih, () => {
  menungguKonfirmasi.value = false
})

const deskripsiPeran: Record<string, string> = {
  'Admin/Pengurus': 'Akses penuh administrasi anggota, kegiatan, pengumuman, presensi, dan pengaturan peran.',
  'Bendahara': 'Akses pengelolaan iuran, tagihan, transaksi pembayaran, dan laporan keuangan.',
  'Anggota': 'Akses standar anggota untuk profil pribadi, jadwal kegiatan, check-in, dan status iuran saya.'
}

const opsiRadioPeran = computed(() =>
  (detailPeran.value?.peran_tersedia ?? []).map(p => ({
    label: p.nama_peran,
    value: p.id_peran,
    description: deskripsiPeran[p.nama_peran] ?? undefined
  }))
)

async function bukaModalPeran(idPengguna: string) {
  modalTerbuka.value = true
  memuatDetail.value = true
  galatDetail.value = ''
  detailPeran.value = null
  idPeranDipilih.value = ''
  try {
    const res = await penggunaApi.lihatPeran(idPengguna)
    detailPeran.value = res.data
    idPeranDipilih.value = res.data.peran.id_peran
  } catch (e) {
    galatDetail.value = isApiError(e) ? e.message : 'Gagal memuat informasi peran pengguna.'
  } finally {
    memuatDetail.value = false
  }
}

async function simpanPeran() {
  if (!detailPeran.value || !idPeranDipilih.value) return

  menyimpanPeran.value = true
  galatDetail.value = ''
  try {
    const res = await penggunaApi.ubahPeran(detailPeran.value.id_pengguna, {
      id_peran: idPeranDipilih.value
    })
    detailPeran.value = res.data
    toast.add({ title: `Peran ${res.data.nama} berhasil diubah menjadi ${res.data.peran.nama_peran}.`, color: 'success' })
    modalTerbuka.value = false
    await refresh()
  } catch (e) {
    galatDetail.value = isApiError(e) ? e.message : 'Gagal menyimpan perubahan peran.'
    menungguKonfirmasi.value = false
  } finally {
    menyimpanPeran.value = false
  }
}

// Buka otomatis bila datang dari halaman Profil Anggota. Id dititipkan lewat memori, bukan URL.
const peranBukaPengguna = useState<string | null>('peran-buka-pengguna', () => null)
onMounted(() => {
  const id = peranBukaPengguna.value
  if (id) {
    peranBukaPengguna.value = null
    void bukaModalPeran(id)
  }
})
</script>
