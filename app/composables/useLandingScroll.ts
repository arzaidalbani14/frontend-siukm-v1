import type { Directive } from 'vue'
import { hitungProgresScroll } from '~/utils/landing'

export type ArahMuncul = 'atas' | 'kiri' | 'kanan' | 'skala'

export interface OpsiMuncul {
  arah?: ArahMuncul
  tunda?: number
}

interface ElemenDenganObserver extends HTMLElement {
  __pengamatMuncul?: IntersectionObserver
}

/**
 * Direktif `v-muncul` untuk memunculkan elemen secara dinamis ketika masuk area pandang saat di-scroll.
 * Menghormati preferensi `prefers-reduced-motion` pengguna.
 */
export const vMuncul: Directive<ElemenDenganObserver, OpsiMuncul | number | undefined> = {
  mounted(el, binding) {
    const nilai = binding.value
    const arah: ArahMuncul = typeof nilai === 'object' && nilai?.arah ? nilai.arah : 'atas'
    const tunda = typeof nilai === 'number' ? nilai : (nilai?.tunda ?? 0)

    el.classList.add('efek-muncul')
    el.dataset.arah = arah
    if (tunda > 0) {
      el.style.setProperty('--tunda-muncul', `${tunda}ms`)
    }

    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      el.dataset.terlihat = 'true'
      return
    }

    const pengamat = new IntersectionObserver(
      (entriDaftar) => {
        for (const entri of entriDaftar) {
          if (entri.isIntersecting) {
            el.dataset.terlihat = 'true'
            pengamat.unobserve(el)
          }
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px'
      }
    )

    el.__pengamatMuncul = pengamat
    pengamat.observe(el)
  },
  unmounted(el) {
    el.__pengamatMuncul?.disconnect()
    delete el.__pengamatMuncul
  }
}

/**
 * Composable interaksi scroll halaman landing:
 * - bilah progres bacaan
 * - status header melayang & tombol kembali ke atas
 * - penanda seksi navigasi aktif (scroll-spy)
 * - paralaks ringan berbasis GPU
 * - pemicu animasi hitung angka ketika data asli back-end tersedia
 */
export function useLandingScroll(daftarIdSeksi: readonly string[]) {
  const { y } = useWindowScroll()
  const kurangiGerak = usePreferredReducedMotion()

  const tinggiDokumen = ref(0)
  const tinggiJendela = ref(0)
  const seksiAktif = ref('')
  const progresHitung = ref(1)

  function perbaruiUkuran() {
    if (typeof window === 'undefined') return
    tinggiDokumen.value = document.documentElement.scrollHeight
    tinggiJendela.value = window.innerHeight
  }

  const progresScroll = computed(() =>
    hitungProgresScroll(y.value, tinggiDokumen.value, tinggiJendela.value)
  )

  const sudahDiscroll = computed(() => y.value > 20)
  const tampilKeAtas = computed(() => y.value > 520)

  const offsetParalaks = computed(() => {
    if (kurangiGerak.value === 'reduce') return 0
    return Math.min(y.value, 560)
  })

  function gulirKeAtas() {
    if (typeof window === 'undefined') return
    window.scrollTo({
      top: 0,
      behavior: kurangiGerak.value === 'reduce' ? 'auto' : 'smooth'
    })
  }

  let idBingkai = 0
  function jalankanAnimasiAngka() {
    if (typeof window === 'undefined' || kurangiGerak.value === 'reduce') {
      progresHitung.value = 1
      return
    }
    cancelAnimationFrame(idBingkai)
    progresHitung.value = 0
    const durasi = 950
    const mulai = performance.now()

    const langkah = (sekarang: number) => {
      const rasio = Math.min(1, (sekarang - mulai) / durasi)
      progresHitung.value = rasio
      if (rasio < 1) {
        idBingkai = requestAnimationFrame(langkah)
      }
    }
    idBingkai = requestAnimationFrame(langkah)
  }

  let pengamatSeksi: IntersectionObserver | null = null
  let pengamatUkuran: ResizeObserver | null = null

  onMounted(() => {
    perbaruiUkuran()
    window.addEventListener('resize', perbaruiUkuran, { passive: true })

    if ('ResizeObserver' in window) {
      pengamatUkuran = new ResizeObserver(() => perbaruiUkuran())
      pengamatUkuran.observe(document.body)
    }

    if ('IntersectionObserver' in window) {
      const rasioTerlihat = new Map<string, number>()
      pengamatSeksi = new IntersectionObserver(
        (entriDaftar) => {
          for (const entri of entriDaftar) {
            const id = (entri.target as HTMLElement).id
            if (!id) continue
            rasioTerlihat.set(id, entri.isIntersecting ? entri.intersectionRatio : 0)
          }
          let terbaik = ''
          let nilaiTerbaik = 0
          for (const [id, rasio] of rasioTerlihat.entries()) {
            if (rasio > nilaiTerbaik) {
              nilaiTerbaik = rasio
              terbaik = id
            }
          }
          if (terbaik && nilaiTerbaik > 0) {
            seksiAktif.value = terbaik
          } else if (y.value < 180) {
            seksiAktif.value = ''
          }
        },
        {
          threshold: [0.15, 0.35, 0.6],
          rootMargin: '-84px 0px -28% 0px'
        }
      )

      for (const id of daftarIdSeksi) {
        const elemen = document.getElementById(id)
        if (elemen) pengamatSeksi.observe(elemen)
      }
    }
  })

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', perbaruiUkuran)
      cancelAnimationFrame(idBingkai)
    }
    pengamatSeksi?.disconnect()
    pengamatUkuran?.disconnect()
  })

  return {
    y,
    progresScroll,
    sudahDiscroll,
    tampilKeAtas,
    offsetParalaks,
    seksiAktif,
    progresHitung,
    gulirKeAtas,
    jalankanAnimasiAngka
  }
}
