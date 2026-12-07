<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Daftar Anggota"
      deskripsi="Kelola data induk keanggotaan dan status akun anggota komunitas"
    >
      <template #aksi>
        <PermissionGate :permissions="['ANGGOTA_KELOLA']">
          <UButton to="/anggota/tambah" icon="i-lucide-user-plus" label="Tambah Anggota" />
        </PermissionGate>
      </template>
    </HeaderHalaman>

    <UAlert
      v-if="galatAksi"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :description="galatAksi"
    />

    <UCard>
      <DataTable
        :kolom="kolom"
        :baris="daftarBaris"
        :memuat="pending"
        :galat="error?.message ?? null"
        :meta="hasil?.meta ?? null"
        pencarian
        :q="qInput"
        placeholder-cari="Cari nama, email, atau nomor anggota..."
        pesan-kosong="Tidak ada data anggota yang sesuai dengan pencarian."
        kunci="id_anggota"
        @update:q="qInput = $event"
        @update:page="page = $event"
        @ulang="refresh"
      >
        <template #filter>
          <USelect
            v-model="filterStatus"
            :items="opsiStatus"
            value-key="value"
            label-key="label"
            class="w-full sm:w-48"
            aria-label="Filter status keanggotaan"
          />
        </template>

        <template #sel-nama="{ baris }">
          <div>
            <NuxtLink
              v-if="punya('ANGGOTA_KELOLA')"
              :to="urlAnggota(baris.nama as string)"
              class="font-medium text-primary hover:underline"
              @click="ingatAnggota(baris.nama as string, baris.id_anggota as string)"
            >
              {{ baris.nama }}
            </NuxtLink>
            <span v-else class="font-medium text-highlighted">{{ baris.nama }}</span>
            <p class="text-xs text-muted">
              {{ baris.nomor_anggota || 'Belum ada nomor anggota' }}
            </p>
          </div>
        </template>

        <template #sel-kontak="{ baris }">
          <div>
            <p class="text-default">
              {{ baris.email }}
            </p>
            <p class="text-xs text-muted">
              {{ baris.no_kontak || '-' }}
            </p>
          </div>
        </template>

        <template #sel-tanggal_bergabung="{ baris }">
          {{ tanggal(baris.tanggal_bergabung as string | null) }}
        </template>

        <template #sel-status_keanggotaan="{ baris }">
          <StatusBadge :status="baris.status_keanggotaan as string" />
        </template>

        <template #sel-status_akun="{ baris }">
          <StatusBadge :status="baris.status_akun as string" />
        </template>

        <template v-if="punya('ANGGOTA_KELOLA')" #aksi="{ baris }">
          <div class="flex items-center justify-end gap-1">
            <UButton
              :to="urlAnggota(baris.nama as string)"
              color="neutral"
              variant="ghost"
              size="xs"
              icon="i-lucide-eye"
              aria-label="Lihat profil anggota"
              label="Profil"
              @click="ingatAnggota(baris.nama as string, baris.id_anggota as string)"
            />
            <UButton
              :to="urlAnggota(baris.nama as string, 'ubah')"
              color="neutral"
              variant="ghost"
              size="xs"
              icon="i-lucide-pencil"
              aria-label="Ubah anggota"
              @click="ingatAnggota(baris.nama as string, baris.id_anggota as string)"
            />
            <UButton
              color="error"
              variant="ghost"
              size="xs"
              icon="i-lucide-trash-2"
              :loading="menghapusId === baris.id_anggota"
              aria-label="Hapus anggota"
              @click="konfirmasiHapus(baris as unknown as AnggotaItem)"
            />
          </div>
        </template>
      </DataTable>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import { anggotaApi } from '~/api/anggota'
import type { KolomTabel } from '~/components/DataTable.vue'
import type { AnggotaItem, StatusKeanggotaan } from '#shared/types/entitas'

// KF-03.1, KF-03.2: Daftar, pencarian, filter status, dan hapus anggota.
definePageMeta({ permissions: ['ANGGOTA_KELOLA', 'ANGGOTA_LIHAT'] })
useHead({ title: 'Daftar Anggota' })

const { tanggal } = useFormat()
const { punya } = usePermission()
const { konfirmasi } = useConfirm()
const toast = useToast()
const ingatAnggota = useIngatAnggota()

const qInput = ref('')
const qDebounced = refDebounced(qInput, 350)
const filterStatus = ref<'SEMUA' | StatusKeanggotaan>('SEMUA')
const page = ref(1)
const limit = 20

const opsiStatus = [
  { label: 'Semua Status', value: 'SEMUA' },
  { label: 'Keanggotaan Aktif', value: 'AKTIF' },
  { label: 'Keanggotaan Nonaktif', value: 'NONAKTIF' }
]

watch([qDebounced, filterStatus], () => {
  page.value = 1
})

const kolom: KolomTabel[] = [
  { key: 'nama', label: 'Anggota' },
  { key: 'kontak', label: 'Kontak' },
  { key: 'tanggal_bergabung', label: 'Tgl Bergabung' },
  { key: 'status_keanggotaan', label: 'Keanggotaan' },
  { key: 'status_akun', label: 'Akun' }
]

const { data: hasil, pending, error, refresh } = await useApi(
  'anggota-daftar',
  () => anggotaApi.daftar({
    q: qDebounced.value.trim() || undefined,
    status: filterStatus.value === 'SEMUA' ? undefined : filterStatus.value,
    page: page.value,
    limit
  }),
  { watch: [qDebounced, filterStatus, page] }
)

const daftarBaris = computed(() => (hasil.value?.data ?? []) as unknown as Record<string, unknown>[])

const menghapusId = ref<string | null>(null)
const galatAksi = ref('')

async function konfirmasiHapus(anggota: AnggotaItem) {
  const setuju = await konfirmasi({
    judul: 'Hapus Anggota?',
    pesan: `Data anggota "${anggota.nama}" beserta akun loginnya akan dihapus permanen. Lanjutkan?`,
    labelYa: 'Ya, Hapus',
    jenis: 'bahaya'
  })
  if (!setuju) return

  menghapusId.value = anggota.id_anggota
  galatAksi.value = ''
  try {
    const res = await anggotaApi.hapus(anggota.id_anggota)
    toast.add({ title: res.data.pesan || 'Anggota berhasil dihapus.', color: 'success' })
    await refresh()
  } catch (e) {
    galatAksi.value = isApiError(e) ? e.message : 'Gagal menghapus anggota.'
  } finally {
    menghapusId.value = null
  }
}
</script>
