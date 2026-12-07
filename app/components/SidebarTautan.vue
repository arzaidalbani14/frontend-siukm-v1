<template>
  <NuxtLink
    :to="item.to"
    class="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-default hover:bg-elevated"
    active-class="bg-primary/10 text-primary"
    :exact-active-class="item.to === '/' ? 'bg-primary/10 text-primary' : undefined"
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
