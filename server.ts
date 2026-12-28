import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '4mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface TeacherContext {
  namaGuru?: string;
  sekolah?: string;
  mapel?: string;
  jenjang?: string;
  fase?: string;
  kelas?: string;
  semester?: string;
  tahunAjaran?: string;
  jpPerMinggu?: number;
}

type GenerateTask =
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

interface TaskConfig {
  prompt: (ctx: TeacherContext, params: Record<string, unknown>) => string;
  schema: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
}

const fmtCtx = (ctx: TeacherContext) =>
  `Mata Pelajaran: ${ctx.mapel || 'IPA'}, Jenjang: ${ctx.jenjang || 'SMP'}, Fase: ${ctx.fase || 'D'}, Kelas: ${ctx.kelas || 'VIII'}, Semester: ${ctx.semester || 'Genap'}, Tahun Ajaran: ${ctx.tahunAjaran || '2026/2027'}, Satuan Pendidikan: ${ctx.sekolah || 'SMP Negeri 1 Nusantara'}, JP/minggu: ${ctx.jpPerMinggu || 5}.`;

const TASK_CONFIGS: Record<GenerateTask, TaskConfig> = {
  kelas_murid: {
    thinkingLevel: 'low',
    prompt: (ctx, p) =>
      `Buat daftar murid realistis Indonesia (beragam gender dan latar belakang daerah di Indonesia) untuk kelas "${p.namaKelas || 'VIII A'}" berjumlah ${Number(p.jumlah) || 12} murid pada konteks ${fmtCtx(ctx)}. Sertakan NISN 10 digit unik (awalan 012/013), jenis kelamin "L" atau "P", dan catatan gaya belajar singkat (Visual/Auditori/Kinestetik).`,
    schema: {
      type: 'object',
      properties: {
        students: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nisn: { type: 'string' },
              nama: { type: 'string' },
              gender: { type: 'string' },
              gayaBelajar: { type: 'string' },
            },
            required: ['nisn', 'nama', 'gender', 'gayaBelajar'],
          },
        },
      },
      required: ['students'],
    },
  },

  kalender: {
    thinkingLevel: 'low',
    prompt: (ctx, p) =>
      `Buat daftar 10 agenda Kalender Pendidikan Kurikulum Merdeka yang lengkap dan realistis untuk ${fmtCtx(ctx)}. Sertakan libur nasional/keagamaan, awal/akhir semester, STS (Sumatif Tengah Semester), SAS (Sumatif Akhir Semester), Gelar Karya P5, dan pembagian rapor. Gunakan tanggal ISO YYYY-MM-DD sesuai semester ${ctx.semester || 'Genap'} tahun ajaran ${ctx.tahunAjaran || '2026/2027'}. Catatan tambahan guru: ${p.catatan || '-'}.`,
    schema: {
      type: 'object',
      properties: {
        events: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              tanggalMulai: { type: 'string' },
              tanggalSelesai: { type: 'string' },
              judul: { type: 'string' },
              kategori: { type: 'string' },
              keterangan: { type: 'string' },
            },
            required: ['tanggalMulai', 'tanggalSelesai', 'judul', 'kategori', 'keterangan'],
          },
        },
      },
      required: ['events'],
    },
  },

  minggu_efektif: {
    thinkingLevel: 'low',
    prompt: (ctx) =>
      `Susun analisis rincian Minggu Efektif (ME) untuk 6 bulan penuh pada ${fmtCtx(ctx)}. Untuk Semester Ganjil gunakan Juli-Desember, untuk Semester Genap gunakan Januari-Juni. Pastikan jumlah minggu per bulan (4 atau 5), minggu tidak efektif (libur, ujian, P5), minggu efektif = total - tidak efektif, serta keterangan alasan tidak efektif yang sesuai kalender pendidikan Indonesia.`,
    schema: {
      type: 'object',
      properties: {
        months: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              bulan: { type: 'string' },
              jumlahMinggu: { type: 'integer' },
              tidakEfektif: { type: 'integer' },
              keterangan: { type: 'string' },
            },
            required: ['bulan', 'jumlahMinggu', 'tidakEfektif', 'keterangan'],
          },
        },
      },
      required: ['months'],
    },
  },

  materi_tp: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) =>
      `Susun daftar 6 unit Materi Pokok dan Tujuan Pembelajaran (TP) sesuai Capaian Pembelajaran (CP) Kurikulum Merdeka terbaru untuk ${fmtCtx(ctx)}. Fokus topik tambahan: ${p.topik || 'standar CP nasional'}. Setiap TP wajib menggunakan kata kerja operasional (KKO) terukur, kode TP berurutan (misal ${ctx.kelas || '8'}.1, ${ctx.kelas || '8'}.2), elemen CP yang relevan, dan estimasi alokasi JP (misal 6-10 JP).`,
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              kode: { type: 'string' },
              elemen: { type: 'string' },
              materiPokok: { type: 'string' },
              tujuanPembelajaran: { type: 'string' },
              alokasiJp: { type: 'integer' },
              profilPelajar: { type: 'string' },
            },
            required: ['kode', 'elemen', 'materiPokok', 'tujuanPembelajaran', 'alokasiJp', 'profilPelajar'],
          },
        },
      },
      required: ['items'],
    },
  },

  atp_prota_promes: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) =>
      `Susun ATP (Alur Tujuan Pembelajaran), Prota (Program Tahunan), dan pemetaan Promes (Program Semester) untuk ${fmtCtx(ctx)}. Gunakan daftar TP berikut sebagai acuan: ${JSON.stringify(p.tps || [])}. Tentukan urutanlogis pembelajaran (1, 2, 3...), alasan pengurutan ATP, distribusi minggu ke-berapa di bulan apa untuk Promes (misal "Jan M3–M4"), dan metode asesmen utama.`,
    schema: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              urutan: { type: 'integer' },
              kodeTp: { type: 'string' },
              materiPokok: { type: 'string' },
              ringkasanTp: { type: 'string' },
              alokasiJp: { type: 'integer' },
              semester: { type: 'string' },
              bulanMinggu: { type: 'string' },
              alasanAlur: { type: 'string' },
              asesmen: { type: 'string' },
            },
            required: ['urutan', 'kodeTp', 'materiPokok', 'ringkasanTp', 'alokasiJp', 'semester', 'bulanMinggu', 'alasanAlur', 'asesmen'],
          },
        },
      },
      required: ['rows'],
    },
  },

  iktp_kktp: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) =>
      `Buat Indikator Ketercapaian Tujuan Pembelajaran (IKTP) dan rubrik KKTP (Kriteria Ketercapaian Tujuan Pembelajaran) Kurikulum Merdeka untuk TP: "${p.kodeTp || ''} — ${p.tujuanPembelajaran || p.materi || ''}" pada ${fmtCtx(ctx)}. Sertakan 3-4 indikator IKTP terukur dan deskripsi untuk 4 interval KKTP: Perlu Bimbingan (0-60), Cukup (61-74), Baik (75-85), Sangat Baik (86-100).`,
    schema: {
      type: 'object',
      properties: {
        kodeTp: { type: 'string' },
        materiPokok: { type: 'string' },
        nilaiMinTuntas: { type: 'integer' },
        iktp: { type: 'array', items: { type: 'string' } },
        perluBimbingan: { type: 'string' },
        cukup: { type: 'string' },
        baik: { type: 'string' },
        sangatBaik: { type: 'string' },
      },
      required: ['kodeTp', 'materiPokok', 'nilaiMinTuntas', 'iktp', 'perluBimbingan', 'cukup', 'baik', 'sangatBaik'],
    },
  },

  modul_ajar: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) =>
      `Buat MODUL AJAR Kurikulum Merdeka yang sangat lengkap, operasional, siap cetak, dan berdiferensiasi untuk ${fmtCtx(ctx)}.
Topik / Materi: ${p.materi || 'Getaran dan Gelombang'}.
Tujuan Pembelajaran: ${p.tp || 'Menganalisis konsep dan penerapan materi dalam kehidupan sehari-hari.'}.
Model Pembelajaran: ${p.model || 'Problem Based Learning (PBL)'}.
Alokasi Waktu: ${p.alokasiJp || '4 JP (2 Pertemuan x 2 JP)'}.
Catatan khusus guru: ${p.catatan || 'Berpusat pada murid dengan pendekatan pembelajaran mendalam (deep learning).'}.
Pastikan setiap bagian terisi mendalam, praktis untuk diterapkan langsung di kelas, dengan bahasa Indonesia baku pendidikan.`,
    schema: {
      type: 'object',
      properties: {
        judul: { type: 'string' },
        kodeTp: { type: 'string' },
        alokasiWaktu: { type: 'string' },
        modelPembelajaran: { type: 'string' },
        kompetensiAwal: { type: 'string' },
        profilPelajarPancasila: { type: 'array', items: { type: 'string' } },
        saranaPrasarana: { type: 'array', items: { type: 'string' } },
        targetPesertaDidik: { type: 'string' },
        pemahamanBermakna: { type: 'string' },
        pertanyaanPemantik: { type: 'array', items: { type: 'string' } },
        kegiatanPendahuluan: { type: 'string' },
        kegiatanInti: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              tahap: { type: 'string' },
              aktivitas: { type: 'string' },
              durasi: { type: 'string' },
            },
            required: ['tahap', 'aktivitas', 'durasi'],
          },
        },
        kegiatanPenutup: { type: 'string' },
        diferensiasi: {
          type: 'object',
          properties: {
            konten: { type: 'string' },
            proses: { type: 'string' },
            produk: { type: 'string' },
          },
          required: ['konten', 'proses', 'produk'],
        },
        asesmen: {
          type: 'object',
          properties: {
            diagnostik: { type: 'string' },
            formatif: { type: 'string' },
            sumatif: { type: 'string' },
          },
          required: ['diagnostik', 'formatif', 'sumatif'],
        },
        remedialPengayaan: { type: 'string' },
        refleksiGuru: { type: 'string' },
        refleksiMurid: { type: 'string' },
        glosarium: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              istilah: { type: 'string' },
              definisi: { type: 'string' },
            },
            required: ['istilah', 'definisi'],
          },
        },
        daftarPustaka: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'judul', 'kodeTp', 'alokasiWaktu', 'modelPembelajaran', 'kompetensiAwal',
        'profilPelajarPancasila', 'saranaPrasarana', 'targetPesertaDidik',
        'pemahamanBermakna', 'pertanyaanPemantik', 'kegiatanPendahuluan',
        'kegiatanInti', 'kegiatanPenutup', 'diferensiasi', 'asesmen',
        'remedialPengayaan', 'refleksiGuru', 'refleksiMurid', 'glosarium', 'daftarPustaka',
      ],
    },
  },

  bahan_ajar: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) =>
      `Buat BAHAN AJAR (Handout / Bacaan Peserta Didik) Kurikulum Merdeka yang lengkap, jelas, menarik, dan mudah dipahami siswa untuk ${fmtCtx(ctx)}.
Topik / Materi: ${p.materi || 'Getaran dan Gelombang'}.
Tujuan Pembelajaran: ${p.tp || '-'}.
Sertakan pengantar kontekstual, 4 subbab uraian materi lengkap (masing-masing punya penjelasan rinci, contoh konkret/rumus/analogi kehidupan nyata), 3 fakta menarik/konteks Indonesia, rangkuman poin kunci, dan 3 latihan pemahaman singkat beserta kunci.`,
    schema: {
      type: 'object',
      properties: {
        judul: { type: 'string' },
        subjudul: { type: 'string' },
        pengantar: { type: 'string' },
        tujuanBelajar: { type: 'array', items: { type: 'string' } },
        subbab: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              judulSubbab: { type: 'string' },
              isi: { type: 'string' },
              contohNyata: { type: 'string' },
              poinPenting: { type: 'string' },
            },
            required: ['judulSubbab', 'isi', 'contohNyata', 'poinPenting'],
          },
        },
        faktaMenarik: { type: 'array', items: { type: 'string' } },
        rangkuman: { type: 'array', items: { type: 'string' } },
        latihanPemahaman: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              pertanyaan: { type: 'string' },
              kunciRingkas: { type: 'string' },
            },
            required: ['pertanyaan', 'kunciRingkas'],
          },
        },
      },
      required: ['judul', 'subjudul', 'pengantar', 'tujuanBelajar', 'subbab', 'faktaMenarik', 'rangkuman', 'latihanPemahaman'],
    },
  },

  ppm: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) =>
      `Buat PPM (Perencanaan Pembelajaran Mendalam / Deep Learning) Kurikulum Merdeka dengan 3 prinsip utama: Berkesadaran (Mindful), Bermakna (Meaningful), dan Menggembirakan (Joyful) untuk ${fmtCtx(ctx)}.
Materi: ${p.materi || 'Getaran dan Gelombang'}.
Tujuan Pembelajaran: ${p.tp || '-'}.
Sertakan dimensi profil lulusan, praktik pedagogis, lingkungan pembelajaran, kemitraan belajar, pemanfaatan digital, pengalaman belajar (Memahami, Mengaplikasi, Merefleksi), dan asesmen autentik.`,
    schema: {
      type: 'object',
      properties: {
        judul: { type: 'string' },
        dimensiProfilLulusan: { type: 'array', items: { type: 'string' } },
        praktikPedagogis: { type: 'string' },
        kemitraanPembelajaran: { type: 'string' },
        lingkunganPembelajaran: { type: 'string' },
        pemanfaatanDigital: { type: 'string' },
        prinsipMindful: { type: 'string' },
        prinsipMeaningful: { type: 'string' },
        prinsipJoyful: { type: 'string' },
        tahapMemahami: { type: 'string' },
        tahapMengaplikasi: { type: 'string' },
        tahapMerefleksi: { type: 'string' },
        asesmenAutentik: { type: 'string' },
      },
      required: [
        'judul', 'dimensiProfilLulusan', 'praktikPedagogis', 'kemitraanPembelajaran',
        'lingkunganPembelajaran', 'pemanfaatanDigital', 'prinsipMindful', 'prinsipMeaningful',
        'prinsipJoyful', 'tahapMemahami', 'tahapMengaplikasi', 'tahapMerefleksi', 'asesmenAutentik',
      ],
    },
  },

  lkpd: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) =>
      `Buat LKPD (Lembar Kerja Peserta Didik) yang siap dicetak dan dikerjakan secara berkelompok maupun individu untuk ${fmtCtx(ctx)}.
Materi: ${p.materi || 'Getaran dan Gelombang'}.
Tujuan Pembelajaran: ${p.tp || '-'}.
Sertakan judul aktivitas menarik, petunjuk kerja, alat dan bahan sederhana yang mudah ditemui di sekolah, 4-6 langkah kerja sistematis, struktur tabel pengamatan (header kolom + 3 contoh baris kosong/panduan), 4 pertanyaan diskusi bernalar kritis, dan panduan kesimpulan.`,
    schema: {
      type: 'object',
      properties: {
        judul: { type: 'string' },
        tujuanAktivitas: { type: 'string' },
        estimasiWaktu: { type: 'string' },
        petunjuk: { type: 'array', items: { type: 'string' } },
        alatDanBahan: { type: 'array', items: { type: 'string' } },
        langkahKerja: { type: 'array', items: { type: 'string' } },
        kolomTabel: { type: 'array', items: { type: 'string' } },
        barisTabelPanduan: {
          type: 'array',
          items: { type: 'array', items: { type: 'string' } },
        },
        pertanyaanDiskusi: { type: 'array', items: { type: 'string' } },
        panduanKesimpulan: { type: 'string' },
      },
      required: [
        'judul', 'tujuanAktivitas', 'estimasiWaktu', 'petunjuk', 'alatDanBahan',
        'langkahKerja', 'kolomTabel', 'barisTabelPanduan', 'pertanyaanDiskusi', 'panduanKesimpulan',
      ],
    },
  },

  soal_kunci: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) => {
      const jumlah = Math.min(Math.max(Number(p.jumlah) || 6, 3), 15);
      return `Buat ${jumlah} butir SOAL PILIHAN GANDA (opsi A, B, C, D) yang berkualitas, bebas bias, bervariasi level kognitif (C2–C5/HOTS), lengkap dengan kunci jawaban dan pembahasan singkat, untuk ${fmtCtx(ctx)}.
Materi: ${p.materi || 'Getaran dan Gelombang'}.
Tujuan Pembelajaran: ${p.tp || '-'}.
Pastikan setiap opsi pengecoh logis (distractor efektif) dan field "kunci" hanya berisi satu huruf: "A", "B", "C", atau "D".`;
    },
    schema: {
      type: 'object',
      properties: {
        judulPaket: { type: 'string' },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              pertanyaan: { type: 'string' },
              opsiA: { type: 'string' },
              opsiB: { type: 'string' },
              opsiC: { type: 'string' },
              opsiD: { type: 'string' },
              kunci: { type: 'string' },
              levelKognitif: { type: 'string' },
              pembahasan: { type: 'string' },
              indikator: { type: 'string' },
            },
            required: ['pertanyaan', 'opsiA', 'opsiB', 'opsiC', 'opsiD', 'kunci', 'levelKognitif', 'pembahasan', 'indikator'],
          },
        },
      },
      required: ['judulPaket', 'questions'],
    },
  },

  jurnal: {
    thinkingLevel: 'low',
    prompt: (ctx, p) =>
      `Buat catatan jurnal mengajar dan refleksi pertemuan yang ringkas, realistis, dan profesional untuk ${fmtCtx(ctx)}.
Kelas: ${p.kelas || 'VIII A'}, Tanggal: ${p.tanggal || '2027-02-24'}, Materi/TP: ${p.materi || '-'}.
Sertakan ringkasan kegiatan yang telah terlaksana, catatan ketercapaian murid, kendala yang muncul di kelas, serta rencana tindak lanjut untuk pertemuan berikutnya.`,
    schema: {
      type: 'object',
      properties: {
        ringkasanKegiatan: { type: 'string' },
        catatanKetercapaian: { type: 'string' },
        kendala: { type: 'string' },
        tindakLanjut: { type: 'string' },
      },
      required: ['ringkasanKegiatan', 'catatanKetercapaian', 'kendala', 'tindakLanjut'],
    },
  },

  analisis_rekomendasi: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) =>
      `Berikan analisis pedagogis dan rekomendasi tindak lanjut yang konkret berdasarkan hasil Analisis Butir Soal berikut untuk ${fmtCtx(ctx)}.
Judul Kuis: ${p.judulKuis || '-'}.
Statistik butir soal: ${JSON.stringify(p.statistik || [])}.
Sertakan ringkasan temuan utama, daftar butir soal yang perlu direvisi/dibuang beserta alasannya, rekomendasi penguatan konsep di kelas, serta strategi remedial bagi murid dengan nilai rendah.`,
    schema: {
      type: 'object',
      properties: {
        ringkasanUmum: { type: 'string' },
        catatanKualitasSoal: { type: 'string' },
        konsepPerluDikuatkan: { type: 'array', items: { type: 'string' } },
        rekomendasiRevisi: { type: 'array', items: { type: 'string' } },
        strategiRemedial: { type: 'string' },
      },
      required: ['ringkasanUmum', 'catatanKualitasSoal', 'konsepPerluDikuatkan', 'rekomendasiRevisi', 'strategiRemedial'],
    },
  },

  remedial_pengayaan: {
    thinkingLevel: 'medium',
    prompt: (ctx, p) =>
      `Buat program dan aktivitas REMEDIAL serta PENGAYAAN sesuai Kurikulum Merdeka untuk ${fmtCtx(ctx)}.
Materi/TP: ${p.materi || '-'}.
Jumlah murid remedial: ${p.jumlahRemedial || 0}, KKTP: ${p.kktp || 75}.
Sertakan strategi pembelajaran ulang, bimbingan sebaya/individu, 3 soal latihan remedial terarah beserta kunci singkat, serta 2 aktivitas/proyek pengayaan menantang bagi murid yang sudah melampaui KKTP.`,
    schema: {
      type: 'object',
      properties: {
        strategiRemedial: { type: 'string' },
        metodeBimbingan: { type: 'string' },
        soalRemedial: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              soal: { type: 'string' },
              kunci: { type: 'string' },
            },
            required: ['soal', 'kunci'],
          },
        },
        aktivitasPengayaan: { type: 'array', items: { type: 'string' } },
      },
      required: ['strategiRemedial', 'metodeBimbingan', 'soalRemedial', 'aktivitasPengayaan'],
    },
  },

  rapor_deskripsi: {
    thinkingLevel: 'low',
    prompt: (ctx, p) =>
      `Buat deskripsi capaian kompetensi Rapor Kurikulum Merdeka yang positif, spesifik, dan sesuai kaidah Kemendikbudristek untuk daftar murid berikut pada ${fmtCtx(ctx)}.
Data murid & nilai: ${JSON.stringify(p.muridList || [])}.
Daftar materi/TP: ${JSON.stringify(p.materiList || [])}.
Untuk setiap murid, buat "capaianTertinggi" (1 kalimat diawali "Menunjukkan penguasaan yang baik/sangat baik dalam ...") dan "perluBimbingan" (1 kalimat konstruktif diawali "Perlu pendampingan/penguatan lebih lanjut dalam ...").`,
    schema: {
      type: 'object',
      properties: {
        descriptions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              studentId: { type: 'string' },
              capaianTertinggi: { type: 'string' },
              perluBimbingan: { type: 'string' },
            },
            required: ['studentId', 'capaianTertinggi', 'perluBimbingan'],
          },
        },
      },
      required: ['descriptions'],
    },
  },
};

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/generate', async (req: Request, res: Response) => {
  try {
    const { task, context, params } = req.body as {
      task?: GenerateTask;
      context?: TeacherContext;
      params?: Record<string, unknown>;
    };

    if (!task || !TASK_CONFIGS[task]) {
      res.status(400).json({ error: 'Jenis generate tidak dikenal.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Kunci API belum tersedia. Pastikan GEMINI_API_KEY telah diatur di panel Settings > Secrets.',
      });
      return;
    }

    const config = TASK_CONFIGS[task];
    const prompt = config.prompt(context || {}, params || {});

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'Anda adalah pakar kurikulum pendidikan Indonesia dan guru penggerak ahli Kurikulum Merdeka (Kemendikbudristek). Selalu balas dalam bahasa Indonesia baku yang praktis, operasional, akurat secara keilmuan, dan sesuai dengan skema JSON yang diminta.',
      generation_config: {
        thinking_level: config.thinkingLevel || 'medium',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: config.schema,
      },
    });

    const raw = (interaction.output_text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Respons dari server AI kosong. Silakan coba lagi.' });
      return;
    }

    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();

    const data = JSON.parse(cleaned);
    res.json({ data });
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
    const msg = errorObj?.message || 'Terjadi kesalahan saat memproses permintaan generate otomatis.';

    if (status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
      res.status(403).json({
        error: 'Akses API ditolak atau kunci tidak valid. Periksa pengaturan kunci API di panel Settings > Secrets.',
      });
      return;
    }
    if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Kuota API sedang habis. Coba beberapa saat lagi atau gunakan kunci berbayar di Settings > Secrets.',
      });
      return;
    }
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: msg });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, __dirname.endsWith('dist') ? '.' : 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build belum ditemukan.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Teman Guru server berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal memulai server:', err);
  process.exit(1);
});
