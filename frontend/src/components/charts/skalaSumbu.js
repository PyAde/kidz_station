// Skala sumbu Y untuk grafik batang: tick berjarak 1, 2, atau 5 × 10^k dan selalu mulai dari 0.
//   kasar      = nilaiMaks / targetTick
//   basis      = 10 ** floor(log10(kasar))
//   langkah    = basis × (1, 2, 5, atau 10; yang terkecil ≥ kasar / basis)
//   batasAtas  = ceil(nilaiMaks / langkah) × langkah
// Tinggi batang dihitung terhadap batasAtas yang sama supaya sejajar dengan angka sumbu.

const PENGALI = [1, 2, 5, 10];
const EPS = 1e-9; // menahan galat float, misalnya 0.2 / 0.1 = 2.0000000000000004

export function hitungSkalaSumbu(nilaiMaks, targetTick = 5) {
  if (!Number.isFinite(nilaiMaks) || nilaiMaks <= 0) {
    return { langkah: 1, batasAtas: 1, ticks: [0, 1] };
  }

  const kasar = nilaiMaks / targetTick;
  const basis = 10 ** Math.floor(Math.log10(kasar));
  const pengali = PENGALI.find((m) => m >= kasar / basis - EPS);
  const langkah = basis * pengali;
  const jumlahLangkah = Math.ceil(nilaiMaks / langkah - EPS);

  // Jumlah desimal langkah, dipakai untuk membulatkan hasil perkalian float.
  const desimal = Math.max(0, -Math.floor(Math.log10(langkah) + EPS));
  const bulat = (n) => Number(n.toFixed(desimal));

  const ticks = Array.from({ length: jumlahLangkah + 1 }, (_, i) =>
    bulat(i * langkah),
  );
  return { langkah: bulat(langkah), batasAtas: ticks.at(-1), ticks };
}

// Persentase tinggi terhadap batas atas skala (0–100).
export function persenSkala(nilai, batasAtas) {
  return batasAtas > 0 ? Math.min(100, Math.max(0, (nilai / batasAtas) * 100)) : 0;
}

const FORMAT_SUMBU = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 2,
});

// Contoh: 0 → "0", 0.5 → "0,5", 1.5 → "1,5", 1000 → "1.000".
export function formatAngkaSumbu(nilai) {
  return FORMAT_SUMBU.format(nilai);
}
