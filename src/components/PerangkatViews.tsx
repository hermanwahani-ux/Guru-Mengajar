import React, { useState } from 'react';
import {
  AppState,
  LKPDDoc,
  ModulAjar,
  NavPage,
  PPMDoc,
  QuizBank,
  QuizQuestion,
} from '../types';
import { PageHeader } from './PageHeader';
import { Doc3DIcon } from './Icons';
import { KopSurat, PrintPreviewShell, SignatureFooter } from './KopSurat';
import { generateWithAI, uid } from '../lib/ai';
import { copyText, downloadDoc, escapeHtml } from '../lib/export';
import {
  Loader2,
  Sparkles,
  FileText,
  Copy,
  Send,
  LockOpen,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  Scale,
  FileCheck2,
  Layers,
} from 'lucide-react';

interface Props {
  state: AppState;
  updateState: (fn: (prev: AppState) => AppState) => void;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
  onNavigate: (page: NavPage) => void;
  onOpenAnalysis: (quizId: string) => void;
}

type DocRowKey =
  | 'modul'
  | 'ppm'
  | 'lkpd'
  | 'soal'
  | 'kisi'
  | 'kunci'
  | 'rubrik_solo'
  | 'penskoran'
  | 'berkas_lengkap';

const SOLO_RUBRIC_LEVELS = [
  {
    level: 'Prastruktural',
    skor: '0',
    bobot: '0–40',
    kriteria: 'Belum memahami konsep dasar atau jawaban tidak relevan dengan pertanyaan.',
  },
  {
    level: 'Unistruktural',
    skor: '1',
    bobot: '41–60',
    kriteria: 'Menyebutkan satu fakta, rumus, atau bagian sederhana secara tepat.',
  },
  {
    level: 'Multistruktural',
    skor: '2',
    bobot: '61–74',
    kriteria: 'Menyebutkan beberapa fakta atau langkah benar, tetapi belum menghubungkannya.',
  },
  {
    level: 'Relasional',
    skor: '3',
    bobot: '75–89',
    kriteria: 'Menghubungkan konsep, data, dan prinsip secara utuh (Batas tercapai / KKTP).',
  },
  {
    level: 'Abstrak diperluas',
    skor: '4',
    bobot: '90–100',
    kriteria: 'Menggeneralisasi konsep ke situasi baru, memprediksi, atau mengevaluasi solusi.',
  },
];

export const PerangkatViews: React.FC<Props> = ({
  state,
  updateState,
  notify,
  onNavigate,
  onOpenAnalysis,
}) => {
  const [selectedTpId, setSelectedTpId] = useState(state.materiList[0]?.id || '');
  const [openDoc, setOpenDoc] = useState<DocRowKey | null>(null);
  const [showKeyInline, setShowKeyInline] = useState(false);
  const [customModel, setCustomModel] = useState('Problem Based Learning (PBL)');
  const [jumlahSoal, setJumlahSoal] = useState(6);
  const [loadingKey, setLoadingKey] = useState<DocRowKey | null>(null);

  const activeTp = state.materiList.find((m) => m.id === selectedTpId) || state.materiList[0];
  const activeModul = state.modulAjarList.find((m) => m.kodeTp === activeTp?.kode);
  const activePpm = state.ppmList.find((p) => p.kodeTp === activeTp?.kode);
  const activeLkpd = state.lkpdList.find((l) => l.kodeTp === activeTp?.kode);
  const activeQuiz = state.quizBanks.find((q) => q.kodeTp === activeTp?.kode);
  const activeIktp = state.iktpList.find((i) => i.kodeTp === activeTp?.kode);

  const todayISO = () => new Date().toISOString().slice(0, 10);

  const handleGenerate = async (target: 'modul' | 'ppm' | 'lkpd' | 'soal') => {
    if (!activeTp) {
      notify('error', 'Tambahkan minimal satu Materi & TP terlebih dahulu.');
      return;
    }
    setLoadingKey(target);
    try {
      const baseParams = {
        kodeTp: activeTp.kode,
        materi: activeTp.materiPokok,
        tp: activeTp.tujuanPembelajaran,
        alokasiJp: `${activeTp.alokasiJp} JP`,
        model: customModel,
      };

      if (target === 'modul') {
        const res = await generateWithAI<Omit<ModulAjar, 'id' | 'dibaca' | 'updatedAt'>>(
          'modul_ajar',
          state.profile,
          baseParams
        );
        const doc: ModulAjar = {
          ...res,
          id: uid('mod'),
          kodeTp: activeTp.kode,
          dibaca: true,
          updatedAt: todayISO(),
        };
        updateState((prev) => ({
          ...prev,
          modulAjarList: [doc, ...prev.modulAjarList.filter((m) => m.kodeTp !== activeTp.kode)],
        }));
        notify('success', `Modul Ajar "${activeTp.materiPokok}" selesai dibuat.`);
      } else if (target === 'ppm') {
        const res = await generateWithAI<Omit<PPMDoc, 'id' | 'kodeTp' | 'updatedAt'>>(
          'ppm',
          state.profile,
          baseParams
        );
        const doc: PPMDoc = {
          ...res,
          id: uid('ppm'),
          kodeTp: activeTp.kode,
          updatedAt: todayISO(),
        };
        updateState((prev) => ({
          ...prev,
          ppmList: [doc, ...prev.ppmList.filter((p) => p.kodeTp !== activeTp.kode)],
        }));
        notify('success', `PPM "${activeTp.materiPokok}" selesai dibuat.`);
      } else if (target === 'lkpd') {
        const res = await generateWithAI<Omit<LKPDDoc, 'id' | 'kodeTp' | 'updatedAt'>>(
          'lkpd',
          state.profile,
          baseParams
        );
        const doc: LKPDDoc = {
          ...res,
          id: uid('lkpd'),
          kodeTp: activeTp.kode,
          updatedAt: todayISO(),
        };
        updateState((prev) => ({
          ...prev,
          lkpdList: [doc, ...prev.lkpdList.filter((l) => l.kodeTp !== activeTp.kode)],
        }));
        notify('success', `LKPD "${activeTp.materiPokok}" selesai dibuat.`);
      } else if (target === 'soal') {
        const res = await generateWithAI<{
          judulPaket: string;
          questions: Omit<QuizQuestion, 'id'>[];
        }>('soal_kunci', state.profile, { ...baseParams, jumlah: jumlahSoal });

        const bank: QuizBank = {
          id: uid('qb'),
          judulPaket: res.judulPaket || `Soal Sumatif ${activeTp.materiPokok}`,
          kodeTp: activeTp.kode,
          updatedAt: todayISO(),
          questions: (res.questions || []).map((q) => {
            const k = (q.kunci || 'A').trim().toUpperCase()[0];
            const validK: 'A' | 'B' | 'C' | 'D' =
              k === 'B' || k === 'C' || k === 'D' ? k : 'A';
            return { ...q, id: uid('q'), kunci: validK };
          }),
        };
        updateState((prev) => ({
          ...prev,
          quizBanks: [bank, ...prev.quizBanks.filter((b) => b.kodeTp !== activeTp.kode)],
        }));
        notify('success', `${bank.questions.length} butir soal, kisi-kisi, dan kunci selesai dibuat.`);
      }
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingKey(null);
    }
  };

  const sendToAnalysis = (bank: QuizBank) => {
    const targetClass = state.classes[0];
    if (!targetClass) {
      notify('error', 'Buat kelas terlebih dahulu.');
      return;
    }
    const newId = uid('aq');
    updateState((prev) => ({
      ...prev,
      analysisQuizzes: [
        {
          id: newId,
          judul: bank.judulPaket,
          classId: targetClass.id,
          tanggal:
            state.profile.tanggalAktif.split(',').slice(1).join(',').trim() || todayISO(),
          kodeTp: bank.kodeTp,
          questions: bank.questions,
          answers: {},
        },
        ...prev.analysisQuizzes,
      ],
    }));
    onOpenAnalysis(newId);
    onNavigate('analisis');
    notify('success', `Paket "${bank.judulPaket}" dikirim ke Analisis butir soal.`);
  };

  const exportDocWord = (key: DocRowKey) => {
    if (!activeTp) return;
    const kopHtml = `<div style="text-align:center;border-bottom:2px solid #482B91;padding-bottom:8px;margin-bottom:14px;">
      <div style="font-size:11px;font-weight:bold;">${escapeHtml(state.profile.instansiKop || 'DINAS PENDIDIKAN')}</div>
      <div style="font-size:16px;font-weight:bold;">${escapeHtml(state.profile.sekolah)}</div>
      <div style="font-size:10px;">${escapeHtml(state.profile.alamatSekolah || '')}</div>
    </div>`;

    if (key === 'modul' && activeModul) {
      const m = activeModul;
      const body = `${kopHtml}
        <h1>${escapeHtml(m.judul)}</h1>
        <p><strong>Mapel:</strong> ${escapeHtml(state.profile.mapel)} | <strong>Kelas/Fase:</strong> ${escapeHtml(state.profile.kelas)}/${escapeHtml(state.profile.fase)} | <strong>Alokasi:</strong> ${escapeHtml(m.alokasiWaktu)}</p>
        <h2>A. Informasi Umum</h2>
        <table>
          <tr><th width="30%">Kompetensi Awal</th><td>${escapeHtml(m.kompetensiAwal)}</td></tr>
          <tr><th>Model Pembelajaran</th><td>${escapeHtml(m.modelPembelajaran)}</td></tr>
          <tr><th>Target Peserta Didik</th><td>${escapeHtml(m.targetPesertaDidik)}</td></tr>
          <tr><th>Profil Pelajar Pancasila</th><td>${escapeHtml(m.profilPelajarPancasila.join(', '))}</td></tr>
          <tr><th>Sarana & Prasarana</th><td>${escapeHtml(m.saranaPrasarana.join(', '))}</td></tr>
        </table>
        <h2>B. Komponen Inti</h2>
        <p><strong>Pemahaman Bermakna:</strong> ${escapeHtml(m.pemahamanBermakna)}</p>
        <h3>Pertanyaan Pemantik</h3><ul>${m.pertanyaanPemantik.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}</ul>
        <h3>Pendahuluan</h3><p>${escapeHtml(m.kegiatanPendahuluan)}</p>
        <h3>Kegiatan Inti</h3>
        <table><thead><tr><th>Tahap</th><th>Aktivitas</th><th>Durasi</th></tr></thead><tbody>
          ${m.kegiatanInti.map((k) => `<tr><td><strong>${escapeHtml(k.tahap)}</strong></td><td>${escapeHtml(k.aktivitas)}</td><td>${escapeHtml(k.durasi)}</td></tr>`).join('')}
        </tbody></table>
        <h3>Penutup</h3><p>${escapeHtml(m.kegiatanPenutup)}</p>
        <h3>Diferensiasi</h3><ul><li><strong>Konten:</strong> ${escapeHtml(m.diferensiasi.konten)}</li><li><strong>Proses:</strong> ${escapeHtml(m.diferensiasi.proses)}</li><li><strong>Produk:</strong> ${escapeHtml(m.diferensiasi.produk)}</li></ul>
        <h3>Asesmen</h3><ul><li><strong>Diagnostik:</strong> ${escapeHtml(m.asesmen.diagnostik)}</li><li><strong>Formatif:</strong> ${escapeHtml(m.asesmen.formatif)}</li><li><strong>Sumatif:</strong> ${escapeHtml(m.asesmen.sumatif)}</li></ul>`;
      downloadDoc(`Modul_Ajar_TP_${m.kodeTp}.doc`, m.judul, body);
    } else if (key === 'ppm' && activePpm) {
      const p = activePpm;
      const body = `${kopHtml}
        <h1>${escapeHtml(p.judul)}</h1>
        <p><strong>Dimensi Profil Lulusan:</strong> ${escapeHtml(p.dimensiProfilLulusan.join(', '))}</p>
        <h2>Prinsip Pembelajaran Mendalam</h2>
        <table>
          <tr><th>Berkesadaran (Mindful)</th><td>${escapeHtml(p.prinsipMindful)}</td></tr>
          <tr><th>Bermakna (Meaningful)</th><td>${escapeHtml(p.prinsipMeaningful)}</td></tr>
          <tr><th>Menggembirakan (Joyful)</th><td>${escapeHtml(p.prinsipJoyful)}</td></tr>
        </table>
        <h2>Pengalaman Belajar</h2>
        <p><strong>1. Memahami:</strong> ${escapeHtml(p.tahapMemahami)}</p>
        <p><strong>2. Mengaplikasi:</strong> ${escapeHtml(p.tahapMengaplikasi)}</p>
        <p><strong>3. Merefleksi:</strong> ${escapeHtml(p.tahapMerefleksi)}</p>
        <p><strong>Asesmen Autentik:</strong> ${escapeHtml(p.asesmenAutentik)}</p>`;
      downloadDoc(`PPM_TP_${p.kodeTp}.doc`, p.judul, body);
    } else if (key === 'lkpd' && activeLkpd) {
      const l = activeLkpd;
      const body = `${kopHtml}
        <h1>${escapeHtml(l.judul)}</h1>
        <p><strong>Nama / Kelompok:</strong> .......................... &nbsp; <strong>Kelas:</strong> ${escapeHtml(state.profile.kelas)} &nbsp; <strong>Estimasi:</strong> ${escapeHtml(l.estimasiWaktu)}</p>
        <p><strong>Tujuan Aktivitas:</strong> ${escapeHtml(l.tujuanAktivitas)}</p>
        <h2>Petunjuk Kerja</h2><ol>${l.petunjuk.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ol>
        <h2>Alat dan Bahan</h2><ul>${l.alatDanBahan.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
        <h2>Langkah Kerja</h2><ol>${l.langkahKerja.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
        <h2>Tabel Pengamatan</h2>
        <table><thead><tr>${l.kolomTabel.map((k) => `<th>${escapeHtml(k)}</th>`).join('')}</tr></thead><tbody>
          ${l.barisTabelPanduan.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}
        </tbody></table>
        <h2>Pertanyaan Diskusi</h2><ol>${l.pertanyaanDiskusi.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}</ol>
        <p><strong>Kesimpulan:</strong> ${escapeHtml(l.panduanKesimpulan)}</p>`;
      downloadDoc(`LKPD_TP_${l.kodeTp}.doc`, l.judul, body);
    } else if (activeQuiz) {
      const qHtml = activeQuiz.questions
        .map(
          (q, i) => `<p><strong>${i + 1}. ${escapeHtml(q.pertanyaan)}</strong><br/>
          A. ${escapeHtml(q.opsiA)}<br/>B. ${escapeHtml(q.opsiB)}<br/>C. ${escapeHtml(q.opsiC)}<br/>D. ${escapeHtml(q.opsiD)}</p>`
        )
        .join('');
      const kHtml = `<h2>Kunci Jawaban & Pembahasan</h2><ol>${activeQuiz.questions
        .map((q) => `<li><strong>${q.kunci}</strong> — ${escapeHtml(q.pembahasan)}</li>`)
        .join('')}</ol>`;
      const kisiHtml = `<h2>Kisi-Kisi Soal</h2><table><thead><tr><th>No</th><th>Indikator</th><th>Level</th><th>Kunci</th></tr></thead><tbody>${activeQuiz.questions
        .map((q, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(q.indikator)}</td><td>${escapeHtml(q.levelKognitif)}</td><td>${q.kunci}</td></tr>`)
        .join('')}</tbody></table>`;
      const body =
        key === 'kisi'
          ? `${kopHtml}<h1>Kisi-Kisi Soal: ${escapeHtml(activeQuiz.judulPaket)}</h1>${kisiHtml}`
          : key === 'kunci'
            ? `${kopHtml}<h1>Kunci Jawaban: ${escapeHtml(activeQuiz.judulPaket)}</h1>${kHtml}`
            : `${kopHtml}<h1>${escapeHtml(activeQuiz.judulPaket)}</h1>${qHtml}${kisiHtml}${kHtml}`;
      downloadDoc(`Perangkat_Soal_TP_${activeQuiz.kodeTp}.doc`, activeQuiz.judulPaket, body);
    } else {
      const body = `${kopHtml}<h1>Rubrik & Pedoman Penskoran TP ${escapeHtml(activeTp.kode)}</h1>
        <table><thead><tr><th>Level SOLO</th><th>Skor</th><th>Rentang</th><th>Kriteria</th></tr></thead><tbody>
        ${SOLO_RUBRIC_LEVELS.map((r) => `<tr><td>${escapeHtml(r.level)}</td><td>${r.skor}</td><td>${r.bobot}</td><td>${escapeHtml(r.kriteria)}</td></tr>`).join('')}
        </tbody></table>`;
      downloadDoc(`Rubrik_SOLO_TP_${activeTp.kode}.doc`, `Rubrik SOLO TP ${activeTp.kode}`, body);
    }
    notify('success', 'Dokumen berhasil diunduh sebagai file Word (.doc).');
  };

  // Document checklist rows matching the uploaded video!
  const docRows: {
    key: DocRowKey;
    label: string;
    desc: string;
    ready: boolean;
    hasKeyToggle?: boolean;
    genTarget?: 'modul' | 'ppm' | 'lkpd' | 'soal';
    icon: React.ReactNode;
  }[] = [
    {
      key: 'ppm',
      label: 'PPM',
      desc: activePpm ? `${activePpm.judul} · Diperbarui ${activePpm.updatedAt}` : 'Perencanaan Pembelajaran Mendalam belum dibuat',
      ready: Boolean(activePpm),
      genTarget: 'ppm',
      icon: <Layers className="w-4 h-4 text-[#482B91]" />,
    },
    {
      key: 'lkpd',
      label: 'LKPD pertemuan 1',
      desc: activeLkpd ? `${activeLkpd.judul} · ${activeLkpd.estimasiWaktu}` : 'Lembar kerja peserta didik belum dibuat',
      ready: Boolean(activeLkpd),
      genTarget: 'lkpd',
      icon: <ClipboardList className="w-4 h-4 text-[#27684F]" />,
    },
    {
      key: 'soal',
      label: 'Soal sumatif',
      desc: activeQuiz ? `${activeQuiz.questions.length} butir pilihan ganda siap cetak` : 'Belum ada paket soal sumatif',
      ready: Boolean(activeQuiz),
      hasKeyToggle: Boolean(activeQuiz),
      genTarget: 'soal',
      icon: <FileText className="w-4 h-4 text-[#482B91]" />,
    },
    {
      key: 'kisi',
      label: 'Kisi-kisi soal',
      desc: activeQuiz ? `Tabel kisi-kisi ${activeQuiz.questions.length} indikator & level kognitif` : 'Tersedia otomatis setelah soal dibuat',
      ready: Boolean(activeQuiz),
      genTarget: 'soal',
      icon: <FileCheck2 className="w-4 h-4 text-[#5A4989]" />,
    },
    {
      key: 'kunci',
      label: 'Kunci jawaban',
      desc: activeQuiz ? `Kunci jawaban & pembahasan lengkap ${activeQuiz.questions.length} butir` : 'Tersedia otomatis setelah soal dibuat',
      ready: Boolean(activeQuiz),
      genTarget: 'soal',
      icon: <KeyRound className="w-4 h-4 text-[#8A6417]" />,
    },
    {
      key: 'rubrik_solo',
      label: 'Rubrik soal uraian (SOLO)',
      desc: `5 tingkat Taksonomi SOLO (Prastruktural s.d. Abstrak diperluas) · KKTP ${activeIktp?.nilaiMinTuntas ?? state.profile.kktpDefault}`,
      ready: true,
      icon: <Scale className="w-4 h-4 text-[#482B91]" />,
    },
    {
      key: 'penskoran',
      label: 'Pedoman penskoran',
      desc: activeQuiz
        ? `Rumus skor akhir & konversi nilai dari ${activeQuiz.questions.length} butir soal`
        : 'Pedoman pembobotan skor dan predikat ketercapaian TP',
      ready: true,
      icon: <CheckCircle2 className="w-4 h-4 text-[#27684F]" />,
    },
    {
      key: 'berkas_lengkap',
      label: 'Berkas soal lengkap',
      desc: activeQuiz ? 'Gabungan naskah soal, kisi-kisi, kunci, dan rubrik dalam satu dokumen cetak' : 'Buat soal terlebih dahulu untuk menggabungkan berkas',
      ready: Boolean(activeQuiz),
      genTarget: 'soal',
      icon: <Doc3DIcon size={20} />,
    },
    {
      key: 'modul',
      label: 'Modul ajar lengkap',
      desc: activeModul ? `${activeModul.judul} · ${activeModul.alokasiWaktu}` : 'Modul ajar Kurikulum Merdeka (Informasi Umum, Inti, Lampiran)',
      ready: Boolean(activeModul),
      genTarget: 'modul',
      icon: <BookOpen className="w-4 h-4 text-[#6D4EC2]" />,
    },
  ];

  // ============== PRINT PREVIEW MODE ==============
  if (openDoc && activeTp) {
    const docTitles: Record<DocRowKey, string> = {
      modul: `MODUL AJAR — ${activeTp.materiPokok}`,
      ppm: `PERENCANAAN PEMBELAJARAN MENDALAM (PPM)`,
      lkpd: `LEMBAR KERJA PESERTA DIDIK (LKPD)`,
      soal: `SOAL SUMATIF — TP ${activeTp.kode}`,
      kisi: `KISI-KISI SOAL — TP ${activeTp.kode}`,
      kunci: `KUNCI JAWABAN & PEMBAHASAN — TP ${activeTp.kode}`,
      rubrik_solo: `RUBRIK SOAL URAIAN (TAKSONOMI SOLO)`,
      penskoran: `PEDOMAN PENSKORAN — TP ${activeTp.kode}`,
      berkas_lengkap: `BERKAS SOAL LENGKAP — TP ${activeTp.kode}`,
    };

    return (
      <PrintPreviewShell
        onBack={() => setOpenDoc(null)}
        onExportWord={() => exportDocWord(openDoc)}
      >
        <KopSurat
          profile={state.profile}
          title={docTitles[openDoc]}
          subtitle={`${state.profile.mapel} · Kelas ${state.profile.kelas} (Fase ${state.profile.fase}) · Semester ${state.profile.semester} ${state.profile.tahunAjaran}`}
        />

        <div
          className="text-sm text-[#211245] space-y-5 outline-none"
          contentEditable
          suppressContentEditableWarning
        >
          {/* Metadata table */}
          <table className="w-full text-xs border border-[#D9CEF0]">
            <tbody>
              <tr>
                <td className="border border-[#D9CEF0] bg-[#F6F2FC] px-3 py-1.5 font-bold w-40">Tujuan Pembelajaran</td>
                <td className="border border-[#D9CEF0] px-3 py-1.5">
                  <strong>TP {activeTp.kode}:</strong> {activeTp.tujuanPembelajaran}
                </td>
              </tr>
              <tr>
                <td className="border border-[#D9CEF0] bg-[#F6F2FC] px-3 py-1.5 font-bold">Materi Pokok / JP</td>
                <td className="border border-[#D9CEF0] px-3 py-1.5">
                  {activeTp.materiPokok} ({activeTp.alokasiJp} JP) · Elemen: {activeTp.elemen}
                </td>
              </tr>
            </tbody>
          </table>

          {/* MODUL AJAR */}
          {openDoc === 'modul' && activeModul && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div><strong>Kompetensi Awal:</strong> {activeModul.kompetensiAwal}</div>
                <div><strong>Model & Target:</strong> {activeModul.modelPembelajaran} — {activeModul.targetPesertaDidik}</div>
                <div><strong>Profil Pelajar Pancasila:</strong> {activeModul.profilPelajarPancasila.join(', ')}</div>
                <div><strong>Sarana & Prasarana:</strong> {activeModul.saranaPrasarana.join(', ')}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F5FD] border border-[#E5DDF4] text-xs">
                <strong>Pemahaman Bermakna:</strong> {activeModul.pemahamanBermakna}
              </div>
              <div className="text-xs">
                <strong>Pertanyaan Pemantik:</strong>
                <ol className="list-decimal list-inside mt-1 space-y-0.5">
                  {activeModul.pertanyaanPemantik.map((q, i) => <li key={i}>{q}</li>)}
                </ol>
              </div>
              <div className="text-xs space-y-2">
                <div><strong>1. Pendahuluan:</strong> {activeModul.kegiatanPendahuluan}</div>
                <table className="w-full text-xs border border-[#D9CEF0]">
                  <thead>
                    <tr className="bg-[#F2ECFA]">
                      <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left w-40">Tahap Inti</th>
                      <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Aktivitas</th>
                      <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-right w-20">Durasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeModul.kegiatanInti.map((k, i) => (
                      <tr key={i}>
                        <td className="border border-[#D9CEF0] px-2.5 py-1.5 font-bold">{k.tahap}</td>
                        <td className="border border-[#D9CEF0] px-2.5 py-1.5">{k.aktivitas}</td>
                        <td className="border border-[#D9CEF0] px-2.5 py-1.5 text-right tabular-nums">{k.durasi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div><strong>3. Penutup:</strong> {activeModul.kegiatanPenutup}</div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-[#F8F5FD] border border-[#E5DDF4]"><strong>Diferensiasi Konten:</strong> {activeModul.diferensiasi.konten}</div>
                <div className="p-2.5 rounded-xl bg-[#F8F5FD] border border-[#E5DDF4]"><strong>Diferensiasi Proses:</strong> {activeModul.diferensiasi.proses}</div>
                <div className="p-2.5 rounded-xl bg-[#F8F5FD] border border-[#E5DDF4]"><strong>Diferensiasi Produk:</strong> {activeModul.diferensiasi.produk}</div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div><strong>Diagnostik:</strong> {activeModul.asesmen.diagnostik}</div>
                <div><strong>Formatif:</strong> {activeModul.asesmen.formatif}</div>
                <div><strong>Sumatif:</strong> {activeModul.asesmen.sumatif}</div>
              </div>
              <div className="text-xs">
                <strong>Remedial & Pengayaan:</strong> {activeModul.remedialPengayaan}
              </div>
            </div>
          )}

          {/* PPM */}
          {openDoc === 'ppm' && activePpm && (
            <div className="space-y-4 text-xs">
              <div><strong>Dimensi Profil Lulusan:</strong> {activePpm.dimensiProfilLulusan.join(' · ')}</div>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-[#F3EEFB] border border-[#DED2F3]">
                  <div className="font-bold text-[#482B91] mb-1">Berkesadaran (Mindful)</div>
                  <p>{activePpm.prinsipMindful}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#EDF7F2] border border-[#C6E4D8]">
                  <div className="font-bold text-[#27684F] mb-1">Bermakna (Meaningful)</div>
                  <p>{activePpm.prinsipMeaningful}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FDF7E8] border border-[#F0DFB6]">
                  <div className="font-bold text-[#8A6417] mb-1">Menggembirakan (Joyful)</div>
                  <p>{activePpm.prinsipJoyful}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><strong>Praktik Pedagogis:</strong> {activePpm.praktikPedagogis}</div>
                <div><strong>Kemitraan Pembelajaran:</strong> {activePpm.kemitraanPembelajaran}</div>
                <div><strong>Lingkungan Pembelajaran:</strong> {activePpm.lingkunganPembelajaran}</div>
                <div><strong>Pemanfaatan Digital:</strong> {activePpm.pemanfaatanDigital}</div>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[#EAE2F6]">
                <div className="font-bold text-sm">Pengalaman Belajar</div>
                <p><strong>1. Memahami:</strong> {activePpm.tahapMemahami}</p>
                <p><strong>2. Mengaplikasi:</strong> {activePpm.tahapMengaplikasi}</p>
                <p><strong>3. Merefleksi:</strong> {activePpm.tahapMerefleksi}</p>
                <p><strong>Asesmen Autentik:</strong> {activePpm.asesmenAutentik}</p>
              </div>
            </div>
          )}

          {/* LKPD */}
          {openDoc === 'lkpd' && activeLkpd && (
            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl border border-dashed border-[#BFAEE0] flex flex-wrap gap-6">
                <span><strong>Nama / Kelompok:</strong> ________________________</span>
                <span><strong>Kelas:</strong> {state.profile.kelas}</span>
                <span><strong>Tanggal:</strong> ______________</span>
                <span><strong>Estimasi:</strong> {activeLkpd.estimasiWaktu}</span>
              </div>
              <p><strong>Tujuan Aktivitas:</strong> {activeLkpd.tujuanAktivitas}</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <strong>Petunjuk Kerja:</strong>
                  <ol className="list-decimal list-inside mt-1 space-y-0.5">
                    {activeLkpd.petunjuk.map((p, i) => <li key={i}>{p}</li>)}
                  </ol>
                </div>
                <div>
                  <strong>Alat dan Bahan:</strong>
                  <ul className="list-disc list-inside mt-1 space-y-0.5">
                    {activeLkpd.alatDanBahan.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
              </div>
              <div>
                <strong>Langkah Kerja:</strong>
                <ol className="list-decimal list-inside mt-1 space-y-0.5">
                  {activeLkpd.langkahKerja.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </div>
              <div>
                <strong className="block mb-1">Tabel Pengamatan:</strong>
                <table className="w-full border border-[#C9BBE5]">
                  <thead>
                    <tr className="bg-[#F2ECFA]">
                      {activeLkpd.kolomTabel.map((k, i) => (
                        <th key={i} className="border border-[#C9BBE5] px-2.5 py-1.5 text-left">{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeLkpd.barisTabelPanduan.map((r, ri) => (
                      <tr key={ri}>
                        {r.map((c, ci) => (
                          <td key={ci} className="border border-[#C9BBE5] px-2.5 py-2">{c}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <strong>Pertanyaan Diskusi:</strong>
                <ol className="list-decimal list-inside mt-1 space-y-2">
                  {activeLkpd.pertanyaanDiskusi.map((q, i) => (
                    <li key={i}>{q}<div className="h-6 border-b border-dotted border-[#C9BBE5] ml-4" /></li>
                  ))}
                </ol>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F5FD] border border-[#E5DDF4]">
                <strong>Kesimpulan:</strong> {activeLkpd.panduanKesimpulan}
              </div>
            </div>
          )}

          {/* SOAL / BERKAS LENGKAP */}
          {(openDoc === 'soal' || openDoc === 'berkas_lengkap') && activeQuiz && (
            <div className="space-y-4 text-xs">
              <div className="space-y-3">
                {activeQuiz.questions.map((q, i) => (
                  <div key={q.id} className="pb-2.5 border-b border-[#F1ECFA]">
                    <div className="font-bold text-[#211245] mb-1">
                      {i + 1}. {q.pertanyaan}
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 pl-4 text-[#352659]">
                      <div>A. {q.opsiA}</div>
                      <div>B. {q.opsiB}</div>
                      <div>C. {q.opsiC}</div>
                      <div>D. {q.opsiD}</div>
                    </div>
                    {(showKeyInline || openDoc === 'berkas_lengkap') && (
                      <div className="pl-4 mt-1 text-[#27684F]">
                        <strong>Kunci: {q.kunci}</strong> · {q.pembahasan}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* KISI-KISI */}
          {(openDoc === 'kisi' || openDoc === 'berkas_lengkap') && activeQuiz && (
            <div className="space-y-2 text-xs pt-2">
              <h3 className="font-extrabold text-sm text-[#211245] uppercase">Kisi-Kisi Soal</h3>
              <table className="w-full border border-[#D9CEF0]">
                <thead>
                  <tr className="bg-[#F2ECFA]">
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 w-12 text-center">No</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Indikator Soal</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left w-28">Level</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-center w-16">Kunci</th>
                  </tr>
                </thead>
                <tbody>
                  {activeQuiz.questions.map((q, i) => (
                    <tr key={q.id}>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5 text-center tabular-nums font-bold">{i + 1}</td>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5">{q.indikator}</td>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5">{q.levelKognitif}</td>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5 text-center font-bold">{q.kunci}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* KUNCI */}
          {(openDoc === 'kunci' || openDoc === 'berkas_lengkap') && activeQuiz && (
            <div className="space-y-2 text-xs pt-2">
              <h3 className="font-extrabold text-sm text-[#211245] uppercase">Kunci Jawaban dan Pembahasan</h3>
              <table className="w-full border border-[#D9CEF0]">
                <thead>
                  <tr className="bg-[#F2ECFA]">
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 w-12 text-center">No</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 w-16 text-center">Kunci</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Pembahasan</th>
                  </tr>
                </thead>
                <tbody>
                  {activeQuiz.questions.map((q, i) => (
                    <tr key={q.id}>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5 text-center tabular-nums font-bold">{i + 1}</td>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5 text-center font-extrabold text-[#27684F]">{q.kunci}</td>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5">{q.pembahasan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* RUBRIK SOLO */}
          {(openDoc === 'rubrik_solo' || openDoc === 'berkas_lengkap') && (
            <div className="space-y-2 text-xs pt-2">
              <h3 className="font-extrabold text-sm text-[#211245] uppercase">Rubrik Soal Uraian (Taksonomi SOLO)</h3>
              <table className="w-full border border-[#D9CEF0]">
                <thead>
                  <tr className="bg-[#F2ECFA]">
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Tingkat SOLO</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-center w-16">Skor</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-center w-24">Rentang</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Deskriptor Kinerja Murid</th>
                  </tr>
                </thead>
                <tbody>
                  {SOLO_RUBRIC_LEVELS.map((r) => (
                    <tr key={r.level} className={r.level === 'Relasional' ? 'bg-[#EDF7F2]' : ''}>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5 font-bold">{r.level}</td>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5 text-center tabular-nums font-bold">{r.skor}</td>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5 text-center tabular-nums">{r.bobot}</td>
                      <td className="border border-[#D9CEF0] px-2.5 py-1.5">{r.kriteria}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PEDOMAN PENSKORAN */}
          {(openDoc === 'penskoran' || openDoc === 'berkas_lengkap') && (
            <div className="space-y-2 text-xs pt-2">
              <h3 className="font-extrabold text-sm text-[#211245] uppercase">Pedoman Penskoran & Konversi Nilai</h3>
              <div className="p-3.5 rounded-xl bg-[#F8F5FD] border border-[#E5DDF4] space-y-1">
                <div>
                  <strong>Rumus Nilai Pilihan Ganda:</strong> (Jumlah Jawaban Benar ÷{' '}
                  {activeQuiz?.questions.length || 6}) × 100
                </div>
                <div>
                  <strong>Rumus Gabungan (PG + Uraian):</strong> (70% × Nilai PG) + (30% × (Skor SOLO ÷ 4 × 100))
                </div>
                <div>
                  <strong>Batas Ketercapaian (KKTP):</strong> {activeIktp?.nilaiMinTuntas ?? state.profile.kktpDefault} (Tingkat Relasional)
                </div>
              </div>
              <table className="w-full border border-[#D9CEF0]">
                <thead>
                  <tr className="bg-[#F2ECFA]">
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Rentang Nilai</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Predikat</th>
                    <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Tindak Lanjut</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5 tabular-nums font-bold">0 – 60</td>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5">Perlu bimbingan</td>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5">Pendampingan perorangan / kelompok kecil</td>
                  </tr>
                  <tr>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5 tabular-nums font-bold">61 – 74</td>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5">Cukup</td>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5">Tutor sebaya dan latihan penguatan konsep</td>
                  </tr>
                  <tr className="bg-[#EDF7F2]">
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5 tabular-nums font-bold">75 – 89</td>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5 font-bold text-[#27684F]">Baik (Tuntas)</td>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5">Penyelidikan mandiri pengayaan</td>
                  </tr>
                  <tr>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5 tabular-nums font-bold">90 – 100</td>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5 font-bold text-[#482B91]">Sangat baik</td>
                    <td className="border border-[#D9CEF0] px-2.5 py-1.5">Proyek kecil dan menjadi tutor sebaya</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        <SignatureFooter profile={state.profile} />

        {/* Quick bottom actions in preview */}
        {activeQuiz && (openDoc === 'soal' || openDoc === 'berkas_lengkap') && (
          <div className="no-print mt-6 pt-4 border-t border-[#EAE2F6] flex flex-wrap justify-between gap-2">
            <button
              type="button"
              onClick={async () => {
                const txt = activeQuiz.questions
                  .map((q, i) => `${i + 1}. ${q.pertanyaan}\nA. ${q.opsiA}\nB. ${q.opsiB}\nC. ${q.opsiC}\nD. ${q.opsiD}\nKunci: ${q.kunci}`)
                  .join('\n\n');
                const ok = await copyText(txt);
                notify(ok ? 'success' : 'error', ok ? 'Naskah soal disalin.' : 'Gagal menyalin.');
              }}
              className="tg-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Salin teks soal
            </button>
            <button
              type="button"
              onClick={() => sendToAnalysis(activeQuiz)}
              className="tg-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Kirim ke Analisis butir soal
            </button>
          </div>
        )}
      </PrintPreviewShell>
    );
  }

  // ============== MAIN PER-TP HUB LIST ==============
  return (
    <div>
      <PageHeader
        icon={<Doc3DIcon size={44} />}
        title="PPM, LKPD, soal"
        subtitle="Siap pakai dan terpisah untuk setiap TP, lengkap dengan kop surat dan generate otomatis"
        actions={
          activeQuiz ? (
            <button
              type="button"
              onClick={() => sendToAnalysis(activeQuiz)}
              className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Kirim ke analisis soal
            </button>
          ) : undefined
        }
      />

      {/* Selector Bar */}
      <section className="tg-surface rounded-[22px] p-4 sm:p-5 mb-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-6">
            <label className="block text-xs font-bold text-[#5B4D7A] mb-1">Pilih tujuan pembelajaran (TP)</label>
            <select
              value={selectedTpId}
              onChange={(e) => setSelectedTpId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm font-bold text-[#211245]"
            >
              {state.materiList.map((m) => (
                <option key={m.id} value={m.id}>
                  TP {m.kode} — {m.materiPokok} ({m.alokasiJp} JP)
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-4">
            <label className="block text-xs font-bold text-[#5B4D7A] mb-1">Model pembelajaran (untuk generate)</label>
            <input
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm text-[#211245]"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-[#5B4D7A] mb-1">Jumlah soal</label>
            <select
              value={jumlahSoal}
              onChange={(e) => setJumlahSoal(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm font-bold text-[#211245]"
            >
              <option value={5}>5 butir</option>
              <option value={6}>6 butir</option>
              <option value={8}>8 butir</option>
              <option value={10}>10 butir</option>
            </select>
          </div>
        </div>
        {activeTp && (
          <p className="mt-3 text-xs text-[#493B6B] bg-[#F8F5FD] border border-[#E7DFF5] rounded-xl px-3.5 py-2">
            <strong>TP {activeTp.kode}:</strong> {activeTp.tujuanPembelajaran}
          </p>
        )}
      </section>

      {/* Per-TP Checklist Rows matching the uploaded video */}
      <section className="tg-surface rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-2 border-b border-[#EAE2F6]">
          <div>
            <h2 className="text-base font-extrabold text-[#211245]">
              Berkas TP {activeTp?.kode}: {activeTp?.materiPokok}
            </h2>
            <p className="text-xs text-[#665888]">
              Klik <strong>Buka</strong> untuk melihat pratinjau cetak berkop surat atau <strong>Generate</strong> untuk membuat ulang otomatis.
            </p>
          </div>
          <div className="text-xs font-bold text-[#482B91] tabular-nums">
            {docRows.filter((r) => r.ready).length} / {docRows.length} siap
          </div>
        </div>

        <div className="divide-y divide-[#F0E9FA]">
          {docRows.map((row) => (
            <div
              key={row.key}
              className="py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#F5F0FC] border border-[#E5DDF4] flex items-center justify-center shrink-0">
                  {row.icon}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#211245]">{row.label}</span>
                    {row.ready ? (
                      <span className="text-[11px] font-bold text-[#27684F] bg-[#EDF7F2] px-2 py-0.5 rounded-full whitespace-nowrap">
                        Siap
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-[#8A6417] bg-[#FDF7E8] px-2 py-0.5 rounded-full whitespace-nowrap">
                        Belum ada
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#665888] truncate mt-0.5">{row.desc}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {row.genTarget && (
                  <button
                    type="button"
                    disabled={loadingKey !== null}
                    onClick={() => handleGenerate(row.genTarget!)}
                    className={`${
                      row.ready ? 'tg-btn-soft' : 'tg-btn-primary'
                    } inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer`}
                  >
                    {loadingKey === row.genTarget ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {row.ready ? 'Buat ulang' : 'Generate'}
                  </button>
                )}

                {row.hasKeyToggle && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowKeyInline(true);
                      setOpenDoc('kunci');
                    }}
                    className="tg-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Kunci
                  </button>
                )}

                {row.ready && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowKeyInline(false);
                      setOpenDoc(row.key);
                    }}
                    className="tg-btn-primary inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    <LockOpen className="w-3.5 h-3.5" />
                    Buka
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
