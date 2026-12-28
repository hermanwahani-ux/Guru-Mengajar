import { AnalysisQuiz, SchoolClass } from '../types';

export interface ItemStat {
  questionId: string;
  nomor: number;
  kunci: 'A' | 'B' | 'C' | 'D';
  indikator: string;
  levelKognitif: string;
  jumlahBenar: number;
  totalPeserta: number;
  p: number; // Tingkat Kesukaran (0..1)
  kategoriP: 'Sukar' | 'Sedang' | 'Mudah';
  d: number; // Daya Pembeda (-1..1)
  kategoriD: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Jelek';
  distribusiOpsi: Record<'A' | 'B' | 'C' | 'D' | 'Kosong', number>;
  pengecohEfektif: boolean;
  status: 'Baik' | 'Revisi' | 'Buang';
}

export interface StudentQuizResult {
  studentId: string;
  nama: string;
  nisn: string;
  benar: number;
  totalSoal: number;
  nilai: number;
  kelompok: 'Atas' | 'Tengah' | 'Bawah';
  tuntas: boolean;
}

export interface FullItemAnalysis {
  pesertaIds: string[];
  totalPeserta: number;
  rataRata: number;
  nilaiTertinggi: number;
  nilaiTerendah: number;
  jumlahTuntas: number;
  itemStats: ItemStat[];
  studentResults: StudentQuizResult[];
}

export function computeItemAnalysis(
  quiz: AnalysisQuiz,
  schoolClass: SchoolClass | undefined,
  kktp: number
): FullItemAnalysis {
  const students = schoolClass?.students || [];
  const totalSoal = quiz.questions.length;

  // Consider students who have answered at least 1 question
  const peserta = students.filter((s) => {
    const ans = quiz.answers[s.id];
    if (!ans) return false;
    return quiz.questions.some((q) => Boolean(ans[q.id]));
  });

  const totalPeserta = peserta.length;
  if (totalPeserta === 0 || totalSoal === 0) {
    return {
      pesertaIds: [],
      totalPeserta: 0,
      rataRata: 0,
      nilaiTertinggi: 0,
      nilaiTerendah: 0,
      jumlahTuntas: 0,
      itemStats: [],
      studentResults: [],
    };
  }

  // Compute raw score per student
  const rawResults = peserta.map((s) => {
    const ans = quiz.answers[s.id] || {};
    let benar = 0;
    for (const q of quiz.questions) {
      if ((ans[q.id] || '').toUpperCase() === q.kunci) {
        benar++;
      }
    }
    const nilai = Math.round((benar / totalSoal) * 100);
    return { studentId: s.id, nama: s.nama, nisn: s.nisn, benar, totalSoal, nilai };
  });

  const sorted = [...rawResults].sort((a, b) => b.nilai - a.nilai);
  const groupSize = Math.max(1, Math.round(totalPeserta * (totalPeserta >= 10 ? 0.27 : 0.5)));
  const upperIds = new Set(sorted.slice(0, groupSize).map((r) => r.studentId));
  const lowerIds = new Set(sorted.slice(totalPeserta - groupSize).map((r) => r.studentId));

  const studentResults: StudentQuizResult[] = sorted.map((r) => ({
    ...r,
    kelompok: upperIds.has(r.studentId)
      ? 'Atas'
      : lowerIds.has(r.studentId)
        ? 'Bawah'
        : 'Tengah',
    tuntas: r.nilai >= kktp,
  }));

  const itemStats: ItemStat[] = quiz.questions.map((q, idx) => {
    let jumlahBenar = 0;
    let benarAtas = 0;
    let benarBawah = 0;
    const dist: Record<'A' | 'B' | 'C' | 'D' | 'Kosong', number> = {
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      Kosong: 0,
    };

    for (const s of peserta) {
      const choice = ((quiz.answers[s.id] || {})[q.id] || '').toUpperCase();
      if (choice === 'A' || choice === 'B' || choice === 'C' || choice === 'D') {
        dist[choice]++;
      } else {
        dist.Kosong++;
      }
      if (choice === q.kunci) {
        jumlahBenar++;
        if (upperIds.has(s.id)) benarAtas++;
        if (lowerIds.has(s.id)) benarBawah++;
      }
    }

    const p = Number((jumlahBenar / totalPeserta).toFixed(2));
    const kategoriP: ItemStat['kategoriP'] =
      p < 0.3 ? 'Sukar' : p <= 0.7 ? 'Sedang' : 'Mudah';

    const d = Number(((benarAtas - benarBawah) / groupSize).toFixed(2));
    const kategoriD: ItemStat['kategoriD'] =
      d >= 0.4 ? 'Sangat Baik' : d >= 0.3 ? 'Baik' : d >= 0.2 ? 'Cukup' : 'Jelek';

    // Distractor effectiveness: each non-key option chosen by at least 5% (or >=1 if small N)
    const minDistractor = Math.max(1, Math.floor(totalPeserta * 0.05));
    const nonKeyOptions = (['A', 'B', 'C', 'D'] as const).filter((o) => o !== q.kunci);
    const pengecohEfektif = nonKeyOptions.filter((o) => dist[o] >= minDistractor).length >= 2;

    let status: ItemStat['status'] = 'Baik';
    if (d < 0.1 || p === 0 || p === 1) {
      status = 'Buang';
    } else if (d < 0.25 || p < 0.2 || p > 0.85 || !pengecohEfektif) {
      status = 'Revisi';
    }

    return {
      questionId: q.id,
      nomor: idx + 1,
      kunci: q.kunci,
      indikator: q.indikator,
      levelKognitif: q.levelKognitif,
      jumlahBenar,
      totalPeserta,
      p,
      kategoriP,
      d,
      kategoriD,
      distribusiOpsi: dist,
      pengecohEfektif,
      status,
    };
  });

  const nilaiArr = studentResults.map((r) => r.nilai);
  const rataRata = Math.round(nilaiArr.reduce((acc, v) => acc + v, 0) / totalPeserta);

  return {
    pesertaIds: peserta.map((s) => s.id),
    totalPeserta,
    rataRata,
    nilaiTertinggi: Math.max(...nilaiArr),
    nilaiTerendah: Math.min(...nilaiArr),
    jumlahTuntas: studentResults.filter((r) => r.tuntas).length,
    itemStats,
    studentResults,
  };
}
