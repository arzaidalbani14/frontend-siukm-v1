<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Tambah Kegiatan"
      deskripsi="Buat jadwal kegiatan baru untuk anggota komunitas (zona waktu WIB)"
      :breadcrumb="[
        { label: 'Daftar Kegiatan', to: '/kegiatan' },
        { label: 'Tambah Kegiatan' }
      ]"
    />

    <UCard>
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
          <UInput
            v-model="state.nama_kegiatan"
            placeholder="Contoh: Latihan Rutin Mingguan"
            class="w-full"
          />
        </FormField>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            name="tanggal_mulai"
            label="Waktu mulai (WIB)"
            required
            :error="galatServer.tanggal_mulai"
          >
            <UInput
              v-model="state.tanggal_mulai"
              type="datetime-local"
              class="w-full"
            />
          </FormField>

          <FormField
            name="tanggal_selesai"
            label="Waktu selesai (WIB)"
            required
            :error="galatServer.tanggal_selesai"
          >
            <UInput
              v-model="state.tanggal_selesai"
              type="datetime-local"
              class="w-full"
            />
          </FormField>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            name="lokasi"
            label="Lokasi kegiatan"
            help="Opsional."
            :error="galatServer.lokasi"
          >
            <UInput
              v-model="state.lokasi"
              placeholder="Contoh: Ruang Sekretariat / Lapangan A"
              class="w-full"
            />
          </FormField>

          <FormField
            name="status_kegiatan"
            label="Status kegiatan"
            help="Pilih Berlangsung untuk membuka sesi check-in saat waktunya."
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
          help="Opsional. Jelaskan agenda atau perlengkapan yang perlu dibawa."
          :error="galatServer.deskripsi"
        >
          <UTextarea
            v-model="state.deskripsi"
            :rows="4"
            placeholder="Rincian agenda kegiatan..."
            class="w-full"
          />
        </FormField>

        <div class="flex items-center justify-end gap-2 border-t border-default pt-4">
          <UButton to="/kegiatan" color="neutral" variant="outline" label="Batal" />
          <UButton type="submit" icon="i-lucide-check" label="Simpan Kegiatan" :loading="menyimpan" />
        </div>
      </UForm>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { kegiatanApi } from '~/api/kegiatan'
import { useIngatKegiatan } from '~/composables/useKegiatanDariNama'
import { urlKegiatan } from '~/utils/kegiatan'
import type { StatusKegiatan } from '#shared/types/entitas'

// KF-04.1: Buat kegiatan baru oleh Admin/Pengurus.
definePageMeta({ permissions: ['KEGIATAN_KELOLA'] })
useHead({ title: 'Tambah Kegiatan' })

const { dariInputDateTimeWib } = useFormat()
const ingatKegiatan = useIngatKegiatan()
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

const menyimpan = ref(false)
const galatUmum = ref('')
const galatServer = ref<Record<string, string>>({})

async function simpan(_e: FormSubmitEvent<Isian>) {
  menyimpan.value = true
  galatUmum.value = ''
  galatServer.value = {}
  try {
    const res = await kegiatanApi.tambah({
      nama_kegiatan: state.nama_kegiatan.trim(),
      tanggal_mulai: dariInputDateTimeWib(state.tanggal_mulai),
      tanggal_selesai: dariInputDateTimeWib(state.tanggal_selesai),
      status_kegiatan: state.status_kegiatan,
      ...(state.lokasi.trim() ? { lokasi: state.lokasi.trim() } : {}),
      ...(state.deskripsi.trim() ? { deskripsi: state.deskripsi.trim() } : {})
    })
    toast.add({ title: 'Kegiatan berhasil dibuat.', color: 'success' })
    ingatKegiatan(res.data.nama_kegiatan, res.data.id_kegiatan)
    await navigateTo(urlKegiatan(res.data.nama_kegiatan))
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
