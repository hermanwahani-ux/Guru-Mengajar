import React, { useState } from 'react';
import {
  AppState,
  AssessmentScore,
  AttendanceStatus,
  RemedialPlan,
  TeachingSession,
} from '../types';
import { PageHeader } from './PageHeader';
import { Journal3DIcon, Grades3DIcon, Remedial3DIcon } from './Icons';
import { KopSurat, PrintPreviewShell, SignatureFooter } from './KopSurat';
import { generateWithAI, uid } from '../lib/ai';
import { downloadCSV } from '../lib/export';
import {
  Loader2,
  Sparkles,
  Plus,
  Check,
  Download,
  CheckCircle2,
  Printer,
  Users,
  UserCheck,
} from 'lucide-react';

interface SharedProps {
  state: AppState;
  updateState: (fn: (prev: AppState) => AppState) => void;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

/* ==================== JURNAL & PRESENSI ==================== */
export const JurnalPresensiView: React.FC<
  SharedProps & { selectedSessionId: string; setSelectedSessionId: (id: string) => void }
> = ({ state, updateState, notify, selectedSessionId, setSelectedSessionId }) => {
  const [loadingAI, setLoadingAI] = useState(false);

  const session =
    state.sessions.find((s) => s.id === selectedSessionId) || state.sessions[0];
  const cls = state.classes.find((c) => c.id === session?.classId) || state.classes[0];

  const updateSession = (fn: (s: TeachingSession) => TeachingSession) => {
    if (!session) return;
    updateState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((x) => (x.id === session.id ? fn(x) : x)),
    }));
  };

  const handleAddSession = () => {
    const newSes: TeachingSession = {
      id: uid('ses'),
      tanggal: new Date().toISOString().slice(0, 10),
      classId: state.classes[0]?.id || '',
      jamKe: '1–2',
      kodeTp: state.materiList[0]?.kode || '8.1',
      materi: state.materiList[0]?.materiPokok || 'Pertemuan Baru',
      ringkasanKegiatan: '',
      catatanKetercapaian: '',
      kendala: '',
      tindakLanjut: '',
      tercatat: false,
      presensi: {},
    };
    updateState((prev) => ({ ...prev, sessions: [newSes, ...prev.sessions] }));
    setSelectedSessionId(newSes.id);
    notify('info', 'Pertemuan baru ditambahkan.');
  };

  const handleAllPresent = () => {
    if (!cls || !session) return;
    const all: Record<string, AttendanceStatus> = {};
    cls.students.forEach((s) => {
      all[s.id] = 'H';
    });
    updateSession((s) => ({ ...s, presensi: all }));
    notify('success', `Semua murid ${cls.nama} ditandai Hadir.`);
  };

  const handleGenerateJurnal = async () => {
    if (!session) return;
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        ringkasanKegiatan: string;
        catatanKetercapaian: string;
        kendala: string;
        tindakLanjut: string;
      }>('jurnal', state.profile, {
        kelas: cls?.nama || 'VIII A',
        tanggal: session.tanggal,
        materi: session.materi,
      });
      updateSession((s) => ({ ...s, ...res, tercatat: true }));
      notify('success', 'Catatan jurnal & refleksi pertemuan otomatis dibuat.');
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <div>
      <PageHeader
        icon={<Journal3DIcon size={44} />}
        title="Presensi dan jurnal"
        subtitle={`${state.sessions.filter((s) => s.tercatat).length} dari ${state.sessions.length} pertemuan sudah tercatat`}
        actions={
          <button
            type="button"
            onClick={handleAddSession}
            className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Pertemuan Baru
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 space-y-2.5">
          {state.sessions.map((ses) => {
            const c = state.classes.find((x) => x.id === ses.classId);
            const active = ses.id === session?.id;
            return (
              <button
                key={ses.id}
                type="button"
                onClick={() => setSelectedSessionId(ses.id)}
                className={`w-full text-left p-4 rounded-2xl transition-all cursor-pointer ${
                  active ? 'tg-nav-btn-active' : 'tg-surface text-[#211245]'
                }`}
              >
                <div className={`text-xs tabular-nums ${active ? 'text-white/80' : 'text-[#665888]'}`}>
                  {ses.tanggal} · {c?.nama || '-'} · Jam {ses.jamKe}
                </div>
                <div className="font-bold text-sm mt-0.5 truncate">{ses.materi}</div>
                <div
                  className={`text-[11px] font-semibold mt-1 ${
                    active ? 'text-white/90' : ses.tercatat ? 'text-[#27684F]' : 'text-[#9A6B11]'
                  }`}
                >
                  {ses.tercatat ? 'Tercatat' : 'Belum dicatat'}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 tg-surface rounded-[24px] p-5 sm:p-6 space-y-5">
          {session ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="date"
                  value={session.tanggal}
                  onChange={(e) => updateSession((s) => ({ ...s, tanggal: e.target.value }))}
                  className="px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm"
                />
                <select
                  value={session.classId}
                  onChange={(e) => updateSession((s) => ({ ...s, classId: e.target.value }))}
                  className="px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm font-semibold"
                >
                  {state.classes.map((c) => (
                    <option key={c.id} value={c.id}>Kelas {c.nama}</option>
                  ))}
                </select>
                <input
                  value={session.materi}
                  onChange={(e) => updateSession((s) => ({ ...s, materi: e.target.value }))}
                  placeholder="Topik pertemuan"
                  className="px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm"
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-[#EAE2F6]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-[#211245] text-base">Catatan Jurnal Mengajar</h2>
                  <button
                    type="button"
                    disabled={loadingAI}
                    onClick={handleGenerateJurnal}
                    className="tg-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    {loadingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    Generate Jurnal Otomatis
                  </button>
                </div>

                {[
                  { key: 'ringkasanKegiatan' as const, label: 'Ringkasan Kegiatan' },
                  { key: 'catatanKetercapaian' as const, label: 'Catatan Ketercapaian Murid' },
                  { key: 'kendala' as const, label: 'Kendala Pembelajaran' },
                  { key: 'tindakLanjut' as const, label: 'Rencana Tindak Lanjut' },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-xs font-bold text-[#5B4D7A] mb-1">{f.label}</label>
                    <textarea
                      rows={2}
                      value={session[f.key]}
                      onChange={(e) => updateSession((s) => ({ ...s, [f.key]: e.target.value }))}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm text-[#211245]"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-3 border-t border-[#EAE2F6]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-[#211245] text-base">Presensi Murid ({cls?.nama})</h2>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleAllPresent}
                      className="tg-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Semua Hadir
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateSession((s) => ({ ...s, tercatat: true }));
                        notify('success', 'Jurnal dan presensi disimpan.');
                      }}
                      className="tg-btn-primary inline-flex items-center gap-1 px-4 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Tandai Tercatat
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {cls?.students.map((st) => {
                    const status = session.presensi[st.id] || 'H';
                    return (
                      <div
                        key={st.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#E5DDF4]"
                      >
                        <span className="text-xs font-semibold text-[#211245] truncate">{st.nama}</span>
                        <div className="flex gap-1 shrink-0">
                          {(['H', 'S', 'I', 'A'] as const).map((code) => (
                            <button
                              key={code}
                              type="button"
                              onClick={() =>
                                updateSession((s) => ({
                                  ...s,
                                  presensi: { ...s.presensi, [st.id]: code },
                                }))
                              }
                              className={`w-7 h-7 rounded-lg text-[11px] font-bold cursor-pointer ${
                                status === code
                                  ? code === 'H'
                                    ? 'bg-[#4E967D] text-white'
                                    : code === 'S'
                                      ? 'bg-[#DDB45A] text-[#211245]'
                                      : code === 'I'
                                        ? 'bg-[#7B96C8] text-white'
                                        : 'bg-[#C75A6E] text-white'
                                  : 'bg-white text-[#665888] border border-[#E2D9F2]'
                              }`}
                            >
                              {code}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#665888]">Pilih atau tambah pertemuan.</p>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==================== ASESMEN DAN NILAI ==================== */
export const DaftarNilaiView: React.FC<SharedProps> = ({ state, updateState, notify }) => {
  const [classId, setClassId] = useState(state.classes[0]?.id || '');
  const [newJudul, setNewJudul] = useState('');
  const [newJenis, setNewJenis] = useState<AssessmentScore['jenis']>('Formatif');
  const [printOpen, setPrintOpen] = useState(false);

  const cls = state.classes.find((c) => c.id === classId) || state.classes[0];
  const classAssessments = state.assessments.filter((a) => a.classId === cls?.id);

  const handleAdd = () => {
    if (!cls || !newJudul.trim()) return;
    const item: AssessmentScore = {
      id: uid('asm'),
      judul: newJudul.trim(),
      jenis: newJenis,
      classId: cls.id,
      kodeTp: state.materiList[0]?.kode || '8.1',
      tanggal: new Date().toISOString().slice(0, 10),
      scores: {},
    };
    updateState((prev) => ({ ...prev, assessments: [...prev.assessments, item] }));
    setNewJudul('');
    notify('success', `Asesmen "${item.judul}" ditambahkan.`);
  };

  const setScore = (assessmentId: string, studentId: string, val: string) => {
    const parsed = val === '' ? null : Math.max(0, Math.min(100, Number(val)));
    updateState((prev) => ({
      ...prev,
      assessments: prev.assessments.map((a) =>
        a.id === assessmentId
          ? { ...a, scores: { ...a.scores, [studentId]: Number.isNaN(parsed) ? null : parsed } }
          : a
      ),
    }));
  };

  const handleExport = () => {
    if (!cls) return;
    downloadCSV(
      `Daftar_Nilai_${cls.nama.replace(/\s+/g, '_')}.csv`,
      ['NISN', 'Nama Murid', ...classAssessments.map((a) => a.judul), 'Rata-rata', 'Status KKTP'],
      cls.students.map((s) => {
        const vals = classAssessments.map((a) => a.scores[s.id]);
        const valid = vals.filter((v): v is number => typeof v === 'number');
        const avg = valid.length ? Math.round(valid.reduce((x, y) => x + y, 0) / valid.length) : 0;
        return [
          s.nisn,
          s.nama,
          ...vals.map((v) => (typeof v === 'number' ? v : '')),
          avg,
          avg >= state.profile.kktpDefault ? 'Tuntas' : 'Remedial',
        ];
      })
    );
  };

  if (printOpen && cls) {
    return (
      <PrintPreviewShell onBack={() => setPrintOpen(false)}>
        <KopSurat
          profile={state.profile}
          title={`DAFTAR NILAI ASESMEN — KELAS ${cls.nama}`}
          subtitle={`${state.profile.mapel} · Semester ${state.profile.semester} ${state.profile.tahunAjaran} · KKTP ${state.profile.kktpDefault}`}
        />
        <table className="w-full text-xs border border-[#D9CEF0]">
          <thead>
            <tr className="bg-[#F2ECFA]">
              <th className="border border-[#D9CEF0] px-2 py-1.5 w-10">No</th>
              <th className="border border-[#D9CEF0] px-2 py-1.5 text-left">Nama Murid</th>
              {classAssessments.map((a) => (
                <th key={a.id} className="border border-[#D9CEF0] px-2 py-1.5 text-center">
                  {a.judul}
                </th>
              ))}
              <th className="border border-[#D9CEF0] px-2 py-1.5 text-center w-20">Rata-rata</th>
              <th className="border border-[#D9CEF0] px-2 py-1.5 text-center w-24">Status</th>
            </tr>
          </thead>
          <tbody>
            {cls.students.map((s, idx) => {
              const vals = classAssessments
                .map((a) => a.scores[s.id])
                .filter((v): v is number => typeof v === 'number');
              const avg = vals.length
                ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length)
                : null;
              return (
                <tr key={s.id}>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center tabular-nums">{idx + 1}</td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 font-semibold">{s.nama}</td>
                  {classAssessments.map((a) => (
                    <td key={a.id} className="border border-[#D9CEF0] px-2 py-1.5 text-center tabular-nums">
                      {typeof a.scores[s.id] === 'number' ? a.scores[s.id] : '-'}
                    </td>
                  ))}
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center font-bold tabular-nums">
                    {avg ?? '-'}
                  </td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center font-bold">
                    {avg === null ? '-' : avg >= state.profile.kktpDefault ? 'Tuntas' : 'Remedial'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <SignatureFooter profile={state.profile} />
      </PrintPreviewShell>
    );
  }

  return (
    <div>
      <PageHeader
        icon={<Grades3DIcon size={44} />}
        title="Asesmen dan nilai"
        subtitle={`Batas KKTP: ${state.profile.kktpDefault} · Klik sel nilai untuk mengubah langsung`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak daftar nilai
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Unduh CSV
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 mb-5">
        {state.classes.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setClassId(c.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              cls?.id === c.id ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
            }`}
          >
            Kelas {c.nama}
          </button>
        ))}
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <input
            value={newJudul}
            onChange={(e) => setNewJudul(e.target.value)}
            placeholder="Tambah asesmen..."
            className="px-3 py-2 rounded-xl bg-white border border-[#D4C9EB] text-sm w-48"
          />
          <select
            value={newJenis}
            onChange={(e) => setNewJenis(e.target.value as AssessmentScore['jenis'])}
            className="px-2.5 py-2 rounded-xl bg-white border border-[#D4C9EB] text-xs font-semibold"
          >
            <option value="Formatif">Formatif</option>
            <option value="Sumatif">Sumatif</option>
            <option value="STS">STS</option>
            <option value="SAS">SAS</option>
          </select>
          <button
            type="button"
            onClick={handleAdd}
            className="tg-btn-primary inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah
          </button>
        </div>
      </div>

      {/* Assessment summary cards */}
      {classAssessments.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
          {classAssessments.map((a) => {
            const vals = (cls?.students || [])
              .map((s) => a.scores[s.id])
              .filter((v): v is number => typeof v === 'number');
            const avg = vals.length
              ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length)
              : null;
            return (
              <div key={a.id} className="tg-surface rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#482B91]">{a.jenis} · TP {a.kodeTp}</div>
                  <div className="font-bold text-sm text-[#211245] truncate">{a.judul}</div>
                  <div className="text-xs text-[#665888] tabular-nums">
                    {vals.length}/{cls?.students.length || 0} dinilai · {a.tanggal}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] text-[#665888]">Rata-rata</div>
                  <div className="text-lg font-extrabold text-[#482B91] tabular-nums">
                    {avg ?? '-'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <section className="tg-surface rounded-[24px] p-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E5DDF4] text-left text-[#5B4D7A] text-xs">
              <th className="py-2.5 pr-3 font-semibold sticky left-0 bg-white">Nama Murid</th>
              {classAssessments.map((a) => (
                <th key={a.id} className="py-2.5 px-2 font-semibold text-center min-w-[120px]">
                  <div className="text-[#211245]">{a.judul}</div>
                  <div className="text-[11px] font-normal text-[#665888]">{a.jenis}</div>
                </th>
              ))}
              <th className="py-2.5 pl-3 font-semibold text-right">Rata-rata</th>
              <th className="py-2.5 pl-3 font-semibold text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {cls?.students.map((s) => {
              const vals = classAssessments
                .map((a) => a.scores[s.id])
                .filter((v): v is number => typeof v === 'number');
              const avg = vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length) : null;
              return (
                <tr key={s.id} className="border-b border-[#F1ECFA] hover:bg-[#FAF7FE]">
                  <td className="py-2 pr-3 font-semibold text-[#211245] whitespace-nowrap sticky left-0 bg-white">
                    {s.nama}
                  </td>
                  {classAssessments.map((a) => {
                    const val = a.scores[s.id];
                    return (
                      <td key={a.id} className="py-1.5 px-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={typeof val === 'number' ? val : ''}
                          onChange={(e) => setScore(a.id, s.id, e.target.value)}
                          className={`w-16 text-center py-1 rounded-lg border tabular-nums text-xs font-bold ${
                            typeof val === 'number' && val < state.profile.kktpDefault
                              ? 'bg-[#FDF0F2] border-[#E8B2BE] text-[#962D46]'
                              : 'bg-[#F8F5FD] border-[#D9CEF0] text-[#211245]'
                          }`}
                        />
                      </td>
                    );
                  })}
                  <td className="py-2 pl-3 text-right font-extrabold tabular-nums text-[#482B91]">
                    {avg ?? '-'}
                  </td>
                  <td className="py-2 pl-3 text-right text-xs font-bold whitespace-nowrap">
                    {avg === null ? (
                      <span className="text-[#665888]">Belum lengkap</span>
                    ) : avg >= state.profile.kktpDefault ? (
                      <span className="text-[#27684F]">Tuntas</span>
                    ) : (
                      <span className="text-[#A02C43]">Remedial</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
};

/* ==================== REMEDIAL & PENGAYAAN (2 Tabs: Per TP | Per murid) ==================== */
export const RemedialPengayaanView: React.FC<SharedProps> = ({ state, updateState, notify }) => {
  const [remTab, setRemTab] = useState<'tp' | 'murid'>('tp');
  const [selectedTpId, setSelectedTpId] = useState(state.materiList[0]?.id || '');
  const [printMode, setPrintMode] = useState<'none' | 'program' | 'kartu'>('none');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);

  const activeTp = state.materiList.find((m) => m.id === selectedTpId) || state.materiList[0];
  const primaryClass = state.classes[0];
  const classAssessments = state.assessments.filter((a) => a.classId === primaryClass?.id);

  const getStudentAvg = (sid: string): number | null => {
    const vals = classAssessments
      .map((a) => a.scores[sid])
      .filter((v): v is number => typeof v === 'number');
    if (!vals.length) return null;
    return Math.round(vals.reduce((x, y) => x + y, 0) / vals.length);
  };

  const getSoloBand = (avg: number | null) => {
    if (avg === null)
      return {
        label: 'Belum dinilai',
        solo: '-',
        group: 'Bimbingan kelompok kecil',
        color: 'bg-[#F3EEFB] border-[#DED2F3] text-[#493B6B]',
        target: 'Ikuti asesmen formatif untuk memetakan kebutuhan belajar.',
      };
    if (avg <= 40)
      return {
        label: 'Prastruktural',
        solo: 'Prastruktural (0–40)',
        group: 'Pendampingan perorangan',
        color: 'bg-[#FDF0F2] border-[#EFC7D0] text-[#7A2035]',
        target: 'Pahami kembali istilah dasar dan contoh konkret dengan bimbingan langsung guru.',
      };
    if (avg <= 60)
      return {
        label: 'Unistruktural',
        solo: 'Unistruktural (41–60)',
        group: 'Bimbingan kelompok kecil',
        color: 'bg-[#FDF4E8] border-[#F0D3AE] text-[#7F4F14]',
        target: 'Hubungkan satu fakta utama dengan langkah pemecahan masalah sederhana.',
      };
    if (avg < state.profile.kktpDefault)
      return {
        label: 'Multistruktural',
        solo: 'Multistruktural (61–74)',
        group: 'Tutor sebaya',
        color: 'bg-[#FEF9E7] border-[#EFE0A8] text-[#785E12]',
        target: 'Kaitkan beberapa konsep agar dapat menjelaskan sebab-akibat secara utuh.',
      };
    if (avg < 90)
      return {
        label: 'Relasional',
        solo: 'Relasional (75–89)',
        group: 'Penyelidikan mandiri',
        color: 'bg-[#EDF7F2] border-[#BFE0D2] text-[#215E46]',
        target: 'Terapkan konsep pada studi kasus nyata atau eksperimen terbuka.',
      };
    return {
      label: 'Abstrak diperluas',
      solo: 'Abstrak diperluas (90–100)',
      group: 'Proyek kecil dan menjadi tutor',
      color: 'bg-[#EEE9FA] border-[#CABBEF] text-[#3B217D]',
      target: 'Rancang proyek mini dan dampingi teman sekelas sebagai tutor sebaya.',
    };
  };

  const studentsWithBand = (primaryClass?.students || []).map((s) => {
    const avg = getStudentAvg(s.id);
    return { ...s, avg, band: getSoloBand(avg) };
  });

  const groups = [
    {
      title: 'Pendampingan perorangan',
      desc: 'Skor 0–40 (Prastruktural)',
      tint: 'bg-[#FDF0F2] border-[#EFC7D0]',
      titleColor: 'text-[#8F243D]',
      members: studentsWithBand.filter((x) => x.band.group === 'Pendampingan perorangan'),
    },
    {
      title: 'Bimbingan kelompok kecil',
      desc: 'Skor 41–60 (Unistruktural)',
      tint: 'bg-[#FDF4E8] border-[#F0D3AE]',
      titleColor: 'text-[#8A5412]',
      members: studentsWithBand.filter((x) => x.band.group === 'Bimbingan kelompok kecil'),
    },
    {
      title: 'Tutor sebaya',
      desc: `Skor 61–${state.profile.kktpDefault - 1} (Multistruktural)`,
      tint: 'bg-[#FEF9E7] border-[#EFE0A8]',
      titleColor: 'text-[#7A5E0F]',
      members: studentsWithBand.filter((x) => x.band.group === 'Tutor sebaya'),
    },
    {
      title: 'Penyelidikan mandiri',
      desc: `Skor ${state.profile.kktpDefault}–89 (Relasional)`,
      tint: 'bg-[#EDF7F2] border-[#BFE0D2]',
      titleColor: 'text-[#215E46]',
      members: studentsWithBand.filter((x) => x.band.group === 'Penyelidikan mandiri'),
    },
    {
      title: 'Proyek kecil dan menjadi tutor',
      desc: 'Skor 90–100 (Abstrak diperluas)',
      tint: 'bg-[#EEE9FA] border-[#CABBEF]',
      titleColor: 'text-[#482B91]',
      members: studentsWithBand.filter((x) => x.band.group === 'Proyek kecil dan menjadi tutor'),
    },
  ];

  const belowKktp = studentsWithBand.filter(
    (s) => s.avg !== null && s.avg < state.profile.kktpDefault
  );
  const existingPlan = state.remedialPlans.find((r) => r.kodeTp === activeTp?.kode);

  const handleGenerate = async () => {
    if (!activeTp || !primaryClass) return;
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        strategiRemedial: string;
        metodeBimbingan: string;
        soalRemedial: { soal: string; kunci: string }[];
        aktivitasPengayaan: string[];
      }>('remedial_pengayaan', state.profile, {
        materi: activeTp.materiPokok,
        jumlahRemedial: belowKktp.length,
        kktp: state.profile.kktpDefault,
      });
      const plan: RemedialPlan = {
        id: uid('rem'),
        classId: primaryClass.id,
        kodeTp: activeTp.kode,
        materi: activeTp.materiPokok,
        studentIds: belowKktp.map((s) => s.id),
        tindakLanjutSelesai: false,
        ...res,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      updateState((prev) => ({
        ...prev,
        remedialPlans: [plan, ...prev.remedialPlans.filter((r) => r.kodeTp !== activeTp.kode)],
      }));
      notify('success', `Program remedial & pengayaan "${activeTp.materiPokok}" otomatis dibuat.`);
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  // ============== PRINT PREVIEW: KARTU MURID / PROGRAM ==============
  if (printMode === 'kartu' && selectedStudentId) {
    const st = studentsWithBand.find((x) => x.id === selectedStudentId);
    if (st) {
      return (
        <PrintPreviewShell onBack={() => setPrintMode('none')}>
          <KopSurat
            profile={state.profile}
            title="KARTU TINDAK LANJUT MURID"
            subtitle={`Kelas ${primaryClass?.nama || '-'} · ${state.profile.mapel} · TP ${activeTp?.kode || '-'}`}
          />
          <div className="space-y-4 text-sm max-w-xl mx-auto border-2 border-[#D9CEF0] rounded-2xl p-6">
            <div className="flex justify-between items-start border-b border-[#EAE2F6] pb-3">
              <div>
                <div className="text-xs text-[#665888]">Nama murid</div>
                <div className="text-xl font-extrabold text-[#211245]">{st.nama}</div>
                <div className="text-xs text-[#665888] font-mono tabular-nums">NISN: {st.nisn}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#665888]">Rata-rata</div>
                <div className="text-2xl font-extrabold text-[#482B91] tabular-nums">{st.avg ?? '-'}</div>
              </div>
            </div>
            <div className="text-xs space-y-2">
              <div><strong>Tingkat SOLO:</strong> {st.band.solo}</div>
              <div><strong>Kelompok belajar:</strong> {st.band.group}</div>
              <div><strong>Target capaian berikutnya:</strong> {st.band.target}</div>
              {existingPlan && (
                <div><strong>Strategi pendampingan:</strong> {existingPlan.strategiRemedial}</div>
              )}
            </div>
          </div>
          <SignatureFooter profile={state.profile} />
        </PrintPreviewShell>
      );
    }
  }

  if (printMode === 'program' && activeTp) {
    return (
      <PrintPreviewShell onBack={() => setPrintMode('none')}>
        <KopSurat
          profile={state.profile}
          title="PROGRAM REMEDIAL DAN PENGAYAAN"
          subtitle={`TP ${activeTp.kode}: ${activeTp.materiPokok} · Kelas ${primaryClass?.nama || '-'}`}
        />
        <div className="space-y-4 text-xs">
          <table className="w-full border border-[#D9CEF0]">
            <thead>
              <tr className="bg-[#F2ECFA]">
                <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Kelompok (SOLO)</th>
                <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-center w-20">Jumlah</th>
                <th className="border border-[#D9CEF0] px-2.5 py-1.5 text-left">Daftar Murid</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.title}>
                  <td className="border border-[#D9CEF0] px-2.5 py-1.5 font-bold">
                    {g.title} ({g.desc})
                  </td>
                  <td className="border border-[#D9CEF0] px-2.5 py-1.5 text-center tabular-nums font-bold">
                    {g.members.length}
                  </td>
                  <td className="border border-[#D9CEF0] px-2.5 py-1.5">
                    {g.members.length ? g.members.map((m) => m.nama).join(', ') : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {existingPlan && (
            <div className="space-y-2 pt-2">
              <p><strong>Strategi Remedial:</strong> {existingPlan.strategiRemedial}</p>
              <p><strong>Metode Bimbingan:</strong> {existingPlan.metodeBimbingan}</p>
              <div>
                <strong>Soal Latihan Remedial:</strong>
                <ol className="list-decimal list-inside mt-1 space-y-1">
                  {existingPlan.soalRemedial.map((q, i) => (
                    <li key={i}>{q.soal} (Kunci: {q.kunci})</li>
                  ))}
                </ol>
              </div>
              <div>
                <strong>Aktivitas Pengayaan:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  {existingPlan.aktivitasPengayaan.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
        <SignatureFooter profile={state.profile} />
      </PrintPreviewShell>
    );
  }

  return (
    <div>
      <PageHeader
        icon={<Remedial3DIcon size={44} />}
        title="Remedial, pengayaan"
        subtitle={`${belowKktp.length} murid perlu pendampingan (< KKTP ${state.profile.kktpDefault}) · Pengelompokan berbasis Taksonomi SOLO`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setPrintMode('program')}
              className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak program
            </button>
            <button
              type="button"
              disabled={loadingAI || !activeTp}
              onClick={handleGenerate}
              className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Program
            </button>
          </>
        }
      />

      {/* 2 Video-Matching Tabs: Per TP | Per murid */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRemTab('tp')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              remTab === 'tp' ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
            }`}
          >
            <Users className="w-4 h-4" />
            Per TP
          </button>
          <button
            type="button"
            onClick={() => setRemTab('murid')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              remTab === 'murid' ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            Per murid
          </button>
        </div>

        <select
          value={selectedTpId}
          onChange={(e) => setSelectedTpId(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-white border border-[#D4C9EB] text-xs font-bold text-[#211245]"
        >
          {state.materiList.map((m) => (
            <option key={m.id} value={m.id}>
              TP {m.kode} — {m.materiPokok}
            </option>
          ))}
        </select>
      </div>

      {/* TAB 1: Per TP (5 SOLO Grouping Cards) */}
      {remTab === 'tp' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((g) => (
              <div key={g.title} className={`rounded-2xl border p-4 space-y-2 ${g.tint}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className={`font-extrabold text-sm ${g.titleColor}`}>{g.title}</div>
                    <div className="text-[11px] text-[#5B4D7A]">{g.desc}</div>
                  </div>
                  <span className="text-lg font-extrabold text-[#211245] tabular-nums">
                    {g.members.length}
                  </span>
                </div>
                <div className="text-xs text-[#352659] space-y-1 pt-1">
                  {g.members.length > 0 ? (
                    g.members.map((m) => (
                      <div key={m.id} className="flex justify-between gap-2">
                        <span className="truncate font-medium">{m.nama}</span>
                        <span className="tabular-nums font-bold">{m.avg ?? '-'}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[#7E6FA1] italic">Belum ada murid di kelompok ini.</div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <section className="tg-surface rounded-[24px] p-5 sm:p-6">
            {!existingPlan ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-[#665888]">
                  Belum ada rincian soal remedial & aktivitas pengayaan untuk TP {activeTp?.kode}.
                </p>
                <button
                  type="button"
                  disabled={loadingAI}
                  onClick={handleGenerate}
                  className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Generate Sekarang
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EAE2F6]">
                  <div>
                    <h2 className="font-bold text-lg text-[#211245]">
                      Program TP {existingPlan.kodeTp}: {existingPlan.materi}
                    </h2>
                    <p className="text-xs text-[#665888]">Diperbarui {existingPlan.updatedAt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        remedialPlans: prev.remedialPlans.map((r) =>
                          r.id === existingPlan.id
                            ? { ...r, tindakLanjutSelesai: !r.tindakLanjutSelesai }
                            : r
                        ),
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      existingPlan.tindakLanjutSelesai
                        ? 'bg-[#6DB39A]/25 text-[#1F5C46]'
                        : 'tg-btn-soft text-[#211245]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {existingPlan.tindakLanjutSelesai ? 'Tindak Lanjut Selesai' : 'Tandai Selesai'}
                  </button>
                </div>
                <div className="text-sm space-y-1.5">
                  <p><strong>Strategi Remedial:</strong> {existingPlan.strategiRemedial}</p>
                  <p><strong>Metode Bimbingan:</strong> {existingPlan.metodeBimbingan}</p>
                </div>
                <div>
                  <h3 className="font-bold text-[#211245] text-sm mb-2">Soal Latihan Remedial</h3>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-[#352659]">
                    {existingPlan.soalRemedial.map((q, i) => (
                      <li key={i}>
                        {q.soal}
                        <div className="text-xs text-[#27684F] ml-5 mt-0.5">Kunci: {q.kunci}</div>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="p-4 rounded-2xl bg-[#F6F2FC] border border-[#E5DDF4]">
                  <h3 className="font-bold text-[#211245] text-sm mb-1.5">
                    Aktivitas Pengayaan (Murid Melampaui KKTP)
                  </h3>
                  <ul className="list-disc list-inside text-xs text-[#352659] space-y-1">
                    {existingPlan.aktivitasPengayaan.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Per murid */}
      {remTab === 'murid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {studentsWithBand.map((s) => (
            <div
              key={s.id}
              className={`rounded-2xl border p-4 space-y-2.5 flex flex-col justify-between ${s.band.color}`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm text-[#211245] truncate">{s.nama}</div>
                    <div className="text-[11px] font-semibold opacity-80">{s.band.solo}</div>
                  </div>
                  <div className="text-xl font-extrabold text-[#211245] tabular-nums shrink-0">
                    {s.avg ?? '-'}
                  </div>
                </div>
                <div className="text-xs font-bold text-[#211245]">{s.band.group}</div>
                <p className="text-xs opacity-90 leading-relaxed">{s.band.target}</p>
              </div>
              <div className="flex gap-2 pt-2 border-t border-black/10">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudentId(s.id);
                    setPrintMode('kartu');
                  }}
                  className="bg-white/85 hover:bg-white text-[#211245] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak kartu
                </button>
                <button
                  type="button"
                  onClick={() => setRemTab('tp')}
                  className="bg-white/60 hover:bg-white text-[#211245] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Program
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
