<template>
  <div class="min-h-dvh bg-slate-50">
    <AppSidebar v-model:terbuka="menuTerbuka" />

    <div class="flex min-h-dvh flex-col lg:pl-64">
      <AppNavbar @buka-menu="menuTerbuka = true" />

      <main class="min-w-0 flex-1 p-4 sm:p-6">
        <slot />
      </main>
    </div>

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
const auth = useAuthStore()
const { peringatan, sisaDetik, tetapMasuk } = useIdleLogout()

const menuTerbuka = ref(false)

const sisaMenit = computed(() => {
  const m = Math.floor(sisaDetik.value / 60)
  const d = sisaDetik.value % 60
  return `${m} menit ${String(d).padStart(2, '0')} detik`
})

async function keluar() {
  await auth.logout()
}
</script>
