<template>
  <UModal
    v-model:open="terbuka"
    :title="judul"
    description="Pratinjau bukti pembayaran yang tercatat di sistem"
  >
    <template #body>
      <div v-if="memuat" class="space-y-3" aria-busy="true">
        <USkeleton class="h-64 w-full rounded-lg" />
      </div>

      <UAlert
        v-else-if="galat"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Gagal memuat bukti pembayaran"
        :description="galat"
      />

      <div v-else-if="objekUrl" class="space-y-3">
        <div
          v-if="apakahGambar"
          class="flex max-h-[70vh] items-center justify-center overflow-auto rounded-lg border border-default bg-slate-50 p-2"
        >
          <img
            :src="objekUrl"
            :alt="namaBerkas"
            class="max-h-[66vh] w-auto rounded object-contain"
          >
        </div>

        <iframe
          v-else-if="apakahPdf"
          :src="objekUrl"
          :title="namaBerkas"
          class="h-[70vh] w-full rounded-lg border border-default bg-white"
        />

        <div
          v-else
          class="rounded-lg border border-dashed border-default p-6 text-center text-sm text-muted"
        >
          Format berkas ({{ tipeKonten }}) tidak dapat ditampilkan langsung. Silakan unduh berkas.
        </div>
      </div>
    </template>

    <template #footer>
      <div class="flex w-full items-center justify-between gap-2">
        <span class="truncate text-xs text-muted">{{ namaBerkas }}</span>
        <div class="flex items-center gap-2 shrink-0">
          <UButton
            v-if="objekUrl"
            color="primary"
            variant="soft"
            size="sm"
            icon="i-lucide-download"
            label="Unduh Bukti"
            @click="unduhSalinan"
          />
          <UButton color="neutral" variant="outline" size="sm" label="Tutup" @click="terbuka = false" />
        </div>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { iuranApi } from '~/api/iuran'

// Penampil bukti pembayaran terautentikasi lewat Blob + Authorization header (CLAUDE.md bagian 10, docs/fe.md 13.3).
// Dipakai bersama oleh halaman Iuran Saya (Anggota) dan Riwayat Transaksi (Bendahara).
const terbuka = defineModel<boolean>('open', { default: false })

const props = withDefaults(defineProps<{
  idTransaksi: string | null
  judul?: string
}>(), {
  judul: 'Bukti Pembayaran'
})

const memuat = ref(false)
const galat = ref('')
const objekUrl = ref<string | null>(null)
const tipeKonten = ref('')
const namaBerkas = ref('')

const apakahGambar = computed(() => tipeKonten.value.startsWith('image/'))
const apakahPdf = computed(() => tipeKonten.value === 'application/pdf')

function bersihkanUrl() {
  if (objekUrl.value) {
    URL.revokeObjectURL(objekUrl.value)
    objekUrl.value = null
  }
  tipeKonten.value = ''
  namaBerkas.value = ''
}

async function muatBukti(id: string) {
  bersihkanUrl()
  memuat.value = true
  galat.value = ''
  try {
    const hasil = await iuranApi.ambilBukti(id)
    objekUrl.value = URL.createObjectURL(hasil.blob)
    tipeKonten.value = hasil.contentType
    namaBerkas.value = hasil.namaBerkas
  } catch (e) {
    galat.value = isApiError(e) ? e.message : 'Gagal mengambil berkas bukti pembayaran.'
  } finally {
    memuat.value = false
  }
}

function unduhSalinan() {
  if (!objekUrl.value) return
  const tautan = document.createElement('a')
  tautan.href = objekUrl.value
  tautan.download = namaBerkas.value || 'bukti-pembayaran'
  document.body.appendChild(tautan)
  tautan.click()
  tautan.remove()
}

watch(
  [terbuka, () => props.idTransaksi],
  ([buka, id]) => {
    if (buka && id) {
      void muatBukti(id)
    } else if (!buka) {
      bersihkanUrl()
      galat.value = ''
    }
  }
)

onBeforeUnmount(() => {
  bersihkanUrl()
})
</script>
