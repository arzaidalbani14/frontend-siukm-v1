<template>
  <UCard class="h-full border-t-3" :class="kelasAksenKartu">
    <div v-if="memuat" class="space-y-2.5" aria-busy="true">
      <USkeleton class="h-4 w-28" />
      <USkeleton class="h-8 w-20" />
      <USkeleton class="h-3 w-36" />
    </div>
    <div v-else class="flex items-start justify-between gap-3">
      <div class="min-w-0 space-y-1">
        <p class="text-xs font-semibold uppercase tracking-wide text-muted">
          {{ label }}
        </p>
        <p class="text-2xl font-bold tracking-tight text-highlighted">
          {{ nilai }}
        </p>
        <p v-if="deskripsi" class="text-xs text-muted">
          {{ deskripsi }}
        </p>
      </div>
      <span
        v-if="ikon"
        class="flex size-10 shrink-0 items-center justify-center rounded-xl"
        :class="kelasWarna"
      >
        <UIcon :name="ikon" class="size-5" />
      </span>
    </div>
  </UCard>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  label: string
  nilai: string | number
  deskripsi?: string
  ikon?: string
  warna?: 'primary' | 'success' | 'warning' | 'error' | 'info' | 'neutral'
  memuat?: boolean
}>(), {
  deskripsi: undefined,
  ikon: undefined,
  warna: 'primary',
  memuat: false
})

const kelasAksenKartu = computed(() => {
  switch (props.warna) {
    case 'success': return 'border-t-success'
    case 'warning': return 'border-t-emas-400'
    case 'error': return 'border-t-error'
    case 'info': return 'border-t-langit-400'
    case 'neutral': return 'border-t-gray-300'
    default: return 'border-t-samudra-500'
  }
})

const kelasWarna = computed(() => {
  switch (props.warna) {
    case 'success': return 'bg-success/10 text-success ring-1 ring-success/20'
    case 'warning': return 'bg-emas-200/80 text-emas-700 ring-1 ring-emas-400/75'
    case 'error': return 'bg-error/10 text-error ring-1 ring-error/20'
    case 'info': return 'bg-langit-100 text-samudra-500 ring-1 ring-langit-400/55'
    case 'neutral': return 'bg-elevated text-muted ring-1 ring-default'
    default: return 'bg-samudra-50 text-samudra-500 ring-1 ring-samudra-200'
  }
})
</script>
