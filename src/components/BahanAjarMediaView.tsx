import React, { useEffect, useState } from 'react';
import { AppState, BahanAjar } from '../types';
import { PageHeader } from './PageHeader';
import { Media3DIcon } from './Icons';
import { generateWithAI, uid } from '../lib/ai';
import { downloadDoc, escapeHtml } from '../lib/export';
import { ArrowLeft, Download, Loader2, Sparkles, CheckCircle2, XCircle } from 'lucide-react';

interface Props {
  state: AppState;
  updateState: (fn: (prev: AppState) => AppState) => void;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

interface PendulumRecord {
  id: number;
  panjang: number;
  massa: number;
  simpangan: number;
  waktu10: string;
  periode: string;
  frekuensi: string;
}

export const BahanAjarMediaView: React.FC<Props> = ({ state, updateState, notify }) => {
  const [mode, setMode] = useState<'list' | 'bacaan' | 'bandul'>('list');
  const [selectedTpId, setSelectedTpId] = useState(state.materiList[0]?.id || '');
  const [loadingAI, setLoadingAI] = useState(false);

  // Interactive Pendulum Lab state (matching video!)
  const [panjang, setPanjang] = useState(60); // cm
  const [massa, setMassa] = useState(100); // g
  const [simpangan, setSimpangan] = useState(8); // deg
  const [phase, setPhase] = useState(0);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [records, setRecords] = useState<PendulumRecord[]>([]);
  const [labQuizAns, setLabQuizAns] = useState<Record<number, number>>({});

  // Real simple pendulum physics: T = 2π * sqrt(L / g)
  const truePeriod = 2 * Math.PI * Math.sqrt(panjang / 100 / 9.8);
  const trueFreq = 1 / truePeriod;

  useEffect(() => {
    if (mode !== 'bandul') return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      setPhase(elapsed * ((2 * Math.PI) / truePeriod));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, truePeriod]);

  const activeTp = state.materiList.find((m) => m.id === selectedTpId) || state.materiList[0];
  const activeBahan = state.bahanAjarList.find((b) => b.kodeTp === activeTp?.kode) || state.bahanAjarList[0];

  const handleMeasure10 = () => {
    const waktu10 = truePeriod * 10;
    const rec: PendulumRecord = {
      id: Date.now(),
      panjang,
      massa,
      simpangan,
      waktu10: waktu10.toFixed(1),
      periode: truePeriod.toFixed(2),
      frekuensi: trueFreq.toFixed(2),
    };
    setRecords((prev) => [rec, ...prev]);
    setLastResult(
      `10 getaran memerlukan ${rec.waktu10} sekon. Periodenya ${rec.periode} sekon (f = ${rec.frekuensi} Hz).`
    );
  };

  const handleGenerateBahan = async () => {
    if (!activeTp) return;
    setLoadingAI(true);
    try {
      const res = await generateWithAI<Omit<BahanAjar, 'id' | 'kodeTp' | 'updatedAt'>>(
        'bahan_ajar',
        state.profile,
        {
          materi: activeTp.materiPokok,
          tp: activeTp.tujuanPembelajaran,
        }
      );
      const doc: BahanAjar = {
        ...res,
        id: uid('ba'),
        kodeTp: activeTp.kode,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      updateState((prev) => ({
        ...prev,
        bahanAjarList: [doc, ...prev.bahanAjarList.filter((b) => b.kodeTp !== activeTp.kode)],
      }));
      setMode('bacaan');
      notify('success', `Bahan ajar "${activeTp.materiPokok}" selesai dibuat.`);
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleExportHtml = (b: BahanAjar) => {
    const html = `
      <h1>${escapeHtml(b.judul)}</h1>
      <p class="meta">${escapeHtml(b.subjudul)}</p>
      <p>${escapeHtml(b.pengantar)}</p>
      ${b.subbab.map((s) => `<h2>${escapeHtml(s.judulSubbab)}</h2><p>${escapeHtml(s.isi)}</p><p><strong>Contoh:</strong> ${escapeHtml(s.contohNyata)}</p>`).join('')}
      <h2>Rangkuman</h2><ul>${b.rangkuman.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
    `;
    downloadDoc(`Bahan_Ajar_${b.kodeTp}.doc`, b.judul, html);
  };

  /* ======= INTERACTIVE PENDULUM LAB VIEW (Matches Video!) ======= */
  if (mode === 'bandul') {
    const angleRad = ((simpangan * Math.cos(phase)) * Math.PI) / 180;
    const visualLen = 58 + (panjang / 120) * 105;
    const pivotX = 160;
    const pivotY = 26;
    const bobX = pivotX + Math.sin(angleRad) * visualLen;
    const bobY = pivotY + Math.cos(angleRad) * visualLen;
    const maxAngleRad = (simpangan * Math.PI) / 180;
    const axLeft = pivotX - Math.sin(maxAngleRad) * visualLen;
    const ayLeft = pivotY + Math.cos(maxAngleRad) * visualLen;
    const axRight = pivotX + Math.sin(maxAngleRad) * visualLen;
    const ayRight = pivotY + Math.cos(maxAngleRad) * visualLen;
    const bobRadius = 9 + (massa / 300) * 8;

    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMode('list')}
            className="tg-btn-soft inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
          <span className="text-xs text-[#5B4D7A] font-semibold">
            Media Interaktif · Laboratorium Bandul
          </span>
        </div>

        <section className="tg-surface rounded-[26px] p-6 sm:p-7 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#211245]">Laboratorium Bandul</h1>
            <p className="text-sm text-[#5B4D7A] mt-0.5">
              Atur bandul, lalu ukur waktu 10 getaran. Ubah satu hal saja setiap kali untuk melihat pengaruhnya.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Live SVG Pendulum Canvas */}
            <div className="lg:col-span-6 rounded-2xl bg-[#F3EFFA] border border-[#DFD5F2] p-4 flex flex-col items-center">
              <svg viewBox="0 0 320 225" className="w-full max-w-[340px] h-auto" aria-label="Simulasi bandul sederhana">
                {/* Support bar */}
                <line x1="90" y1={pivotY} x2="230" y2={pivotY} stroke="#5F517D" strokeWidth="5" strokeLinecap="round" />
                {/* Equilibrium dashed line */}
                <line x1={pivotX} y1={pivotY} x2={pivotX} y2={pivotY + visualLen + 14} stroke="#8B7DA8" strokeWidth="1.5" strokeDasharray="4 4" />
                {/* Extreme ghost markers A and B */}
                <line x1={pivotX} y1={pivotY} x2={axLeft} y2={ayLeft} stroke="#C7BBE0" strokeWidth="1.5" strokeDasharray="3 3" />
                <line x1={pivotX} y1={pivotY} x2={axRight} y2={ayRight} stroke="#C7BBE0" strokeWidth="1.5" strokeDasharray="3 3" />
                <text x={axLeft - 14} y={ayLeft + 4} fontSize="11" fontWeight="700" fill="#6D5E8E">A</text>
                <text x={axRight + 7} y={ayRight + 4} fontSize="11" fontWeight="700" fill="#6D5E8E">B</text>
                <text x={pivotX - 4} y={pivotY + visualLen + 28} fontSize="11" fontWeight="700" fill="#482B91">O</text>
                {/* Live string & bob */}
                <line x1={pivotX} y1={pivotY} x2={bobX} y2={bobY} stroke="#482B91" strokeWidth="2.5" />
                <circle cx={pivotX} cy={pivotY} r="4" fill="#211245" />
                <circle cx={bobX} cy={bobY} r={bobRadius} fill="#B84B84" stroke="#FFFFFF" strokeWidth="2" />
              </svg>
              <div className="text-xs text-[#493B6B] font-medium mt-2">
                Satu getaran: A ke O ke B, lalu kembali ke O dan A.
              </div>
            </div>

            {/* Sliders & Action Controls */}
            <div className="lg:col-span-6 space-y-5">
              <div>
                <div className="flex justify-between text-sm font-bold text-[#211245] mb-1.5">
                  <span>Panjang tali</span>
                  <span className="tabular-nums text-[#482B91]">{panjang} cm</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={120}
                  value={panjang}
                  onChange={(e) => setPanjang(Number(e.target.value))}
                  className="w-full accent-[#482B91]"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm font-bold text-[#211245] mb-1.5">
                  <span>Massa beban</span>
                  <span className="tabular-nums text-[#482B91]">{massa} gram</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={300}
                  step={10}
                  value={massa}
                  onChange={(e) => setMassa(Number(e.target.value))}
                  className="w-full accent-[#482B91]"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm font-bold text-[#211245] mb-1.5">
                  <span>Sudut simpangan</span>
                  <span className="tabular-nums text-[#482B91]">{simpangan}°</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={25}
                  value={simpangan}
                  onChange={(e) => setSimpangan(Number(e.target.value))}
                  className="w-full accent-[#482B91]"
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleMeasure10}
                  className="tg-btn-primary px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  Ukur 10 getaran
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecords([]);
                    setLastResult(null);
                  }}
                  className="tg-btn-soft px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  Hapus catatan
                </button>
              </div>

              {lastResult && (
                <div className="p-3.5 rounded-xl bg-[#FBF4E2] border border-[#EEDBB0] text-sm font-semibold text-[#5E4512] tabular-nums">
                  {lastResult}
                </div>
              )}
            </div>
          </div>

          {/* Catatan Percobaan Table */}
          <div className="pt-4 border-t border-[#EAE2F6]">
            <h2 className="font-bold text-lg text-[#211245] mb-3">Catatan percobaan</h2>
            {records.length === 0 ? (
              <p className="text-xs text-[#665888]">
                Belum ada catatan. Klik <strong>Ukur 10 getaran</strong> lalu ubah satu variabel saja setiap kali.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border border-[#E5DDF4]">
                  <thead>
                    <tr className="bg-[#F2ECFA] text-left text-[#493B6B]">
                      <th className="px-3 py-2 border border-[#E5DDF4]">No</th>
                      <th className="px-3 py-2 border border-[#E5DDF4]">Panjang tali</th>
                      <th className="px-3 py-2 border border-[#E5DDF4]">Massa</th>
                      <th className="px-3 py-2 border border-[#E5DDF4]">Simpangan</th>
                      <th className="px-3 py-2 border border-[#E5DDF4]">Waktu 10 getaran</th>
                      <th className="px-3 py-2 border border-[#E5DDF4]">Periode (s)</th>
                      <th className="px-3 py-2 border border-[#E5DDF4]">Frekuensi (Hz)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r, i) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 border border-[#E5DDF4] tabular-nums">{records.length - i}</td>
                        <td className="px-3 py-2 border border-[#E5DDF4] tabular-nums">{r.panjang} cm</td>
                        <td className="px-3 py-2 border border-[#E5DDF4] tabular-nums">{r.massa} g</td>
                        <td className="px-3 py-2 border border-[#E5DDF4] tabular-nums">{r.simpangan}°</td>
                        <td className="px-3 py-2 border border-[#E5DDF4] font-bold tabular-nums">{r.waktu10} s</td>
                        <td className="px-3 py-2 border border-[#E5DDF4] font-bold text-[#482B91] tabular-nums">{r.periode}</td>
                        <td className="px-3 py-2 border border-[#E5DDF4] font-bold text-[#1D5E46] tabular-nums">{r.frekuensi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Inline Comprehension Check */}
          <div className="pt-4 border-t border-[#EAE2F6] space-y-4">
            <h2 className="font-bold text-lg text-[#211245]">Uji pemahamanmu</h2>
            {[
              {
                q: 'Hal mana yang mengubah periode bandul pada media ini?',
                opts: ['Panjang tali', 'Massa beban', 'Warna beban'],
                ans: 0,
              },
              {
                q: 'Panjang tali diubah dari 30 cm menjadi 120 cm (4× lebih panjang). Periodenya menjadi...',
                opts: ['empat kali', 'dua kali', 'setengahnya'],
                ans: 1,
              },
            ].map((item, qi) => {
              const picked = labQuizAns[qi];
              return (
                <div key={qi} className="space-y-2">
                  <div className="text-sm font-semibold text-[#211245]">{item.q}</div>
                  <div className="space-y-1.5">
                    {item.opts.map((opt, oi) => {
                      const isPicked = picked === oi;
                      const isRight = oi === item.ans;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setLabQuizAns((p) => ({ ...p, [qi]: oi }))}
                          className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm font-medium flex items-center justify-between cursor-pointer ${
                            isPicked
                              ? isRight
                                ? 'bg-[#D5F0E3] border-[#6DB39A] text-[#1D5E46]'
                                : 'bg-[#FADBD8] border-[#E07A85] text-[#8E2B2B]'
                              : 'bg-[#FAF8FE] border-[#E2D9F2] text-[#211245] hover:bg-[#F1ECFA]'
                          }`}
                        >
                          <span>{opt}</span>
                          {isPicked && (isRight ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  /* ======= ILLUSTRATED ARTICLE READER VIEW (Matches Video!) ======= */
  if (mode === 'bacaan' && activeBahan) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={() => setMode('list')}
            className="tg-btn-soft inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
          <button
            type="button"
            onClick={() => handleExportHtml(activeBahan)}
            className="tg-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh Bahan Ajar (.doc)
          </button>
        </div>

        <article className="tg-surface rounded-[26px] p-6 sm:p-9 space-y-6">
          <div>
            <div className="text-xs font-bold text-[#482B91]">{activeBahan.subjudul}</div>
            <h1 className="text-3xl font-extrabold text-[#211245] mt-1">{activeBahan.judul}</h1>
            <p className="text-sm text-[#493B6B] mt-2 leading-relaxed">{activeBahan.pengantar}</p>
          </div>

          {/* Crisp vector wave/pendulum illustration banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-[#F3EFFA] border border-[#E1D8F2] p-5 text-center">
            <div className="flex flex-col items-center">
              <svg width="96" height="68" viewBox="0 0 96 68" fill="none">
                <line x1="20" y1="8" x2="76" y2="8" stroke="#5B4D7A" strokeWidth="3" strokeLinecap="round" />
                <line x1="48" y1="8" x2="26" y2="50" stroke="#C7BBE0" strokeWidth="2" strokeDasharray="3 3" />
                <line x1="48" y1="8" x2="48" y2="52" stroke="#482B91" strokeWidth="2.5" />
                <circle cx="48" cy="52" r="9" fill="#B84B84" />
              </svg>
              <span className="text-xs font-bold text-[#211245] mt-1">Bandul Bergetar</span>
            </div>
            <div className="flex flex-col items-center">
              <svg width="96" height="68" viewBox="0 0 96 68" fill="none">
                <path d="M8 34 Q 20 8, 32 34 T 56 34 T 80 34" stroke="#6D4EC2" strokeWidth="4" fill="none" strokeLinecap="round" />
                <line x1="8" y1="34" x2="88" y2="34" stroke="#B6A8DA" strokeWidth="1.5" strokeDasharray="3 3" />
              </svg>
              <span className="text-xs font-bold text-[#211245] mt-1">Gelombang Transversal</span>
            </div>
            <div className="flex flex-col items-center">
              <svg width="96" height="68" viewBox="0 0 96 68" fill="none">
                {[12, 16, 20, 29, 38, 43, 47, 51, 61, 70, 74, 78, 82].map((x, idx) => (
                  <line key={idx} x1={x} y1="16" x2={x} y2="52" stroke="#4E967D" strokeWidth="2.5" strokeLinecap="round" />
                ))}
              </svg>
              <span className="text-xs font-bold text-[#211245] mt-1">Gelombang Longitudinal</span>
            </div>
          </div>

          <div className="space-y-4">
            {activeBahan.subbab.map((s, i) => (
              <div key={i} className="p-5 rounded-2xl bg-[#FAF8FE] border border-[#E5DDF4] space-y-2">
                <h2 className="text-lg font-extrabold text-[#211245]">{s.judulSubbab}</h2>
                <p className="text-sm text-[#352659] leading-relaxed">{s.isi}</p>
                <p className="text-xs text-[#493B6B]"><strong>Contoh nyata:</strong> {s.contohNyata}</p>
                <div className="text-xs font-bold text-[#482B91] bg-[#EDE7F7] px-3 py-1.5 rounded-lg inline-block">
                  {s.poinPenting}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#FDF7E8] border border-[#F0DFB6]">
              <h3 className="font-bold text-sm text-[#7D5817] mb-1.5">Fakta Menarik</h3>
              <ul className="list-disc list-inside text-xs text-[#4D3B16] space-y-1">
                {activeBahan.faktaMenarik.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            </div>
            <div className="p-4 rounded-2xl bg-[#EDF7F2] border border-[#C6E4D8]">
              <h3 className="font-bold text-sm text-[#1D5E46] mb-1.5">Rangkuman</h3>
              <ul className="list-disc list-inside text-xs text-[#1E4F3D] space-y-1">
                {activeBahan.rangkuman.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          </div>
        </article>
      </div>
    );
  }

  /* ======= MAIN LIST VIEW (Matches Video!) ======= */
  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Media3DIcon size={44} />}
        title="Bahan ajar dan media"
        subtitle="Buka di layar kelas, simulasi interaktif, atau unduh untuk dibagikan"
        actions={
          <button
            type="button"
            disabled={loadingAI}
            onClick={handleGenerateBahan}
            className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate Bahan Ajar Otomatis
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {state.materiList.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSelectedTpId(m.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
              activeTp?.id === m.id ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
            }`}
          >
            TP {m.kode} · {m.materiPokok}
          </button>
        ))}
      </div>

      <section className="tg-surface rounded-[24px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EAE2F6]">
          <h2 className="text-lg font-extrabold text-[#211245]">
            TP {activeTp?.kode}. {activeTp?.materiPokok}
          </h2>
        </div>

        <div className="divide-y divide-[#EFE9F9]">
          <div className="py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-[#211245] text-sm">
                {activeBahan?.judul || `Bacaan: ${activeTp?.materiPokok}`}
                <span className="ml-2 text-[11px] font-semibold text-[#1D5E46] bg-[#D5F0E3] px-2 py-0.5 rounded-md">
                  Bacaan
                </span>
              </div>
              <div className="text-xs text-[#665888] mt-0.5">
                Bacaan bergambar dengan tabel, fakta menarik, rangkuman, dan latihan pemahaman
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => (activeBahan ? setMode('bacaan') : handleGenerateBahan())}
                className="tg-btn-primary px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                {activeBahan ? 'Buka' : 'Generate'}
              </button>
              {activeBahan && (
                <button
                  type="button"
                  onClick={() => handleExportHtml(activeBahan)}
                  className="tg-btn-soft px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Unduh
                </button>
              )}
            </div>
          </div>

          <div className="py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-[#211245] text-sm">
                Laboratorium Bandul
                <span className="ml-2 text-[11px] font-semibold text-[#482B91] bg-[#E8E0F7] px-2 py-0.5 rounded-md">
                  Interaktif
                </span>
              </div>
              <div className="text-xs text-[#665888] mt-0.5">
                Simulasi ayunan bandul real-time dengan slider panjang tali, massa, simpangan, dan pencatat data
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMode('bandul')}
              className="tg-btn-primary px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              Buka
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
