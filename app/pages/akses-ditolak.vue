<template>
  <div class="mx-auto max-w-md py-12">
    <UCard class="border-t-4 border-t-emas-400 text-center">
      <div class="space-y-4 py-4">
        <span class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emas-200/80 text-samudra-600 ring-1 ring-emas-400/75">
          <UIcon name="i-lucide-shield-alert" class="size-7" />
        </span>
        <h1 class="text-2xl font-bold text-highlighted">
          Akses ditolak
        </h1>
        <p class="text-sm text-muted">
          Anda tidak memiliki hak akses ke halaman tersebut. Hubungi Admin bila Anda merasa ini keliru.
        </p>
        <div class="pt-1">
          <UButton to="/dashboard" label="Kembali ke beranda" icon="i-lucide-house" />
        </div>
      </div>
    </UCard>
  </div>
</template>

<script setup lang="ts">
// KF-15.2: halaman 403. Hanya butuh login (tanpa `permissions`).
useHead({ title: 'Akses ditolak' })
</script>
