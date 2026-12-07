/** Titik masuk format tampilan (Rupiah, tanggal WIB, persentase) agar konsisten di seluruh aplikasi. */
export function useFormat() {
  return {
    rupiah: formatRupiah,
    tanggal: formatTanggal,
    tanggalWaktu: formatTanggalWaktu,
    persen: formatPersen,
    keInputTanggalWib,
    keInputDateTimeWib,
    dariInputDateTimeWib
  }
}
