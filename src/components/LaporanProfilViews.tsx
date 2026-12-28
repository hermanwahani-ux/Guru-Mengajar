import React, { useState } from 'react';
import { AppState, ReportDescription, TeacherProfile } from '../types';
import { PageHeader } from './PageHeader';
import { Report3DIcon } from './Icons';
import { KopSurat, PrintPreviewShell, SignatureFooter } from './KopSurat';
import { generateWithAI } from '../lib/ai';
import { downloadCSV, downloadJSON } from '../lib/export';
import { Loader2, Sparkles, Download, Printer, Upload, RotateCcw, Save, Settings2 } from 'lucide-react';

interface SharedProps {
  state: AppState;
  updateState: (fn: (prev: AppState) => AppState) => void;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

/* ==================== REKAP & RAPOR ==================== */
export const RaporRekapView: React.FC<SharedProps> = ({ state, updateState, notify }) => {
  const [classId, setClassId] = useState(state.classes[0]?.id || '');
  const [printOpen, setPrintOpen] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);

  const cls = state.classes.find((c) => c.id === classId) || state.classes[0];
  const classAssessments = state.assessments.filter((a) => a.classId === cls?.id);

  const getAvg = (studentId: string) => {
    const vals = classAssessments
      .map((a) => a.scores[studentId])
      .filter((v): v is number => typeof v === 'number');
    if (!vals.length) return 0;
    return Math.round(vals.reduce((x, y) => x + y, 0) / vals.length);
  };

  const handleGenerateDescriptions = async () => {
    if (!cls || cls.students.length === 0) return;
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        descriptions: { studentId: string; capaianTertinggi: string; perluBimbingan: string }[];
      }>('rapor_deskripsi', state.profile, {
        muridList: cls.students.map((s) => ({
          studentId: s.id,
          nama: s.nama,
          nilaiAkhir: getAvg(s.id),
        })),
        materiList: state.materiList.map((m) => m.materiPokok),
      });

      updateState((prev) => {
        const next = { ...prev.reportDescriptions };
        for (const d of res.descriptions || []) {
          next[d.studentId] = {
            studentId: d.studentId,
            classId: cls.id,
            capaianTertinggi: d.capaianTertinggi,
            perluBimbingan: d.perluBimbingan,
            catatanWali: next[d.studentId]?.catatanWali || '',
          };
        }
        return { ...prev, reportDescriptions: next };
      });
      notify('success', `Deskripsi capaian rapor otomatis dibuat untuk kelas ${cls.nama}.`);
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleExportCSV = () => {
    if (!cls) return;
    downloadCSV(
      `Rapor_${state.profile.mapel}_${cls.nama.replace(/\s+/g, '_')}.csv`,
      ['NISN', 'Nama Murid', 'Nilai Akhir', 'Predikat', 'Capaian Tertinggi', 'Perlu Bimbingan'],
      cls.students.map((s) => {
        const avg = getAvg(s.id);
        const predikat = avg >= 86 ? 'Sangat Baik' : avg >= 75 ? 'Baik' : avg >= 61 ? 'Cukup' : 'Perlu Bimbingan';
        const desc = state.reportDescriptions[s.id];
        return [s.nisn, s.nama, avg, predikat, desc?.capaianTertinggi || '', desc?.perluBimbingan || ''];
      })
    );
  };

  if (printOpen && cls) {
    return (
      <PrintPreviewShell onBack={() => setPrintOpen(false)}>
        <KopSurat
          profile={state.profile}
          title={`REKAP NILAI & DESKRIPSI RAPOR — KELAS ${cls.nama}`}
          subtitle={`${state.profile.mapel} · Fase ${state.profile.fase} · Semester ${state.profile.semester} ${state.profile.tahunAjaran}`}
        />
        <table className="w-full text-xs border border-[#D9CEF0]">
          <thead>
            <tr className="bg-[#F2ECFA]">
              <th className="border border-[#D9CEF0] px-2 py-1.5 w-10">No</th>
              <th className="border border-[#D9CEF0] px-2 py-1.5 text-left">Nama Murid</th>
              <th className="border border-[#D9CEF0] px-2 py-1.5 w-16 text-center">Nilai</th>
              <th className="border border-[#D9CEF0] px-2 py-1.5 text-left">Capaian Tertinggi</th>
              <th className="border border-[#D9CEF0] px-2 py-1.5 text-left">Perlu Bimbingan</th>
            </tr>
          </thead>
          <tbody>
            {cls.students.map((s, i) => {
              const avg = getAvg(s.id);
              const desc = state.reportDescriptions[s.id];
              return (
                <tr key={s.id} className="align-top">
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center tabular-nums">{i + 1}</td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 font-semibold whitespace-nowrap">
                    <div>{s.nama}</div>
                    <div className="text-[10px] font-mono text-[#665888]">{s.nisn}</div>
                  </td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5 text-center font-extrabold tabular-nums text-[#482B91]">
                    {avg}
                  </td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5">{desc?.capaianTertinggi || '-'}</td>
                  <td className="border border-[#D9CEF0] px-2 py-1.5">{desc?.perluBimbingan || '-'}</td>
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
        icon={<Report3DIcon size={44} />}
        title="Rapor"
        subtitle={`Deskripsi capaian kompetensi Kurikulum Merdeka · Kelas ${cls?.nama || '-'} · ${state.profile.mapel}`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak rekap
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
            <button
              type="button"
              disabled={loadingAI}
              onClick={handleGenerateDescriptions}
              className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Deskripsi Rapor
            </button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2 mb-5 no-print">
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
      </div>

      <section className="tg-surface rounded-[24px] p-5 sm:p-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E5DDF4] text-left text-[#5B4D7A] text-xs">
              <th className="py-2.5 pr-3 font-semibold">Nama Murid</th>
              <th className="py-2.5 pr-3 font-semibold text-right">Nilai Akhir</th>
              <th className="py-2.5 pr-3 font-semibold">Capaian Tertinggi</th>
              <th className="py-2.5 font-semibold">Perlu Bimbingan</th>
            </tr>
          </thead>
          <tbody>
            {cls?.students.map((s) => {
              const avg = getAvg(s.id);
              const desc: ReportDescription | undefined = state.reportDescriptions[s.id];
              return (
                <tr key={s.id} className="border-b border-[#F1ECFA] align-top">
                  <td className="py-3 pr-3 whitespace-nowrap">
                    <div className="font-bold text-[#211245]">{s.nama}</div>
                    <div className="text-[11px] font-mono text-[#665888] tabular-nums">{s.nisn}</div>
                  </td>
                  <td className="py-3 pr-3 text-right font-extrabold text-base text-[#482B91] tabular-nums">
                    {avg}
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#27684F] leading-relaxed min-w-[240px]">
                    {desc?.capaianTertinggi || <span className="text-[#8E81AB]">Klik Generate Deskripsi Rapor</span>}
                  </td>
                  <td className="py-3 text-xs text-[#7D5817] leading-relaxed min-w-[240px]">
                    {desc?.perluBimbingan || <span className="text-[#8E81AB]">-</span>}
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

/* ==================== PROFIL & PENGATURAN ==================== */
export const ProfilPengaturanView: React.FC<
  SharedProps & { onResetSeed: () => void; onImportState: (data: AppState) => void }
> = ({ state, updateState, notify, onResetSeed, onImportState }) => {
  const [draft, setDraft] = useState<TeacherProfile>(state.profile);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateState((prev) => ({ ...prev, profile: draft }));
    notify('success', 'Profil guru & pengaturan mata pelajaran disimpan.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (parsed && parsed.profile && Array.isArray(parsed.classes)) {
          onImportState(parsed);
          setDraft(parsed.profile);
          notify('success', 'Cadangan data berhasil dipulihkan.');
        } else {
          notify('error', 'Format file cadangan tidak valid.');
        }
      } catch {
        notify('error', 'Gagal membaca file JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div>
      <PageHeader
        icon={<Settings2 className="w-10 h-10 text-[#482B91]" />}
        title="Profil Guru & Mata Pelajaran"
        subtitle="Seluruh fitur Generate Otomatis akan menyesuaikan identitas mata pelajaran, fase, kelas, dan semester ini"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleSave} className="lg:col-span-8 tg-surface rounded-[24px] p-6 space-y-5">
          <div>
            <h2 className="font-extrabold text-[#211245] text-base mb-3">Identitas</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: 'Nama sekolah', key: 'sekolah' as const },
                { label: 'Instansi di kop', key: 'instansiKop' as const, placeholder: 'Dinas Pendidikan' },
                { label: 'Alamat sekolah', key: 'alamatSekolah' as const, placeholder: 'Jalan Pelajar No. 1' },
                { label: 'Kota untuk tanda tangan', key: 'kotaTandaTangan' as const, placeholder: 'Kota Contoh' },
                { label: 'Nama guru dan gelar', key: 'namaGuru' as const },
                { label: 'NIP guru', key: 'nip' as const },
                { label: 'Kepala sekolah', key: 'kepalaSekolah' as const },
                { label: 'NIP kepala sekolah', key: 'nipKepala' as const },
                { label: 'Mata pelajaran', key: 'mapel' as const },
                { label: 'Kelas', key: 'kelas' as const },
                { label: 'Tahun ajaran', key: 'tahunAjaran' as const },
                { label: 'Tanggal aktif (Beranda)', key: 'tanggalAktif' as const },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-bold text-[#5B4D7A] mb-1">{field.label}</label>
                  <input
                    value={draft[field.key] || ''}
                    placeholder={field.placeholder || ''}
                    onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm text-[#211245]"
                  />
                </div>
              ))}

              <div>
                <label className="block text-xs font-bold text-[#5B4D7A] mb-1">Jenjang</label>
                <select
                  value={draft.jenjang}
                  onChange={(e) => setDraft({ ...draft, jenjang: e.target.value as TeacherProfile['jenjang'] })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm text-[#211245]"
                >
                  {(['SD', 'SMP', 'SMA', 'SMK'] as const).map((j) => (
                    <option key={j} value={j}>{j}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B4D7A] mb-1">Fase Kurikulum Merdeka</label>
                <select
                  value={draft.fase}
                  onChange={(e) => setDraft({ ...draft, fase: e.target.value as TeacherProfile['fase'] })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm text-[#211245]"
                >
                  {(['A', 'B', 'C', 'D', 'E', 'F'] as const).map((f) => (
                    <option key={f} value={f}>Fase {f}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B4D7A] mb-1">Semester</label>
                <select
                  value={draft.semester}
                  onChange={(e) => setDraft({ ...draft, semester: e.target.value as 'Ganjil' | 'Genap' })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm text-[#211245]"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B4D7A] mb-1">JP per minggu</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={draft.jpPerMinggu}
                  onChange={(e) => setDraft({ ...draft, jpPerMinggu: Number(e.target.value) || 4 })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B4D7A] mb-1">Batas nilai tuntas (KKTP)</label>
                <input
                  type="number"
                  min={50}
                  max={95}
                  value={draft.kktpDefault}
                  onChange={(e) => setDraft({ ...draft, kktpDefault: Number(e.target.value) || 75 })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Logo Dinas & Logo Sekolah Uploaders matching video */}
          <div className="pt-4 border-t border-[#EAE2F6]">
            <h2 className="font-extrabold text-[#211245] text-base mb-1">Logo Kop Surat</h2>
            <p className="text-xs text-[#665888] mb-3">Dipakai di kop semua dokumen cetak (PNG atau JPG).</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                { label: 'Logo dinas (kiri kop)', key: 'logoDinas' as const },
                { label: 'Logo sekolah (kanan kop)', key: 'logoSekolah' as const },
              ]).map((logo) => (
                <div key={logo.key} className="p-4 rounded-2xl bg-[#F8F5FD] border border-[#E5DDF4] flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white border border-[#DFD5F2] flex items-center justify-center shrink-0 overflow-hidden">
                    {draft[logo.key] ? (
                      <img src={draft[logo.key]} alt={logo.label} className="w-10 h-10 object-contain" />
                    ) : (
                      <span className="text-[10px] font-bold text-[#8E81A8]">Logo</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-[#211245]">{logo.label}</div>
                    <div className="flex gap-2 mt-1.5">
                      <label className="tg-btn-soft px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer">
                        Ganti
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const r = new FileReader();
                            r.onload = () => setDraft((d) => ({ ...d, [logo.key]: String(r.result) }));
                            r.readAsDataURL(f);
                          }}
                        />
                      </label>
                      {draft[logo.key] && (
                        <button
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, [logo.key]: '' }))}
                          className="text-[11px] font-bold text-[#962D46] hover:underline cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="tg-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Simpan Pengaturan
            </button>
          </div>
        </form>

        <section className="lg:col-span-4 tg-surface rounded-[24px] p-5 space-y-3">
          <h2 className="font-bold text-[#211245] text-base">Cadangan & Pemulihan Data</h2>
          <p className="text-xs text-[#5B4D7A] leading-relaxed">
            Seluruh data kerja tersimpan otomatis di peramban ini. Unduh cadangan JSON secara berkala untuk dipindahkan ke perangkat lain.
          </p>
          <button
            type="button"
            onClick={() => {
              downloadJSON(`TemanGuru_Backup_${state.profile.mapel}.json`, state);
              notify('success', 'Cadangan data JSON berhasil diunduh.');
            }}
            className="tg-btn-soft w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Unduh Cadangan JSON
          </button>
          <label className="tg-btn-soft w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer">
            <Upload className="w-4 h-4" />
            Pulihkan dari JSON
            <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
          </label>
          <div className="pt-3 border-t border-[#EAE2F6]">
            <button
              type="button"
              onClick={onResetSeed}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#962D46] bg-[#FDF0F2] hover:bg-[#FBE2E7] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset ke Data Contoh Awal
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
