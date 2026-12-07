<template>
  <div class="space-y-6">
    <header>
      <h1 class="text-2xl font-bold text-highlighted">
        {{ judul }}
      </h1>
      <p v-if="deskripsi" class="mt-1 text-sm text-muted">
        {{ deskripsi }}
      </p>
    </header>
    <!-- Kerangka: isi halaman dibangun pada sprint terkait. -->
    <slot>
      <div class="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-default bg-default p-8 text-center shadow-2xs">
        <span class="flex size-12 items-center justify-center rounded-xl bg-emas-200/75 text-samudra-600 ring-1 ring-emas-400/70">
          <UIcon name="i-lucide-construction" class="size-6" />
        </span>
        <p class="text-sm text-muted">
          Halaman ini belum diisi.
        </p>
      </div>
    </slot>
  </div>
</template>

<script setup lang="ts">
defineProps<{ judul: string, deskripsi?: string }>()
</script>
