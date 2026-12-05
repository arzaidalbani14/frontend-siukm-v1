<template>
  <div class="space-y-6">
    <HeaderHalaman
      judul="Buat Pengumuman"
      deskripsi="Tulis pengumuman sebagai draf atau langsung terbitkan ke seluruh anggota"
      :breadcrumb="[
        { label: 'Pengumuman', to: '/pengumuman' },
        { label: 'Buat Pengumuman' }
      ]"
    />

    <UCard>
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
          <UInput
            v-model="state.judul"
            placeholder="Contoh: Pendaftaran Pelatihan Dasar Dibuka"
            class="w-full"
          />
        </FormField>

        <FormField
          name="id_kegiatan"
          label="Kegiatan terkait"
          help="Opsional. Kaitkan pengumuman ini dengan kegiatan tertentu."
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
            placeholder="Tulis isi pengumuman lengkap di sini..."
            class="w-full"
          />
        </FormField>

        <div class="flex flex-wrap items-center justify-end gap-2 border-t border-default pt-4">
          <UButton to="/pengumuman" color="neutral" variant="outline" label="Batal" />
          <UButton
            type="submit"
            color="neutral"
            variant="soft"
            icon="i-lucide-file-pen"
            label="Simpan sebagai Draf"
            :loading="menyimpan && modeSimpan === 'draf'"
            :disabled="menyimpan"
            @click="modeSimpan = 'draf'"
          />
          <UButton
            type="submit"
            color="primary"
            icon="i-lucide-send"
            label="Buat dan Terbitkan"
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
import { useIngatPengumuman } from '~/composables/usePengumumanDariJudul'
import { urlPengumuman } from '~/utils/pengumuman'

// KF-05.1: Buat pengumuman (draf) atau buat + terbitkan secara berurutan (docs/fe.md 12.2 & 12.6).
definePageMeta({ permissions: ['PENGUMUMAN_KELOLA'] })
useHead({ title: 'Buat Pengumuman' })

const TANPA_KEGIATAN = 'TANPA_KEGIATAN'

const ingatPengumuman = useIngatPengumuman()
const { konfirmasi } = useConfirm()
const toast = useToast()
const { tanggal } = useFormat()

const { data: hasilKegiatan } = await useApi(
  'pengumuman-opsi-kegiatan',
  () => kegiatanApi.daftar({ limit: 100, urut: 'terbaru' })
)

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

const pengumumanKegiatanAwal = useState<string | null>('pengumuman-kegiatan-awal', () => null)
const dariMemori = pengumumanKegiatanAwal.value
pengumumanKegiatanAwal.value = null

const awalKegiatan = dariMemori || TANPA_KEGIATAN

const state = reactive<Isian>({
  judul: '',
  id_kegiatan: awalKegiatan,
  isi: ''
})

const modeSimpan = ref<'draf' | 'terbitkan'>('draf')
const menyimpan = ref(false)
const galatUmum = ref('')
const galatServer = ref<Record<string, string>>({})

async function kirimFormulir(_e: FormSubmitEvent<Isian>) {
  const langsungTerbit = modeSimpan.value === 'terbitkan'
  if (langsungTerbit) {
    const setuju = await konfirmasi({
      judul: 'Buat dan Terbitkan Pengumuman?',
      pesan: 'Pengumuman akan langsung diterbitkan ke anggota. Pengumuman yang sudah terbit tidak dapat diubah atau dihapus.',
      labelYa: 'Ya, Buat & Terbitkan'
    })
    if (!setuju) return
  }

  menyimpan.value = true
  galatUmum.value = ''
  galatServer.value = {}

  let idBaru: string | null = null
  const judulSimpan = state.judul.trim()
  try {
    const resBuat = await pengumumanApi.tambah({
      judul: judulSimpan,
      isi: state.isi.trim(),
      ...(state.id_kegiatan && state.id_kegiatan !== TANPA_KEGIATAN
        ? { id_kegiatan: state.id_kegiatan }
        : {})
    })
    idBaru = resBuat.data.id_pengumuman
    ingatPengumuman(resBuat.data.judul, idBaru)

    if (!langsungTerbit) {
      toast.add({ title: 'Pengumuman berhasil disimpan sebagai draf.', color: 'success' })
      await navigateTo(urlPengumuman(resBuat.data.judul))
      return
    }

    // Panggilan kedua berurutan untuk menerbitkan (docs/fe.md 12.6)
    await pengumumanApi.terbitkan(idBaru)
    toast.add({ title: 'Pengumuman berhasil dibuat dan diterbitkan.', color: 'success' })
    await navigateTo(urlPengumuman(resBuat.data.judul))
  } catch (e) {
    if (idBaru) {
      // Panggilan pertama sukses (tersimpan sebagai draf), panggilan kedua gagal
      toast.add({
        title: 'Tersimpan sebagai draf, tetapi gagal diterbitkan',
        description: 'Anda dapat mencoba menerbitkannya kembali dari halaman detail pengumuman.',
        color: 'warning'
      })
      await navigateTo(urlPengumuman(judulSimpan))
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
