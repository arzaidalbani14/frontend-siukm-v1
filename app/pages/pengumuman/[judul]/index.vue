<template>
  <div class="space-y-6">
    <HeaderHalaman
      :judul="pengumuman?.judul ?? (apakahUuid(judulPengumuman) ? 'Detail Pengumuman' : judulPengumuman)"
      :breadcrumb="[
        { label: 'Pengumuman', to: '/pengumuman' },
        { label: pengumuman?.judul ?? (apakahUuid(judulPengumuman) ? 'Detail Pengumuman' : judulPengumuman) }
      ]"
    >
      <template v-if="pengumuman && pengumuman.status === 'DRAF'" #aksi>
        <PermissionGate :permissions="['PENGUMUMAN_KELOLA']">
          <UButton
            :to="urlPengumuman(pengumuman.judul, 'ubah')"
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

    <PilihPengumumanSama v-else-if="kandidat.length > 0" :kandidat="kandidat" @pilih="pilih" />

    <UAlert
      v-else-if="tidakDitemukan"
      color="warning"
      variant="subtle"
      icon="i-lucide-file-x"
      title="Pengumuman tidak ditemukan"
      description="Tidak ada pengumuman dengan judul tersebut. Periksa kembali alamat halaman."
      :actions="[{ label: 'Kembali ke daftar', color: 'warning', variant: 'outline', to: '/pengumuman' }]"
    />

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
          v-if="kegiatanTerkait && punya(['KEGIATAN_LIHAT', 'KEGIATAN_KELOLA'])"
          :to="urlKegiatan(kegiatanTerkait.nama_kegiatan)"
          color="info"
          variant="soft"
          size="xs"
          icon="i-lucide-calendar-days"
          :label="`Kegiatan: ${kegiatanTerkait.nama_kegiatan}`"
          @click="ingatKegiatan(kegiatanTerkait.nama_kegiatan, kegiatanTerkait.id_kegiatan)"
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
import { kegiatanApi } from '~/api/kegiatan'
import { useIngatKegiatan } from '~/composables/useKegiatanDariNama'
import { usePengumumanDariJudul } from '~/composables/usePengumumanDariJudul'
import { apakahUuid } from '~/utils/anggota'
import { urlKegiatan } from '~/utils/kegiatan'
import { urlPengumuman } from '~/utils/pengumuman'
import type { KegiatanDetail } from '#shared/types/entitas'

// KF-05.2, KF-05.1: Detail pengumuman memakai parameter :judul tanpa UUID di URL.
definePageMeta({ permissions: ['PENGUMUMAN_LIHAT', 'PENGUMUMAN_KELOLA'] })

const route = useRoute()
const judulPengumuman = computed(() => String(route.params.judul))

const { tanggalWaktu } = useFormat()
const { punya } = usePermission()
const ingatKegiatan = useIngatKegiatan()
const { konfirmasi } = useConfirm()
const toast = useToast()

const { pengumuman, kandidat, idPengumuman, tidakDitemukan, pending, error, refresh, pilih }
  = usePengumumanDariJudul(judulPengumuman)

const kegiatanTerkait = ref<KegiatanDetail | null>(null)
watch(
  () => pengumuman.value?.id_kegiatan,
  async (idKeg) => {
    if (!idKeg || !punya(['KEGIATAN_LIHAT', 'KEGIATAN_KELOLA'])) {
      kegiatanTerkait.value = null
      return
    }
    try {
      const res = await kegiatanApi.detail(idKeg)
      kegiatanTerkait.value = res.data
    } catch {
      kegiatanTerkait.value = null
    }
  },
  { immediate: true }
)

useHead({
  title: computed(() => (pengumuman.value ? `${pengumuman.value.judul} - Pengumuman` : 'Detail Pengumuman'))
})

const menerbitkan = ref(false)
const menghapus = ref(false)
const galatAksi = ref('')

async function terbitkanSekarang() {
  if (!pengumuman.value || !idPengumuman.value) return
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
  if (!pengumuman.value || !idPengumuman.value) return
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
