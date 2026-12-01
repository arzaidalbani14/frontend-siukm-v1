<template>
  <UCard>
    <template #header>
      <h2 class="text-base font-semibold text-highlighted">
        Ada beberapa anggota dengan nama ini
      </h2>
      <p class="text-sm text-muted">
        Pilih anggota yang dimaksud berdasarkan nomor anggota atau email.
      </p>
    </template>
    <ul class="space-y-2">
      <li v-for="item in kandidat" :key="item.id_anggota">
        <UButton
          block
          color="neutral"
          variant="outline"
          class="justify-start"
          @click="emit('pilih', item)"
        >
          <span class="text-left">
            <span class="block font-medium text-highlighted">{{ item.nama }}</span>
            <span class="block text-xs text-muted">
              {{ item.nomor_anggota || 'Belum ada nomor anggota' }} &middot; {{ item.email }}
            </span>
          </span>
        </UButton>
      </li>
    </ul>
  </UCard>
</template>

<script setup lang="ts">
import type { AnggotaItem } from '#shared/types/entitas'

// Hanya dipakai bila nama kembar. Id tidak ditampilkan; hanya dipakai sebagai key dan dikirim ke induk.
defineProps<{ kandidat: AnggotaItem[] }>()
const emit = defineEmits<{ pilih: [item: AnggotaItem] }>()
</script>
