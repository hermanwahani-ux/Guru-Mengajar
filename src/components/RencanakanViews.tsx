import React, { useState } from 'react';
import { AppState, ATPRow, IKTPItem, MateriTP } from '../types';
import { PageHeader } from './PageHeader';
import { Books3DIcon, AtpFlag3DIcon, Target3DIcon } from './Icons';
import { KopSurat, PrintPreviewShell, SignatureFooter } from './KopSurat';
import { generateWithAI, uid } from '../lib/ai';
import { downloadCSV } from '../lib/export';
import { Loader2, Sparkles, Plus, Trash2, Download, Check, Printer } from 'lucide-react';

interface SharedProps {
  state: AppState;
  updateState: (fn: (prev: AppState) => AppState) => void;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

/* ==================== MATERI DAN TP (2-Tab Video Flow!) ==================== */
export const MateriTPView: React.FC<SharedProps> = ({ state, updateState, notify }) => {
  const [tab, setTab] = useState<'pilih' | 'periksa'>('periksa');
  const [topik, setTopik] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);

  const [newKode, setNewKode] = useState(`${state.profile.kelas === 'VIII' ? '8' : state.profile.kelas}.${state.materiList.length + 1}`);
  const [newMateri, setNewMateri] = useState('');
  const [newTp, setNewTp] = useState('');
  const [newJp, setNewJp] = useState(8);

  const handleGenerate = async () => {
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        items: {
          kode: string;
          elemen: string;
          materiPokok: string;
          tujuanPembelajaran: string;
          alokasiJp: number;
          profilPelajar: string;
        }[];
      }>('materi_tp', state.profile, { topik: topik.trim() || undefined });
      const mapped: MateriTP[] = (res.items || []).map((it) => ({
        id: uid('tp'),
        ...it,
        statusSiap: true,
      }));
      updateState((prev) => ({ ...prev, materiList: mapped }));
      setTab('periksa');
      notify('success', `${mapped.length} Materi & Tujuan Pembelajaran otomatis disusun.`);
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleAdd = () => {
    if (!newMateri.trim() || !newTp.trim()) return;
    const item: MateriTP = {
      id: uid('tp'),
      kode: newKode.trim() || 'TP',
      elemen: `Pemahaman ${state.profile.mapel}`,
      materiPokok: newMateri.trim(),
      tujuanPembelajaran: newTp.trim(),
      alokasiJp: newJp,
      profilPelajar: 'Bernalar Kritis, Kreatif',
      statusSiap: false,
    };
    updateState((prev) => ({ ...prev, materiList: [...prev.materiList, item] }));
    setNewMateri('');
    setNewTp('');
    notify('success', 'Materi & TP berhasil ditambahkan.');
  };

  const readyCount = state.materiList.filter((m) => m.statusSiap).length;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Books3DIcon size={44} />}
        title="Materi dan TP"
        subtitle={`${readyCount} dari ${state.materiList.length} rumusan TP sesuai aturan kementerian · Fase ${state.profile.fase}`}
        actions={
          <button
            type="button"
            onClick={() =>
              downloadCSV(
                `Materi_TP_${state.profile.mapel}.csv`,
                ['Kode', 'Elemen', 'Materi Pokok', 'Tujuan Pembelajaran', 'Alokasi JP', 'Profil Pelajar'],
                state.materiList.map((m) => [m.kode, m.elemen, m.materiPokok, m.tujuanPembelajaran, m.alokasiJp, m.profilPelajar])
              )
            }
            className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Unduh CSV
          </button>
        }
      />

      {/* Video-matching 2 tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('pilih')}
          className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
            tab === 'pilih' ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
          }`}
        >
          1. Pilih materi
        </button>
        <button
          type="button"
          onClick={() => setTab('periksa')}
          className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer ${
            tab === 'periksa' ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
          }`}
        >
          2. Periksa TP
        </button>
      </div>

      {/* AI Generator Bar */}
      <div className="tg-surface rounded-[22px] p-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={topik}
          onChange={(e) => setTopik(e.target.value)}
          placeholder={`Fokus topik khusus (opsional), mis. seluruh CP ${state.profile.mapel} Kelas ${state.profile.kelas} ${state.profile.semester}...`}
          className="flex-1 min-w-[240px] px-3.5 py-2.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm text-[#211245]"
        />
        <button
          type="button"
          disabled={loadingAI}
          onClick={handleGenerate}
          className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
        >
          {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Generate TP Otomatis
        </button>
      </div>

      {tab === 'pilih' ? (
        <section className="tg-surface rounded-[24px] p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-bold text-lg text-[#211245]">Pilih materi yang diajarkan</h2>
            <p className="text-xs text-[#5B4D7A]">
              Centang materi yang dipakai. TP, IKTP, dan KKTP dibuat dari pilihan ini.
            </p>
          </div>

          <div className="space-y-2.5">
            {state.materiList.map((m) => (
              <label
                key={m.id}
                className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8F5FD] border border-[#E5DDF4] cursor-pointer hover:bg-[#F3EEFC]"
              >
                <input
                  type="checkbox"
                  checked={m.statusSiap}
                  onChange={() =>
                    updateState((prev) => ({
                      ...prev,
                      materiList: prev.materiList.map((x) =>
                        x.id === m.id ? { ...x, statusSiap: !x.statusSiap } : x
                      ),
                    }))
                  }
                  className="mt-1 w-4 h-4 accent-[#482B91]"
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-[#211245]">
                    TP {m.kode} · {m.materiPokok}
                  </div>
                  <div className="text-xs text-[#5B4D7A] mt-0.5">{m.elemen} · {m.alokasiJp} JP</div>
                </div>
              </label>
            ))}
          </div>

          <div className="pt-4 border-t border-[#EAE2F6] grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input value={newKode} onChange={(e) => setNewKode(e.target.value)} placeholder="Kode" className="md:col-span-2 px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm" />
            <input value={newMateri} onChange={(e) => setNewMateri(e.target.value)} placeholder="Materi Pokok" className="md:col-span-3 px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm" />
            <input value={newTp} onChange={(e) => setNewTp(e.target.value)} placeholder="Rumusan TP..." className="md:col-span-4 px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm" />
            <input type="number" min={1} value={newJp} onChange={(e) => setNewJp(Number(e.target.value) || 4)} className="md:col-span-1 px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm tabular-nums" />
            <button type="button" onClick={handleAdd} className="md:col-span-2 tg-btn-primary inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer">
              <Plus className="w-4 h-4" />
              Tambah
            </button>
          </div>
        </section>
      ) : (
        <section className="tg-surface rounded-[24px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-lg text-[#211245]">{state.materiList.length} tujuan pembelajaran</h2>
              <p className="text-xs text-[#5B4D7A]">
                <span className="font-bold text-[#211245]">Tebal:</span> kompetensi ·{' '}
                <span className="bg-[#FDF1C6] px-1 rounded">Kuning:</span> lingkup materi ·{' '}
                <span className="bg-[#D5F0E3] px-1 rounded">Hijau:</span> keterampilan proses
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {state.materiList.map((item) => {
              const words = item.tujuanPembelajaran.split(' ');
              const verb = words[0] || '';
              const rest = words.slice(1).join(' ');
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#F8F5FD] border border-[#E4DCF4] flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="flex-1 min-w-[260px]">
                    <div className="text-xs font-bold text-[#482B91] mb-1">
                      TP {item.kode} · {item.materiPokok} · <span className="tabular-nums">{item.alokasiJp} JP</span>
                    </div>
                    <p className="text-sm text-[#211245] leading-relaxed">
                      <strong className="font-extrabold">{verb}</strong>{' '}
                      <span className="bg-[#FDF1C6] px-1 rounded">{rest}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-bold text-[#1D5E46] bg-[#D5F0E3] px-2 py-0.5 rounded-md">
                        Sesuai aturan
                      </span>
                      <span className="font-semibold text-[#482B91] bg-[#E8E0F7] px-2 py-0.5 rounded-md">
                        {item.elemen}
                      </span>
                      <span className="text-[#665888]">{item.profilPelajar}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          materiList: prev.materiList.map((m) =>
                            m.id === item.id ? { ...m, statusSiap: !m.statusSiap } : m
                          ),
                        }))
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        item.statusSiap ? 'bg-[#BCE7D4] text-[#1D5E46]' : 'tg-btn-soft'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {item.statusSiap ? 'Siap' : 'Tandai'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          materiList: prev.materiList.filter((m) => m.id !== item.id),
                        }))
                      }
                      className="p-2 rounded-xl text-[#7E6FA1] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

/* ==================== ATP, PROTA, PROMES (Video Tab Order & Print Previews!) ==================== */
export const ATPProtaPromesView: React.FC<SharedProps> = ({ state, updateState, notify }) => {
  const [tab, setTab] = useState<'promes' | 'prota' | 'atp'>('promes');
  const [previewMode, setPreviewMode] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);

  const months = state.effectiveWeeks.map((m) => m.bulan.split(' ')[0]);

  const handleGenerate = async () => {
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        rows: Omit<ATPRow, 'id'>[];
      }>('atp_prota_promes', state.profile, {
        tps: state.materiList.map((m) => ({
          kode: m.kode,
          materiPokok: m.materiPokok,
          tujuanPembelajaran: m.tujuanPembelajaran,
          alokasiJp: m.alokasiJp,
        })),
      });
      const mapped: ATPRow[] = (res.rows || []).map((r) => ({ id: uid('atp'), ...r }));
      updateState((prev) => ({ ...prev, atpRows: mapped }));
      notify('success', 'ATP, Prota, dan pemetaan Promes otomatis disusun.');
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  if (previewMode) {
    const titleMap = {
      promes: 'PROGRAM SEMESTER',
      prota: 'PROGRAM TAHUNAN',
      atp: 'ALUR TUJUAN PEMBELAJARAN (ATP)',
    };
    return (
      <PrintPreviewShell onBack={() => setPreviewMode(false)}>
        <KopSurat
          profile={state.profile}
          title={titleMap[tab]}
          subtitle={`${state.profile.mapel} · Kelas ${state.profile.kelas} (Fase ${state.profile.fase}) · Semester ${state.profile.semester} ${state.profile.tahunAjaran}`}
        />
        {tab === 'promes' && (
          <table className="w-full text-xs border border-[#D4C9EB]">
            <thead>
              <tr className="bg-[#EDE7F7]">
                <th className="border border-[#D4C9EB] px-2.5 py-2 text-left">Kode & Materi</th>
                <th className="border border-[#D4C9EB] px-2 py-2 text-right">JP</th>
                {months.map((m) => (
                  <th key={m} className="border border-[#D4C9EB] px-2 py-2 text-center">{m.slice(0, 3)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state.atpRows.map((r) => (
                <tr key={r.id}>
                  <td className="border border-[#D4C9EB] px-2.5 py-2 font-semibold">{r.kodeTp} · {r.materiPokok}</td>
                  <td className="border border-[#D4C9EB] px-2 py-2 text-right font-bold tabular-nums">{r.alokasiJp}</td>
                  {months.map((m) => {
                    const active = r.bulanMinggu.toLowerCase().includes(m.slice(0, 3).toLowerCase());
                    return (
                      <td
                        key={m}
                        className="border border-[#D4C9EB] px-1 py-2 text-center font-bold"
                        style={{ backgroundColor: active ? '#CBB9EA' : '#FFFFFF', color: '#211245' }}
                      >
                        {active ? r.alokasiJp : ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === 'prota' && (
          <table className="w-full text-xs border border-[#D4C9EB]">
            <thead>
              <tr className="bg-[#EDE7F7]">
                <th className="border border-[#D4C9EB] px-2.5 py-2 text-left">Kode</th>
                <th className="border border-[#D4C9EB] px-2.5 py-2 text-left">Materi dan Tujuan Pembelajaran</th>
                <th className="border border-[#D4C9EB] px-2.5 py-2 text-left">Semester</th>
                <th className="border border-[#D4C9EB] px-2.5 py-2 text-right">JP</th>
              </tr>
            </thead>
            <tbody>
              {state.atpRows.map((r) => (
                <tr key={r.id}>
                  <td className="border border-[#D4C9EB] px-2.5 py-2 font-bold">{r.kodeTp}</td>
                  <td className="border border-[#D4C9EB] px-2.5 py-2"><strong>{r.materiPokok}</strong><div className="text-[#5B4D7A]">{r.ringkasanTp}</div></td>
                  <td className="border border-[#D4C9EB] px-2.5 py-2">{r.semester}</td>
                  <td className="border border-[#D4C9EB] px-2.5 py-2 text-right font-bold tabular-nums">{r.alokasiJp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === 'atp' && (
          <table className="w-full text-xs border border-[#D4C9EB]">
            <thead>
              <tr className="bg-[#EDE7F7]">
                <th className="border border-[#D4C9EB] px-2 py-2">Urutan</th>
                <th className="border border-[#D4C9EB] px-2 py-2 text-left">Kode & Materi</th>
                <th className="border border-[#D4C9EB] px-2 py-2 text-left">Ringkasan TP</th>
                <th className="border border-[#D4C9EB] px-2 py-2 text-left">Asesmen</th>
                <th className="border border-[#D4C9EB] px-2 py-2 text-right">JP</th>
              </tr>
            </thead>
            <tbody>
              {state.atpRows.map((r) => (
                <tr key={r.id}>
                  <td className="border border-[#D4C9EB] px-2 py-2 text-center font-bold tabular-nums">{r.urutan}</td>
                  <td className="border border-[#D4C9EB] px-2 py-2 font-bold">{r.kodeTp} · {r.materiPokok}</td>
                  <td className="border border-[#D4C9EB] px-2 py-2">{r.ringkasanTp}</td>
                  <td className="border border-[#D4C9EB] px-2 py-2">{r.asesmen}</td>
                  <td className="border border-[#D4C9EB] px-2 py-2 text-right font-bold tabular-nums">{r.alokasiJp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <SignatureFooter profile={state.profile} />
      </PrintPreviewShell>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<AtpFlag3DIcon size={44} />}
        title="ATP, Prota, Promes"
        subtitle="Disusun dari materi dan minggu efektif"
        actions={
          <>
            <button
              type="button"
              onClick={() => setPreviewMode(true)}
              className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {tab === 'promes' ? 'Lihat tabel lengkap' : 'Cetak'}
            </button>
            <button
              type="button"
              disabled={loadingAI}
              onClick={handleGenerate}
              className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
            >
              {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Otomatis
            </button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'promes', label: 'Promes' },
          { id: 'prota', label: 'Prota' },
          { id: 'atp', label: 'ATP' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'promes' | 'prota' | 'atp')}
            className={`px-5 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              tab === t.id ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <section className="tg-surface rounded-[24px] p-5 sm:p-6 overflow-x-auto">
        {tab === 'promes' && (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E5DDF4] text-left text-[#5B4D7A]">
                <th className="py-2.5 pr-3 font-semibold">TP</th>
                <th className="py-2.5 pr-2 font-semibold text-right">JP</th>
                {months.map((m) => (
                  <th key={m} className="py-2.5 px-1.5 font-semibold text-center">{m.slice(0, 3)}</th>
                ))}
                <th className="py-2.5 pl-2 font-semibold">Minggu</th>
              </tr>
            </thead>
            <tbody>
              {state.atpRows.map((r) => (
                <tr key={r.id} className="border-b border-[#F1ECFA]">
                  <td className="py-3 pr-3 font-bold text-[#211245] whitespace-nowrap">
                    {r.kodeTp} · {r.materiPokok}
                  </td>
                  <td className="py-3 pr-2 text-right font-bold tabular-nums">{r.alokasiJp}</td>
                  {months.map((m) => {
                    const active = r.bulanMinggu.toLowerCase().includes(m.slice(0, 3).toLowerCase());
                    return (
                      <td key={m} className="py-3 px-1 text-center">
                        <span
                          className="inline-block w-full h-5 rounded-md text-[10px] leading-5 font-bold"
                          style={{
                            backgroundColor: active ? '#482B91' : '#F2ECFA',
                            color: active ? '#FFFFFF' : 'transparent',
                          }}
                        >
                          {active ? r.alokasiJp : '.'}
                        </span>
                      </td>
                    );
                  })}
                  <td className="py-3 pl-2 text-[#493B6B] whitespace-nowrap font-medium">{r.bulanMinggu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'prota' && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5DDF4] text-left text-[#5B4D7A] text-xs">
                <th className="py-2.5 pr-3 font-semibold">Semester</th>
                <th className="py-2.5 pr-3 font-semibold">Kode TP</th>
                <th className="py-2.5 pr-3 font-semibold">Materi Pokok</th>
                <th className="py-2.5 font-semibold text-right">JP</th>
              </tr>
            </thead>
            <tbody>
              {state.atpRows.map((r) => (
                <tr key={r.id} className="border-b border-[#F1ECFA]">
                  <td className="py-3 pr-3 text-[#493B6B]">{r.semester}</td>
                  <td className="py-3 pr-3 font-bold text-[#482B91]">{r.kodeTp}</td>
                  <td className="py-3 pr-3 font-bold text-[#211245]">{r.materiPokok}</td>
                  <td className="py-3 text-right font-bold tabular-nums">{r.alokasiJp} JP</td>
                </tr>
              ))}
              <tr className="bg-[#F5F1FC] font-extrabold text-[#211245]">
                <td colSpan={3} className="py-3 px-2">Total Alokasi</td>
                <td className="py-3 px-2 text-right tabular-nums">{state.atpRows.reduce((s, r) => s + r.alokasiJp, 0)} JP</td>
              </tr>
            </tbody>
          </table>
        )}

        {tab === 'atp' && (
          <div className="space-y-3">
            {state.atpRows.map((r) => (
              <div key={r.id} className="p-4 rounded-2xl bg-[#F8F5FD] border border-[#E5DDF4]">
                <div className="text-xs text-[#665888] mb-0.5">
                  <strong className="text-[#482B91]">{r.kodeTp}</strong> · {r.semester} · <span className="tabular-nums font-semibold">{r.alokasiJp} JP</span>
                </div>
                <div className="font-bold text-[#211245] text-sm">{r.materiPokok}: {r.ringkasanTp}</div>
                <div className="text-xs text-[#5B4D7A] mt-1">{r.alasanAlur} · Asesmen: {r.asesmen}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/* ==================== IKTP DAN KKTP (Taksonomi SOLO from Video!) ==================== */
export const IKTPKKTPView: React.FC<SharedProps> = ({ state, updateState, notify }) => {
  const [selectedTpId, setSelectedTpId] = useState(state.materiList[0]?.id || '');
  const [previewMode, setPreviewMode] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);

  const activeTp = state.materiList.find((m) => m.id === selectedTpId) || state.materiList[0];
  const currentIktp = state.iktpList.find((i) => i.kodeTp === activeTp?.kode);

  const handleGenerate = async () => {
    if (!activeTp) return;
    setLoadingAI(true);
    try {
      const res = await generateWithAI<Omit<IKTPItem, 'id'>>('iktp_kktp', state.profile, {
        kodeTp: activeTp.kode,
        materi: activeTp.materiPokok,
        tujuanPembelajaran: activeTp.tujuanPembelajaran,
      });
      const newItem: IKTPItem = { id: uid('iktp'), ...res, kodeTp: activeTp.kode };
      updateState((prev) => ({
        ...prev,
        iktpList: [...prev.iktpList.filter((i) => i.kodeTp !== activeTp.kode), newItem],
      }));
      notify('success', `IKTP & rubrik KKTP Taksonomi SOLO untuk TP ${activeTp.kode} otomatis dibuat.`);
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  if (previewMode && activeTp && currentIktp) {
    return (
      <PrintPreviewShell onBack={() => setPreviewMode(false)}>
        <KopSurat
          profile={state.profile}
          title="KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)"
          subtitle={`Taksonomi SOLO · ${state.profile.mapel} Kelas ${state.profile.kelas} · TP ${activeTp.kode}`}
        />
        <table className="w-full text-xs border border-[#D4C9EB]">
          <thead>
            <tr className="bg-[#EDE7F7]">
              <th className="border border-[#D4C9EB] px-2 py-2 text-left">Tujuan Pembelajaran</th>
              <th className="border border-[#D4C9EB] px-2 py-2">Prastruktural (0–40)</th>
              <th className="border border-[#D4C9EB] px-2 py-2">Unistruktural (41–60)</th>
              <th className="border border-[#D4C9EB] px-2 py-2">Multistruktural (61–74)</th>
              <th className="border border-[#D4C9EB] px-2 py-2 bg-[#D5F0E3]">Relasional (75–89)*</th>
              <th className="border border-[#D4C9EB] px-2 py-2">Abstrak Diperluas (90–100)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-[#D4C9EB] px-2 py-2 font-semibold">{activeTp.tujuanPembelajaran}</td>
              <td className="border border-[#D4C9EB] px-2 py-2">Belum menunjukkan pemahaman sesuai materi.</td>
              <td className="border border-[#D4C9EB] px-2 py-2">{currentIktp.perluBimbingan}</td>
              <td className="border border-[#D4C9EB] px-2 py-2">{currentIktp.cukup}</td>
              <td className="border border-[#D4C9EB] px-2 py-2 bg-[#EDF7F2] font-semibold">{currentIktp.baik}</td>
              <td className="border border-[#D4C9EB] px-2 py-2">{currentIktp.sangatBaik}</td>
            </tr>
          </tbody>
        </table>
        <SignatureFooter profile={state.profile} />
      </PrintPreviewShell>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Target3DIcon size={44} />}
        title="IKTP dan KKTP"
        subtitle="Kriteria berjenjang memakai taksonomi SOLO"
        actions={
          <>
            {currentIktp && (
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak
              </button>
            )}
            <button
              type="button"
              disabled={loadingAI || !activeTp}
              onClick={handleGenerate}
              className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
            >
              {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Otomatis
            </button>
          </>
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

      <section className="tg-surface rounded-[24px] p-5 sm:p-6">
        {!currentIktp ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm text-[#665888]">
              Belum ada rubrik Taksonomi SOLO untuk TP {activeTp?.kode}.
            </p>
            <button
              type="button"
              disabled={loadingAI}
              onClick={handleGenerate}
              className="tg-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate KKTP SOLO Otomatis
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="border-b border-[#EAE2F6] pb-3">
              <div className="text-sm font-extrabold text-[#482B91]">TP {activeTp?.kode}</div>
              <p className="text-sm text-[#211245] font-medium mt-0.5">{activeTp?.tujuanPembelajaran}</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E5DDF4] text-left text-xs text-[#5B4D7A]">
                    <th className="py-2 pr-3 font-semibold w-40">Level SOLO</th>
                    <th className="py-2 pr-3 font-semibold">Kriteria Ketercapaian</th>
                    <th className="py-2 font-semibold w-36 text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { lvl: 'Prastruktural', crit: 'Belum menunjukkan pemahaman yang sesuai dengan materi.', range: '0 sampai 40', target: false },
                    { lvl: 'Unistruktural', crit: currentIktp.perluBimbingan, range: '41 sampai 60', target: false },
                    { lvl: 'Multistruktural', crit: currentIktp.cukup, range: '61 sampai 74', target: false },
                    { lvl: 'Relasional', crit: currentIktp.baik, range: '75 sampai 89', target: true },
                    { lvl: 'Abstrak diperluas', crit: currentIktp.sangatBaik, range: '90 sampai 100', target: false },
                  ].map((row) => (
                    <tr
                      key={row.lvl}
                      className={`border-b border-[#F1ECFA] ${row.target ? 'bg-[#EDF7F2]' : ''}`}
                    >
                      <td className="py-3 pr-3 font-bold text-[#211245]">{row.lvl}</td>
                      <td className="py-3 pr-3 text-[#352659] text-xs leading-relaxed">{row.crit}</td>
                      <td className="py-3 text-right text-xs font-semibold tabular-nums whitespace-nowrap">
                        <div>{row.range}</div>
                        {row.target && (
                          <span className="text-[10px] font-bold text-[#1D5E46]">Batas tercapai</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-2">
              <h3 className="text-sm font-bold text-[#211245] mb-2">Indikator Ketercapaian (IKTP)</h3>
              <ol className="list-decimal list-inside text-xs text-[#352659] space-y-1.5">
                {currentIktp.iktp.map((ind, i) => <li key={i}>{ind}</li>)}
              </ol>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
