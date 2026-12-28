import { TeacherProfile } from '../types';

export type GenerateTask =
  | 'kelas_murid'
  | 'kalender'
  | 'minggu_efektif'
  | 'materi_tp'
  | 'atp_prota_promes'
  | 'iktp_kktp'
  | 'modul_ajar'
  | 'bahan_ajar'
  | 'ppm'
  | 'lkpd'
  | 'soal_kunci'
  | 'jurnal'
  | 'analisis_rekomendasi'
  | 'remedial_pengayaan'
  | 'rapor_deskripsi';

export async function generateWithAI<T>(
  task: GenerateTask,
  profile: TeacherProfile,
  params: Record<string, unknown> = {}
): Promise<T> {
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      task,
      context: {
        namaGuru: profile.namaGuru,
        sekolah: profile.sekolah,
        mapel: profile.mapel,
        jenjang: profile.jenjang,
        fase: profile.fase,
        kelas: profile.kelas,
        semester: profile.semester,
        tahunAjaran: profile.tahunAjaran,
        jpPerMinggu: profile.jpPerMinggu,
      },
      params,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: T;
    error?: string;
  };

  if (!response.ok || payload.error || !payload.data) {
    throw new Error(
      payload.error || 'Gagal menghasilkan konten otomatis. Silakan coba beberapa saat lagi.'
    );
  }

  return payload.data;
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
