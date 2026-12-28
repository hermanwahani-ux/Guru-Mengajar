import React from 'react';
import { AppState, NavPage } from '../types';
import { PageHeader } from './PageHeader';
import { Supervisi3DIcon, Print3DIcon, RuleBook3DIcon } from './Icons';

interface Props {
  state: AppState;
  onNavigate: (page: NavPage) => void;
}

/* ==================== CEK SIAP SUPERVISI ==================== */
export const SupervisiView: React.FC<Props> = ({ state, onNavigate }) => {
  const sections: {
    title: string;
    items: { label: string; detail: string; ready: boolean; target: NavPage }[];
  }[] = [
    {
      title: 'Siapkan',
      items: [
        {
          label: 'Identitas sekolah dan guru',
          detail: state.profile.sekolah && state.profile.namaGuru ? 'Lengkap' : 'Belum lengkap',
          ready: Boolean(state.profile.sekolah && state.profile.namaGuru),
          target: 'profil',
        },
        {
          label: 'Kelas dan daftar murid',
          detail: `${state.classes.length} kelas terisi`,
          ready: state.classes.length > 0 && state.classes.every((c) => c.students.length > 0),
          target: 'kelas',
        },
        {
          label: 'Jadwal mengajar (JP)',
          detail: `${state.schedules.length} slot jadwal`,
          ready: state.schedules.length > 0,
          target: 'kelas',
        },
        {
          label: 'Kalender dan minggu efektif',
          detail: `${state.calendar.length} agenda · ${state.effectiveWeeks.length} bulan`,
          ready: state.calendar.length >= 4 && state.effectiveWeeks.length >= 5,
          target: 'kalender',
        },
      ],
    },
    {
      title: 'Rencanakan',
      items: [
        {
          label: 'Materi dan TP',
          detail: `${state.materiList.length} rumusan TP`,
          ready: state.materiList.length >= 3,
          target: 'materi',
        },
        {
          label: 'ATP, Prota, dan Promes',
          detail: `${state.atpRows.length} baris alur`,
          ready: state.atpRows.length > 0,
          target: 'atp',
        },
        {
          label: 'IKTP dan KKTP (Taksonomi SOLO)',
          detail: `${state.iktpList.length} TP punya rubrik`,
          ready: state.iktpList.length > 0,
          target: 'iktp',
        },
        {
          label: 'PPM / Modul Ajar setiap TP',
          detail: `${state.modulAjarList.filter((m) => m.dibaca).length} dari ${state.materiList.length} TP siap`,
          ready: state.modulAjarList.length >= Math.min(2, state.materiList.length),
          target: 'perangkat',
        },
        {
          label: 'Bahan ajar dan media',
          detail: `${state.bahanAjarList.length} bahan ajar tersedia`,
          ready: state.bahanAjarList.length > 0,
          target: 'bahan_media',
        },
      ],
    },
    {
      title: 'Laksanakan',
      items: [
        {
          label: 'Presensi terisi',
          detail: `${state.sessions.filter((s) => Object.keys(s.presensi).length > 0).length} dari ${state.sessions.length} pertemuan`,
          ready: state.sessions.length > 0 && state.sessions.every((s) => s.tercatat),
          target: 'jurnal',
        },
        {
          label: 'Jurnal mengajar terisi',
          detail: `${state.sessions.filter((s) => s.tercatat).length} dari ${state.sessions.length} pertemuan`,
          ready: state.sessions.length > 0 && state.sessions.every((s) => s.tercatat),
          target: 'jurnal',
        },
      ],
    },
    {
      title: 'Nilai & Laporkan',
      items: [
        {
          label: 'Asesmen dan nilai tercatat',
          detail: `${state.assessments.length} instrumen penilaian`,
          ready: state.assessments.length >= 2,
          target: 'nilai',
        },
        {
          label: 'Analisis butir soal',
          detail: `${state.analysisQuizzes.filter((q) => Object.keys(q.answers).length >= 4).length} kuis dianalisis`,
          ready: state.analysisQuizzes.some((q) => Object.keys(q.answers).length >= 4),
          target: 'analisis',
        },
        {
          label: 'Remedial dan pengayaan',
          detail: `${state.remedialPlans.filter((r) => r.tindakLanjutSelesai).length} dari ${state.remedialPlans.length} tuntas`,
          ready: state.remedialPlans.length > 0 && state.remedialPlans.every((r) => r.tindakLanjutSelesai),
          target: 'remedial',
        },
      ],
    },
  ];

  const allItems = sections.flatMap((s) => s.items);
  const doneCount = allItems.filter((i) => i.ready).length;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Supervisi3DIcon size={44} />}
        title="Cek siap supervisi"
        subtitle={`${doneCount} dari ${allItems.length} syarat terpenuhi`}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('cetak_unduh')}
            className="tg-btn-primary px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            Cetak paket supervisi
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {sections.map((sec) => (
          <section key={sec.title} className="tg-surface rounded-[24px] p-5 space-y-3">
            <h2 className="font-extrabold text-[#211245] text-base">{sec.title}</h2>
            <div className="divide-y divide-[#EFE9F9]">
              {sec.items.map((item) => (
                <div key={item.label} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#211245]">{item.label}</div>
                    <div className="text-xs text-[#665888]">{item.detail}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.target)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                      item.ready
                        ? 'bg-[#D5F0E3] text-[#1D5E46]'
                        : 'tg-btn-soft text-[#211245]'
                    }`}
                  >
                    {item.ready ? 'Siap' : 'Lengkapi'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

/* ==================== CETAK DAN UNDUH ==================== */
export const CetakUnduhView: React.FC<{ onNavigate: (page: NavPage) => void }> = ({ onNavigate }) => {
  const col1: { label: string; target: NavPage }[] = [
    { label: 'Kalender pendidikan', target: 'kalender' },
    { label: 'Analisis minggu efektif', target: 'minggu' },
    { label: 'Perumusan tujuan pembelajaran', target: 'materi' },
    { label: 'Alur tujuan pembelajaran (ATP)', target: 'atp' },
    { label: 'Program tahunan (Prota)', target: 'atp' },
    { label: 'Program semester (Promes)', target: 'atp' },
    { label: 'Kriteria ketercapaian (KKTP)', target: 'iktp' },
    { label: 'Modul ajar / PPM, LKPD & soal', target: 'perangkat' },
  ];
  const col2: { label: string; target: NavPage }[] = [
    { label: 'Rekap presensi murid', target: 'jurnal' },
    { label: 'Jurnal mengajar', target: 'jurnal' },
    { label: 'Daftar nilai dan asesmen', target: 'nilai' },
    { label: 'Analisis butir soal', target: 'analisis' },
    { label: 'Program remedial dan pengayaan', target: 'remedial' },
    { label: 'Rekap nilai dan deskripsi rapor', target: 'rapor' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Print3DIcon size={44} />}
        title="Cetak dan unduh"
        subtitle="Setiap dokumen bisa dicetak, disimpan sebagai PDF, atau diunduh ke Word"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="tg-surface rounded-[24px] p-5 space-y-2">
          <h2 className="font-extrabold text-[#211245] text-base mb-2">Perencanaan kelas</h2>
          <div className="divide-y divide-[#EFE9F9]">
            {col1.map((it) => (
              <div key={it.label} className="py-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[#211245]">{it.label}</span>
                <button
                  type="button"
                  onClick={() => onNavigate(it.target)}
                  className="tg-btn-soft px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Buka
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="tg-surface rounded-[24px] p-5 space-y-2">
          <h2 className="font-extrabold text-[#211245] text-base mb-2">Pelaksanaan dan nilai</h2>
          <div className="divide-y divide-[#EFE9F9]">
            {col2.map((it) => (
              <div key={it.label} className="py-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[#211245]">{it.label}</span>
                <button
                  type="button"
                  onClick={() => onNavigate(it.target)}
                  className="tg-btn-soft px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Buka
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

/* ==================== ATURAN TP DAN SUMBER ==================== */
export const AturanSumberView: React.FC = () => (
  <div className="space-y-5">
    <PageHeader
      icon={<RuleBook3DIcon size={44} />}
      title="Aturan TP dan sumber"
      subtitle="Dasar kurikulum yang dipakai aplikasi untuk menyusun dan memeriksa TP"
    />

    <section className="tg-surface rounded-[24px] p-6 space-y-5">
      <div>
        <h2 className="font-extrabold text-lg text-[#211245] mb-3">Dari CP ke TP</h2>
        <div className="divide-y divide-[#EFE9F9] text-sm space-y-2">
          {[
            {
              title: 'TP memuat dua komponen',
              desc: 'Kompetensi (kemampuan yang ditunjukkan murid) dan lingkup materi (konten serta konsep utamanya), dirumuskan memakai kata kerja operasional.',
            },
            {
              title: 'Keterampilan proses tidak dipisah',
              desc: 'Pemahaman konsep dan keterampilan proses disampaikan sebagai satu kesatuan, bukan sebagai TP yang terpisah.',
            },
            {
              title: 'ATP adalah TP yang diurutkan',
              desc: 'Urutannya dapat dari konkret ke abstrak, mudah ke sulit, atau mengikuti prosedur eksperimen yang logis.',
            },
            {
              title: 'KKTP memakai rubrik Taksonomi SOLO',
              desc: 'Prastruktural, Unistruktural, Multistruktural, Relasional (batas tercapai), dan Abstrak Diperluas selaras Panduan Pembelajaran dan Asesmen.',
            },
          ].map((rule) => (
            <div key={rule.title} className="pt-3 first:pt-0">
              <div className="font-bold text-[#211245]">{rule.title}</div>
              <p className="text-xs text-[#5B4D7A] mt-0.5 leading-relaxed">{rule.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-[#EAE2F6]">
        <h2 className="font-extrabold text-lg text-[#211245] mb-3">Sumber Rujukan Resmi</h2>
        <ul className="space-y-2 text-sm text-[#352659] list-disc list-inside">
          <li>Panduan Pembelajaran dan Asesmen Kurikulum Merdeka (Kemendikbudristek, edisi revisi terbaru).</li>
          <li>Keputusan Kepala BSKAP tentang Capaian Pembelajaran pada Pendidikan Anak Usia Dini, Jenjang Pendidikan Dasar, dan Menengah.</li>
          <li>Permendikdasmen tentang Standar Proses Pendidikan Dasar dan Menengah.</li>
          <li>Buku Siswa & Buku Panduan Guru Kemendikbudristek sesuai mata pelajaran dan fase.</li>
        </ul>
      </div>
    </section>
  </div>
);
