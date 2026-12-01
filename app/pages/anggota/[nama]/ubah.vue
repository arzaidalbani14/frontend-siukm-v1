<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <HeaderHalaman
      judul="Ubah Data Anggota"
      :deskripsi="anggota ? `Perbarui biodata dan status untuk ${anggota.nama}` : 'Memuat data anggota...'"
      :breadcrumb="[
        { label: 'Daftar Anggota', to: '/anggota' },
        { label: anggota?.nama ?? 'Profil Anggota', to: anggota ? urlAnggota(anggota.nama) : undefined },
        { label: 'Ubah Anggota' }
      ]"
    />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Gagal memuat data anggota"
      :description="error.message"
      :actions="[{ label: 'Coba lagi', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <UCard v-else-if="pending && !anggota">
      <div class="space-y-4" aria-busy="true">
        <USkeleton v-for="n in 5" :key="n" class="h-10 w-full" />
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

    <UCard v-else-if="anggota">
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
            <UInput v-model="state.nama" placeholder="Nama lengkap anggota" class="w-full" />
          </FormField>

          <FormField
            name="nomor_anggota"
            label="Nomor anggota"
            help="Kosongkan bila ingin menghapus nomor anggota."
            :error="galatServer.nomor_anggota"
          >
            <UInput v-model="state.nomor_anggota" placeholder="Contoh: UKM-2026-002" class="w-full" />
          </FormField>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField name="email" label="Email" required :error="galatServer.email">
            <UInput
              v-model="state.email"
              type="email"
              inputmode="email"
              placeholder="nama@contoh.ac.id"
              class="w-full"
            />
          </FormField>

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
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField
            name="tanggal_bergabung"
            label="Tanggal bergabung"
            :error="galatServer.tanggal_bergabung"
          >
            <UInput v-model="state.tanggal_bergabung" type="date" class="w-full" />
          </FormField>

          <FormField
            name="status_keanggotaan"
            label="Status keanggotaan"
            help="Nonaktif: fitur anggota dibatasi, tetap bisa login."
            :error="galatServer.status_keanggotaan"
          >
            <USelect
              v-model="state.status_keanggotaan"
              :items="opsiStatus"
              value-key="value"
              label-key="label"
              class="w-full"
            />
          </FormField>

          <FormField
            name="status_akun"
            label="Status akun login"
            help="Nonaktif: tidak dapat login ke sistem."
            :error="galatServer.status_akun"
          >
            <USelect
              v-model="state.status_akun"
              :items="opsiStatus"
              value-key="value"
              label-key="label"
              class="w-full"
            />
          </FormField>
        </div>

        <FormField name="alamat" label="Alamat" :error="galatServer.alamat">
          <UTextarea
            v-model="state.alamat"
            :rows="3"
            placeholder="Alamat domisili anggota"
            class="w-full"
          />
        </FormField>

        <div class="flex items-center justify-end gap-2 border-t border-default pt-4">
          <UButton :to="urlAnggota(anggota.nama)" color="neutral" variant="outline" label="Batal" />
          <UButton type="submit" icon="i-lucide-save" label="Simpan Perubahan" :loading="menyimpan" />
        </div>
      </UForm>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { anggotaApi } from '~/api/anggota'
import type { StatusAkun, StatusKeanggotaan } from '#shared/types/entitas'

// KF-03.1: Ubah biodata, status keanggotaan, dan status akun anggota.
definePageMeta({ permissions: ['ANGGOTA_KELOLA'] })
useHead({ title: 'Ubah Anggota' })

const route = useRoute()
const namaAnggota = computed(() => String(route.params.nama))

const { keInputTanggalWib } = useFormat()
const ingatAnggota = useIngatAnggota()
const { konfirmasi } = useConfirm()
const toast = useToast()

const opsiStatus = [
  { label: 'Aktif', value: 'AKTIF' },
  { label: 'Nonaktif', value: 'NONAKTIF' }
]

const skema = z.object({
  nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(150, 'Nama maksimal 150 karakter'),
  email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid').max(150, 'Email maksimal 150 karakter'),
  nomor_anggota: z.string().trim().max(50, 'Nomor anggota maksimal 50 karakter'),
  no_kontak: z.string().trim().refine(
    v => v === '' || (/^[0-9 +-]+$/.test(v) && v.length >= 8 && v.length <= 20),
    'Nomor kontak 8-20 karakter, hanya angka, spasi, + atau -'
  ),
  tanggal_bergabung: z.string().trim(),
  status_keanggotaan: z.enum(['AKTIF', 'NONAKTIF']),
  status_akun: z.enum(['AKTIF', 'NONAKTIF']),
  alamat: z.string().trim().max(500, 'Alamat maksimal 500 karakter')
})
type Isian = z.output<typeof skema>

const state = reactive<Isian>({
  nama: '',
  email: '',
  nomor_anggota: '',
  no_kontak: '',
  tanggal_bergabung: '',
  status_keanggotaan: 'AKTIF',
  status_akun: 'AKTIF',
  alamat: ''
})

// Id hanya dipakai di dalam kode untuk memanggil API; tidak ada di URL maupun tampilan.
const { anggota, kandidat, idAnggota, tidakDitemukan, pending, error, refresh, pilih }
  = useAnggotaDariNama(namaAnggota)

watch(anggota, (a) => {
  if (!a) return
  state.nama = a.nama
  state.email = a.email
  state.nomor_anggota = a.nomor_anggota ?? ''
  state.no_kontak = a.no_kontak ?? ''
  state.tanggal_bergabung = keInputTanggalWib(a.tanggal_bergabung)
  state.status_keanggotaan = a.status_keanggotaan as StatusKeanggotaan
  state.status_akun = a.status_akun as StatusAkun
  state.alamat = a.alamat ?? ''
}, { immediate: true })

const menyimpan = ref(false)
const galatUmum = ref('')
const galatServer = ref<Record<string, string>>({})

async function simpan(_e: FormSubmitEvent<Isian>) {
  const id = idAnggota.value
  if (!id) return
  if (anggota.value && state.status_akun === 'NONAKTIF' && anggota.value.status_akun === 'AKTIF') {
    const setuju = await konfirmasi({
      judul: 'Nonaktifkan Akun Login?',
      pesan: `Menonaktifkan akun "${state.nama}" akan mencegah anggota ini masuk ke aplikasi dan mengakhiri sesinya saat ini. Lanjutkan?`,
      labelYa: 'Ya, Nonaktifkan Akun',
      jenis: 'bahaya'
    })
    if (!setuju) return
  }

  menyimpan.value = true
  galatUmum.value = ''
  galatServer.value = {}
  try {
    await anggotaApi.ubah(id, {
      nama: state.nama.trim(),
      email: state.email.trim(),
      nomor_anggota: state.nomor_anggota.trim() || null,
      no_kontak: state.no_kontak.trim() || null,
      tanggal_bergabung: state.tanggal_bergabung.trim() || null,
      status_keanggotaan: state.status_keanggotaan,
      status_akun: state.status_akun,
      alamat: state.alamat.trim() || null
    })
    toast.add({ title: 'Data anggota berhasil diperbarui.', color: 'success' })
    // Nama bisa berubah: ingat id untuk nama baru supaya halaman profil langsung termuat.
    ingatAnggota(state.nama, id)
    await navigateTo(urlAnggota(state.nama))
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
