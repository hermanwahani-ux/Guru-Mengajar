import React, { useState } from 'react';
import { AppState, QuizQuestion } from '../types';
import { PageHeader } from './PageHeader';
import { Game3DIcon } from './Icons';
import { generateWithAI, uid } from '../lib/ai';
import { ArrowLeft, Loader2, Sparkles, Trophy, RotateCcw } from 'lucide-react';

interface Props {
  state: AppState;
  updateState: (fn: (prev: AppState) => AppState) => void;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const KuisPermainanView: React.FC<Props> = ({ state, updateState, notify }) => {
  const [activeGame, setActiveGame] = useState<'none' | 'intro' | 'play' | 'done'>('none');
  const [selectedBankId, setSelectedBankId] = useState(state.quizBanks[0]?.id || '');
  const [playerName, setPlayerName] = useState('');
  const [qIdx, setQIdx] = useState(0);
  const [puffs, setPuffs] = useState(1); // 0..5 balloon size
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'right' | 'wrong'>('none');
  const [loadingAI, setLoadingAI] = useState(false);

  const bank = state.quizBanks.find((b) => b.id === selectedBankId) || state.quizBanks[0];
  const questions = bank?.questions || [];
  const currentQ = questions[qIdx];

  const handleGenerateGameQuiz = async () => {
    const tp = state.materiList[0];
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        judulPaket: string;
        questions: Omit<QuizQuestion, 'id'>[];
      }>('soal_kunci', state.profile, {
        materi: tp?.materiPokok || state.profile.mapel,
        jumlah: 6,
      });
      const newBank = {
        id: uid('qb'),
        judulPaket: res.judulPaket || `Game Kuis ${tp?.materiPokok || state.profile.mapel}`,
        kodeTp: tp?.kode || '8.1',
        updatedAt: new Date().toISOString().slice(0, 10),
        questions: (res.questions || []).map((q) => {
          const k = (q.kunci || 'A').trim().toUpperCase()[0];
          const validK: 'A' | 'B' | 'C' | 'D' = k === 'B' || k === 'C' || k === 'D' ? k : 'A';
          return { ...q, id: uid('q'), kunci: validK };
        }),
      };
      updateState((prev) => ({ ...prev, quizBanks: [newBank, ...prev.quizBanks] }));
      setSelectedBankId(newBank.id);
      notify('success', `Paket kuis permainan "${newBank.judulPaket}" siap dimainkan!`);
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  const startGame = () => {
    setQIdx(0);
    setPuffs(1);
    setScore(0);
    setFeedback('none');
    setActiveGame('play');
  };

  const handleAnswer = (opt: 'A' | 'B' | 'C' | 'D') => {
    if (!currentQ || feedback !== 'none') return;
    const isRight = opt === currentQ.kunci;
    setFeedback(isRight ? 'right' : 'wrong');
    if (isRight) {
      setScore((s) => s + 1);
      setPuffs((p) => Math.min(5, p + 1));
    } else {
      setPuffs((p) => Math.max(0, p - 1));
    }

    setTimeout(() => {
      if (qIdx + 1 >= questions.length) {
        setActiveGame('done');
      } else {
        setQIdx((i) => i + 1);
        setFeedback('none');
      }
    }, 900);
  };

  if (activeGame === 'intro') {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setActiveGame('none')}
          className="tg-btn-soft inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>

        <section className="tg-surface rounded-[28px] p-8 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4 flex flex-col items-center justify-center">
            <div className="w-32 h-32 rounded-3xl bg-[#F3EFFA] flex items-center justify-center">
              <Trophy className="w-16 h-16 text-[#DDB45A]" />
            </div>
          </div>
          <div className="md:col-span-8 space-y-4">
            <h1 className="text-3xl font-extrabold text-[#211245]">Balon Getaran</h1>
            <p className="text-sm text-[#5B4D7A]">
              Setiap jawaban tepat menerbangkan balonmu lebih tinggi menuju garis juara.
            </p>
            <ol className="list-decimal list-inside text-sm text-[#352659] space-y-1">
              <li>Jawaban tepat membuat balon membesar dan naik.</li>
              <li>Jawaban keliru membuat balon sedikit mengempis.</li>
              <li>Lewati garis juara sebelum soal habis!</li>
            </ol>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Nama atau kelompok (boleh dikosongkan)"
              className="w-full max-w-sm px-4 py-2.5 rounded-xl bg-[#F3EFFA] border border-[#D4C9EB] text-sm"
            />
            <div>
              <button
                type="button"
                onClick={startGame}
                disabled={questions.length === 0}
                className="tg-btn-primary px-6 py-3 rounded-xl text-sm font-bold cursor-pointer"
              >
                Mulai bermain
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (activeGame === 'play' && currentQ) {
    const balloonBottom = 14 + (puffs / 5) * 62;
    const balloonScale = 0.72 + puffs * 0.1;

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setActiveGame('none')}
          className="tg-btn-soft inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Keluar
        </button>

        <section className="tg-surface rounded-[28px] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#5B4D7A] tabular-nums">
            <span>Balon {puffs} dari 5 tiupan {playerName ? `· ${playerName}` : ''}</span>
            <span>Soal {qIdx + 1} dari {questions.length} · Skor {score}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Animated Balloon Column matching video */}
            <div className="lg:col-span-4 relative h-64 rounded-2xl bg-gradient-to-b from-[#EDE7F7] to-[#F9F6FE] border border-[#DFD5F2] overflow-hidden flex items-end justify-center">
              <div className="absolute top-12 inset-x-4 border-t-2 border-dashed border-[#6DB39A] flex justify-end">
                <span className="text-[11px] font-bold text-[#1D5E46] bg-[#EDF7F2] px-2 -mt-3 rounded">
                  Garis juara
                </span>
              </div>
              <div
                className="transition-all duration-500 ease-out flex flex-col items-center"
                style={{
                  position: 'absolute',
                  bottom: `${balloonBottom}%`,
                  transform: `scale(${balloonScale})`,
                }}
              >
                <div className="w-16 h-20 rounded-full bg-gradient-to-br from-[#C78BA5] to-[#7D48C7] shadow-lg" />
                <div className="w-0.5 h-8 bg-[#665888]" />
              </div>
            </div>

            {/* Question & Answer Buttons */}
            <div className="lg:col-span-8 space-y-3">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#211245] leading-snug">
                {currentQ.pertanyaan}
              </h2>
              <div className="space-y-2.5">
                {([
                  ['A', currentQ.opsiA],
                  ['B', currentQ.opsiB],
                  ['C', currentQ.opsiC],
                  ['D', currentQ.opsiD],
                ] as const).map(([key, text]) => {
                  const isCorrect = key === currentQ.kunci;
                  const showState = feedback !== 'none';
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={showState}
                      onClick={() => handleAnswer(key)}
                      className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-2xl border font-semibold text-sm cursor-pointer transition-all ${
                        showState
                          ? isCorrect
                            ? 'bg-[#D5F0E3] border-[#6DB39A] text-[#1D5E46]'
                            : 'bg-[#FAF8FE] border-[#E5DDF4] text-[#8E81A8]'
                          : 'bg-[#FAF8FE] border-[#DFD5F2] text-[#211245] hover:bg-[#EDE7F7]'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-xl bg-[#E8E0F7] text-[#482B91] flex items-center justify-center font-extrabold shrink-0">
                        {key}
                      </span>
                      <span>{text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (activeGame === 'done') {
    const pct = questions.length ? Math.round((score / questions.length) * 100) : 0;
    return (
      <section className="tg-surface rounded-[28px] p-10 text-center space-y-4">
        <Trophy className="w-16 h-16 text-[#DDB45A] mx-auto" />
        <h1 className="text-3xl font-extrabold text-[#211245]">
          {puffs >= 4 ? 'Hebat! Balonmu melewati garis juara!' : 'Permainan selesai!'}
        </h1>
        <p className="text-sm text-[#5B4D7A] tabular-nums">
          {playerName ? `${playerName} — ` : ''}Skor akhir: <strong className="text-[#482B91]">{score} / {questions.length} ({pct}%)</strong>
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={startGame}
            className="tg-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Main lagi
          </button>
          <button
            type="button"
            onClick={() => setActiveGame('none')}
            className="tg-btn-soft px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            Kembali ke daftar
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Game3DIcon size={44} />}
        title="Kuis dan permainan"
        subtitle="Satu permainan untuk penutup setiap pertemuan, sekitar 7 menit"
        actions={
          <button
            type="button"
            disabled={loadingAI}
            onClick={handleGenerateGameQuiz}
            className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate Soal Game
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.quizBanks.map((qb, i) => {
          const colors = [
            { bg: '#EDF7F2', border: '#C6E4D8', title: 'Balon Getaran' },
            { bg: '#FDF7E8', border: '#F0DFB6', title: 'Tangga Gelombang' },
            { bg: '#F2ECFA', border: '#DACCF2', title: 'Kotak Bunyi' },
          ][i % 3];
          return (
            <div
              key={qb.id}
              className="rounded-[24px] p-5 border flex flex-col justify-between gap-4 shadow-sm"
              style={{ backgroundColor: colors.bg, borderColor: colors.border }}
            >
              <div>
                <div className="text-xs font-bold text-[#5B4D7A]">TP {qb.kodeTp} · {qb.questions.length} soal</div>
                <h2 className="text-lg font-extrabold text-[#211245] mt-1">{qb.judulPaket}</h2>
                <p className="text-xs text-[#493B6B] mt-1">
                  Mode: {colors.title}. Bisa dimainkan berkelompok atau individu di depan kelas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedBankId(qb.id);
                  setActiveGame('intro');
                }}
                className="tg-btn-primary px-4 py-2 rounded-xl text-xs font-bold self-start cursor-pointer"
              >
                Mainkan
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
