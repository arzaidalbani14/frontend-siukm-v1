<template>
  <div class="min-h-dvh bg-elevated">
    <!-- Sidebar desktop -->
    <aside class="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-default bg-default lg:flex">
      <NuxtLink to="/" class="flex h-14 shrink-0 items-center gap-3 border-b border-default px-4">
        <span class="flex size-8 items-center justify-center rounded-md bg-primary/10 text-sm font-bold text-primary">
          {{ config.public.appName.charAt(0) }}
        </span>
        <span class="truncate font-semibold text-highlighted">{{ config.public.appName }}</span>
      </NuxtLink>
      <div class="flex-1 overflow-y-auto p-3">
        <SidebarMenu :grup="menu" />
      </div>
    </aside>

    <div class="flex min-h-dvh flex-col lg:pl-64">
      <!-- Topbar -->
      <header class="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-default bg-default px-4 sm:px-6">
        <UButton
          class="lg:hidden"
          icon="i-lucide-menu"
          color="neutral"
          variant="ghost"
          aria-label="Buka menu"
          @click="menuTerbuka = true"
        />
        <!-- TODO: panel notifikasi menunggu tabel notifikasi back-end (hanya toast untuk sekarang) -->
        <p class="truncate text-sm text-muted">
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

      <main class="min-w-0 flex-1 p-4 sm:p-6">
        <slot />
      </main>
    </div>

    <!-- Sidebar mobile -->
    <USlideover v-model:open="menuTerbuka" side="left" :title="config.public.appName" description="Navigasi aplikasi">
      <template #body>
        <SidebarMenu :grup="menu" @pilih="menuTerbuka = false" />
      </template>
    </USlideover>

    <UModal :open="peringatan" :dismissible="false" :close="false" title="Sesi hampir berakhir">
      <template #body>
        <p class="text-sm text-default">
          Anda tidak aktif cukup lama. Demi keamanan, Anda akan keluar otomatis dalam
          <strong>{{ sisaMenit }}</strong>.
        </p>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="outline" label="Keluar sekarang" @click="keluar" />
          <UButton label="Tetap masuk" @click="tetapMasuk" />
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
const config = useRuntimeConfig()
const auth = useAuthStore()
const route = useRoute()
const { punya } = usePermission()
const { peringatan, sisaDetik, tetapMasuk } = useIdleLogout()

const menuTerbuka = ref(false)
const menu = computed(() => menuUntuk(auth.hakAkses))
const judul = computed(() => judulHalaman(route.path))
const namaPengguna = computed(() => auth.pengguna?.nama ?? auth.pengguna?.email ?? '')

const itemPengguna = computed(() => [
  ...(punya('ANGGOTA_PROFIL')
    ? [[{ label: 'Profil Saya', icon: 'i-lucide-user', to: '/profil' }]]
    : []),
  [{ label: 'Keluar', icon: 'i-lucide-log-out', onSelect: () => keluar() }]
])

const sisaMenit = computed(() => {
  const m = Math.floor(sisaDetik.value / 60)
  const d = sisaDetik.value % 60
  return `${m} menit ${String(d).padStart(2, '0')} detik`
})

watch(() => route.fullPath, () => {
  menuTerbuka.value = false
})

async function keluar() {
  await auth.logout()
}
</script>
