<template>
  <UCard class="h-full">
    <div v-if="memuat" class="space-y-2.5" aria-busy="true">
      <USkeleton class="h-4 w-28" />
      <USkeleton class="h-8 w-20" />
      <USkeleton class="h-3 w-36" />
    </div>
    <div v-else class="flex items-start justify-between gap-3">
      <div class="min-w-0 space-y-1">
        <p class="text-xs font-medium uppercase tracking-wide text-muted">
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

const kelasWarna = computed(() => {
  switch (props.warna) {
    case 'success': return 'bg-success/10 text-success'
    case 'warning': return 'bg-warning/10 text-warning'
    case 'error': return 'bg-error/10 text-error'
    case 'info': return 'bg-info/10 text-info'
    case 'neutral': return 'bg-elevated text-muted'
    default: return 'bg-primary/10 text-primary'
  }
})
</script>
