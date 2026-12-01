<template>
  <div class="mx-auto max-w-4xl space-y-6">
    <HeaderHalaman
      :judul="pengumuman?.judul ?? 'Detail Pengumuman'"
      :breadcrumb="[
        { label: 'Pengumuman', to: '/pengumuman' },
        { label: pengumuman?.judul ?? 'Detail Pengumuman' }
      ]"
    >
      <template v-if="pengumuman && pengumuman.status === 'DRAF'" #aksi>
        <PermissionGate :permissions="['PENGUMUMAN_KELOLA']">
          <UButton
            :to="`/pengumuman/${idPengumuman}/ubah`"
            color="neutral"
            variant="outline"
            size="sm"
            icon="i-lucide-pencil"
            label="Ubah Draf"
          />
          <UButton
            color="primary"
            size="sm"
            icon="i-lucide-send"
            label="Terbitkan"
            :loading="menerbitkan"
            @click="terbitkanSekarang"
          />
          <UButton
            color="error"
            variant="soft"
            size="sm"
            icon="i-lucide-trash-2"
            label="Hapus Draf"
            :loading="menghapus"
            @click="hapusSekarang"
          />
        </PermissionGate>
      </template>
    </HeaderHalaman>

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

    <UCard v-else-if="pending && !pengumuman">
      <div class="space-y-3" aria-busy="true">
        <USkeleton class="h-6 w-72" />
        <USkeleton class="h-4 w-48" />
        <USkeleton class="h-40 w-full" />
      </div>
    </UCard>

    <UCard v-else-if="pengumuman">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-default pb-4">
        <div class="flex flex-wrap items-center gap-2 text-xs text-muted">
          <StatusBadge v-if="pengumuman.status" :status="pengumuman.status" />
          <span v-if="pengumuman.tanggal_terbit">
            Diterbitkan {{ tanggalWaktu(pengumuman.tanggal_terbit) }}
          </span>
          <span v-else>
            Masih berstatus draf (belum terlihat oleh anggota)
          </span>
          <span v-if="pengumuman.penulis?.nama">
            &bull; Penulis: <strong class="text-default">{{ pengumuman.penulis.nama }}</strong>
          </span>
        </div>

        <UButton
          v-if="pengumuman.id_kegiatan && punya(['KEGIATAN_LIHAT', 'KEGIATAN_KELOLA'])"
          :to="`/kegiatan/${pengumuman.id_kegiatan}`"
          color="info"
          variant="soft"
          size="xs"
          icon="i-lucide-calendar-days"
          label="Lihat Kegiatan Terkait"
        />
      </div>

      <!-- KNF-03: Tanpa v-html, murni interpolasi teks yang aman -->
      <article class="mt-5 whitespace-pre-line text-sm sm:text-base leading-relaxed text-default">
        {{ pengumuman.isi }}
      </article>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { pengumumanApi } from '~/api/pengumuman'

// KF-05.2, KF-05.1: Detail lengkap pengumuman dan aksi draf bagi Admin.
definePageMeta({ permissions: ['PENGUMUMAN_LIHAT', 'PENGUMUMAN_KELOLA'] })

const route = useRoute()
const idPengumuman = computed(() => String(route.params.id))

const { tanggalWaktu } = useFormat()
const { punya } = usePermission()
const { konfirmasi } = useConfirm()
const toast = useToast()

const { data: hasil, pending, error, refresh } = await useApi(
  () => `pengumuman-detail-${idPengumuman.value}`,
  () => pengumumanApi.detail(idPengumuman.value),
  { watch: [idPengumuman] }
)

const pengumuman = computed(() => hasil.value?.data ?? null)

useHead({
  title: computed(() => (pengumuman.value ? `${pengumuman.value.judul} - Pengumuman` : 'Detail Pengumuman'))
})

const menerbitkan = ref(false)
const menghapus = ref(false)
const galatAksi = ref('')

async function terbitkanSekarang() {
  if (!pengumuman.value) return
  const setuju = await konfirmasi({
    judul: 'Terbitkan Pengumuman?',
    pesan: `Terbitkan "${pengumuman.value.judul}" sekarang? Setelah terbit, pengumuman tidak dapat diubah atau dihapus.`,
    labelYa: 'Ya, Terbitkan'
  })
  if (!setuju) return

  menerbitkan.value = true
  galatAksi.value = ''
  try {
    await pengumumanApi.terbitkan(idPengumuman.value)
    toast.add({ title: 'Pengumuman berhasil diterbitkan.', color: 'success' })
    await refresh()
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal menerbitkan pengumuman.'
  } finally {
    menerbitkan.value = false
  }
}

async function hapusSekarang() {
  if (!pengumuman.value) return
  const setuju = await konfirmasi({
    judul: 'Hapus Draf Pengumuman?',
    pesan: `Draf "${pengumuman.value.judul}" akan dihapus permanen. Lanjutkan?`,
    labelYa: 'Ya, Hapus Draf',
    jenis: 'bahaya'
  })
  if (!setuju) return

  menghapus.value = true
  galatAksi.value = ''
  try {
    const res = await pengumumanApi.hapus(idPengumuman.value)
    toast.add({ title: res.data.pesan || 'Pengumuman berhasil dihapus.', color: 'success' })
    await navigateTo('/pengumuman')
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal menghapus pengumuman.'
  } finally {
    menghapus.value = false
  }
}
</script>
