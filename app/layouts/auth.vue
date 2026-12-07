<template>
  <div class="min-h-dvh flex flex-col lg:flex-row bg-latar">
    <!-- TBD-7: nama UKM diambil dari konfigurasi, bukan hardcode. Logo sengaja dilewati. -->
    <aside class="relative overflow-hidden bg-linear-to-br from-samudra-600 via-samudra-500 to-samudra-700 text-white px-6 py-8 lg:w-[45%] lg:px-16 lg:py-12 flex flex-col justify-between">
      <!-- Dekorasi pendaran warna #75C2F6 & #F4D160 -->
      <div aria-hidden="true" class="pointer-events-none absolute -top-20 -right-20 size-72 rounded-full bg-langit-400/20 blur-3xl" />
      <div aria-hidden="true" class="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-emas-400/15 blur-3xl" />

      <!-- Header Brand -->
      <div class="relative flex items-center gap-3">
        <span class="flex size-10 items-center justify-center rounded-xl bg-emas-400 text-lg font-extrabold tracking-tight text-samudra-950 shadow-sm ring-2 ring-emas-200/80">
          {{ config.public.appName.charAt(0) }}
        </span>
        <div>
          <span class="block text-base font-bold tracking-wide text-white">{{ config.public.appName }}</span>
          <span class="block text-xs text-langit-200">{{ config.public.appSubtitle }}</span>
        </div>
      </div>

      <!-- Konten Utama & Pemisahan Teks -->
      <div class="relative my-8 max-w-lg lg:my-0">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-emas-200/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-emas-200 ring-1 ring-emas-400/40">
          Selamat datang di
        </span>
        <h1 class="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
          {{ config.public.appName }}
        </h1>
        <p class="mt-2 text-base font-medium text-emas-200 lg:text-lg">
          {{ config.public.appSubtitle }}
        </p>
        <p class="mt-3 text-sm leading-relaxed text-langit-100/90">
          Platform digital terpadu untuk mengelola administrasi komunitas Unit Kegiatan Mahasiswa secara transparan, tertib, dan mudah diakses.
        </p>

        <!-- Poin Fitur Utama (Desktop & Tablet) -->
        <ul class="mt-8 hidden space-y-3.5 sm:block">
          <li
            v-for="fitur in daftarFitur"
            :key="fitur.judul"
            class="flex items-start gap-3 rounded-xl bg-white/10 p-3.5 ring-1 ring-langit-400/30 backdrop-blur-xs"
          >
            <span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emas-200 text-samudra-700 ring-1 ring-emas-400/80">
              <UIcon :name="fitur.ikon" class="size-4" />
            </span>
            <div>
              <p class="text-sm font-semibold text-white">
                {{ fitur.judul }}
              </p>
              <p class="text-xs text-langit-100/90">
                {{ fitur.deskripsi }}
              </p>
            </div>
          </li>
        </ul>
      </div>

      <!-- Footer Aside -->
      <div class="relative hidden text-xs text-langit-200/85 lg:block">
        &copy; {{ tahunSekarang }} {{ config.public.appName }} &mdash; {{ config.public.appSubtitle }}
      </div>
    </aside>

    <main class="flex-1 flex items-center justify-center p-4 py-8 sm:p-8 bg-latar">
      <div class="w-full max-w-md">
        <slot />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
const config = useRuntimeConfig()
const tahunSekarang = new Date().getFullYear()

const daftarFitur = [
  {
    ikon: 'i-lucide-users',
    judul: 'Keanggotaan & Peran',
    deskripsi: 'Kelola data induk anggota dan hak akses pengurus dalam satu sistem.'
  },
  {
    ikon: 'i-lucide-calendar-check',
    judul: 'Kegiatan & Presensi Mandiri',
    deskripsi: 'Jadwalkan kegiatan, pengumuman, dan presensi kehadiran secara langsung.'
  },
  {
    ikon: 'i-lucide-wallet',
    judul: 'Iuran & Laporan Kas',
    deskripsi: 'Pantau tagihan, pencatatan pembayaran iuran, serta arus kas transparan.'
  }
]
</script>
