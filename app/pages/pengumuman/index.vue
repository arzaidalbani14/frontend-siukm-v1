<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Pengumuman"
      deskripsi="Informasi dan pengumuman resmi untuk anggota komunitas"
    >
      <template #aksi>
        <PermissionGate :permissions="['PENGUMUMAN_KELOLA']">
          <UButton to="/pengumuman/buat" icon="i-lucide-plus" label="Buat Pengumuman" />
        </PermissionGate>
      </template>
    </HeaderHalaman>

    <!-- Filter untuk Pengurus -->
    <PermissionGate :permissions="['PENGUMUMAN_KELOLA']">
      <div class="flex flex-wrap items-center gap-3">
        <USelect
          v-model="filterStatus"
          :items="opsiStatus"
          value-key="value"
          label-key="label"
          class="w-full sm:w-48"
          aria-label="Filter status pengumuman"
        />
      </div>
    </PermissionGate>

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
      title="Gagal memuat pengumuman"
      :description="error.message"
      :actions="[{ label: 'Coba lagi', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <div v-else-if="pending" class="space-y-3" aria-busy="true">
      <UCard v-for="n in 4" :key="n">
        <div class="space-y-2">
          <USkeleton class="h-5 w-60" />
          <USkeleton class="h-4 w-full" />
          <USkeleton class="h-4 w-2/3" />
        </div>
      </UCard>
    </div>

    <div
      v-else-if="daftarPengumuman.length === 0"
      class="rounded-lg border border-dashed border-default bg-default p-10 text-center text-sm text-muted"
    >
      Belum ada pengumuman yang tersedia.
    </div>

    <div v-else class="space-y-4">
      <UCard v-for="item in daftarPengumuman" :key="item.id_pengumuman">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div class="min-w-0 space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <StatusBadge v-if="item.status" :status="item.status" />
              <UBadge
                v-if="item.id_kegiatan"
                color="info"
                variant="outline"
                size="xs"
                label="Terkait Kegiatan"
              />
              <span class="text-xs text-muted">
                <template v-if="item.tanggal_terbit">
                  Diterbitkan {{ tanggalWaktu(item.tanggal_terbit) }}
                </template>
                <template v-else>
                  Belum diterbitkan
                </template>
                <template v-if="item.penulis?.nama">
                  &bull; oleh {{ item.penulis.nama }}
                </template>
              </span>
            </div>

            <h2 class="text-lg font-semibold text-highlighted">
              <NuxtLink
                :to="urlPengumuman(item.judul)"
                class="hover:text-primary hover:underline"
                @click="ingatPengumuman(item.judul, item.id_pengumuman)"
              >
                {{ item.judul }}
              </NuxtLink>
            </h2>

            <p class="text-sm text-default leading-relaxed whitespace-pre-line">
              {{ item.isi }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <UButton
              :to="urlPengumuman(item.judul)"
              color="neutral"
              variant="outline"
              size="xs"
              icon="i-lucide-book-open"
              label="Baca"
              @click="ingatPengumuman(item.judul, item.id_pengumuman)"
            />
            <PermissionGate :permissions="['PENGUMUMAN_KELOLA']">
              <template v-if="item.status === 'DRAF'">
                <UButton
                  :to="urlPengumuman(item.judul, 'ubah')"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  icon="i-lucide-pencil"
                  label="Ubah"
                  @click="ingatPengumuman(item.judul, item.id_pengumuman)"
                />
                <UButton
                  color="primary"
                  variant="soft"
                  size="xs"
                  icon="i-lucide-send"
                  label="Terbitkan"
                  :loading="menerbitkanId === item.id_pengumuman"
                  @click="konfirmasiTerbitkan(item)"
                />
                <UButton
                  color="error"
                  variant="ghost"
                  size="xs"
                  icon="i-lucide-trash-2"
                  aria-label="Hapus draf"
                  :loading="menghapusId === item.id_pengumuman"
                  @click="konfirmasiHapus(item)"
                />
              </template>
            </PermissionGate>
          </div>
        </div>
      </UCard>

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
</template>

<script setup lang="ts">
import { pengumumanApi } from '~/api/pengumuman'
import { useIngatPengumuman } from '~/composables/usePengumumanDariJudul'
import { urlPengumuman } from '~/utils/pengumuman'
import type { PengumumanItem, StatusPengumuman } from '#shared/types/entitas'

// KF-05.1, KF-05.2: Daftar pengumuman, terbitkan draf, dan hapus draf.
definePageMeta({ permissions: ['PENGUMUMAN_LIHAT', 'PENGUMUMAN_KELOLA'] })
useHead({ title: 'Pengumuman' })

const { tanggalWaktu } = useFormat()
const ingatPengumuman = useIngatPengumuman()
const { konfirmasi } = useConfirm()
const toast = useToast()

const filterStatus = ref<'SEMUA' | StatusPengumuman>('SEMUA')
const page = ref(1)
const limit = 20

const opsiStatus = [
  { label: 'Semua Status', value: 'SEMUA' },
  { label: 'Terbit', value: 'TERBIT' },
  { label: 'Draf', value: 'DRAF' }
]

watch(filterStatus, () => {
  page.value = 1
})

const { data: hasil, pending, error, refresh } = await useApi(
  'pengumuman-daftar',
  () => pengumumanApi.daftar({
    status: filterStatus.value === 'SEMUA' ? undefined : filterStatus.value,
    page: page.value,
    limit
  }),
  { watch: [filterStatus, page] }
)

const daftarPengumuman = computed(() => hasil.value?.data ?? [])
const meta = computed(() => hasil.value?.meta ?? null)
const totalHalaman = computed(() => {
  if (!meta.value) return 1
  return meta.value.total_halaman ?? Math.max(1, Math.ceil(meta.value.total / meta.value.limit))
})

const menerbitkanId = ref<string | null>(null)
const menghapusId = ref<string | null>(null)
const galatAksi = ref('')

async function konfirmasiTerbitkan(item: PengumumanItem) {
  const setuju = await konfirmasi({
    judul: 'Terbitkan Pengumuman?',
    pesan: `Pengumuman "${item.judul}" akan diterbitkan dan dapat dilihat oleh seluruh anggota. Pengumuman yang sudah terbit tidak dapat diubah atau dihapus.`,
    labelYa: 'Ya, Terbitkan'
  })
  if (!setuju) return

  menerbitkanId.value = item.id_pengumuman
  galatAksi.value = ''
  try {
    await pengumumanApi.terbitkan(item.id_pengumuman)
    toast.add({ title: 'Pengumuman berhasil diterbitkan.', color: 'success' })
    await refresh()
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal menerbitkan pengumuman.'
  } finally {
    menerbitkanId.value = null
  }
}

async function konfirmasiHapus(item: PengumumanItem) {
  const setuju = await konfirmasi({
    judul: 'Hapus Draf Pengumuman?',
    pesan: `Draf pengumuman "${item.judul}" akan dihapus permanen. Lanjutkan?`,
    labelYa: 'Ya, Hapus Draf',
    jenis: 'bahaya'
  })
  if (!setuju) return

  menghapusId.value = item.id_pengumuman
  galatAksi.value = ''
  try {
    const res = await pengumumanApi.hapus(item.id_pengumuman)
    toast.add({ title: res.data.pesan || 'Draf pengumuman berhasil dihapus.', color: 'success' })
    await refresh()
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal menghapus draf pengumuman.'
  } finally {
    menghapusId.value = null
  }
}
</script>
