import React, { useState } from 'react';
import { AppState, CalendarEvent, EffectiveWeekMonth, NavPage, ScheduleSlot, SchoolClass, Student } from '../types';
import { PageHeader } from './PageHeader';
import { Students3DIcon, Calendar3DIcon, EffectiveWeek3DIcon } from './Icons';
import { KopSurat, PrintPreviewShell, SignatureFooter } from './KopSurat';
import { generateWithAI, uid } from '../lib/ai';
import { downloadCSV } from '../lib/export';
import { Loader2, Plus, Trash2, Download, Sparkles, Printer } from 'lucide-react';

interface SharedProps {
  state: AppState;
  updateState: (fn: (prev: AppState) => AppState) => void;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
  onNavigate?: (page: NavPage) => void;
}

/* ==================== KELAS, MURID, DAN JP ==================== */
export const KelasMuridView: React.FC<SharedProps> = ({ state, updateState, notify }) => {
  const [selectedClassId, setSelectedClassId] = useState(state.classes[0]?.id || '');
  const [newClassName, setNewClassName] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentGender, setNewStudentGender] = useState<'L' | 'P'>('L');
  const [genCount, setGenCount] = useState(12);
  const [loadingAI, setLoadingAI] = useState(false);

  const [newSchHari, setNewSchHari] = useState<ScheduleSlot['hari']>('Rabu');
  const [newSchJam, setNewSchJam] = useState('1–2');
  const [newSchWaktu, setNewSchWaktu] = useState('07:15–08:35');
  const [newSchRuang, setNewSchRuang] = useState('Lab IPA');

  const activeClass = state.classes.find((c) => c.id === selectedClassId) || state.classes[0];

  const handleAddClass = () => {
    const nama = newClassName.trim();
    if (!nama) return;
    const newCls: SchoolClass = {
      id: uid('cls'),
      nama,
      waliKelas: state.profile.namaGuru,
      jpPerMinggu: state.profile.jpPerMinggu,
      students: [],
    };
    updateState((prev) => ({ ...prev, classes: [...prev.classes, newCls] }));
    setSelectedClassId(newCls.id);
    setNewClassName('');
    notify('success', `Kelas ${nama} ditambahkan.`);
  };

  const handleAddStudent = () => {
    if (!activeClass || !newStudentName.trim()) return;
    const s: Student = {
      id: uid('stu'),
      nisn: `26${Math.floor(10 + Math.random() * 89)}${Math.floor(10 + Math.random() * 89)}`,
      nama: newStudentName.trim(),
      gender: newStudentGender,
      gayaBelajar: 'Visual',
    };
    updateState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === activeClass.id ? { ...c, students: [...c.students, s] } : c
      ),
    }));
    setNewStudentName('');
    notify('success', `${s.nama} ditambahkan ke ${activeClass.nama}.`);
  };

  const handleGenerateStudents = async () => {
    if (!activeClass) return;
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        students: { nisn: string; nama: string; gender: string; gayaBelajar: string }[];
      }>('kelas_murid', state.profile, { namaKelas: activeClass.nama, jumlah: genCount });

      const mapped: Student[] = (res.students || []).map((st) => ({
        id: uid('stu'),
        nisn: st.nisn,
        nama: st.nama,
        gender: st.gender === 'P' ? 'P' : 'L',
        gayaBelajar: st.gayaBelajar || 'Visual',
      }));

      updateState((prev) => ({
        ...prev,
        classes: prev.classes.map((c) =>
          c.id === activeClass.id ? { ...c, students: mapped } : c
        ),
      }));
      notify('success', `${mapped.length} data murid otomatis dibuat untuk kelas ${activeClass.nama}.`);
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleDeleteStudent = (studentId: string) => {
    if (!activeClass) return;
    updateState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) =>
        c.id === activeClass.id
          ? { ...c, students: c.students.filter((s) => s.id !== studentId) }
          : c
      ),
    }));
  };

  const handleAddSchedule = () => {
    if (!activeClass) return;
    const slot: ScheduleSlot = {
      id: uid('sch'),
      hari: newSchHari,
      jamKe: newSchJam.trim() || '1–2',
      waktu: newSchWaktu.trim() || '07:15–08:35',
      classId: activeClass.id,
      ruang: newSchRuang.trim() || 'Ruang Kelas',
    };
    updateState((prev) => ({ ...prev, schedules: [...prev.schedules, slot] }));
    notify('success', `Jadwal hari ${slot.hari} ditambahkan.`);
  };

  const jpPart1 = Math.max(1, Math.floor(state.profile.jpPerMinggu / 2));
  const jpPart2 = Math.max(1, state.profile.jpPerMinggu - jpPart1);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Students3DIcon size={44} />}
        title="Kelas, murid, dan JP"
        subtitle={`Tahun ajaran ${state.profile.tahunAjaran} · ${state.profile.mapel}`}
        actions={
          <button
            type="button"
            onClick={() => {
              if (!activeClass) return;
              downloadCSV(
                `Daftar_Murid_${activeClass.nama.replace(/\s+/g, '_')}.csv`,
                ['No', 'NIS/NISN', 'Nama Murid', 'L/P', 'Gaya Belajar'],
                activeClass.students.map((s, i) => [i + 1, s.nisn, s.nama, s.gender, s.gayaBelajar])
              );
            }}
            className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Unduh CSV
          </button>
        }
      />

      {/* JP Mata Pelajaran Cards matching video */}
      <section className="tg-surface rounded-[24px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-bold text-[#211245] text-base">JP mata pelajaran</h2>
          <span className="text-xs font-semibold text-[#5B4D7A] tabular-nums">
            {state.profile.jpPerMinggu} JP per minggu dalam 2 pertemuan
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-[#EDF7F2] border border-[#C6E4D8]">
            <div className="text-xl font-extrabold text-[#1E5640] tabular-nums">{jpPart1} JP</div>
            <div className="text-xs text-[#3C6E59] mt-0.5 tabular-nums">
              Pertemuan 1, {jpPart1 * 40} menit
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#FDF7E8] border border-[#F0DFB6]">
            <div className="text-xl font-extrabold text-[#7D5817] tabular-nums">{jpPart2} JP</div>
            <div className="text-xs text-[#8C6A2E] mt-0.5 tabular-nums">
              Pertemuan 2, {jpPart2 * 40} menit
            </div>
          </div>
        </div>
      </section>

      {/* Class Overview Table matching video */}
      <section className="tg-surface rounded-[24px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-bold text-[#211245] text-base">Kelas yang diampu</h2>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="Tambah kelas, mis. VIII C"
              className="px-3 py-1.5 rounded-xl bg-[#F8F5FD] border border-[#D4C9EB] text-xs w-40"
            />
            <button
              type="button"
              onClick={handleAddClass}
              className="tg-btn-primary inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah kelas
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5DDF4] text-left text-[#5B4D7A] text-xs">
                <th className="py-2 pr-3 font-semibold">Kelas</th>
                <th className="py-2 pr-3 font-semibold">Jadwal</th>
                <th className="py-2 pr-3 font-semibold text-right">JP sepekan</th>
                <th className="py-2 pr-3 font-semibold text-right">Murid</th>
                <th className="py-2 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {state.classes.map((cls) => {
                const slots = state.schedules.filter((s) => s.classId === cls.id);
                return (
                  <tr key={cls.id} className="border-b border-[#F0EAF9]">
                    <td className="py-2.5 pr-3 font-bold text-[#211245]">{cls.nama}</td>
                    <td className="py-2.5 pr-3 text-xs text-[#493B6B]">
                      {slots.map((s) => `${s.hari} (${s.jamKe})`).join(', ') || 'Belum diatur'}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-bold tabular-nums">{cls.jpPerMinggu}</td>
                    <td className="py-2.5 pr-3 text-right font-bold tabular-nums">{cls.students.length}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedClassId(cls.id)}
                        className={`px-3.5 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                          activeClass?.id === cls.id ? 'tg-btn-primary' : 'tg-btn-soft'
                        }`}
                      >
                        {activeClass?.id === cls.id ? 'Terpilih' : 'Pilih'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Student Table */}
        <section className="lg:col-span-8 tg-surface rounded-[24px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-bold text-[#211245]">
              Murid {activeClass?.nama}
            </h2>
            <div className="flex items-center gap-2">
              <select
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-xl bg-[#F5F1FC] border border-[#D9CEF0] text-xs font-semibold text-[#211245]"
              >
                <option value={8}>8 murid</option>
                <option value={12}>12 murid</option>
                <option value={16}>16 murid</option>
                <option value={24}>24 murid</option>
              </select>
              <button
                type="button"
                disabled={loadingAI}
                onClick={handleGenerateStudents}
                className="tg-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                {loadingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Generate Otomatis
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <input
              type="text"
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddStudent()}
              placeholder="Nama lengkap murid baru..."
              className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm text-[#211245]"
            />
            <select
              value={newStudentGender}
              onChange={(e) => setNewStudentGender(e.target.value as 'L' | 'P')}
              className="px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-sm"
            >
              <option value="L">L</option>
              <option value="P">P</option>
            </select>
            <button
              type="button"
              onClick={handleAddStudent}
              className="tg-btn-soft px-3.5 py-2 rounded-xl text-sm font-bold cursor-pointer"
            >
              Tambah
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5DDF4] text-[#5B4D7A] text-left text-xs">
                  <th className="py-2 pr-3 font-semibold">Nama</th>
                  <th className="py-2 pr-3 font-semibold">NIS</th>
                  <th className="py-2 pr-3 font-semibold">L/P</th>
                  <th className="py-2 pr-3 font-semibold">Gaya Belajar</th>
                  <th className="py-2 w-10 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {activeClass?.students.map((s) => (
                  <tr key={s.id} className="border-b border-[#F0EAF9] hover:bg-[#FAF7FE]">
                    <td className="py-2 pr-3 font-semibold text-[#211245]">{s.nama}</td>
                    <td className="py-2 pr-3 font-mono text-xs text-[#493B6B] tabular-nums">{s.nisn}</td>
                    <td className="py-2 pr-3 text-[#493B6B]">{s.gender}</td>
                    <td className="py-2 pr-3 text-xs text-[#5B4D7A]">{s.gayaBelajar}</td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(s.id)}
                        className="p-1 rounded-lg text-[#7E6FA1] hover:text-red-600 cursor-pointer"
                        aria-label={`Hapus ${s.nama}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Weekly JP Schedule */}
        <section className="lg:col-span-4 tg-surface rounded-[24px] p-5">
          <h2 className="text-base font-bold text-[#211245] mb-3">Jadwal Mengajar</h2>
          <div className="space-y-2 mb-4">
            {state.schedules.map((sch) => {
              const cls = state.classes.find((c) => c.id === sch.classId);
              return (
                <div
                  key={sch.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F6F2FC] border border-[#E5DDF4]"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-[#211245]">
                      {sch.hari} · {cls?.nama || '-'}
                    </div>
                    <div className="text-[11px] text-[#5B4D7A] tabular-nums">
                      Jam {sch.jamKe} · {sch.waktu} · {sch.ruang}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        schedules: prev.schedules.filter((x) => x.id !== sch.id),
                      }))
                    }
                    className="p-1 text-[#7E6FA1] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
          <div className="pt-3 border-t border-[#E8E0F6] space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newSchHari}
                onChange={(e) => setNewSchHari(e.target.value as ScheduleSlot['hari'])}
                className="px-2 py-1.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-xs"
              >
                {(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const).map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
              <input
                value={newSchJam}
                onChange={(e) => setNewSchJam(e.target.value)}
                placeholder="Jam (1–2)"
                className="px-2 py-1.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newSchWaktu}
                onChange={(e) => setNewSchWaktu(e.target.value)}
                placeholder="07:15–08:35"
                className="px-2 py-1.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-xs"
              />
              <input
                value={newSchRuang}
                onChange={(e) => setNewSchRuang(e.target.value)}
                placeholder="Ruang"
                className="px-2 py-1.5 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleAddSchedule}
              className="tg-btn-primary w-full py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              Simpan Jadwal ({activeClass?.nama})
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

/* ==================== KALENDER PENDIDIKAN (6-Month Visual Grid from Video!) ==================== */
const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const DAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const CATEGORY_COLORS: Record<CalendarEvent['kategori'], { bg: string; text: string; dot: string; label: string }> = {
  Libur: { bg: '#FADBD8', text: '#8E2B2B', dot: '#E07A85', label: 'Libur' },
  Ujian: { bg: '#FBE8C8', text: '#7A510E', dot: '#E5B05C', label: 'Asesmen tanpa pembelajaran' },
  P5: { bg: '#E3D5F5', text: '#482B91', dot: '#9473C9', label: 'Kegiatan sekolah tanpa pembelajaran' },
  Efektif: { bg: '#D6EFE5', text: '#1D5E46', dot: '#59AD8E', label: 'Kegiatan, pembelajaran tetap berjalan' },
  Rapor: { bg: '#E3D5F5', text: '#482B91', dot: '#9473C9', label: 'Pembagian rapor / kegiatan' },
};

function buildMonthGrid(year: number, monthIdx: number, events: CalendarEvent[]) {
  const firstDay = new Date(year, monthIdx, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const cells: { day: number | null; iso: string; isSunday: boolean; event?: CalendarEvent }[] = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push({ day: null, iso: '', isSunday: false });
  }
  let belajarCount = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dow = new Date(year, monthIdx, d).getDay();
    const isSunday = dow === 0;
    const ev = events.find((e) => iso >= e.tanggalMulai && iso <= (e.tanggalSelesai || e.tanggalMulai));
    const nonLearning = isSunday || (ev && (ev.kategori === 'Libur' || ev.kategori === 'Ujian' || ev.kategori === 'Rapor'));
    if (!nonLearning) belajarCount++;
    cells.push({ day: d, iso, isSunday, event: ev });
  }
  return { label: `${MONTH_NAMES[monthIdx]} ${year}`, cells, belajarCount };
}

export const KalenderView: React.FC<SharedProps> = ({ state, updateState, notify }) => {
  const [previewMode, setPreviewMode] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [judul, setJudul] = useState('');
  const [tglMulai, setTglMulai] = useState('2027-02-25');
  const [tglSelesai, setTglSelesai] = useState('2027-02-25');
  const [kategori, setKategori] = useState<CalendarEvent['kategori']>('Libur');
  const [ket, setKet] = useState('');

  const isGenap = state.profile.semester === 'Genap';
  const yearStart = Number((state.profile.tahunAjaran || '2026/2027').split('/')[0]) || 2026;
  const year = isGenap ? yearStart + 1 : yearStart;
  const monthIndices = isGenap ? [0, 1, 2, 3, 4, 5] : [6, 7, 8, 9, 10, 11];
  const monthGrids = monthIndices.map((mIdx) => buildMonthGrid(year, mIdx, state.calendar));

  const sortedEvents = [...state.calendar].sort((a, b) => a.tanggalMulai.localeCompare(b.tanggalMulai));

  const handleGenerate = async () => {
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        events: { tanggalMulai: string; tanggalSelesai: string; judul: string; kategori: string; keterangan: string }[];
      }>('kalender', state.profile);
      const validCats: CalendarEvent['kategori'][] = ['Libur', 'Ujian', 'P5', 'Efektif', 'Rapor'];
      const mapped: CalendarEvent[] = (res.events || []).map((e) => ({
        id: uid('cal'),
        tanggalMulai: e.tanggalMulai,
        tanggalSelesai: e.tanggalSelesai || e.tanggalMulai,
        judul: e.judul,
        kategori: validCats.includes(e.kategori as CalendarEvent['kategori'])
          ? (e.kategori as CalendarEvent['kategori'])
          : 'Efektif',
        keterangan: e.keterangan,
      }));
      updateState((prev) => ({ ...prev, calendar: mapped }));
      notify('success', `Kalender pendidikan otomatis dibuat (${mapped.length} agenda).`);
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleAdd = () => {
    if (!judul.trim()) return;
    const ev: CalendarEvent = {
      id: uid('cal'),
      tanggalMulai: tglMulai,
      tanggalSelesai: tglSelesai >= tglMulai ? tglSelesai : tglMulai,
      judul: judul.trim(),
      kategori,
      keterangan: ket.trim() || '-',
    };
    updateState((prev) => ({ ...prev, calendar: [...prev.calendar, ev] }));
    setJudul('');
    setKet('');
    notify('success', 'Kegiatan kalender ditambahkan.');
  };

  const calendarGridMarkup = (compact = false) => (
    <div className={`grid grid-cols-1 md:grid-cols-2 ${compact ? 'lg:grid-cols-3' : 'xl:grid-cols-3'} gap-4`}>
      {monthGrids.map((mg) => (
        <div key={mg.label} className="rounded-2xl bg-[#FAF8FE] border border-[#E5DDF4] p-3.5">
          <div className="font-bold text-sm text-[#211245] mb-2">{mg.label}</div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#665888] mb-1">
            {DAY_HEADERS.map((h) => (
              <div key={h}>{h}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] tabular-nums">
            {mg.cells.map((cell, idx) => {
              if (!cell.day) return <div key={idx} className="h-7" />;
              const col = cell.event ? CATEGORY_COLORS[cell.event.kategori] : null;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  title={cell.event ? `${cell.event.judul} (${cell.event.kategori})` : `Pilih ${cell.iso}`}
                  onClick={() => {
                    if (!compact) {
                      setTglMulai(cell.iso);
                      setTglSelesai(cell.iso);
                      if (cell.event) setJudul(cell.event.judul);
                    }
                  }}
                  className="h-7 rounded-lg font-semibold flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                  style={{
                    backgroundColor: col ? col.bg : cell.isSunday ? '#F1ECF6' : '#FFFFFF',
                    color: col ? col.text : cell.isSunday ? '#8E81A8' : '#211245',
                    border: cell.iso === tglMulai && !compact ? '2px solid #482B91' : '1px solid #ECE6F6',
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
          <div className="text-[11px] text-[#5B4D7A] font-medium mt-2 tabular-nums">
            {mg.belajarCount} hari belajar
          </div>
        </div>
      ))}
    </div>
  );

  if (previewMode) {
    return (
      <PrintPreviewShell onBack={() => setPreviewMode(false)}>
        <KopSurat
          profile={state.profile}
          title={`KALENDER PENDIDIKAN SEMESTER ${state.profile.semester.toUpperCase()}`}
          subtitle={`Tahun Ajaran ${state.profile.tahunAjaran}`}
        />
        {calendarGridMarkup(true)}
        <div className="mt-5">
          <table className="w-full text-xs border border-[#D4C9EB]">
            <thead>
              <tr className="bg-[#EDE7F7]">
                <th className="border border-[#D4C9EB] px-2.5 py-2 text-left">Tanggal</th>
                <th className="border border-[#D4C9EB] px-2.5 py-2 text-left">Kegiatan</th>
                <th className="border border-[#D4C9EB] px-2.5 py-2 text-left">Jenis</th>
              </tr>
            </thead>
            <tbody>
              {sortedEvents.map((e) => (
                <tr key={e.id}>
                  <td className="border border-[#D4C9EB] px-2.5 py-1.5 tabular-nums whitespace-nowrap">
                    {e.tanggalMulai}{e.tanggalSelesai !== e.tanggalMulai ? ` s.d. ${e.tanggalSelesai}` : ''}
                  </td>
                  <td className="border border-[#D4C9EB] px-2.5 py-1.5 font-semibold">{e.judul}</td>
                  <td className="border border-[#D4C9EB] px-2.5 py-1.5">{CATEGORY_COLORS[e.kategori].label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SignatureFooter profile={state.profile} />
      </PrintPreviewShell>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Calendar3DIcon size={44} />}
        title="Kalender pendidikan"
        subtitle={`Tahun ajaran ${state.profile.tahunAjaran} · Ketuk tanggal pada kalender untuk menambah kegiatan`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setPreviewMode(true)}
              className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak kalender
            </button>
            <button
              type="button"
              disabled={loadingAI}
              onClick={handleGenerate}
              className="tg-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Otomatis
            </button>
          </>
        }
      />

      {/* Semester toggle + Legend matching video */}
      <section className="tg-surface rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {(['Ganjil', 'Genap'] as const).map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => updateState((p) => ({ ...p, profile: { ...p.profile, semester: sem } }))}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  state.profile.semester === sem ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
                }`}
              >
                Semester {sem.toLowerCase()}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-[#493B6B]">
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#FADBD8] border border-[#E6B2B2]" />Libur</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#FBE8C8] border border-[#E6CB9A]" />Asesmen tanpa pembelajaran</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#E3D5F5] border border-[#C5B0E4]" />Kegiatan sekolah</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#D6EFE5] border border-[#A5D7C2]" />Pembelajaran tetap berjalan</span>
          </div>
        </div>

        {calendarGridMarkup(false)}
      </section>

      {/* Libur dan Kegiatan table matching video */}
      <section className="tg-surface rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-[#211245] text-base">Libur dan kegiatan</h2>
          <button
            type="button"
            onClick={() =>
              downloadCSV(
                'Kalender_Pendidikan.csv',
                ['Mulai', 'Selesai', 'Kegiatan', 'Jenis', 'Keterangan'],
                sortedEvents.map((e) => [e.tanggalMulai, e.tanggalSelesai, e.judul, CATEGORY_COLORS[e.kategori].label, e.keterangan])
              )
            }
            className="tg-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh CSV
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pb-4 border-b border-[#EAE2F6]">
          <input type="date" value={tglMulai} onChange={(e) => setTglMulai(e.target.value)} className="md:col-span-2 px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-xs" />
          <input type="date" value={tglSelesai} onChange={(e) => setTglSelesai(e.target.value)} className="md:col-span-2 px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-xs" />
          <input type="text" value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Nama kegiatan..." className="md:col-span-4 px-3 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-xs" />
          <select value={kategori} onChange={(e) => setKategori(e.target.value as CalendarEvent['kategori'])} className="md:col-span-2 px-2.5 py-2 rounded-xl bg-[#F8F5FD] border border-[#D9CEF0] text-xs">
            <option value="Libur">Libur</option>
            <option value="Ujian">Asesmen</option>
            <option value="P5">Kegiatan sekolah (P5)</option>
            <option value="Efektif">Efektif</option>
            <option value="Rapor">Rapor</option>
          </select>
          <button type="button" onClick={handleAdd} className="md:col-span-2 tg-btn-primary px-3 py-2 rounded-xl text-xs font-bold cursor-pointer">
            Tambah
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5DDF4] text-left text-xs text-[#5B4D7A]">
                <th className="py-2 pr-3 font-semibold">Tanggal</th>
                <th className="py-2 pr-3 font-semibold">Kegiatan</th>
                <th className="py-2 pr-3 font-semibold">Jenis</th>
                <th className="py-2 w-10 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {sortedEvents.map((ev) => {
                const c = CATEGORY_COLORS[ev.kategori];
                return (
                  <tr key={ev.id} className="border-b border-[#F1ECFA]">
                    <td className="py-2.5 pr-3 text-xs tabular-nums text-[#493B6B] whitespace-nowrap">
                      {ev.tanggalMulai}{ev.tanggalSelesai !== ev.tanggalMulai ? ` s.d. ${ev.tanggalSelesai}` : ''}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-[#211245]">{ev.judul}</td>
                    <td className="py-2.5 pr-3 text-xs font-semibold" style={{ color: c.text }}>
                      {c.label}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => updateState((p) => ({ ...p, calendar: p.calendar.filter((x) => x.id !== ev.id) }))}
                        className="p-1 text-[#7E6FA1] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

/* ==================== MINGGU EFEKTIF (Green/Pink Week Tiles from Video!) ==================== */
export const MingguEfektifView: React.FC<SharedProps> = ({ state, updateState, notify, onNavigate }) => {
  const [loadingAI, setLoadingAI] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const totalMinggu = state.effectiveWeeks.reduce((s, m) => s + m.jumlahMinggu, 0);
  const totalTidakEfektif = state.effectiveWeeks.reduce((s, m) => s + m.tidakEfektif, 0);
  const totalEfektif = totalMinggu - totalTidakEfektif;

  const handleGenerate = async () => {
    setLoadingAI(true);
    try {
      const res = await generateWithAI<{
        months: { bulan: string; jumlahMinggu: number; tidakEfektif: number; keterangan: string }[];
      }>('minggu_efektif', state.profile);
      const mapped: EffectiveWeekMonth[] = (res.months || []).map((m) => ({
        id: uid('me'),
        bulan: m.bulan,
        jumlahMinggu: m.jumlahMinggu,
        tidakEfektif: Math.min(m.jumlahMinggu, Math.max(0, m.tidakEfektif)),
        keterangan: m.keterangan,
      }));
      updateState((prev) => ({ ...prev, effectiveWeeks: mapped }));
      notify('success', 'Analisis minggu efektif otomatis diperbarui.');
    } catch (e) {
      notify('error', (e as Error).message);
    } finally {
      setLoadingAI(false);
    }
  };

  const toggleWeekTile = (month: EffectiveWeekMonth, weekNum: number) => {
    const isCurrentlyIneffective = weekNum > month.jumlahMinggu - month.tidakEfektif;
    const nextTidakEfektif = isCurrentlyIneffective
      ? Math.max(0, month.tidakEfektif - 1)
      : Math.min(month.jumlahMinggu, month.tidakEfektif + 1);
    updateState((prev) => ({
      ...prev,
      effectiveWeeks: prev.effectiveWeeks.map((m) =>
        m.id === month.id ? { ...m, tidakEfektif: nextTidakEfektif } : m
      ),
    }));
  };

  if (previewMode) {
    return (
      <PrintPreviewShell onBack={() => setPreviewMode(false)}>
        <KopSurat
          profile={state.profile}
          title="ANALISIS MINGGU EFEKTIF"
          subtitle={`Semester ${state.profile.semester} · Tahun Ajaran ${state.profile.tahunAjaran} · ${state.profile.mapel} Kelas ${state.profile.kelas}`}
        />
        <table className="w-full text-xs border border-[#D4C9EB] mb-5">
          <thead>
            <tr className="bg-[#EDE7F7]">
              <th className="border border-[#D4C9EB] px-3 py-2 text-left">Bulan</th>
              <th className="border border-[#D4C9EB] px-3 py-2 text-right">Jumlah minggu</th>
              <th className="border border-[#D4C9EB] px-3 py-2 text-right">Tidak efektif</th>
              <th className="border border-[#D4C9EB] px-3 py-2 text-right">Efektif</th>
              <th className="border border-[#D4C9EB] px-3 py-2 text-left">Keterangan minggu tidak efektif</th>
            </tr>
          </thead>
          <tbody>
            {state.effectiveWeeks.map((m) => (
              <tr key={m.id}>
                <td className="border border-[#D4C9EB] px-3 py-2 font-semibold">{m.bulan}</td>
                <td className="border border-[#D4C9EB] px-3 py-2 text-right tabular-nums">{m.jumlahMinggu}</td>
                <td className="border border-[#D4C9EB] px-3 py-2 text-right tabular-nums">{m.tidakEfektif}</td>
                <td className="border border-[#D4C9EB] px-3 py-2 text-right font-bold tabular-nums">{Math.max(0, m.jumlahMinggu - m.tidakEfektif)}</td>
                <td className="border border-[#D4C9EB] px-3 py-2">{m.keterangan}</td>
              </tr>
            ))}
            <tr className="bg-[#F5F1FC] font-extrabold">
              <td className="border border-[#D4C9EB] px-3 py-2">Jumlah</td>
              <td className="border border-[#D4C9EB] px-3 py-2 text-right tabular-nums">{totalMinggu}</td>
              <td className="border border-[#D4C9EB] px-3 py-2 text-right tabular-nums">{totalTidakEfektif}</td>
              <td className="border border-[#D4C9EB] px-3 py-2 text-right tabular-nums">{totalEfektif}</td>
              <td className="border border-[#D4C9EB] px-3 py-2" />
            </tr>
          </tbody>
        </table>

        <table className="w-full text-xs border border-[#D4C9EB]">
          <thead>
            <tr className="bg-[#EDE7F7]">
              <th className="border border-[#D4C9EB] px-3 py-2 text-left">Kelas</th>
              <th className="border border-[#D4C9EB] px-3 py-2 text-left">JP per minggu</th>
              <th className="border border-[#D4C9EB] px-3 py-2 text-left">Minggu efektif × JP</th>
              <th className="border border-[#D4C9EB] px-3 py-2 text-right">Pertemuan</th>
            </tr>
          </thead>
          <tbody>
            {state.classes.map((c) => (
              <tr key={c.id}>
                <td className="border border-[#D4C9EB] px-3 py-2 font-bold">{c.nama}</td>
                <td className="border border-[#D4C9EB] px-3 py-2 tabular-nums">{c.jpPerMinggu} JP</td>
                <td className="border border-[#D4C9EB] px-3 py-2 tabular-nums">{totalEfektif * c.jpPerMinggu} JP</td>
                <td className="border border-[#D4C9EB] px-3 py-2 text-right tabular-nums">{totalEfektif * 2}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <SignatureFooter profile={state.profile} />
      </PrintPreviewShell>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<EffectiveWeek3DIcon size={44} />}
        title="Minggu efektif"
        subtitle="Dihitung otomatis dari kalender pendidikan"
        actions={
          <>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('kalender')}
                className="tg-btn-soft px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                Buka kalender
              </button>
            )}
            <button
              type="button"
              onClick={() => setPreviewMode(true)}
              className="tg-btn-soft inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak analisis
            </button>
            <button
              type="button"
              disabled={loadingAI}
              onClick={handleGenerate}
              className="tg-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Otomatis
            </button>
          </>
        }
      />

      {/* Visual Numbered Week Tile Grid matching video */}
      <section className="tg-surface rounded-[24px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#211245] tabular-nums">
            {totalEfektif} minggu efektif dari {totalMinggu} minggu
          </h2>
          <span className="text-xs text-[#5B4D7A]">
            Hijau berarti efektif, merah muda berarti tidak. Ketuk kotak minggu untuk mengubah.
          </span>
        </div>

        <div className="space-y-3">
          {state.effectiveWeeks.map((m) => {
            const effCount = Math.max(0, m.jumlahMinggu - m.tidakEfektif);
            return (
              <div key={m.id} className="flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="w-32 text-sm font-bold text-[#211245] shrink-0">
                  {m.bulan.split(' ')[0]}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {Array.from({ length: m.jumlahMinggu }, (_, idx) => {
                    const num = idx + 1;
                    const isEff = num <= effCount;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => toggleWeekTile(m, num)}
                        className="w-10 h-10 rounded-xl font-extrabold text-sm tabular-nums cursor-pointer transition-transform hover:scale-105"
                        style={{
                          backgroundColor: isEff ? '#BCE7D4' : '#F4C7D2',
                          color: isEff ? '#1D5E46' : '#8A2B43',
                        }}
                        title={isEff ? 'Minggu efektif (ketuk untuk ubah)' : 'Tidak efektif (ketuk untuk ubah)'}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
                <div className="text-xs text-[#665888] ml-auto truncate max-w-xs">
                  {m.keterangan}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* JP Nyata Setiap Kelas matching video */}
      <section className="tg-surface rounded-[24px] p-5 sm:p-6">
        <h2 className="text-base font-bold text-[#211245] mb-3">JP nyata setiap kelas</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5DDF4] text-left text-xs text-[#5B4D7A]">
                <th className="py-2 pr-3 font-semibold">Kelas</th>
                <th className="py-2 pr-3 font-semibold">Minggu efektif × JP</th>
                <th className="py-2 font-semibold">Menurut jadwal</th>
              </tr>
            </thead>
            <tbody>
              {state.classes.map((c) => (
                <tr key={c.id} className="border-b border-[#F1ECFA]">
                  <td className="py-3 pr-3 font-bold text-[#211245]">{c.nama}</td>
                  <td className="py-3 pr-3 tabular-nums text-[#493B6B]">
                    {totalEfektif} × {c.jpPerMinggu} = <strong className="text-[#211245]">{totalEfektif * c.jpPerMinggu} JP</strong>
                  </td>
                  <td className="py-3 tabular-nums font-semibold text-[#211245]">
                    {totalEfektif * c.jpPerMinggu} JP dalam {totalEfektif * 2} pertemuan
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
