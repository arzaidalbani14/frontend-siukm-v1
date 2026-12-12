<template>
  <UApp :locale="id">
    <div class="min-h-dvh flex items-center justify-center p-6 bg-latar">
      <UCard class="w-full max-w-md border-t-4 border-t-samudra-500 text-center">
        <div class="space-y-4 py-4">
          <span class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emas-200/80 text-samudra-600 ring-1 ring-emas-400/75">
            <UIcon :name="ikon" class="size-7" />
          </span>
          <p class="inline-block rounded-full bg-langit-100 px-3 py-0.5 text-xs font-bold text-samudra-600 ring-1 ring-langit-400/50">
            Kode {{ error.statusCode }}
          </p>
          <h1 class="text-2xl font-bold text-highlighted">
            {{ judul }}
          </h1>
          <p class="text-sm text-muted">
            {{ pesan }}
          </p>
          <div class="pt-1">
            <UButton label="Kembali ke beranda" icon="i-lucide-house" @click="clearError({ redirect: '/dashboard' })" />
          </div>
        </div>
      </UCard>
    </div>
  </UApp>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app'
import { id } from '@nuxt/ui/locale'

const props = defineProps<{ error: NuxtError }>()

const kode = computed(() => props.error.statusCode)
const judul = computed(() => {
  if (kode.value === 404) return 'Halaman tidak ditemukan'
  if (kode.value === 403) return 'Akses ditolak'
  return 'Terjadi kesalahan'
})
const pesan = computed(() => {
  if (kode.value === 404) return 'Alamat yang Anda buka tidak tersedia atau sudah dipindahkan.'
  if (kode.value === 403) return 'Anda tidak memiliki hak akses ke halaman ini.'
  // Jangan tampilkan detail teknis ke pengguna.
  return 'Terjadi kesalahan tak terduga. Silakan coba lagi nanti.'
})
const ikon = computed(() => (kode.value === 404 ? 'i-lucide-search-x' : 'i-lucide-triangle-alert'))
</script>
