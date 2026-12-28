import React, { useMemo, useState } from 'react';
import { AnalysisQuiz, AppState, NavPage, QuizQuestion } from '../types';
import { QuizSearch3DIcon } from './Icons';
import { KopSurat, PrintPreviewShell, SignatureFooter } from './KopSurat';
import { computeItemAnalysis } from '../lib/itemAnalysis';
import { generateWithAI, uid } from '../lib/ai';
import { downloadCSV } from '../lib/export';
import {
  Loader2,
  Sparkles,
  Plus,
  Download,
  CheckCircle2,
  Trash2,
  Printer,
  ArrowRight,
} from 'lucide-react';

interface Props {
  state: AppState;
  updateState: (fn: (prev: AppState) => AppState) => void;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
  onNavigate: (page: NavPage) => void;
  activeQuizId: string;
  setActiveQuizId: (id: string) => void;
}

type AnalysisTab = 1 | 2 | 3 | 4;

export const AnalisisButirView: React.FC<Props> = ({
  state,
  updateState,
  notify,
  activeQuizId,
  setActiveQuizId,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');
  const [printOpen, setPrintOpen] = useState(false);
  const [tab, setTab] = useState<AnalysisTab>(3);
  const [loadingAI, setLoadingAI] = useState(false);

  const quiz =
    state.analysisQuizzes.find((q) => q.id === activeQuizId) ||
    state.analysisQuizzes[0];

  const schoolClass = state.classes.find((c) => c.id === quiz?.classId) || state.classes[0];

  const analysis = useMemo(() => {
    if (!quiz) return null;
    return computeItemAnalysis(quiz, schoolClass, state.profile.kktpDefault);
  }, [quiz, schoolClass, state.profile.kktpDefault]);

  const mutateQuiz = (fn: (q: AnalysisQuiz) => AnalysisQuiz) => {
    if (!quiz) return;
    updateState((prev) => ({
      ...prev,
      analysisQuizzes: prev.analysisQuizzes.map((x) => (x.id === quiz.id ? fn(x) : x)),
    }));
  };

  const setAnswer = (studentId: string, questionId: string, choice: string) => {
    mutateQuiz((q) => ({
      ...q,
      answers: {
        ...q.answers,
        [studentId]: {
          ...(q.answers[studentId] || {}),
          [questionId]: choice,
        },
      },
    }));
  };

  const handleFillDemoAnswers = () => {
    if (!quiz || !schoolClass) return;
    const opts: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
    const nextAnswers: Record<string, Record<string, string>> = {};
    schoolClass.students.forEach((s, si) => {
      const ability = si % 5 === 0 ? 0.92 : si % 4 === 0 ? 0.42 : si % 3 === 0 ? 0.65 : 0.78;
      nextAnswers[s.id] = {};
      quiz.questions.forEach((q, qi) => {
        const seedVal = ((si * 17 + qi * 13 + 7) % 100) / 100;
        if (seedVal < ability) {
          nextAnswers[s.id][q.id] = q.kunci;
        } else {
          const wrongs = opts.filter((o) => o !== q.kunci);
          nextAnswers[s.id][q.id] = wrongs[(si + qi) % wrongs.length];
        }
      });
    });
    mutateQuiz((q) => ({ ...q, answers: nextAnswers }));
    notify(
      'success',
      `Jawaban ${schoolClass.students.length} murid terisi. Lihat hasil di Tab 3.`
    );
  };

  const handleGenerateQuestions = async () => {
    if (!quiz) return;
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        judulPaket: string;
        questions: Omit<QuizQuestion, 'id'>[];
      }>('soal_kunci', state.profile, {
        materi: quiz.judul,
        jumlah: 6,
      });
      const qs: QuizQuestion[] = (res.questions || []).map((q) => {
        const k = (q.kunci || 'A').trim().toUpperCase()[0];
        const validK: 'A' | 'B' | 'C' | 'D' =
          k === 'B' || k === 'C' || k === 'D' ? k : 'A';
        return { ...q, id: uid('q'), kunci: validK };
      });
      mutateQuiz((prev) => ({
        ...prev,
        questions: qs,
        answers: {},
        aiRekomendasi: undefined,
      }));
      notify('success', `${qs.length} butir soal & kunci baru otomatis dibuat.`);
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleGenerateRekomendasi = async () => {
    if (!quiz || !analysis || analysis.totalPeserta < 4) return;
    setLoadingAI(true);
    try {
      const res = await generateWithAI<NonNullable<AnalysisQuiz['aiRekomendasi']>>(
        'analisis_rekomendasi',
        state.profile,
        {
          judulKuis: quiz.judul,
          statistik: analysis.itemStats.map((s) => ({
            nomor: s.nomor,
            p: s.p,
            kategoriP: s.kategoriP,
            d: s.d,
            kategoriD: s.kategoriD,
            status: s.status,
            indikator: s.indikator,
          })),
        }
      );
      mutateQuiz((q) => ({ ...q, aiRekomendasi: res }));
      notify('success', 'Rekomendasi perbaikan soal & tindak lanjut otomatis dibuat.');
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSendScoresToGradebook = () => {
    if (!quiz || !analysis || analysis.totalPeserta === 0) return;
    const scoreMap: Record<string, number | null> = {};
    analysis.studentResults.forEach((r) => {
      scoreMap[r.studentId] = r.nilai;
    });
    updateState((prev) => ({
      ...prev,
      assessments: [
        ...prev.assessments,
        {
          id: uid('asm'),
          judul: quiz.judul,
          jenis: 'Formatif',
          classId: quiz.classId,
          kodeTp: quiz.kodeTp,
          tanggal: new Date().toISOString().slice(0, 10),
          scores: scoreMap,
        },
      ],
    }));
    notify('success', `Nilai "${quiz.judul}" dikirim ke Asesmen dan nilai.`);
  };

  const handleNewQuiz = () => {
    const newId = uid('aq');
    const tp = state.materiList[0];
    const cls = state.classes[0];
    if (!cls) return;
    const created: AnalysisQuiz = {
      id: newId,
      judul: tp ? `Kuis ${tp.materiPokok}` : 'Ujian Baru',
      classId: cls.id,
      tanggal:
        state.profile.tanggalAktif.split(',').slice(1).join(',').trim() || '2027-02-24',
      kodeTp: tp?.kode || '8.1',
      questions: [],
      answers: {},
    };
    updateState((prev) => ({ ...prev, analysisQuizzes: [created, ...prev.analysisQuizzes] }));
    setActiveQuizId(newId);
    setTab(1);
    setViewMode('detail');
    notify('info', 'Ujian baru dibuat. Klik Generate Soal untuk mengisi butir otomatis.');
  };

  // ============== PRINT PREVIEW ==============
  if (printOpen && quiz && analysis) {
    return (
      <PrintPreviewShell onBack={() => setPrintOpen(false)}>
        <KopSurat
          profile={state.profile}
          title={`LAPORAN ANALISIS BUTIR SOAL`}
          subtitle={`${quiz.judul} · Kelas ${schoolClass?.nama || '-'} · ${quiz.tanggal}`}
        />
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-4 gap-3 text-center">
            <div className="p-2.5 rounded-xl bg-[#F6F2FC] border border-[#E5DDF4]">
              <div>Peserta</div>
              <div className="text-lg font-extrabold tabular-nums">{analysis.totalPeserta}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F6F2FC] border border-[#E5DDF4]">
              <div>Rata-rata</div>
              <div className="text-lg font-extrabold tabular-nums text-[#482B91]">{analysis.rataRata}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#EDF7F2] border border-[#C6E4D8]">
              <div>Tuntas</div>
              <div className="text-lg font-extrabold tabular-nums text-[#27684F]">{analysis.jumlahTuntas}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FDF7E8] border border-[#F0DFB6]">
              <div>Rentang</div>
              <div className="text-lg font-extrabold tabular-nums text-[#8A6417]">{analysis.nilaiTerendah}–{analysis.nilaiTertinggi}</div>
            </div>
          </div>

          <table className="w-full border border-[#D9CEF0]">
            <thead>
              <tr className="bg-[#F2ECFA]">
                <th className="border border-[#D9CEF0] px-2 py-1.5 w-10">No</th>
                <th className="border border-[#D9CEF0] px-2 py-1.5 text-left">Indikator</th>
                <th className="border border-[#D9CEF0] px-2 py-1.5">P</th>
                <th className="border border-[#D9CEF0] px-2 py-1.5">D</th>
                <th className="border border-[#D9CEF0] px-2 py-1.5">Sebaran A/B/C/D</th>
                <th className="border border-[#D9CEF0] px-2 py-1.5">Rekomendasi</th>
              </tr>
            </thead>
            <tbody>
              {analysis.itemStats.map((st) => (
                <tr key={st.questionId}>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center font-bold tabular-nums">{st.nomor}</td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5">{st.indikator}</td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center tabular-nums">{st.p.toFixed(2)} ({st.kategoriP})</td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center tabular-nums">{st.d.toFixed(2)} ({st.kategoriD})</td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center font-mono tabular-nums">
                    {st.distribusiOpsi.A}/{st.distribusiOpsi.B}/{st.distribusiOpsi.C}/{st.distribusiOpsi.D}
                  </td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center font-bold">
                    {st.status === 'Baik' ? 'Dipakai lagi' : st.status === 'Revisi' ? 'Perbaiki' : 'Ganti'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SignatureFooter profile={state.profile} />
      </PrintPreviewShell>
    );
  }

  // ============== VIDEO OVERVIEW: "Pilih ujian" TABLE ==============
  if (viewMode === 'list') {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <QuizSearch3DIcon size={50} className="shrink-0" />
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#211245]">
                Analisis butir soal
              </h1>
              <p className="text-sm text-[#493B6B] mt-0.5">
                Periksa tingkat kesukaran, daya pembeda, dan kualitas pengecoh setiap soal ujian
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleNewQuiz}
            className="tg-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-sm font-bold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah asesmen
          </button>
        </div>

        <section className="tg-surface rounded-[26px] p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-[#211245] mb-3">Pilih ujian</h2>
          {state.analysisQuizzes.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-[#665888]">Belum ada ujian untuk dianalisis.</p>
              <button
                type="button"
                onClick={handleNewQuiz}
                className="tg-btn-primary px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
              >
                Buat ujian baru
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5DDF4] text-left text-xs text-[#5B4D7A]">
                    <th className="py-2.5 pr-3 font-semibold">Ujian & kelas</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Butir soal</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Jawaban</th>
                    <th className="py-2.5 px-3 font-semibold">Hasil</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {state.analysisQuizzes.map((q) => {
                    const cls = state.classes.find((c) => c.id === q.classId);
                    const stats = computeItemAnalysis(q, cls, state.profile.kktpDefault);
                    const baik = stats.itemStats.filter((i) => i.status === 'Baik').length;
                    const revisi = stats.itemStats.filter((i) => i.status === 'Revisi').length;
                    const buang = stats.itemStats.filter((i) => i.status === 'Buang').length;
                    const ready = stats.totalPeserta >= 4;
                    return (
                      <tr key={q.id} className="border-b border-[#F1ECFA] hover:bg-[#FAF7FE]">
                        <td className="py-3.5 pr-3">
                          <div className="font-bold text-[#211245]">{q.judul}</div>
                          <div className="text-xs text-[#665888]">
                            {cls?.nama || '-'} · {q.tanggal} · TP {q.kodeTp}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center font-bold tabular-nums text-[#211245]">
                          {q.questions.length}
                        </td>
                        <td className="py-3.5 px-3 text-center tabular-nums text-xs text-[#493B6B]">
                          <strong>{stats.totalPeserta}</strong> / {cls?.students.length || 0} murid
                        </td>
                        <td className="py-3.5 px-3">
                          {ready ? (
                            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                              <span className="px-2 py-0.5 rounded-full bg-[#EDF7F2] text-[#27684F] tabular-nums whitespace-nowrap">
                                {baik} dipakai lagi
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#FDF7E8] text-[#8A6417] tabular-nums whitespace-nowrap">
                                {revisi} perbaiki
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#FDF0F2] text-[#962D46] tabular-nums whitespace-nowrap">
                                {buang} ganti
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-[#8E81AB]">
                              Belum cukup jawaban (min. 4 murid)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveQuizId(q.id);
                              setTab(3);
                              setViewMode('detail');
                            }}
                            className="tg-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
                          >
                            {ready ? 'Buka' : 'Mulai'}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  // ============== DETAIL 4-TAB VIEW ==============
  if (!quiz) {
    return null;
  }

  return (
    <div>
      {/* Header matching Screenshot 2 */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="shrink-0">
            <QuizSearch3DIcon size={50} />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#211245] truncate">
              {quiz.judul}
            </h1>
            <p className="text-sm text-[#493B6B] mt-0.5">
              Analisis butir soal, {schoolClass?.nama || '-'}, {quiz.tanggal}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 no-print">
          {analysis && analysis.totalPeserta >= 4 && (
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              className="tg-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak laporan
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className="tg-btn-soft px-5 py-2 rounded-2xl text-sm font-bold text-[#211245] whitespace-nowrap cursor-pointer"
          >
            Kembali
          </button>
        </div>
      </div>

      {/* 4 Numbered Tabs matching Screenshot 2 */}
      <div className="flex flex-wrap gap-2.5 mb-5 no-print">
        {[
          { num: 1 as AnalysisTab, label: '1. Soal dan kunci' },
          { num: 2 as AnalysisTab, label: '2. Jawaban murid' },
          { num: 3 as AnalysisTab, label: '3. Hasil analisis' },
          { num: 4 as AnalysisTab, label: '4. Hasil per murid' },
        ].map((t) => (
          <button
            key={t.num}
            type="button"
            onClick={() => setTab(t.num)}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer transition-all ${
              tab === t.num ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Main White Card Container */}
      <section className="tg-surface rounded-[26px] p-6 sm:p-7 min-h-[240px]">
        {/* TAB 1: Soal dan kunci */}
        {tab === 1 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE2F6]">
              <div>
                <h2 className="font-bold text-[#211245] text-base">Daftar Soal dan Kunci Jawaban</h2>
                <p className="text-xs text-[#665888]">
                  {quiz.questions.length} butir pilihan ganda · Kelas {schoolClass?.nama}
                </p>
              </div>
              <button
                type="button"
                disabled={loadingAI}
                onClick={handleGenerateQuestions}
                className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {loadingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Generate Soal Otomatis
              </button>
            </div>

            {quiz.questions.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#665888]">
                Belum ada butir soal. Klik <strong>Generate Soal Otomatis</strong> untuk membuat soal & kunci jawaban.
              </div>
            ) : (
              <div className="space-y-3">
                {quiz.questions.map((q, idx) => (
                  <div key={q.id} className="p-4 rounded-2xl bg-[#F8F5FD] border border-[#E5DDF4]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-[#665888] mb-1">
                          <strong className="text-[#482B91]">No. {idx + 1}</strong> · {q.levelKognitif} · {q.indikator}
                        </div>
                        <p className="text-sm font-semibold text-[#211245]">{q.pertanyaan}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-2 text-xs text-[#493B6B]">
                          <div><strong>A.</strong> {q.opsiA}</div>
                          <div><strong>B.</strong> {q.opsiB}</div>
                          <div><strong>C.</strong> {q.opsiC}</div>
                          <div><strong>D.</strong> {q.opsiD}</div>
                        </div>
                        <div className="mt-2 flex items-center gap-2 text-xs">
                          <span className="font-bold text-[#2E6B55]">Kunci:</span>
                          <select
                            value={q.kunci}
                            onChange={(e) =>
                              mutateQuiz((prev) => ({
                                ...prev,
                                questions: prev.questions.map((x) =>
                                  x.id === q.id
                                    ? { ...x, kunci: e.target.value as 'A' | 'B' | 'C' | 'D' }
                                    : x
                                ),
                              }))
                            }
                            className="px-2 py-0.5 rounded-lg bg-white border border-[#C6E4D8] font-bold text-[#2E6B55]"
                          >
                            {(['A', 'B', 'C', 'D'] as const).map((o) => (
                              <option key={o} value={o}>{o}</option>
                            ))}
                          </select>
                          <span className="text-[#5B4D7A]">· {q.pembahasan}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          mutateQuiz((prev) => ({
                            ...prev,
                            questions: prev.questions.filter((x) => x.id !== q.id),
                          }))
                        }
                        className="p-1.5 rounded-lg text-[#7E6FA1] hover:text-red-600 cursor-pointer"
                        aria-label="Hapus butir soal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Jawaban murid */}
        {tab === 2 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE2F6]">
              <div>
                <h2 className="font-bold text-[#211245] text-base">Input Jawaban Murid ({schoolClass?.nama})</h2>
                <p className="text-xs text-[#665888] tabular-nums">
                  {analysis?.totalPeserta || 0} dari {schoolClass?.students.length || 0} murid terisi · Minimal 4 murid untuk menghitung analisis butir
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleFillDemoAnswers}
                  className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Isi Contoh Jawaban Lengkap
                </button>
                <button
                  type="button"
                  onClick={() => setTab(3)}
                  className="tg-btn-soft px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Lihat Hasil Analisis
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E5DDF4] text-left text-[#5B4D7A]">
                    <th className="py-2 pr-3 font-semibold sticky left-0 bg-white">Nama Murid</th>
                    {quiz.questions.map((q, i) => (
                      <th key={q.id} className="py-2 px-1.5 text-center font-semibold tabular-nums">
                        <div>#{i + 1}</div>
                        <div className="text-[10px] text-[#4E967D]">{q.kunci}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {schoolClass?.students.map((s) => (
                    <tr key={s.id} className="border-b border-[#F1ECFA] hover:bg-[#FAF7FE]">
                      <td className="py-2 pr-3 font-semibold text-[#211245] whitespace-nowrap sticky left-0 bg-white">
                        {s.nama}
                      </td>
                      {quiz.questions.map((q) => {
                        const val = (quiz.answers[s.id] || {})[q.id] || '';
                        const isCorrect = val && val === q.kunci;
                        const isWrong = val && val !== q.kunci;
                        return (
                          <td key={q.id} className="py-1.5 px-1 text-center">
                            <select
                              value={val}
                              onChange={(e) => setAnswer(s.id, q.id, e.target.value)}
                              className={`w-11 text-center py-1 rounded-lg border font-bold text-xs cursor-pointer ${
                                isCorrect
                                  ? 'bg-[#EDF7F2] border-[#9AD2BC] text-[#21634A]'
                                  : isWrong
                                    ? 'bg-[#FDF0F2] border-[#E8B2BE] text-[#962D46]'
                                    : 'bg-[#F8F5FD] border-[#DDD3F0] text-[#5B4D7A]'
                              }`}
                              aria-label={`${s.nama} soal ${q.id}`}
                            >
                              <option value="">-</option>
                              <option value="A">A</option>
                              <option value="B">B</option>
                              <option value="C">C</option>
                              <option value="D">D</option>
                            </select>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Hasil analisis — EXACT SCREENSHOT 2 EMPTY STATE when < 4 students! */}
        {tab === 3 && (
          !analysis || analysis.totalPeserta < 4 ? (
            <div className="py-12 text-center space-y-5">
              <p className="text-[15px] text-[#493B6B]">
                Isi jawaban paling sedikit empat murid.
              </p>
              <button
                type="button"
                onClick={() => setTab(2)}
                className="tg-btn-primary px-6 py-3 rounded-2xl text-sm font-bold cursor-pointer"
              >
                Isi jawaban murid
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-2xl bg-[#F6F2FC] border border-[#E5DDF4]">
                  <div className="text-xs text-[#665888]">Peserta Analisis</div>
                  <div className="text-2xl font-extrabold text-[#211245] tabular-nums mt-0.5">{analysis.totalPeserta}</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#F6F2FC] border border-[#E5DDF4]">
                  <div className="text-xs text-[#665888]">Rata-rata Kelas</div>
                  <div className="text-2xl font-extrabold text-[#482B91] tabular-nums mt-0.5">{analysis.rataRata}</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#EDF7F2] border border-[#C6E4D8]">
                  <div className="text-xs text-[#27684F]">Tuntas (≥ {state.profile.kktpDefault})</div>
                  <div className="text-2xl font-extrabold text-[#27684F] tabular-nums mt-0.5">
                    {analysis.jumlahTuntas} / {analysis.totalPeserta}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#FDF7E8] border border-[#F0DFB6]">
                  <div className="text-xs text-[#8A6417]">Rentang Nilai</div>
                  <div className="text-2xl font-extrabold text-[#8A6417] tabular-nums mt-0.5">
                    {analysis.nilaiTerendah}–{analysis.nilaiTertinggi}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#E5DDF4] text-left text-[#5B4D7A] text-xs">
                      <th className="py-2.5 pr-3 font-semibold">No</th>
                      <th className="py-2.5 pr-3 font-semibold">Indikator & Kunci</th>
                      <th className="py-2.5 pr-3 font-semibold text-right">Benar</th>
                      <th className="py-2.5 pr-3 font-semibold text-right">Kesukaran (P)</th>
                      <th className="py-2.5 pr-3 font-semibold text-right">Pembeda (D)</th>
                      <th className="py-2.5 pr-3 font-semibold text-center">Sebaran A/B/C/D</th>
                      <th className="py-2.5 font-semibold text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.itemStats.map((st) => (
                      <tr key={st.questionId} className="border-b border-[#F1ECFA]">
                        <td className="py-3 pr-3 font-extrabold text-[#482B91] tabular-nums">{st.nomor}</td>
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-[#211245] text-xs">{st.indikator}</div>
                          <div className="text-[11px] text-[#665888]">Kunci {st.kunci} · {st.levelKognitif}</div>
                        </td>
                        <td className="py-3 pr-3 text-right tabular-nums text-xs">
                          {st.jumlahBenar}/{st.totalPeserta}
                        </td>
                        <td className="py-3 pr-3 text-right tabular-nums text-xs">
                          <div className="font-bold text-[#211245]">{st.p.toFixed(2)}</div>
                          <div className="text-[11px] text-[#665888]">{st.kategoriP}</div>
                        </td>
                        <td className="py-3 pr-3 text-right tabular-nums text-xs">
                          <div className="font-bold text-[#211245]">{st.d.toFixed(2)}</div>
                          <div className="text-[11px] text-[#665888]">{st.kategoriD}</div>
                        </td>
                        <td className="py-3 pr-3 text-center font-mono text-[11px] text-[#493B6B] tabular-nums whitespace-nowrap">
                          {st.distribusiOpsi.A} / {st.distribusiOpsi.B} / {st.distribusiOpsi.C} / {st.distribusiOpsi.D}
                        </td>
                        <td className="py-3 text-right text-xs font-bold whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full ${
                              st.status === 'Baik'
                                ? 'bg-[#EDF7F2] text-[#27684F]'
                                : st.status === 'Revisi'
                                  ? 'bg-[#FDF7E8] text-[#8A6417]'
                                  : 'bg-[#FDF0F2] text-[#962D46]'
                            }`}
                          >
                            {st.status === 'Baik' ? 'Dipakai lagi' : st.status === 'Revisi' ? 'Perbaiki' : 'Ganti'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-5 rounded-2xl bg-[#F6F2FC] border border-[#E5DDF4]">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <h3 className="font-bold text-[#211245] text-sm">Rekomendasi Diagnostik & Tindak Lanjut</h3>
                    <p className="text-xs text-[#665888]">Dihasilkan otomatis berdasarkan nilai P, D, dan pengecoh di atas</p>
                  </div>
                  <button
                    type="button"
                    disabled={loadingAI}
                    onClick={handleGenerateRekomendasi}
                    className="tg-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    {loadingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    Generate Rekomendasi
                  </button>
                </div>

                {quiz.aiRekomendasi && (
                  <div className="space-y-3 text-sm text-[#352659] mt-3 pt-3 border-t border-[#E1D7F2]">
                    <p><strong>Ringkasan:</strong> {quiz.aiRekomendasi.ringkasanUmum}</p>
                    <p><strong>Kualitas Soal:</strong> {quiz.aiRekomendasi.catatanKualitasSoal}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div>
                        <strong className="text-[#211245]">Konsep Perlu Dikuatkan:</strong>
                        <ul className="list-disc list-inside mt-1 space-y-0.5">
                          {quiz.aiRekomendasi.konsepPerluDikuatkan.map((k, i) => <li key={i}>{k}</li>)}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-[#211245]">Rekomendasi Revisi Butir:</strong>
                        <ul className="list-disc list-inside mt-1 space-y-0.5">
                          {quiz.aiRekomendasi.rekomendasiRevisi.map((k, i) => <li key={i}>{k}</li>)}
                        </ul>
                      </div>
                    </div>
                    <p className="text-xs"><strong>Strategi Remedial:</strong> {quiz.aiRekomendasi.strategiRemedial}</p>
                  </div>
                )}
              </div>
            </div>
          )
        )}

        {/* TAB 4: Hasil per murid */}
        {tab === 4 && (
          !analysis || analysis.totalPeserta === 0 ? (
            <div className="py-12 text-center space-y-4">
              <p className="text-sm text-[#5B4D7A]">Belum ada jawaban murid yang diinput.</p>
              <button
                type="button"
                onClick={() => setTab(2)}
                className="tg-btn-primary px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
              >
                Isi jawaban murid
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE2F6]">
                <div className="text-sm font-bold text-[#211245]">
                  Peringkat & Ketuntasan Murid ({analysis.totalPeserta} peserta)
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCSV(
                        `Hasil_${quiz.judul.replace(/\s+/g, '_')}.csv`,
                        ['Peringkat', 'NISN', 'Nama Murid', 'Benar', 'Nilai', 'Kelompok', 'Status'],
                        analysis.studentResults.map((r, i) => [
                          i + 1,
                          r.nisn,
                          r.nama,
                          `${r.benar}/${r.totalSoal}`,
                          r.nilai,
                          r.kelompok,
                          r.tuntas ? 'Tuntas' : 'Remedial',
                        ])
                      )
                    }
                    className="tg-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleSendScoresToGradebook}
                    className="tg-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Kirim ke Daftar Nilai
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#E5DDF4] text-left text-[#5B4D7A] text-xs">
                      <th className="py-2.5 pr-3 font-semibold w-12">Rank</th>
                      <th className="py-2.5 pr-3 font-semibold">Nama Murid</th>
                      <th className="py-2.5 pr-3 font-semibold text-right">Benar</th>
                      <th className="py-2.5 pr-3 font-semibold text-right">Nilai</th>
                      <th className="py-2.5 pr-3 font-semibold">Kelompok</th>
                      <th className="py-2.5 font-semibold text-right">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.studentResults.map((r, i) => (
                      <tr key={r.studentId} className="border-b border-[#F1ECFA]">
                        <td className="py-2.5 pr-3 font-bold text-[#482B91] tabular-nums">{i + 1}</td>
                        <td className="py-2.5 pr-3 font-semibold text-[#211245]">{r.nama}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums text-[#5B4D7A]">
                          {r.benar}/{r.totalSoal}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-extrabold tabular-nums text-[#211245]">
                          {r.nilai}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-[#5B4D7A]">{r.kelompok}</td>
                        <td className="py-2.5 text-right text-xs font-bold">
                          <span className={r.tuntas ? 'text-[#27684F]' : 'text-[#A02C43]'}>
                            {r.tuntas ? 'Tuntas' : 'Perlu Remedial'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </section>
    </div>
  );
};
