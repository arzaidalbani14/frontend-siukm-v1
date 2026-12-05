<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Ubah Kegiatan"
      :deskripsi="kegiatan ? `Perbarui jadwal dan detail ${kegiatan.nama_kegiatan}` : 'Memuat kegiatan...'"
      :breadcrumb="[
        { label: 'Daftar Kegiatan', to: '/kegiatan' },
        {
          label: kegiatan?.nama_kegiatan ?? (apakahUuid(namaKegiatan) ? 'Detail Kegiatan' : namaKegiatan),
          to: kegiatan ? urlKegiatan(kegiatan.nama_kegiatan) : undefined
        },
        { label: 'Ubah Kegiatan' }
      ]"
    />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Gagal memuat data kegiatan"
      :description="error.message"
      :actions="[{ label: 'Coba lagi', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <UCard v-else-if="pending && !kegiatan">
      <div class="space-y-4" aria-busy="true">
        <USkeleton v-for="n in 4" :key="n" class="h-10 w-full" />
      </div>
    </UCard>

    <PilihKegiatanSama v-else-if="kandidat.length > 0" :kandidat="kandidat" @pilih="pilih" />

    <UAlert
      v-else-if="tidakDitemukan"
      color="warning"
      variant="subtle"
      icon="i-lucide-calendar-x"
      title="Kegiatan tidak ditemukan"
      description="Tidak ada kegiatan dengan nama tersebut. Periksa kembali alamat halaman."
      :actions="[{ label: 'Kembali ke daftar', color: 'warning', variant: 'outline', to: '/kegiatan' }]"
    />

    <UCard v-else-if="kegiatan">
      <UAlert
        v-if="galatUmum"
        class="mb-5"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        :description="galatUmum"
      />

      <UForm :schema="skema" :state="state" class="space-y-4" @submit="simpan">
        <FormField
          name="nama_kegiatan"
          label="Nama kegiatan"
          required
          :error="galatServer.nama_kegiatan"
        >
          <UInput v-model="state.nama_kegiatan" placeholder="Nama kegiatan" class="w-full" />
        </FormField>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            name="tanggal_mulai"
            label="Waktu mulai (WIB)"
            required
            :error="galatServer.tanggal_mulai"
          >
            <UInput v-model="state.tanggal_mulai" type="datetime-local" class="w-full" />
          </FormField>

          <FormField
            name="tanggal_selesai"
            label="Waktu selesai (WIB)"
            required
            :error="galatServer.tanggal_selesai"
          >
            <UInput v-model="state.tanggal_selesai" type="datetime-local" class="w-full" />
          </FormField>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            name="lokasi"
            label="Lokasi kegiatan"
            :error="galatServer.lokasi"
          >
            <UInput v-model="state.lokasi" placeholder="Lokasi pelaksanaan" class="w-full" />
          </FormField>

          <FormField
            name="status_kegiatan"
            label="Status kegiatan"
            :error="galatServer.status_kegiatan"
          >
            <USelect
              v-model="state.status_kegiatan"
              :items="opsiStatus"
              value-key="value"
              label-key="label"
              class="w-full"
            />
          </FormField>
        </div>

        <FormField
          name="deskripsi"
          label="Deskripsi kegiatan"
          :error="galatServer.deskripsi"
        >
          <UTextarea
            v-model="state.deskripsi"
            :rows="4"
            placeholder="Deskripsi agenda kegiatan"
            class="w-full"
          />
        </FormField>

        <div class="flex items-center justify-end gap-2 border-t border-default pt-4">
          <UButton :to="urlKegiatan(kegiatan.nama_kegiatan)" color="neutral" variant="outline" label="Batal" />
          <UButton type="submit" icon="i-lucide-save" label="Simpan Perubahan" :loading="menyimpan" />
        </div>
      </UForm>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { kegiatanApi } from '~/api/kegiatan'
import { useIngatKegiatan, useKegiatanDariNama } from '~/composables/useKegiatanDariNama'
import { apakahUuid } from '~/utils/anggota'
import { urlKegiatan } from '~/utils/kegiatan'
import type { StatusKegiatan } from '#shared/types/entitas'

// KF-04.1: Ubah data dan jadwal kegiatan memakai parameter :namaKegiatan di URL.
definePageMeta({ permissions: ['KEGIATAN_KELOLA'] })
useHead({ title: 'Ubah Kegiatan' })

const route = useRoute()
const namaKegiatan = computed(() => String(route.params.namaKegiatan))

const { keInputDateTimeWib, dariInputDateTimeWib } = useFormat()
const ingatKegiatan = useIngatKegiatan()
const { konfirmasi } = useConfirm()
const toast = useToast()

const opsiStatus: { label: string, value: StatusKegiatan }[] = [
  { label: 'Terjadwal', value: 'TERJADWAL' },
  { label: 'Berlangsung', value: 'BERLANGSUNG' },
  { label: 'Selesai', value: 'SELESAI' },
  { label: 'Dibatalkan', value: 'DIBATALKAN' }
]

const skema = z
  .object({
    nama_kegiatan: z.string().trim().min(3, 'Nama kegiatan minimal 3 karakter').max(200, 'Nama kegiatan maksimal 200 karakter'),
    tanggal_mulai: z.string().min(1, 'Waktu mulai wajib diisi'),
    tanggal_selesai: z.string().min(1, 'Waktu selesai wajib diisi'),
    lokasi: z.string().trim().max(200, 'Lokasi maksimal 200 karakter'),
    status_kegiatan: z.enum(['TERJADWAL', 'BERLANGSUNG', 'SELESAI', 'DIBATALKAN']),
    deskripsi: z.string().trim().max(2000, 'Deskripsi maksimal 2000 karakter')
  })
  .refine(
    d => !d.tanggal_mulai || !d.tanggal_selesai || d.tanggal_selesai >= d.tanggal_mulai,
    { path: ['tanggal_selesai'], message: 'Waktu selesai tidak boleh sebelum waktu mulai' }
  )

type Isian = z.output<typeof skema>

const state = reactive<Isian>({
  nama_kegiatan: '',
  tanggal_mulai: '',
  tanggal_selesai: '',
  lokasi: '',
  status_kegiatan: 'TERJADWAL',
  deskripsi: ''
})

const { kegiatan, kandidat, idKegiatan, tidakDitemukan, pending, error, refresh, pilih }
  = useKegiatanDariNama(namaKegiatan, 'ubah')

watch(kegiatan, (k) => {
  if (!k) return
  state.nama_kegiatan = k.nama_kegiatan
  state.tanggal_mulai = keInputDateTimeWib(k.tanggal_mulai)
  state.tanggal_selesai = keInputDateTimeWib(k.tanggal_selesai)
  state.lokasi = k.lokasi ?? ''
  state.status_kegiatan = k.status_kegiatan
  state.deskripsi = k.deskripsi ?? ''
}, { immediate: true })

const menyimpan = ref(false)
const galatUmum = ref('')
const galatServer = ref<Record<string, string>>({})

async function simpan(_e: FormSubmitEvent<Isian>) {
  const id = idKegiatan.value
  if (!id) return

  if (kegiatan.value && state.status_kegiatan === 'DIBATALKAN' && kegiatan.value.status_kegiatan !== 'DIBATALKAN') {
    const setuju = await konfirmasi({
      judul: 'Batalkan Kegiatan?',
      pesan: 'Mengubah status kegiatan menjadi DIBATALKAN akan menutup pencatatan presensi. Lanjutkan?',
      labelYa: 'Ya, Simpan',
      jenis: 'bahaya'
    })
    if (!setuju) return
  }

  menyimpan.value = true
  galatUmum.value = ''
  galatServer.value = {}
  try {
    await kegiatanApi.ubah(id, {
      nama_kegiatan: state.nama_kegiatan.trim(),
      tanggal_mulai: dariInputDateTimeWib(state.tanggal_mulai),
      tanggal_selesai: dariInputDateTimeWib(state.tanggal_selesai),
      lokasi: state.lokasi.trim() || null,
      status_kegiatan: state.status_kegiatan,
      deskripsi: state.deskripsi.trim() || null
    })
    toast.add({ title: 'Kegiatan berhasil diperbarui.', color: 'success' })
    ingatKegiatan(state.nama_kegiatan, id)
    await navigateTo(urlKegiatan(state.nama_kegiatan))
  } catch (e) {
    if (!isApiError(e)) {
      galatUmum.value = 'Terjadi kesalahan tak terduga. Silakan coba lagi.'
      return
    }
    galatServer.value = e.galat
    if (Object.keys(e.galat).length === 0 || e.status !== 400) {
      galatUmum.value = e.message
    }
  } finally {
    menyimpan.value = false
  }
}
</script>
