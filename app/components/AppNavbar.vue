<template>
  <header class="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-gray-200/90 bg-white/95 px-4 shadow-2xs backdrop-blur-sm sm:px-6">
    <!-- Garis aksen tiga warna di tepi atas navbar -->
    <span aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-samudra-500 via-langit-400 to-emas-400" />

    <UButton
      class="lg:hidden"
      icon="i-lucide-menu"
      color="neutral"
      variant="ghost"
      aria-label="Buka menu"
      @click="emit('bukaMenu')"
    />

    <!-- TODO: panel notifikasi menunggu tabel notifikasi back-end (hanya toast untuk sekarang) -->
    <div class="flex min-w-0 items-center gap-2">
      <span aria-hidden="true" class="hidden size-2 shrink-0 rounded-full bg-langit-400 ring-2 ring-samudra-100 sm:inline-block" />
      <p class="truncate text-sm font-semibold text-samudra-700">
        {{ judul }}
      </p>
    </div>

    <UDropdownMenu :items="itemPengguna" :content="{ align: 'end' }" class="ml-auto">
      <button
        type="button"
        class="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-latar-lembut"
        aria-label="Menu pengguna"
      >
        <UAvatar
          :text="inisial(namaPengguna)"
          size="sm"
          :ui="{
            root: 'bg-emas-200 ring-1 ring-emas-400/80',
            fallback: 'font-bold text-samudra-600'
          }"
        />
        <span class="hidden text-left leading-tight sm:block">
          <span class="block text-sm font-semibold text-highlighted">{{ namaPengguna }}</span>
          <span v-if="auth.pengguna?.peran" class="block text-xs text-muted">{{ auth.pengguna.peran }}</span>
        </span>
        <UIcon name="i-lucide-chevron-down" class="hidden size-4 text-muted sm:block" />
      </button>
    </UDropdownMenu>
  </header>
</template>

<script setup lang="ts">
// Komponen tunggal Header Bar / Navbar atas untuk seluruh halaman terautentikasi.
const emit = defineEmits<{ bukaMenu: [] }>()

const auth = useAuthStore()
const route = useRoute()
const { punya } = usePermission()

const judul = computed(() => judulHalaman(route.path))
const namaPengguna = computed(() => auth.pengguna?.nama ?? auth.pengguna?.email ?? '')

const itemPengguna = computed(() => [
  ...(punya('ANGGOTA_PROFIL')
    ? [[{ label: 'Profil Saya', icon: 'i-lucide-user', to: '/profil' }]]
    : []),
  [{ label: 'Keluar', icon: 'i-lucide-log-out', onSelect: () => auth.logout() }]
])
</script>
