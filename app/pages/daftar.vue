<template>
  <UCard
    class="overflow-hidden border-t-4 border-t-blue-600 bg-white shadow-xl shadow-slate-900/5 ring-1 ring-slate-200 dark:border-t-blue-500 dark:bg-slate-900 dark:ring-slate-800"
    :ui="{
      header: 'border-b border-slate-100 dark:border-slate-800',
      footer: 'bg-slate-50/60 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800'
    }"
  >
    <template #header>
      <div class="flex items-start gap-3.5">
        <span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
          <UIcon name="i-lucide-user-plus" class="size-5" />
        </span>
        <div>
          <h2 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Daftar Sebagai Anggota
          </h2>
          <p class="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Isi data berikut untuk membuat akun baru.
          </p>
        </div>
      </div>
    </template>

    <UAlert
      v-if="galatUmum"
      class="mb-4"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :description="galatUmum"
    />

    <UForm :schema="skema" :state="state" class="space-y-4" @submit="kirim">
      <FormField name="nama" label="Nama lengkap" required :error="galatServer.nama">
        <UInput
          v-model="state.nama"
          size="lg"
          icon="i-lucide-user"
          autocomplete="name"
          placeholder="Nama sesuai identitas"
          class="w-full"
        />
      </FormField>
      <FormField name="email" label="Email" required :error="galatServer.email">
        <UInput
          v-model="state.email"
          type="email"
          size="lg"
          icon="i-lucide-mail"
          autocomplete="email"
          inputmode="email"
          placeholder="nama@email.com"
          class="w-full"
        />
      </FormField>
      <FormField
        name="no_kontak"
        label="Nomor kontak"
        help="Opsional. Contoh: 0812 3456 7890"
        :error="galatServer.no_kontak"
      >
        <UInput
          v-model="state.no_kontak"
          type="tel"
          size="lg"
          icon="i-lucide-phone"
          autocomplete="tel"
          inputmode="tel"
          placeholder="08xx xxxx xxxx"
          class="w-full"
        />
      </FormField>
      <FormField
        name="kata_sandi"
        label="Kata sandi"
        required
        help="8-72 karakter."
        :error="galatServer.kata_sandi"
      >
        <UInput
          v-model="state.kata_sandi"
          :type="tampilSandi ? 'text' : 'password'"
          size="lg"
          icon="i-lucide-lock"
          autocomplete="new-password"
          placeholder="Buat kata sandi"
          class="w-full"
        >
          <template #trailing>
            <UButton
              type="button"
              color="neutral"
              variant="link"
              size="sm"
              :icon="tampilSandi ? 'i-lucide-eye-off' : 'i-lucide-eye'"
              :aria-label="tampilSandi ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
              @click="tampilSandi = !tampilSandi"
            />
          </template>
        </UInput>
      </FormField>
      <FormField name="konfirmasi" label="Ulangi kata sandi" required>
        <UInput
          v-model="state.konfirmasi"
          :type="tampilSandi ? 'text' : 'password'"
          size="lg"
          icon="i-lucide-shield-check"
          autocomplete="new-password"
          placeholder="Ketik ulang kata sandi"
          class="w-full"
        />
      </FormField>
      <div class="pt-1">
        <UButton
          type="submit"
          size="lg"
          block
          icon="i-lucide-user-check"
          label="Daftar Sekarang"
          :loading="memuat"
        />
      </div>
    </UForm>

    <template #footer>
      <p class="text-center text-sm text-muted">
        Sudah punya akun?
        <ULink to="/login" class="font-semibold text-primary hover:underline">
          Masuk di sini
        </ULink>
      </p>
    </template>
  </UCard>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { authApi } from '~/api/auth'

// KF-02.1, KF-02.2: registrasi mandiri; status awal langsung AKTIF (Sprint 0).
definePageMeta({ layout: 'auth' })
useHead({ title: 'Daftar' })

const skema = z
  .object({
    nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(150, 'Nama maksimal 150 karakter'),
    email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid').max(150, 'Email maksimal 150 karakter'),
    no_kontak: z.string().trim().refine(
      v => v === '' || (/^[0-9 +-]+$/.test(v) && v.length >= 8 && v.length <= 20),
      'Nomor kontak 8-20 karakter, hanya angka, spasi, + atau -'
    ),
    kata_sandi: z.string().min(8, 'Kata sandi minimal 8 karakter').max(72, 'Kata sandi maksimal 72 karakter'),
    konfirmasi: z.string().min(1, 'Ulangi kata sandi Anda')
  })
  .refine(d => d.kata_sandi === d.konfirmasi, {
    path: ['konfirmasi'],
    message: 'Kata sandi tidak sama'
  })
type Isian = z.output<typeof skema>

const toast = useToast()

const state = reactive({ nama: '', email: '', no_kontak: '', kata_sandi: '', konfirmasi: '' })
const memuat = ref(false)
const tampilSandi = ref(false)
const galatUmum = ref('')
const galatServer = ref<Record<string, string>>({})

async function kirim(_e: FormSubmitEvent<Isian>) {
  memuat.value = true
  galatUmum.value = ''
  galatServer.value = {}
  try {
    await authApi.register({
      nama: state.nama.trim(),
      email: state.email.trim(),
      kata_sandi: state.kata_sandi,
      ...(state.no_kontak.trim() ? { no_kontak: state.no_kontak.trim() } : {})
    })
    toast.add({
      title: 'Pendaftaran berhasil',
      description: 'Silakan masuk dengan akun Anda.',
      color: 'success'
    })
    await navigateTo('/login')
  } catch (e) {
    if (!isApiError(e)) {
      galatUmum.value = 'Terjadi kesalahan tak terduga. Silakan coba lagi.'
      return
    }
    galatServer.value = e.galat
    // 409 (email terdaftar), 422, 429, dll tanpa detail field: tampilkan pesan back-end.
    if (Object.keys(e.galat).length === 0 || e.status !== 400) galatUmum.value = e.message
  } finally {
    memuat.value = false
  }
}
</script>
