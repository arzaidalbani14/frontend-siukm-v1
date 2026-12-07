<template>
  <nav aria-label="Menu utama" class="flex flex-col gap-1">
    <template v-for="(g, i) in grup" :key="g.judul ?? `solo-${i}`">
      <template v-if="g.judul">
        <button
          type="button"
          class="mt-3 flex w-full items-center justify-between px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emas-200/90 hover:text-white transition-colors"
          :aria-expanded="!tertutup.has(g.judul)"
          @click="alih(g.judul)"
        >
          {{ g.judul }}
          <UIcon
            name="i-lucide-chevron-down"
            class="size-4 transition-transform"
            :class="{ '-rotate-90': tertutup.has(g.judul) }"
          />
        </button>
        <div v-show="!tertutup.has(g.judul)" class="flex flex-col gap-1">
          <SidebarTautan v-for="m in g.item" :key="m.to" :item="m" class="pl-6" @pilih="emit('pilih')" />
        </div>
      </template>
      <template v-else>
        <SidebarTautan v-for="m in g.item" :key="m.to" :item="m" @pilih="emit('pilih')" />
      </template>
    </template>
    <p v-if="grup.length === 0" class="px-3 py-2 text-sm text-langit-100/80">
      Belum ada menu yang tersedia.
    </p>
  </nav>
</template>

<script setup lang="ts">
import type { GrupMenu } from '~/utils/navigasi'

defineProps<{ grup: GrupMenu[] }>()
const emit = defineEmits<{ pilih: [] }>()

// Hanya state tampilan (bukan data pribadi), jadi cukup di memori.
const tertutup = ref(new Set<string>())
function alih(judul: string) {
  const baru = new Set(tertutup.value)
  if (!baru.delete(judul)) baru.add(judul)
  tertutup.value = baru
}
</script>
