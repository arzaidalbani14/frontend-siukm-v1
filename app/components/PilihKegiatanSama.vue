<template>
  <UCard>
    <template #header>
      <h2 class="text-base font-semibold text-highlighted">
        Ada beberapa kegiatan dengan nama ini
      </h2>
      <p class="text-sm text-muted">
        Pilih kegiatan yang dimaksud berdasarkan jadwal pelaksanaan atau lokasi.
      </p>
    </template>
    <ul class="space-y-2">
      <li v-for="item in kandidat" :key="item.id_kegiatan">
        <UButton
          block
          color="neutral"
          variant="outline"
          class="justify-between"
          @click="emit('pilih', item)"
        >
          <span class="text-left">
            <span class="block font-medium text-highlighted">{{ item.nama_kegiatan }}</span>
            <span class="block text-xs text-muted">
              {{ tanggalWaktu(item.tanggal_mulai) }} &middot; {{ item.lokasi || 'Lokasi belum ditentukan' }}
            </span>
          </span>
          <StatusBadge :status="item.status_kegiatan" class="shrink-0" />
        </UButton>
      </li>
    </ul>
  </UCard>
</template>

<script setup lang="ts">
import type { KegiatanItem } from '#shared/types/entitas'

// Dipakai bila terdapat kegiatan berulang dengan nama sama. Id hanya dipakai di memori.
defineProps<{ kandidat: KegiatanItem[] }>()
const emit = defineEmits<{ pilih: [item: KegiatanItem] }>()

const { tanggalWaktu } = useFormat()
</script>
