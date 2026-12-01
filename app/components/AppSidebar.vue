<template>
  <div>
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

    <!-- Sidebar mobile (drawer) -->
    <USlideover
      v-model:open="terbuka"
      side="left"
      :title="config.public.appName"
      description="Navigasi aplikasi"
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
