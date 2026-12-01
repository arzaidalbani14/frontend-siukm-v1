<template>
  <header class="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-default bg-default px-4 sm:px-6">
    <UButton
      class="lg:hidden"
      icon="i-lucide-menu"
      color="neutral"
      variant="ghost"
      aria-label="Buka menu"
      @click="emit('bukaMenu')"
    />

    <!-- TODO: panel notifikasi menunggu tabel notifikasi back-end (hanya toast untuk sekarang) -->
    <p class="truncate text-sm font-medium text-muted">
      {{ judul }}
    </p>

    <UDropdownMenu :items="itemPengguna" :content="{ align: 'end' }" class="ml-auto">
      <button
        type="button"
        class="flex items-center gap-2 rounded-md p-1 hover:bg-elevated"
        aria-label="Menu pengguna"
      >
        <UAvatar :text="inisial(namaPengguna)" size="sm" />
        <span class="hidden text-left leading-tight sm:block">
          <span class="block text-sm font-medium text-highlighted">{{ namaPengguna }}</span>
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
