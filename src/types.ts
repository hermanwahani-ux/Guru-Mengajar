export type NavPage =
  | 'beranda'
  | 'kelas'
  | 'kalender'
  | 'minggu'
  | 'materi'
  | 'atp'
  | 'iktp'
  | 'perangkat'
  | 'bahan_media'
  | 'jurnal'
  | 'kuis_game'
  | 'nilai'
  | 'analisis'
  | 'remedial'
  | 'rapor'
  | 'supervisi'
  | 'cetak_unduh'
  | 'aturan_sumber'
  | 'profil';

export interface TeacherProfile {
  namaGuru: string;
  nip: string;
  sekolah: string;
  instansiKop?: string;
  alamatSekolah?: string;
  kotaTandaTangan?: string;
  logoDinas?: string;
  logoSekolah?: string;
  kepalaSekolah: string;
  nipKepala: string;
  mapel: string;
  jenjang: 'SD' | 'SMP' | 'SMA' | 'SMK';
  fase: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  kelas: string;
  semester: 'Ganjil' | 'Genap';
  tahunAjaran: string;
  jpPerMinggu: number;
  tanggalAktif: string;
  kktpDefault: number;
  awalSemester?: string;
  akhirSemester?: string;
}

export interface Student {
  id: string;
  nisn: string;
  nama: string;
  gender: 'L' | 'P';
  gayaBelajar: string;
}

export interface SchoolClass {
  id: string;
  nama: string;
  waliKelas: string;
  jpPerMinggu: number;
  students: Student[];
}

export interface ScheduleSlot {
  id: string;
  hari: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  jamKe: string;
  waktu: string;
  classId: string;
  ruang: string;
}

export interface CalendarEvent {
  id: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  judul: string;
  kategori: 'Libur' | 'Ujian' | 'P5' | 'Efektif' | 'Rapor';
  keterangan: string;
}

export interface EffectiveWeekMonth {
  id: string;
  bulan: string;
  jumlahMinggu: number;
  tidakEfektif: number;
  keterangan: string;
}

export interface MateriTP {
  id: string;
  kode: string;
  elemen: string;
  materiPokok: string;
  tujuanPembelajaran: string;
  alokasiJp: number;
  profilPelajar: string;
  statusSiap: boolean;
}

export interface ATPRow {
  id: string;
  urutan: number;
  kodeTp: string;
  materiPokok: string;
  ringkasanTp: string;
  alokasiJp: number;
  semester: string;
  bulanMinggu: string;
  alasanAlur: string;
  asesmen: string;
}

export interface IKTPItem {
  id: string;
  kodeTp: string;
  materiPokok: string;
  nilaiMinTuntas: number;
  iktp: string[];
  perluBimbingan: string;
  cukup: string;
  baik: string;
  sangatBaik: string;
}

export interface ModulAjar {
  id: string;
  judul: string;
  kodeTp: string;
  alokasiWaktu: string;
  modelPembelajaran: string;
  kompetensiAwal: string;
  profilPelajarPancasila: string[];
  saranaPrasarana: string[];
  targetPesertaDidik: string;
  pemahamanBermakna: string;
  pertanyaanPemantik: string[];
  kegiatanPendahuluan: string;
  kegiatanInti: { tahap: string; aktivitas: string; durasi: string }[];
  kegiatanPenutup: string;
  diferensiasi: { konten: string; proses: string; produk: string };
  asesmen: { diagnostik: string; formatif: string; sumatif: string };
  remedialPengayaan: string;
  refleksiGuru: string;
  refleksiMurid: string;
  glosarium: { istilah: string; definisi: string }[];
  daftarPustaka: string[];
  dibaca: boolean;
  updatedAt: string;
}

export interface BahanAjar {
  id: string;
  judul: string;
  subjudul: string;
  kodeTp: string;
  pengantar: string;
  tujuanBelajar: string[];
  subbab: {
    judulSubbab: string;
    isi: string;
    contohNyata: string;
    poinPenting: string;
  }[];
  faktaMenarik: string[];
  rangkuman: string[];
  latihanPemahaman: { pertanyaan: string; kunciRingkas: string }[];
  updatedAt: string;
}

export interface PPMDoc {
  id: string;
  judul: string;
  kodeTp: string;
  dimensiProfilLulusan: string[];
  praktikPedagogis: string;
  kemitraanPembelajaran: string;
  lingkunganPembelajaran: string;
  pemanfaatanDigital: string;
  prinsipMindful: string;
  prinsipMeaningful: string;
  prinsipJoyful: string;
  tahapMemahami: string;
  tahapMengaplikasi: string;
  tahapMerefleksi: string;
  asesmenAutentik: string;
  updatedAt: string;
}

export interface LKPDDoc {
  id: string;
  judul: string;
  kodeTp: string;
  tujuanAktivitas: string;
  estimasiWaktu: string;
  petunjuk: string[];
  alatDanBahan: string[];
  langkahKerja: string[];
  kolomTabel: string[];
  barisTabelPanduan: string[][];
  pertanyaanDiskusi: string[];
  panduanKesimpulan: string;
  updatedAt: string;
}

export interface QuizQuestion {
  id: string;
  pertanyaan: string;
  opsiA: string;
  opsiB: string;
  opsiC: string;
  opsiD: string;
  kunci: 'A' | 'B' | 'C' | 'D';
  levelKognitif: string;
  pembahasan: string;
  indikator: string;
}

export interface QuizBank {
  id: string;
  judulPaket: string;
  kodeTp: string;
  questions: QuizQuestion[];
  updatedAt: string;
}

export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';

export interface TeachingSession {
  id: string;
  tanggal: string;
  classId: string;
  jamKe: string;
  kodeTp: string;
  materi: string;
  ringkasanKegiatan: string;
  catatanKetercapaian: string;
  kendala: string;
  tindakLanjut: string;
  tercatat: boolean;
  presensi: Record<string, AttendanceStatus>;
}

export interface AssessmentScore {
  id: string;
  judul: string;
  jenis: 'Formatif' | 'Sumatif' | 'STS' | 'SAS';
  classId: string;
  kodeTp: string;
  tanggal: string;
  scores: Record<string, number | null>;
}

export interface AnalysisQuiz {
  id: string;
  judul: string;
  classId: string;
  tanggal: string;
  kodeTp: string;
  questions: QuizQuestion[];
  /** studentId -> questionId -> 'A'|'B'|'C'|'D'|'' */
  answers: Record<string, Record<string, string>>;
  aiRekomendasi?: {
    ringkasanUmum: string;
    catatanKualitasSoal: string;
    konsepPerluDikuatkan: string[];
    rekomendasiRevisi: string[];
    strategiRemedial: string;
  };
}

export interface RemedialPlan {
  id: string;
  classId: string;
  kodeTp: string;
  materi: string;
  studentIds: string[];
  tindakLanjutSelesai: boolean;
  strategiRemedial: string;
  metodeBimbingan: string;
  soalRemedial: { soal: string; kunci: string }[];
  aktivitasPengayaan: string[];
  updatedAt: string;
}

export interface ReportDescription {
  studentId: string;
  classId: string;
  capaianTertinggi: string;
  perluBimbingan: string;
  catatanWali: string;
}

export interface AppState {
  profile: TeacherProfile;
  classes: SchoolClass[];
  schedules: ScheduleSlot[];
  calendar: CalendarEvent[];
  effectiveWeeks: EffectiveWeekMonth[];
  materiList: MateriTP[];
  atpRows: ATPRow[];
  iktpList: IKTPItem[];
  modulAjarList: ModulAjar[];
  bahanAjarList: BahanAjar[];
  ppmList: PPMDoc[];
  lkpdList: LKPDDoc[];
  quizBanks: QuizBank[];
  sessions: TeachingSession[];
  assessments: AssessmentScore[];
  analysisQuizzes: AnalysisQuiz[];
  remedialPlans: RemedialPlan[];
  reportDescriptions: Record<string, ReportDescription>;
}
