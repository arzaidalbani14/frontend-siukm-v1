// Format Rupiah dan tanggal WIB (CLAUDE.md bagian 12). Tanpa perhitungan uang dengan float.

const ZONA_WIB = 'Asia/Jakarta'

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})

/**
 * Menampilkan nilai uang. Kolom NUMERIC(14,2) dikirim sebagai string; Intl menerima string
 * numerik langsung sehingga tidak ada konversi ke float oleh kode ini.
 */
export function formatRupiah(nilai: string | number | null | undefined): string {
  if (nilai === null || nilai === undefined || nilai === '') return '-'
  if (typeof nilai === 'number' ? !Number.isFinite(nilai) : !/^-?\d+(\.\d+)?$/.test(nilai.trim())) return '-'
  return rupiah.format(typeof nilai === 'number' ? nilai : (nilai.trim() as Intl.StringNumericLiteral))
}

function bagianTanggal(tanggal: Date) {
  const bagian = new Intl.DateTimeFormat('id-ID', {
    timeZone: ZONA_WIB,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(tanggal)
  const ambil = (jenis: string) => bagian.find(b => b.type === jenis)?.value ?? ''
  return {
    dd: ambil('day'),
    mm: ambil('month'),
    yyyy: ambil('year'),
    jam: ambil('hour'),
    menit: ambil('minute')
  }
}

function keDate(nilai: string | Date | null | undefined): Date | null {
  if (nilai === null || nilai === undefined || nilai === '') return null
  if (typeof nilai === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(nilai.trim())) {
    // String DATE YYYY-MM-DD diperlakukan pada tengah malam WIB agar tidak bergeser hari.
    const d = new Date(`${nilai.trim()}T00:00:00+07:00`)
    return Number.isNaN(d.getTime()) ? null : d
  }
  const d = nilai instanceof Date ? nilai : new Date(nilai)
  return Number.isNaN(d.getTime()) ? null : d
}

/** DD/MM/YYYY pada zona Asia/Jakarta. */
export function formatTanggal(nilai: string | Date | null | undefined): string {
  const d = keDate(nilai)
  if (!d) return '-'
  const { dd, mm, yyyy } = bagianTanggal(d)
  return `${dd}/${mm}/${yyyy}`
}

/** DD/MM/YYYY HH:mm WIB. */
export function formatTanggalWaktu(nilai: string | Date | null | undefined): string {
  const d = keDate(nilai)
  if (!d) return '-'
  const { dd, mm, yyyy, jam, menit } = bagianTanggal(d)
  return `${dd}/${mm}/${yyyy} ${jam}:${menit} WIB`
}

/** Menampilkan persentase (mis. `81,4%` atau `-` bila null). */
export function formatPersen(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || !Number.isFinite(nilai)) return '-'
  return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(nilai)}%`
}

/** Mengubah Date/ISO ke format `YYYY-MM-DD` pada zona WIB untuk `<input type="date">` atau query API. */
export function keInputTanggalWib(nilai?: string | Date | null): string {
  if (typeof nilai === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(nilai.trim())) {
    return nilai.trim()
  }
  const d = keDate(nilai)
  if (!d) return ''
  const { yyyy, mm, dd } = bagianTanggal(d)
  return `${yyyy}-${mm}-${dd}`
}

/** Mengubah Date/ISO UTC ke format `YYYY-MM-DDTHH:mm` WIB untuk `<input type="datetime-local">`. */
export function keInputDateTimeWib(nilai?: string | Date | null): string {
  const d = keDate(nilai)
  if (!d) return ''
  const { yyyy, mm, dd, jam, menit } = bagianTanggal(d)
  return `${yyyy}-${mm}-${dd}T${jam}:${menit}`
}

/** Mengubah nilai `<input type="datetime-local">` (`YYYY-MM-DDTHH:mm`) ke ISO 8601 WIB (`+07:00`). */
export function dariInputDateTimeWib(nilai: string): string {
  const bersih = nilai.trim()
  if (!bersih) return ''
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(bersih)) {
    return `${bersih}:00+07:00`
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(bersih)) {
    return `${bersih}+07:00`
  }
  return bersih
}

/** Menghasilkan tanggal awal dan akhir bulan berjalan pada zona WIB (`YYYY-MM-DD`). */
export function rentangBulanIniWib(acuan: Date = new Date()): { awal: string, akhir: string } {
  const { yyyy, mm } = bagianTanggal(acuan)
  const tahun = Number(yyyy)
  const bulan = Number(mm)
  const hariTerakhir = new Date(tahun, bulan, 0).getDate()
  return {
    awal: `${yyyy}-${mm}-01`,
    akhir: `${yyyy}-${mm}-${String(hariTerakhir).padStart(2, '0')}`
  }
}
