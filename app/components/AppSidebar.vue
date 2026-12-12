<template>
  <div>
    <!-- Sidebar desktop -->
    <aside class="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-samudra-700/60 bg-linear-to-b from-samudra-500 to-samudra-600 text-white shadow-sm lg:flex">
      <NuxtLink to="/dashboard" class="flex h-14 shrink-0 items-center gap-3 border-b border-white/15 px-4">
        <span class="flex size-8 items-center justify-center rounded-lg bg-emas-400 text-sm font-extrabold text-samudra-950 shadow-2xs ring-2 ring-emas-200/75">
          {{ config.public.appName.charAt(0) }}
        </span>
        <span class="truncate font-bold tracking-wide text-white">{{ config.public.appName }}</span>
      </NuxtLink>
      <div class="flex-1 overflow-y-auto p-3">
        <SidebarMenu :grup="menu" />
      </div>
    </aside>

    <!-- Sidebar mobile (drawer) -->
    <USlideover
      v-model:open="terbuka"
      side="left"
      :title="config.public.appName"
      description="Navigasi aplikasi"
      :close="{ color: 'neutral', variant: 'ghost', class: 'text-white/80 hover:bg-white/10 hover:text-white' }"
      :ui="{
        content: 'bg-linear-to-b from-samudra-500 to-samudra-600 divide-white/15 ring-samudra-700 text-white',
        title: 'text-white font-bold',
        description: 'text-langit-200'
      }"
    >
      <template #body>
        <SidebarMenu :grup="menu" @pilih="terbuka = false" />
      </template>
    </USlideover>
  </div>
</template>

<script setup lang="ts">
// Komponen tunggal Sidebar (desktop & mobile) yang otomatis menyesuaikan hak akses pengguna.
const terbuka = defineModel<boolean>('terbuka', { default: false })

const config = useRuntimeConfig()
const auth = useAuthStore()
const route = useRoute()

const menu = computed(() => menuUntuk(auth.hakAkses))

watch(() => route.fullPath, () => {
  terbuka.value = false
})
</script>
