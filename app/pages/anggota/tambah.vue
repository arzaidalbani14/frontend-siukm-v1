<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <HeaderHalaman
      judul="Tambah Anggota"
      deskripsi="Daftarkan anggota baru secara langsung oleh pengurus beserta kata sandi awal"
      :breadcrumb="[
        { label: 'Daftar Anggota', to: '/anggota' },
        { label: 'Tambah Anggota' }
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
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField name="nama" label="Nama lengkap" required :error="galatServer.nama">
            <UInput
              v-model="state.nama"
              placeholder="Contoh: Citra Lestari"
              class="w-full"
            />
          </FormField>

          <FormField
            name="nomor_anggota"
            label="Nomor anggota"
            help="Opsional. Harus unik bila diisi."
            :error="galatServer.nomor_anggota"
          >
            <UInput
              v-model="state.nomor_anggota"
              placeholder="Contoh: UKM-2026-002"
              class="w-full"
            />
          </FormField>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField name="email" label="Email" required :error="galatServer.email">
            <UInput
              v-model="state.email"
              type="email"
              inputmode="email"
              placeholder="citra@contoh.ac.id"
              class="w-full"
            />
          </FormField>

          <FormField
            name="kata_sandi"
            label="Kata sandi awal"
            required
            help="8-72 karakter untuk akses login awal anggota."
            :error="galatServer.kata_sandi"
          >
            <UInput
              v-model="state.kata_sandi"
              :type="tampilSandi ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="Minimal 8 karakter"
              class="w-full"
            >
              <template #trailing>
                <UButton
                  type="button"
                  color="neutral"
                  variant="link"
                  size="xs"
                  :icon="tampilSandi ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                  :aria-label="tampilSandi ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  @click="tampilSandi = !tampilSandi"
                />
              </template>
            </UInput>
          </FormField>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            name="no_kontak"
            label="Nomor kontak"
            help="Opsional. 8-20 karakter angka, spasi, + atau -."
            :error="galatServer.no_kontak"
          >
            <UInput
              v-model="state.no_kontak"
              type="tel"
              inputmode="tel"
              placeholder="0812 3456 7890"
              class="w-full"
            />
          </FormField>

          <FormField
            name="tanggal_bergabung"
            label="Tanggal bergabung"
            help="Opsional."
            :error="galatServer.tanggal_bergabung"
          >
            <UInput
              v-model="state.tanggal_bergabung"
              type="date"
              class="w-full"
            />
          </FormField>
        </div>

        <FormField
          name="status_keanggotaan"
          label="Status keanggotaan awal"
          :error="galatServer.status_keanggotaan"
        >
          <USelect
            v-model="state.status_keanggotaan"
            :items="opsiStatus"
            value-key="value"
            label-key="label"
            class="w-full sm:w-64"
          />
        </FormField>

        <FormField
          name="alamat"
          label="Alamat"
          help="Opsional."
          :error="galatServer.alamat"
        >
          <UTextarea
            v-model="state.alamat"
            :rows="3"
            placeholder="Alamat domisili anggota"
            class="w-full"
          />
        </FormField>

        <div class="flex items-center justify-end gap-2 border-t border-default pt-4">
          <UButton to="/anggota" color="neutral" variant="outline" label="Batal" />
          <UButton type="submit" icon="i-lucide-check" label="Simpan Anggota" :loading="menyimpan" />
        </div>
      </UForm>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { anggotaApi } from '~/api/anggota'
import type { StatusKeanggotaan } from '#shared/types/entitas'

// KF-02.5: Tambah anggota langsung oleh Admin/Pengurus.
definePageMeta({ permissions: ['ANGGOTA_KELOLA'] })
useHead({ title: 'Tambah Anggota' })

const toast = useToast()
const { keInputTanggalWib } = useFormat()

const opsiStatus: { label: string, value: StatusKeanggotaan }[] = [
  { label: 'Aktif', value: 'AKTIF' },
  { label: 'Nonaktif', value: 'NONAKTIF' }
]

const skema = z.object({
  nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(150, 'Nama maksimal 150 karakter'),
  email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid').max(150, 'Email maksimal 150 karakter'),
  kata_sandi: z.string().min(8, 'Kata sandi minimal 8 karakter').max(72, 'Kata sandi maksimal 72 karakter'),
  nomor_anggota: z.string().trim().max(50, 'Nomor anggota maksimal 50 karakter'),
  no_kontak: z.string().trim().refine(
    v => v === '' || (/^[0-9 +-]+$/.test(v) && v.length >= 8 && v.length <= 20),
    'Nomor kontak 8-20 karakter, hanya angka, spasi, + atau -'
  ),
  tanggal_bergabung: z.string().trim(),
  status_keanggotaan: z.enum(['AKTIF', 'NONAKTIF']),
  alamat: z.string().trim().max(500, 'Alamat maksimal 500 karakter')
})
type Isian = z.output<typeof skema>

const state = reactive<Isian>({
  nama: '',
  email: '',
  kata_sandi: '',
  nomor_anggota: '',
  no_kontak: '',
  tanggal_bergabung: keInputTanggalWib(new Date()),
  status_keanggotaan: 'AKTIF',
  alamat: ''
})

const ingatAnggota = useIngatAnggota()
const tampilSandi = ref(false)
const menyimpan = ref(false)
const galatUmum = ref('')
const galatServer = ref<Record<string, string>>({})

async function simpan(_e: FormSubmitEvent<Isian>) {
  menyimpan.value = true
  galatUmum.value = ''
  galatServer.value = {}
  try {
    const res = await anggotaApi.tambah({
      nama: state.nama.trim(),
      email: state.email.trim(),
      kata_sandi: state.kata_sandi,
      status_keanggotaan: state.status_keanggotaan,
      ...(state.nomor_anggota.trim() ? { nomor_anggota: state.nomor_anggota.trim() } : {}),
      ...(state.no_kontak.trim() ? { no_kontak: state.no_kontak.trim() } : {}),
      ...(state.tanggal_bergabung.trim() ? { tanggal_bergabung: state.tanggal_bergabung.trim() } : {}),
      ...(state.alamat.trim() ? { alamat: state.alamat.trim() } : {})
    })
    toast.add({ title: 'Anggota berhasil ditambahkan.', color: 'success' })
    ingatAnggota(res.data.nama, res.data.id_anggota)
    await navigateTo(urlAnggota(res.data.nama))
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
