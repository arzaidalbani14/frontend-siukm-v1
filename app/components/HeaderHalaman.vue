<template>
  <header class="space-y-2">
    <UBreadcrumb v-if="breadcrumb && breadcrumb.length > 0" :items="breadcrumb" />
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          class="mt-1 h-7 w-1.5 shrink-0 rounded-full bg-linear-to-b from-samudra-500 via-langit-400 to-emas-400"
        />
        <div class="min-w-0">
          <h1 class="text-2xl font-bold tracking-tight text-highlighted">
            {{ judul }}
          </h1>
          <p v-if="deskripsi" class="mt-0.5 text-sm text-muted">
            {{ deskripsi }}
          </p>
        </div>
      </div>
      <div v-if="$slots.aksi" class="flex flex-wrap items-center gap-2 shrink-0">
        <slot name="aksi" />
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import type { BreadcrumbItem } from '@nuxt/ui'

defineProps<{
  judul: string
  deskripsi?: string
  breadcrumb?: BreadcrumbItem[]
}>()
</script>
