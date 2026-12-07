<template>
  <UCard>
    <template #header>
      <h2 class="text-base font-semibold text-highlighted">
        Ada beberapa pengumuman dengan judul ini
      </h2>
      <p class="text-sm text-muted">
        Pilih pengumuman yang dimaksud berdasarkan waktu terbit atau statusnya.
      </p>
    </template>
    <ul class="space-y-2">
      <li v-for="item in kandidat" :key="item.id_pengumuman">
        <UButton
          block
          color="neutral"
          variant="outline"
          class="justify-between"
          @click="emit('pilih', item)"
        >
          <span class="text-left">
            <span class="block font-medium text-highlighted">{{ item.judul }}</span>
            <span class="block text-xs text-muted">
              {{ item.tanggal_terbit ? `Diterbitkan ${tanggalWaktu(item.tanggal_terbit)}` : 'Masih draf' }}
            </span>
          </span>
          <StatusBadge v-if="item.status" :status="item.status" class="shrink-0" />
        </UButton>
      </li>
    </ul>
  </UCard>
</template>

<script setup lang="ts">
import type { PengumumanItem } from '#shared/types/entitas'

// Dipakai bila terdapat lebih dari satu pengumuman berjudul sama. Id hanya dipakai di memori.
defineProps<{ kandidat: PengumumanItem[] }>()
const emit = defineEmits<{ pilih: [item: PengumumanItem] }>()

const { tanggalWaktu } = useFormat()
</script>
