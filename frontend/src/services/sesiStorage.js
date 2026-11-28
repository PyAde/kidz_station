// Penyimpanan sesi portal internal di sessionStorage: { access_token, token_type, pengguna }.
// Sesi hilang saat tab ditutup, tetapi bertahan ketika halaman dimuat ulang.
// Data pengguna yang tersimpan bukan sumber izin; backend tetap memeriksa token.

const KUNCI = "kidz_station_sesi";

export function bacaSesi() {
  try {
    const sesi = JSON.parse(sessionStorage.getItem(KUNCI));
    return sesi && typeof sesi === "object" ? sesi : null;
  } catch {
    return null;
  }
}

export function simpanSesi(sesi) {
  try {
    sessionStorage.setItem(KUNCI, JSON.stringify(sesi));
  } catch {
    // Penyimpanan diblokir browser: sesi tetap berlaku sampai halaman dimuat ulang.
  }
}

export function hapusSesi() {
  try {
    sessionStorage.removeItem(KUNCI);
  } catch {
    // Tidak ada yang perlu dihapus.
  }
}
