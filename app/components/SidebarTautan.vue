<template>
  <NuxtLink
    :to="item.to"
    class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-langit-100/90 transition-colors hover:bg-white/10 hover:text-white"
    active-class="border-l-3 border-emas-400 bg-white/15 font-semibold text-white shadow-2xs ring-1 ring-inset ring-langit-400/40"
    :exact-active-class="item.to === '/dashboard' ? 'border-l-3 border-emas-400 bg-white/15 font-semibold text-white shadow-2xs ring-1 ring-inset ring-langit-400/40' : undefined"
    @click="emit('pilih')"
  >
    <UIcon :name="item.ikon" class="size-4.5 shrink-0" />
    {{ item.label }}
  </NuxtLink>
</template>

<script setup lang="ts">
import type { ItemMenu } from '~/utils/navigasi'

defineProps<{ item: ItemMenu }>()
const emit = defineEmits<{ pilih: [] }>()
</script>
