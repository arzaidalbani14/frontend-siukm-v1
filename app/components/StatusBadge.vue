<template>
  <UBadge
    :color="tampilan.warna"
    variant="subtle"
    :label="tampilan.label"
    :class="kelasTambahan"
  />
</template>

<script setup lang="ts">
const props = defineProps<{ status: string | null | undefined }>()
const tampilan = computed(() => tampilanStatus(props.status))

const kelasTambahan = computed(() => {
  if (tampilan.value.warna === 'warning') {
    return 'bg-emas-200/75 text-emas-700 ring-emas-400/75'
  }
  if (tampilan.value.warna === 'info') {
    return 'bg-langit-100/90 text-samudra-600 ring-langit-400/60'
  }
  return undefined
})
</script>
