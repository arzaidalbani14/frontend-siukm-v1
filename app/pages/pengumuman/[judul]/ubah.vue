<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Ubah Draf Pengumuman"
      :deskripsi="pengumuman ? `Perbarui draf: ${pengumuman.judul}` : 'Memuat pengumuman...'"
      :breadcrumb="[
        { label: 'Pengumuman', to: '/pengumuman' },
        {
          label: pengumuman?.judul ?? (apakahUuid(judulPengumuman) ? 'Detail Pengumuman' : judulPengumuman),
          to: pengumuman ? urlPengumuman(pengumuman.judul) : undefined
        },
        { label: 'Ubah' }
      ]"
    />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Gagal memuat pengumuman"
      :description="error.message"
      :actions="[{ label: 'Coba lagi', color: 'error', variant: 'outline', onClick: () => refresh() }]"
    />

    <UCard v-else-if="pending && !pengumuman">
      <div class="space-y-4" aria-busy="true">
        <USkeleton class="h-10 w-full" />
        <USkeleton class="h-10 w-full" />
        <USkeleton class="h-40 w-full" />
      </div>
    </UCard>

    <PilihPengumumanSama v-else-if="kandidat.length > 0" :kandidat="kandidat" @pilih="pilih" />

    <UAlert
      v-else-if="tidakDitemukan"
      color="warning"
      variant="subtle"
      icon="i-lucide-file-x"
      title="Pengumuman tidak ditemukan"
      description="Tidak ada pengumuman dengan judul tersebut. Periksa kembali alamat halaman."
      :actions="[{ label: 'Kembali ke daftar', color: 'warning', variant: 'outline', to: '/pengumuman' }]"
    />

    <UCard v-else-if="pengumuman && pengumuman.status === 'TERBIT'">
      <UAlert
        color="warning"
        variant="subtle"
        icon="i-lucide-lock"
        title="Pengumuman sudah diterbitkan"
        description="Pengumuman yang sudah terbit tidak dapat diubah lagi."
        :actions="[{ label: 'Kembali ke Detail', color: 'neutral', variant: 'outline', to: urlPengumuman(pengumuman.judul) }]"
      />
    </UCard>

    <UCard v-else-if="pengumuman">
      <UAlert
        v-if="galatUmum"
        class="mb-5"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        :description="galatUmum"
      />

      <UForm :schema="skema" :state="state" class="space-y-4" @submit="kirimFormulir">
        <FormField name="judul" label="Judul pengumuman" required :error="galatServer.judul">
          <UInput v-model="state.judul" placeholder="Judul pengumuman" class="w-full" />
        </FormField>

        <FormField
          name="id_kegiatan"
          label="Kegiatan terkait"
          help="Pilih 'Tidak dikaitkan ke kegiatan' untuk melepas kaitan kegiatan."
          :error="galatServer.id_kegiatan"
        >
          <USelect
            v-model="state.id_kegiatan"
            :items="opsiKegiatan"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </FormField>

        <FormField name="isi" label="Isi pengumuman" required :error="galatServer.isi">
          <UTextarea
            v-model="state.isi"
            :rows="7"
            placeholder="Isi pengumuman..."
            class="w-full"
          />
        </FormField>

        <div class="flex flex-wrap items-center justify-end gap-2 border-t border-default pt-4">
          <UButton :to="urlPengumuman(pengumuman.judul)" color="neutral" variant="outline" label="Batal" />
          <UButton
            type="submit"
            color="neutral"
            variant="soft"
            icon="i-lucide-save"
            label="Simpan Draf"
            :loading="menyimpan && modeSimpan === 'draf'"
            :disabled="menyimpan"
            @click="modeSimpan = 'draf'"
          />
          <UButton
            type="submit"
            color="primary"
            icon="i-lucide-send"
            label="Simpan &amp; Terbitkan"
            :loading="menyimpan && modeSimpan === 'terbitkan'"
            :disabled="menyimpan"
            @click="modeSimpan = 'terbitkan'"
          />
        </div>
      </UForm>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { pengumumanApi } from '~/api/pengumuman'
import { kegiatanApi } from '~/api/kegiatan'
import { useIngatPengumuman, usePengumumanDariJudul } from '~/composables/usePengumumanDariJudul'
import { apakahUuid } from '~/utils/anggota'
import { urlPengumuman } from '~/utils/pengumuman'

// KF-05.1: Ubah draf pengumuman memakai parameter :judul tanpa UUID di URL.
definePageMeta({ permissions: ['PENGUMUMAN_KELOLA'] })
useHead({ title: 'Ubah Pengumuman' })

const TANPA_KEGIATAN = 'TANPA_KEGIATAN'

const route = useRoute()
const judulPengumuman = computed(() => String(route.params.judul))

const { tanggal } = useFormat()
const ingatPengumuman = useIngatPengumuman()
const { konfirmasi } = useConfirm()
const toast = useToast()

const [
  { pengumuman, kandidat, idPengumuman, tidakDitemukan, pending, error, refresh, pilih },
  { data: hasilKegiatan }
] = await Promise.all([
  Promise.resolve(usePengumumanDariJudul(judulPengumuman, 'ubah')),
  useApi(
    'pengumuman-ubah-opsi-kegiatan',
    () => kegiatanApi.daftar({ limit: 100, urut: 'terbaru' })
  )
])

const opsiKegiatan = computed(() => [
  { label: 'Tidak dikaitkan ke kegiatan', value: TANPA_KEGIATAN },
  ...(hasilKegiatan.value?.data ?? []).map(k => ({
    label: `${k.nama_kegiatan} (${tanggal(k.tanggal_mulai)})`,
    value: k.id_kegiatan
  }))
])

const skema = z.object({
  judul: z.string().trim().min(3, 'Judul minimal 3 karakter').max(200, 'Judul maksimal 200 karakter'),
  id_kegiatan: z.string(),
  isi: z.string().trim().min(1, 'Isi pengumuman wajib diisi')
})
type Isian = z.output<typeof skema>

const state = reactive<Isian>({
  judul: '',
  id_kegiatan: TANPA_KEGIATAN,
  isi: ''
})

watch(pengumuman, (p) => {
  if (!p) return
  state.judul = p.judul
  state.id_kegiatan = p.id_kegiatan || TANPA_KEGIATAN
  state.isi = p.isi
}, { immediate: true })

const modeSimpan = ref<'draf' | 'terbitkan'>('draf')
const menyimpan = ref(false)
const galatUmum = ref('')
const galatServer = ref<Record<string, string>>({})

async function kirimFormulir(_e: FormSubmitEvent<Isian>) {
  const id = idPengumuman.value
  if (!id) return

  const langsungTerbit = modeSimpan.value === 'terbitkan'
  if (langsungTerbit) {
    const setuju = await konfirmasi({
      judul: 'Simpan dan Terbitkan?',
      pesan: 'Perubahan draf akan disimpan lalu langsung diterbitkan. Pengumuman terbit tidak dapat diubah kembali.',
      labelYa: 'Ya, Simpan & Terbitkan'
    })
    if (!setuju) return
  }

  menyimpan.value = true
  galatUmum.value = ''
  galatServer.value = {}
  let sudahTersimpan = false
  const judulBaru = state.judul.trim()

  try {
    await pengumumanApi.ubah(id, {
      judul: judulBaru,
      isi: state.isi.trim(),
      id_kegiatan: state.id_kegiatan === TANPA_KEGIATAN ? null : state.id_kegiatan
    })
    sudahTersimpan = true
    ingatPengumuman(judulBaru, id)

    if (!langsungTerbit) {
      toast.add({ title: 'Draf pengumuman berhasil diperbarui.', color: 'success' })
      await navigateTo(urlPengumuman(judulBaru))
      return
    }

    await pengumumanApi.terbitkan(id)
    toast.add({ title: 'Pengumuman berhasil disimpan dan diterbitkan.', color: 'success' })
    await navigateTo(urlPengumuman(judulBaru))
  } catch (e) {
    if (sudahTersimpan) {
      toast.add({
        title: 'Draf tersimpan, tetapi gagal diterbitkan',
        description: 'Silakan coba terbitkan kembali dari halaman detail pengumuman.',
        color: 'warning'
      })
      await navigateTo(urlPengumuman(judulBaru))
      return
    }

    if (!isApiError(e)) {
      galatUmum.value = 'Terjadi kesalahan tak terduga. Silakan coba lagi.'
      return
    }
    galatServer.value = e.galat
    if (Object.keys(e.galat).length === 0 || e.status !== 400) {
      galatUmum.value = e.message
    }
  } finally {
    menyimpan.value = false
  }
}
</script>
