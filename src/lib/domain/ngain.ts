export type NGainCategory = "tinggi" | "sedang" | "rendah" | "excluded_ceiling";

export interface NGainResult {
  nGain: number | null;
  category: NGainCategory;
  excludedReason: "pretest_100" | null;
}

/**
 * Menghitung N-Gain ternormalisasi Hake (1998) sesuai Bagian 8.6 & Lampiran C PDF.
 * Contoh validasi PDF: pretest 40, posttest 70 -> 0.50.
 * Kasus khusus: pretest = 100 dikecualikan agar tidak terjadi pembagian nol.
 */
export function computeNGain(pretest: number, posttest: number): NGainResult {
  if (pretest >= 100) {
    return {
      nGain: null,
      category: "excluded_ceiling",
      excludedReason: "pretest_100",
    };
  }

  const raw = (posttest - pretest) / (100 - pretest);
  const rounded = Math.round(raw * 1000) / 1000;

  let category: NGainCategory;
  if (rounded >= 0.7) {
    category = "tinggi";
  } else if (rounded >= 0.3) {
    category = "sedang";
  } else {
    category = "rendah";
  }

  return {
    nGain: rounded,
    category,
    excludedReason: null,
  };
}

export function computeDescriptiveStats(values: number[]): {
  n: number;
  mean: number;
  sd: number;
} {
  const n = values.length;
  if (n === 0) return { n: 0, mean: 0, sd: 0 };

  const mean = values.reduce((a, b) => a + b, 0) / n;
  if (n === 1) {
    return { n: 1, mean: Math.round(mean * 100) / 100, sd: 0 };
  }

  const variance =
    values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1);

  return {
    n,
    mean: Math.round(mean * 100) / 100,
    sd: Math.round(Math.sqrt(variance) * 1000) / 1000,
  };
}
