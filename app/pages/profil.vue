<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Profil Saya"
      deskripsi="Informasi keanggotaan dan pembaruan biodata pribadi Anda"
    />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Gagal memuat profil"
      :description="error.message"
      :actions="[{ label: 'Coba lagi', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <UCard v-else-if="pending && !profil">
      <div class="space-y-4" aria-busy="true">
        <div class="flex items-center gap-4">
          <USkeleton class="size-16 rounded-full" />
          <div class="space-y-2">
            <USkeleton class="h-6 w-48" />
            <USkeleton class="h-4 w-32" />
          </div>
        </div>
        <USkeleton class="h-40 w-full" />
      </div>
    </UCard>

    <template v-else-if="profil">
      <KeanggotaanNonaktif
        v-if="profil.status_keanggotaan === 'NONAKTIF'"
        ringkas
        pesan="Keanggotaan Anda sedang tidak aktif. Anda tetap dapat melihat data profil, namun perubahan biodata hanya dapat dilakukan saat keanggotaan aktif."
      />

      <UCard>
        <div class="space-y-6">
          <!-- Ringkasan Identitas & Status Keanggotaan -->
          <div class="flex flex-col gap-4 border-b border-default pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex items-center gap-4">
              <UAvatar :text="inisial(profil.nama)" size="xl" />
              <div>
                <h2 class="text-xl font-bold text-highlighted">
                  {{ profil.nama }}
                </h2>
                <p class="text-sm text-muted">
                  {{ profil.nomor_anggota || 'Belum memiliki nomor anggota' }}
                </p>
              </div>
            </div>

            <div class="space-y-1">
              <span class="block text-xs text-muted sm:text-right">Status Keanggotaan</span>
              <StatusBadge :status="profil.status_keanggotaan" />
            </div>
          </div>

          <!-- Data Akun (Baca-Saja, Dikelola Pengurus) -->
          <dl class="grid grid-cols-1 gap-x-6 gap-y-4 border-b border-default pb-5 text-sm sm:grid-cols-3">
            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-muted">
                Email Akun
              </dt>
              <dd class="mt-1 font-medium text-default">
                {{ profil.email }}
              </dd>
            </div>

            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-muted">
                Tanggal Bergabung
              </dt>
              <dd class="mt-1 font-medium text-default">
                {{ tanggal(profil.tanggal_bergabung) }}
              </dd>
            </div>

            <div>
              <dt class="text-xs font-medium uppercase tracking-wide text-muted">
                Terdaftar Sejak
              </dt>
              <dd class="mt-1 font-medium text-default">
                {{ tanggalWaktu(profil.tanggal_daftar) }}
              </dd>
            </div>
          </dl>

          <!-- Formulir Ubah Biodata Pribadi -->
          <div>
            <div class="mb-4">
              <h3 class="text-base font-semibold text-highlighted">
                Biodata yang Dapat Diubah
              </h3>
              <p class="text-xs text-muted">
                Email, nomor anggota, dan status keanggotaan dikelola oleh pengurus UKM.
              </p>
            </div>

            <UAlert
              v-if="galatUmum"
              class="mb-4"
              color="error"
              variant="subtle"
              icon="i-lucide-circle-alert"
              :description="galatUmum"
            />

            <UForm :schema="skema" :state="state" class="space-y-4" @submit="simpanProfil">
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField name="nama" label="Nama lengkap" required :error="galatServer.nama">
                  <UInput
                    v-model="state.nama"
                    :disabled="!keanggotaanAktif"
                    autocomplete="name"
                    placeholder="Nama lengkap sesuai identitas"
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
                    autocomplete="tel"
                    :disabled="!keanggotaanAktif"
                    placeholder="0812 3456 7890"
                    class="w-full"
                  />
                </FormField>
              </div>

              <FormField
                name="alamat"
                label="Alamat domisili"
                help="Opsional."
                :error="galatServer.alamat"
              >
                <UTextarea
                  v-model="state.alamat"
                  :rows="3"
                  :disabled="!keanggotaanAktif"
                  placeholder="Alamat tempat tinggal saat ini"
                  class="w-full"
                />
              </FormField>

              <div v-if="keanggotaanAktif" class="flex items-center justify-end gap-2 border-t border-default pt-4">
                <UButton
                  type="button"
                  color="neutral"
                  variant="outline"
                  label="Kembalikan"
                  :disabled="!adaPerubahan || menyimpan"
                  @click="isiDariProfil"
                />
                <UButton
                  type="submit"
                  icon="i-lucide-save"
                  label="Simpan Profil"
                  :disabled="!adaPerubahan"
                  :loading="menyimpan"
                />
              </div>
            </UForm>
          </div>
        </div>
      </UCard>
    </template>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { profilApi } from '~/api/profil'
import KeanggotaanNonaktif from '~/components/KeanggotaanNonaktif.vue'
import { apakahKeanggotaanNonaktif } from '~/utils/galat'

// KF-03.3: Lihat dan ubah profil pribadi Anggota. Tidak mengirim id_anggota dari klien.
definePageMeta({ permissions: ['ANGGOTA_PROFIL'] })
useHead({ title: 'Profil Saya' })

const auth = useAuthStore()
const { tanggal, tanggalWaktu } = useFormat()
const toast = useToast()

const { data: hasil, pending, error, refresh } = await useApi(
  'profil-saya',
  () => profilApi.ambil()
)

const profil = computed(() => hasil.value?.data ?? null)
const keanggotaanAktif = computed(() => profil.value?.status_keanggotaan === 'AKTIF')

const skema = z.object({
  nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(150, 'Nama maksimal 150 karakter'),
  no_kontak: z.string().trim().refine(
    v => v === '' || (/^[0-9 +-]+$/.test(v) && v.length >= 8 && v.length <= 20),
    'Nomor kontak 8-20 karakter, hanya angka, spasi, + atau -'
  ),
  alamat: z.string().trim().max(500, 'Alamat maksimal 500 karakter')
})
type Isian = z.output<typeof skema>

const state = reactive<Isian>({
  nama: '',
  no_kontak: '',
  alamat: ''
})

function isiDariProfil() {
  if (!profil.value) return
  state.nama = profil.value.nama
  state.no_kontak = profil.value.no_kontak ?? ''
  state.alamat = profil.value.alamat ?? ''
}

watch(profil, () => {
  isiDariProfil()
}, { immediate: true })

const adaPerubahan = computed(() => {
  if (!profil.value) return false
  return (
    state.nama.trim() !== profil.value.nama
    || state.no_kontak.trim() !== (profil.value.no_kontak ?? '')
    || state.alamat.trim() !== (profil.value.alamat ?? '')
  )
})

const menyimpan = ref(false)
const galatUmum = ref('')
const galatServer = ref<Record<string, string>>({})

async function simpanProfil(_e: FormSubmitEvent<Isian>) {
  if (!keanggotaanAktif.value) return

  menyimpan.value = true
  galatUmum.value = ''
  galatServer.value = {}
  try {
    const res = await profilApi.ubah({
      nama: state.nama.trim(),
      no_kontak: state.no_kontak.trim() || null,
      alamat: state.alamat.trim() || null
    })
    auth.perbaruiNama(res.data.nama)
    toast.add({ title: 'Profil berhasil diperbarui.', color: 'success' })
    await refresh()
  } catch (e) {
    if (apakahKeanggotaanNonaktif(e)) {
      galatUmum.value = e.message
      await refresh()
      return
    }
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
