<template>
  <div class="mx-auto max-w-4xl space-y-6">
    <HeaderHalaman
      :judul="anggota?.nama ?? 'Profil Anggota'"
      deskripsi="Detail biodata, status keanggotaan, dan status akun anggota"
      :breadcrumb="[
        { label: 'Daftar Anggota', to: '/anggota' },
        { label: anggota?.nama ?? 'Profil Anggota' }
      ]"
    >
      <template v-if="anggota" #aksi>
        <PermissionGate :permissions="['ROLE_KELOLA']">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-shield-check"
            label="Atur Peran"
            size="sm"
            @click="aturPeran"
          />
        </PermissionGate>
        <UButton
          :to="urlAnggota(anggota.nama, 'ubah')"
          color="primary"
          variant="outline"
          icon="i-lucide-pencil"
          label="Ubah Data"
          size="sm"
        />
        <UButton
          color="error"
          variant="soft"
          icon="i-lucide-trash-2"
          label="Hapus"
          size="sm"
          :loading="menghapus"
          @click="hapusAnggota"
        />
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
      title="Gagal memuat profil anggota"
      :description="error.message"
      :actions="[{ label: 'Coba lagi', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <UCard v-else-if="pending && !anggota">
      <div class="space-y-4" aria-busy="true">
        <div class="flex items-center gap-4">
          <USkeleton class="size-16 rounded-full" />
          <div class="space-y-2">
            <USkeleton class="h-6 w-48" />
            <USkeleton class="h-4 w-32" />
          </div>
        </div>
        <USkeleton class="h-36 w-full" />
      </div>
    </UCard>

    <PilihAnggotaSama v-else-if="kandidat.length > 0" :kandidat="kandidat" @pilih="pilih" />

    <UAlert
      v-else-if="tidakDitemukan"
      color="warning"
      variant="subtle"
      icon="i-lucide-user-x"
      title="Anggota tidak ditemukan"
      description="Tidak ada anggota dengan nama tersebut. Periksa kembali nama pada alamat halaman."
      :actions="[{ label: 'Kembali ke daftar', color: 'warning', variant: 'outline', to: '/anggota' }]"
    />

    <template v-else-if="anggota">
      <UCard>
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-default pb-5">
          <div class="flex items-center gap-4">
            <UAvatar :text="inisial(anggota.nama)" size="xl" />
            <div>
              <h2 class="text-xl font-bold text-highlighted">
                {{ anggota.nama }}
              </h2>
              <p class="text-sm text-muted">
                {{ anggota.nomor_anggota || 'Belum memiliki nomor anggota' }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <div class="space-y-1">
              <span class="block text-xs text-muted">Keanggotaan</span>
              <StatusBadge :status="anggota.status_keanggotaan" />
            </div>
            <div class="space-y-1">
              <span class="block text-xs text-muted">Status Akun</span>
              <StatusBadge :status="anggota.status_akun" />
            </div>
          </div>
        </div>

        <dl class="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 text-sm">
          <div>
            <dt class="text-xs font-medium uppercase tracking-wide text-muted">
              Email
            </dt>
            <dd class="mt-1 font-medium text-default">
              {{ anggota.email }}
            </dd>
          </div>

          <div>
            <dt class="text-xs font-medium uppercase tracking-wide text-muted">
              Nomor Kontak
            </dt>
            <dd class="mt-1 font-medium text-default">
              {{ anggota.no_kontak || '-' }}
            </dd>
          </div>

          <div>
            <dt class="text-xs font-medium uppercase tracking-wide text-muted">
              Tanggal Bergabung
            </dt>
            <dd class="mt-1 font-medium text-default">
              {{ tanggal(anggota.tanggal_bergabung) }}
            </dd>
          </div>

          <div>
            <dt class="text-xs font-medium uppercase tracking-wide text-muted">
              Waktu Pendaftaran Akun
            </dt>
            <dd class="mt-1 font-medium text-default">
              {{ tanggalWaktu(anggota.tanggal_daftar) }}
            </dd>
          </div>

          <div class="sm:col-span-2">
            <dt class="text-xs font-medium uppercase tracking-wide text-muted">
              Alamat
            </dt>
            <dd class="mt-1 whitespace-pre-line font-medium text-default">
              {{ anggota.alamat || '-' }}
            </dd>
          </div>
        </dl>

        <template #footer>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="text-xs text-muted">
              Perubahan status keanggotaan atau penonaktifan akun juga tersedia melalui halaman Ubah Anggota.
            </p>
            <UButton
              :color="anggota.status_keanggotaan === 'AKTIF' ? 'warning' : 'success'"
              variant="subtle"
              size="xs"
              :icon="anggota.status_keanggotaan === 'AKTIF' ? 'i-lucide-user-x' : 'i-lucide-user-check'"
              :label="anggota.status_keanggotaan === 'AKTIF' ? 'Nonaktifkan Keanggotaan' : 'Aktifkan Keanggotaan'"
              :loading="mengubahStatus"
              @click="alihStatusKeanggotaan"
            />
          </div>
        </template>
      </UCard>
    </template>
  </div>
</template>

<script setup lang="ts">
import { anggotaApi } from '~/api/anggota'

// KF-03.1: Profil detail anggota untuk Admin.
definePageMeta({ permissions: ['ANGGOTA_KELOLA'] })

const route = useRoute()
const namaAnggota = computed(() => String(route.params.nama))

const { tanggal, tanggalWaktu } = useFormat()
const { konfirmasi } = useConfirm()
const toast = useToast()

// Id hanya dipakai di dalam kode untuk memanggil API; tidak ada di URL maupun tampilan.
const { anggota, kandidat, idAnggota, tidakDitemukan, pending, error, refresh, pilih }
  = useAnggotaDariNama(namaAnggota)

// Perpindahan ke halaman peran tanpa menaruh id pengguna di URL (hanya lewat memori).
const peranBukaPengguna = useState<string | null>('peran-buka-pengguna', () => null)
async function aturPeran() {
  if (!anggota.value) return
  peranBukaPengguna.value = anggota.value.id_pengguna
  await navigateTo('/pengaturan/peran')
}

useHead({
  title: computed(() => (anggota.value ? `${anggota.value.nama} - Anggota` : 'Profil Anggota'))
})

const mengubahStatus = ref(false)
const menghapus = ref(false)
const galatAksi = ref('')

async function alihStatusKeanggotaan() {
  if (!anggota.value || !idAnggota.value) return
  const targetBaru = anggota.value.status_keanggotaan === 'AKTIF' ? 'NONAKTIF' : 'AKTIF'
  const setuju = await konfirmasi({
    judul: targetBaru === 'NONAKTIF' ? 'Nonaktifkan Keanggotaan?' : 'Aktifkan Keanggotaan?',
    pesan: targetBaru === 'NONAKTIF'
      ? `Anggota "${anggota.value.nama}" akan kehilangan akses fitur anggota penuh namun masih dapat login.`
      : `Aktifkan kembali status keanggotaan "${anggota.value.nama}"?`,
    labelYa: targetBaru === 'NONAKTIF' ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
    jenis: targetBaru === 'NONAKTIF' ? 'bahaya' : 'biasa'
  })
  if (!setuju) return

  mengubahStatus.value = true
  galatAksi.value = ''
  try {
    await anggotaApi.ubah(idAnggota.value, { status_keanggotaan: targetBaru })
    toast.add({ title: 'Status keanggotaan berhasil diperbarui.', color: 'success' })
    await refresh()
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal mengubah status keanggotaan.'
  } finally {
    mengubahStatus.value = false
  }
}

async function hapusAnggota() {
  if (!anggota.value || !idAnggota.value) return
  const setuju = await konfirmasi({
    judul: 'Hapus Anggota?',
    pesan: `Data anggota "${anggota.value.nama}" beserta akun loginnya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`,
    labelYa: 'Ya, Hapus Permanen',
    jenis: 'bahaya'
  })
  if (!setuju) return

  menghapus.value = true
  galatAksi.value = ''
  try {
    const res = await anggotaApi.hapus(idAnggota.value)
    toast.add({ title: res.data.pesan || 'Anggota berhasil dihapus.', color: 'success' })
    await navigateTo('/anggota')
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal menghapus anggota.'
  } finally {
    menghapus.value = false
  }
}
</script>
