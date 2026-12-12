<template>
  <div class="min-h-dvh bg-latar text-default selection:bg-emas-200 selection:text-samudra-950">
    <!-- Header Lengket + Bilah Progres Scroll -->
    <header
      class="sticky top-0 z-30 transition-all duration-300"
      :class="sudahDiscroll
        ? 'border-b border-samudra-200/80 bg-white/95 shadow-md shadow-samudra-950/5 backdrop-blur-md'
        : 'border-b border-samudra-200/45 bg-white/90 backdrop-blur-sm'"
    >
      <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-samudra-100/70">
        <div
          class="h-full bg-linear-to-r from-samudra-500 via-langit-400 to-emas-400 transition-[width] duration-150 ease-out"
          :style="{ width: `${progresScroll}%` }"
        />
      </div>

      <div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <!-- Identitas Brand dari Konfigurasi tanpa ikon huruf (TBD-7) -->
        <NuxtLink to="/" class="group flex items-center focus:outline-none">
          <span class="leading-tight">
            <span class="block text-base font-extrabold tracking-tight text-highlighted transition-colors group-hover:text-samudra-600">
              {{ config.public.appName }}
            </span>
            <span class="hidden text-xs text-muted sm:block">
              {{ config.public.appSubtitle }}
            </span>
          </span>
        </NuxtLink>

        <!-- Navigasi Jangkar Desktop dengan Scroll-Spy -->
        <nav aria-label="Navigasi bagian halaman" class="hidden items-center gap-1 md:flex">
          <a
            v-for="item in NAVIGASI_LANDING"
            :key="item.id"
            :href="item.href"
            class="relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200"
            :class="seksiAktif === item.id
              ? 'bg-samudra-50 text-samudra-600 ring-1 ring-samudra-200/80'
              : 'text-muted hover:bg-latar-lembut hover:text-highlighted'"
          >
            {{ item.label }}
          </a>
        </nav>

        <!-- Tombol Aksi & Menu Ponsel -->
        <div class="flex items-center gap-2">
          <UButton
            to="/login"
            color="neutral"
            variant="ghost"
            size="sm"
            class="font-semibold"
            :label="teks.tombolMasuk"
          />
          <UButton
            to="/daftar"
            size="sm"
            icon="i-lucide-user-plus"
            class="shadow-xs"
            label="Daftar"
          />
          <UButton
            type="button"
            class="md:hidden"
            color="neutral"
            variant="ghost"
            size="sm"
            :icon="menuTerbuka ? 'i-lucide-x' : 'i-lucide-menu'"
            :aria-expanded="menuTerbuka"
            :aria-label="menuTerbuka ? 'Tutup navigasi' : 'Buka navigasi'"
            @click="menuTerbuka = !menuTerbuka"
          />
        </div>
      </div>

      <!-- Menu Navigasi Cepat untuk Layar Kecil -->
      <div
        v-if="menuTerbuka"
        class="border-t border-gray-100 bg-white/98 px-4 py-3 shadow-sm md:hidden"
      >
        <nav aria-label="Navigasi bagian seluler" class="grid grid-cols-3 gap-1.5">
          <a
            v-for="item in NAVIGASI_LANDING"
            :key="item.id"
            :href="item.href"
            class="flex items-center justify-center rounded-lg px-2.5 py-2 text-center text-xs font-semibold transition-colors"
            :class="seksiAktif === item.id
              ? 'bg-samudra-50 text-samudra-600 ring-1 ring-samudra-200'
              : 'bg-latar-lembut/70 text-highlighted hover:bg-samudra-50/60'"
            @click="menuTerbuka = false"
          >
            {{ item.label }}
          </a>
        </nav>
      </div>
    </header>

    <main>
      <!-- HERO: Gradien tengah bersih tanpa pendaran pojok; Kiri teks utama, Kanan 4 kartu statistik live -->
      <section
        class="relative overflow-hidden bg-[radial-gradient(ellipse_65%_75%_at_50%_50%,var(--color-samudra-600)_0%,var(--color-samudra-800)_100%)] text-white"
      >
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 opacity-[0.06]"
          style="background-image: radial-gradient(circle at 1px 1px, white 1px, transparent 0); background-size: 28px 28px;"
        />

        <div class="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:py-22">
          <div class="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
            <!-- Kolom Kiri: Judul, Deskripsi, dan Tombol Aksi -->
            <div class="lg:col-span-6">
              <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span class="text-sm font-bold uppercase tracking-widest text-emas-300">
                  {{ config.public.appName }}
                </span>
                <span aria-hidden="true" class="text-langit-300/50">&bull;</span>
                <span class="text-xs font-medium text-langit-100/85 sm:text-sm">
                  {{ config.public.appSubtitle }}
                </span>
              </div>

              <h1 class="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
                {{ teks.judulSebelum }}
                <span class="block text-emas-300">
                  {{ teks.judulSorot }}
                </span>
              </h1>

              <p class="mt-4 max-w-xl text-sm leading-relaxed text-langit-100/90 sm:text-base">
                {{ teks.deskripsi }}
              </p>

              <div class="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <UButton
                  to="/daftar"
                  size="xl"
                  color="neutral"
                  class="justify-center bg-emas-400 font-bold text-samudra-950 shadow-md shadow-samudra-950/20 ring-1 ring-emas-200/80 hover:bg-emas-300"
                  icon="i-lucide-user-plus"
                  :label="teks.tombolDaftar"
                />
                <UButton
                  to="/login"
                  size="xl"
                  color="neutral"
                  variant="outline"
                  class="justify-center bg-white/8 font-semibold text-white ring-white/45 hover:bg-white/16"
                  icon="i-lucide-log-in"
                  :label="teks.tombolMasuk"
                />
              </div>
            </div>

            <!-- Kolom Kanan: 4 Kartu Statistik (Fetch langsung ke back-end tanpa data dummy) -->
            <div
              class="lg:col-span-6"
              aria-label="Statistik komunitas"
              :style="{ transform: `translate3d(0, ${-offsetParalaks * 0.04}px, 0)` }"
            >
              <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
                <div v-muncul="{ arah: 'atas', tunda: 0 }">
                  <StatCard
                    label="Anggota Aktif"
                    :nilai="nilaiAnggotaAktif"
                    deskripsi="Total anggota berstatus aktif"
                    ikon="i-lucide-users"
                    warna="primary"
                    :memuat="pending"
                  />
                </div>
                <div v-muncul="{ arah: 'atas', tunda: 70 }">
                  <StatCard
                    label="Kegiatan Bulan Ini"
                    :nilai="nilaiKegiatanBulanIni"
                    deskripsi="Terjadwal, berlangsung & selesai"
                    ikon="i-lucide-calendar-days"
                    warna="info"
                    :memuat="pending"
                  />
                </div>
                <div v-muncul="{ arah: 'atas', tunda: 140 }">
                  <StatCard
                    label="Kegiatan Berlangsung"
                    :nilai="nilaiKegiatanBerlangsung"
                    deskripsi="Sesi kegiatan aktif saat ini"
                    ikon="i-lucide-radio"
                    warna="success"
                    :memuat="pending"
                  />
                </div>
                <div v-muncul="{ arah: 'atas', tunda: 210 }">
                  <StatCard
                    label="Rata-rata Kehadiran"
                    :nilai="nilaiRataKehadiran"
                    deskripsi="Tingkat partisipasi kegiatan"
                    ikon="i-lucide-clipboard-check"
                    warna="warning"
                    :memuat="pending"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SEKSI FITUR: Langsung menampilkan 6 kartu modul tanpa blok header naratif -->
      <section
        id="fitur"
        class="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-18"
        aria-labelledby="judul-fitur"
      >
        <h2 id="judul-fitur" class="sr-only">
          Fitur Sistem
        </h2>

        <div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="(fitur, idx) in FITUR_LANDING"
            :key="fitur.judul"
            v-muncul="{ arah: 'atas', tunda: (idx % 3) * 80 }"
            class="group flex"
          >
            <UCard
              class="flex w-full flex-col border-t-3 bg-white transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg group-hover:shadow-samudra-950/6"
              :class="[
                fitur.aksen === 'samudra' ? 'border-t-samudra-500' : '',
                fitur.aksen === 'langit' ? 'border-t-langit-400' : '',
                fitur.aksen === 'emas' ? 'border-t-emas-400' : ''
              ]"
              :ui="{ body: 'flex flex-1 flex-col p-5 sm:p-6' }"
            >
              <div class="flex items-center justify-between gap-3">
                <span
                  class="flex size-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105"
                  :class="[
                    fitur.aksen === 'samudra' ? 'bg-samudra-50 text-samudra-600 ring-1 ring-samudra-200' : '',
                    fitur.aksen === 'langit' ? 'bg-langit-100 text-samudra-600 ring-1 ring-langit-300' : '',
                    fitur.aksen === 'emas' ? 'bg-emas-200/80 text-samudra-800 ring-1 ring-emas-400/80' : ''
                  ]"
                >
                  <UIcon :name="fitur.ikon" class="size-5" />
                </span>
                <span class="rounded-md bg-latar-lembut px-2.5 py-1 text-[11px] font-semibold text-muted ring-1 ring-gray-200/70">
                  {{ fitur.modul }}
                </span>
              </div>

              <h3 class="mt-4 text-base font-bold tracking-tight text-highlighted group-hover:text-samudra-600">
                {{ fitur.judul }}
              </h3>
              <p class="mt-1.5 text-sm leading-relaxed text-muted">
                {{ fitur.deskripsi }}
              </p>
            </UCard>
          </div>
        </div>
      </section>

      <!-- SEKSI PERAN PENGGUNA INTERAKTIF -->
      <section
        id="peran"
        class="scroll-mt-20 border-y border-samudra-200/60 bg-white py-14 sm:py-18"
        aria-labelledby="judul-peran"
      >
        <div class="mx-auto max-w-6xl px-4 sm:px-6">
          <div v-muncul="{ arah: 'atas' }" class="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div class="max-w-xl">
              <h2 id="judul-peran" class="text-2xl font-extrabold tracking-tight text-highlighted sm:text-3xl">
                {{ teks.judulPeran }}
              </h2>
              <p class="mt-1.5 text-sm leading-relaxed text-muted sm:text-base">
                {{ teks.deskripsiPeran }}
              </p>
            </div>

            <!-- Pemilih Peran (Tab Interaktif) -->
            <div
              role="tablist"
              aria-label="Pilih peran pengguna"
              class="inline-flex flex-wrap gap-1.5 rounded-xl bg-latar p-1.5 ring-1 ring-gray-200/80"
            >
              <button
                v-for="item in PERAN_LANDING"
                :id="`tab-peran-${item.kunci}`"
                :key="item.kunci"
                type="button"
                role="tab"
                :aria-selected="peranTerpilih.kunci === item.kunci"
                :aria-controls="`panel-peran-${item.kunci}`"
                class="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all duration-200 sm:text-sm"
                :class="peranTerpilih.kunci === item.kunci
                  ? 'bg-samudra-600 text-white shadow-sm'
                  : 'text-muted hover:bg-white/80 hover:text-highlighted'"
                @click="kunciPeranAktif = item.kunci"
              >
                <UIcon :name="item.ikon" class="size-4" />
                <span>{{ item.label }}</span>
              </button>
            </div>
          </div>

          <!-- Panel Detail Peran Aktif -->
          <div
            :id="`panel-peran-${peranTerpilih.kunci}`"
            v-muncul="{ arah: 'atas', tunda: 90 }"
            role="tabpanel"
            :aria-labelledby="`tab-peran-${peranTerpilih.kunci}`"
            class="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <!-- Kartu Ringkasan Peran (Gradien tengah bersih tanpa gradien pojok) -->
            <div class="flex flex-col justify-between rounded-2xl bg-[radial-gradient(ellipse_70%_80%_at_50%_50%,var(--color-samudra-600)_0%,var(--color-samudra-800)_100%)] p-6 text-white shadow-md sm:p-7 lg:col-span-5">
              <div>
                <div class="flex items-center gap-3">
                  <span class="flex size-11 items-center justify-center rounded-xl bg-emas-400 text-samudra-950 shadow-xs ring-2 ring-emas-200/80">
                    <UIcon :name="peranTerpilih.ikon" class="size-5" />
                  </span>
                  <div>
                    <p class="text-xs font-semibold uppercase tracking-wider text-emas-200">
                      {{ peranTerpilih.lencana }}
                    </p>
                    <h3 class="text-xl font-extrabold text-white">
                      {{ peranTerpilih.label }}
                    </h3>
                  </div>
                </div>

                <p class="mt-4 text-sm leading-relaxed text-langit-100/95">
                  {{ peranTerpilih.ringkasan }}
                </p>
              </div>

              <div class="mt-6 flex flex-wrap gap-2.5 border-t border-white/15 pt-5">
                <UButton
                  v-if="peranTerpilih.kunci === 'anggota'"
                  to="/daftar"
                  size="md"
                  color="neutral"
                  icon="i-lucide-user-plus"
                  class="bg-emas-400 font-bold text-samudra-950 hover:bg-emas-300"
                  :label="teks.tombolDaftar"
                />
                <UButton
                  to="/login"
                  size="md"
                  color="neutral"
                  :variant="peranTerpilih.kunci === 'anggota' ? 'outline' : 'solid'"
                  icon="i-lucide-log-in"
                  :class="peranTerpilih.kunci === 'anggota'
                    ? 'text-white ring-white/50 hover:bg-white/12'
                    : 'bg-white font-bold text-samudra-700 hover:bg-samudra-50'"
                  :label="`${teks.tombolMasuk} sebagai ${peranTerpilih.label}`"
                />
              </div>
            </div>

            <!-- Tiga Kartu Kemampuan Peran -->
            <div class="grid grid-cols-1 gap-4 lg:col-span-7">
              <div
                v-for="item in peranTerpilih.kemampuan"
                :key="item.judul"
                class="flex items-start gap-4 rounded-xl border border-gray-200/90 bg-latar-lembut/70 p-4 transition-all duration-200 hover:border-samudra-300 hover:bg-white hover:shadow-sm sm:p-5"
              >
                <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-samudra-50 text-samudra-600 ring-1 ring-samudra-200">
                  <UIcon :name="item.ikon" class="size-5" />
                </span>
                <div>
                  <h4 class="text-sm font-bold text-highlighted sm:text-base">
                    {{ item.judul }}
                  </h4>
                  <p class="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                    {{ item.keterangan }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SEKSI ALUR BERGABUNG -->
      <section
        id="alur"
        class="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-18"
        aria-labelledby="judul-alur"
      >
        <div v-muncul="{ arah: 'atas' }" class="mx-auto max-w-2xl text-center">
          <h2 id="judul-alur" class="text-2xl font-extrabold tracking-tight text-highlighted sm:text-3xl">
            {{ teks.judulAlur }}
          </h2>
          <p class="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            {{ teks.deskripsiAlur }}
          </p>
        </div>

        <div class="relative mt-10">
          <div
            aria-hidden="true"
            class="pointer-events-none absolute top-9 right-16 left-16 hidden h-0.5 bg-linear-to-r from-samudra-300 via-langit-400 to-emas-400 lg:block"
          />

          <ol class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <li
              v-for="(langkah, idx) in ALUR_LANDING"
              :key="langkah.nomor"
              v-muncul="{ arah: 'atas', tunda: idx * 90 }"
              class="relative flex"
            >
              <div class="flex w-full flex-col rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-200/85 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                <div class="flex items-center justify-between gap-2">
                  <span class="relative z-10 flex size-10 items-center justify-center rounded-xl bg-samudra-600 text-sm font-extrabold text-white shadow-sm ring-4 ring-white">
                    {{ langkah.nomor }}
                  </span>
                  <span class="flex size-8 items-center justify-center rounded-lg bg-emas-100 text-emas-700 ring-1 ring-emas-300/70">
                    <UIcon :name="langkah.ikon" class="size-4" />
                  </span>
                </div>

                <h3 class="mt-4 text-base font-bold text-highlighted">
                  {{ langkah.judul }}
                </h3>
                <p class="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                  {{ langkah.deskripsi }}
                </p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <!-- SEKSI AJAKAN AKHIR (Gradien tengah bersih tanpa pendaran pojok) -->
      <section class="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-18" aria-labelledby="judul-ajakan-akhir">
        <div
          v-muncul="{ arah: 'skala' }"
          class="rounded-3xl bg-[radial-gradient(ellipse_65%_80%_at_50%_50%,var(--color-samudra-600)_0%,var(--color-samudra-800)_100%)] p-7 text-white shadow-lg shadow-samudra-950/12 ring-1 ring-samudra-500/30 sm:p-10"
        >
          <div class="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div class="max-w-xl">
              <h2 id="judul-ajakan-akhir" class="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {{ teks.ajakanAkhir }}
              </h2>
              <p class="mt-2 text-sm leading-relaxed text-langit-100/90 sm:text-base">
                {{ teks.deskripsiAjakanAkhir }}
              </p>
            </div>

            <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <UButton
                to="/daftar"
                size="xl"
                color="neutral"
                icon="i-lucide-user-plus"
                class="justify-center bg-emas-400 font-bold text-samudra-950 shadow-md hover:bg-emas-300"
                :label="teks.tombolDaftar"
              />
              <UButton
                to="/login"
                size="xl"
                color="neutral"
                variant="outline"
                icon="i-lucide-log-in"
                class="justify-center bg-white/8 font-semibold text-white ring-white/50 hover:bg-white/15"
                :label="teks.tombolMasuk"
              />
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- FOOTER TERSTRUKTUR -->
    <footer class="border-t border-gray-200/90 bg-white">
      <div class="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-8">
        <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p class="text-sm font-extrabold text-highlighted">
              {{ config.public.appName }}
            </p>
            <p class="text-xs text-muted">
              {{ config.public.appSubtitle }}
            </p>
          </div>

          <nav aria-label="Tautan kaki halaman" class="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-muted">
            <a
              v-for="item in NAVIGASI_LANDING"
              :key="item.id"
              :href="item.href"
              class="transition-colors hover:text-samudra-600"
            >
              {{ item.label }}
            </a>
            <span aria-hidden="true" class="hidden text-gray-300 sm:inline">|</span>
            <NuxtLink to="/login" class="text-samudra-600 hover:underline">
              {{ teks.tombolMasuk }}
            </NuxtLink>
            <NuxtLink to="/daftar" class="text-samudra-600 hover:underline">
              Daftar
            </NuxtLink>
          </nav>
        </div>

        <div class="mt-5 border-t border-gray-100 pt-4 text-center text-xs text-muted sm:text-left">
          &copy; {{ tahun }} {{ config.public.appName }} &mdash; {{ config.public.appSubtitle }}
        </div>
      </div>
    </footer>

    <!-- Tombol Melayang Kembali ke Atas saat di-scroll -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-4 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="translate-y-4 opacity-0"
    >
      <button
        v-if="tampilKeAtas"
        type="button"
        aria-label="Kembali ke bagian atas halaman"
        class="fixed right-5 bottom-5 z-20 flex size-10 items-center justify-center rounded-full bg-samudra-600 text-white shadow-lg shadow-samudra-950/20 ring-2 ring-white transition-transform hover:scale-105 hover:bg-samudra-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emas-400"
        @click="gulirKeAtas()"
      >
        <UIcon name="i-lucide-arrow-up" class="size-4.5" />
      </button>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { publikApi } from '~/api/publik'
import { vMuncul, useLandingScroll } from '~/composables/useLandingScroll'
import {
  ALUR_LANDING,
  FITUR_LANDING,
  NAVIGASI_LANDING,
  PERAN_LANDING,
  TEKS_LANDING,
  interpolasiAngka,
  tampilAngka,
  tampilPersenPublik
} from '~/utils/landing'
import type { PeranLanding } from '~/utils/landing'

// Landing publik. Pengguna yang sudah login dialihkan ke /dashboard oleh auth.global.
definePageMeta({ layout: false })
useHead({ title: TEKS_LANDING.label })

const config = useRuntimeConfig()
const teks = TEKS_LANDING
const tahun = new Date().getFullYear()

const menuTerbuka = ref(false)
const kunciPeranAktif = ref<PeranLanding['kunci']>('anggota')

const peranTerpilih = computed<PeranLanding>(() =>
  PERAN_LANDING.find(p => p.kunci === kunciPeranAktif.value) ?? PERAN_LANDING[0]!
)

const {
  progresScroll,
  sudahDiscroll,
  tampilKeAtas,
  offsetParalaks,
  seksiAktif,
  progresHitung,
  gulirKeAtas,
  jalankanAnimasiAngka
} = useLandingScroll(NAVIGASI_LANDING.map(item => item.id))

// Fetch langsung ke back-end secara non-blocking (`lazy: true`) tanpa data dummy.
// Saat endpoint belum tersedia di server, `ringkasan` bernilai `null` dan kartu menampilkan "-".
const { data: hasil, pending } = useApi(
  'landing-ringkasan',
  () => publikApi.ringkasan(),
  { lazy: true }
)

const ringkasan = computed(() => hasil.value?.data ?? null)

const adaDataStatistik = computed(() => {
  const r = ringkasan.value
  if (!r) return false
  return [
    r.total_anggota_aktif,
    r.kegiatan_bulan_ini,
    r.kegiatan_berlangsung,
    r.rata_rata_kehadiran
  ].some(n => typeof n === 'number' && Number.isFinite(n))
})

watch(adaDataStatistik, (tersedia) => {
  if (tersedia) jalankanAnimasiAngka()
}, { immediate: true })

const nilaiAnggotaAktif = computed(() =>
  tampilAngka(interpolasiAngka(ringkasan.value?.total_anggota_aktif, progresHitung.value))
)

const nilaiKegiatanBulanIni = computed(() =>
  tampilAngka(interpolasiAngka(ringkasan.value?.kegiatan_bulan_ini, progresHitung.value))
)

const nilaiKegiatanBerlangsung = computed(() =>
  tampilAngka(interpolasiAngka(ringkasan.value?.kegiatan_berlangsung, progresHitung.value))
)

const nilaiRataKehadiran = computed(() => {
  const mentah = ringkasan.value?.rata_rata_kehadiran
  if (typeof mentah !== 'number' || !Number.isFinite(mentah)) return '-'
  const kurva = 1 - Math.pow(1 - progresHitung.value, 3)
  return tampilPersenPublik(Math.round(mentah * kurva * 10) / 10)
})
</script>
