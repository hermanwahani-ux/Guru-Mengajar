import React, { useEffect, useState } from 'react';
import { AppState, NavPage } from './types';
import { SEED_STATE } from './data/seed';
import {
  AtpFlag3DIcon,
  Books3DIcon,
  Calendar3DIcon,
  Doc3DIcon,
  EffectiveWeek3DIcon,
  Game3DIcon,
  Gear3DIcon,
  Grades3DIcon,
  House3DIcon,
  Journal3DIcon,
  LogoBarsIcon,
  Media3DIcon,
  Print3DIcon,
  QuizSearch3DIcon,
  Remedial3DIcon,
  Report3DIcon,
  RuleBook3DIcon,
  Students3DIcon,
  Supervisi3DIcon,
  Target3DIcon,
} from './components/Icons';
import { BerandaView } from './components/BerandaView';
import { KalenderView, KelasMuridView, MingguEfektifView } from './components/SiapkanViews';
import { ATPProtaPromesView, IKTPKKTPView, MateriTPView } from './components/RencanakanViews';
import { PerangkatViews } from './components/PerangkatViews';
import { BahanAjarMediaView } from './components/BahanAjarMediaView';
import { KuisPermainanView } from './components/KuisPermainanView';
import { AnalisisButirView } from './components/AnalisisButirView';
import {
  DaftarNilaiView,
  JurnalPresensiView,
  RemedialPengayaanView,
} from './components/LaksanakanNilaiViews';
import { ProfilPengaturanView, RaporRekapView } from './components/LaporanProfilViews';
import { AturanSumberView, CetakUnduhView, SupervisiView } from './components/DokumenViews';
import { Toast, ToastMessage } from './components/Toast';
import { Menu, X } from 'lucide-react';

const STORAGE_KEY = 'teman_guru_state_v1';

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (parsed && parsed.profile && Array.isArray(parsed.classes)) {
      return { ...SEED_STATE, ...parsed };
    }
  } catch {
    // Fallback to seed data
  }
  return SEED_STATE;
}

interface NavGroup {
  heading?: string;
  items: {
    id: NavPage;
    label: string;
    icon: React.ReactNode;
  }[];
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [page, setPage] = useState<NavPage>('beranda');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [activeQuizId, setActiveQuizId] = useState<string>(state.analysisQuizzes[0]?.id || '');
  const [activeSessionId, setActiveSessionId] = useState<string>(state.sessions[0]?.id || '');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const updateState = (fn: (prev: AppState) => AppState) => {
    setState((prev) => fn(prev));
  };

  const notify = (type: 'success' | 'error' | 'info', text: string) => {
    setToast({ id: Date.now(), type, text });
  };

  const navigate = (target: NavPage) => {
    setPage(target);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Exact sidebar hierarchy matching the uploaded video!
  const navGroups: NavGroup[] = [
    {
      items: [{ id: 'beranda', label: 'Beranda', icon: <House3DIcon size={24} /> }],
    },
    {
      heading: 'Siapkan',
      items: [
        { id: 'kelas', label: 'Kelas, murid, dan JP', icon: <Students3DIcon size={24} /> },
        { id: 'kalender', label: 'Kalender pendidikan', icon: <Calendar3DIcon size={24} /> },
        { id: 'minggu', label: 'Minggu efektif', icon: <EffectiveWeek3DIcon size={24} /> },
      ],
    },
    {
      heading: 'Rencanakan',
      items: [
        { id: 'materi', label: 'Materi dan TP', icon: <Books3DIcon size={24} /> },
        { id: 'atp', label: 'ATP, Prota, Promes', icon: <AtpFlag3DIcon size={24} /> },
        { id: 'iktp', label: 'IKTP dan KKTP', icon: <Target3DIcon size={24} /> },
        { id: 'perangkat', label: 'PPM, LKPD, soal', icon: <Doc3DIcon size={24} /> },
        { id: 'bahan_media', label: 'Bahan ajar dan media', icon: <Media3DIcon size={24} /> },
      ],
    },
    {
      heading: 'Laksanakan',
      items: [
        { id: 'jurnal', label: 'Presensi dan jurnal', icon: <Journal3DIcon size={24} /> },
        { id: 'kuis_game', label: 'Kuis dan permainan', icon: <Game3DIcon size={24} /> },
      ],
    },
    {
      heading: 'Nilai dan laporkan',
      items: [
        { id: 'nilai', label: 'Asesmen dan nilai', icon: <Grades3DIcon size={24} /> },
        { id: 'analisis', label: 'Analisis butir soal', icon: <QuizSearch3DIcon size={24} /> },
        { id: 'remedial', label: 'Remedial, pengayaan', icon: <Remedial3DIcon size={24} /> },
        { id: 'rapor', label: 'Rapor', icon: <Report3DIcon size={24} /> },
      ],
    },
    {
      heading: 'Dokumen',
      items: [
        { id: 'supervisi', label: 'Cek siap supervisi', icon: <Supervisi3DIcon size={24} /> },
        { id: 'cetak_unduh', label: 'Cetak dan unduh', icon: <Print3DIcon size={24} /> },
        { id: 'aturan_sumber', label: 'Aturan TP dan sumber', icon: <RuleBook3DIcon size={24} /> },
        { id: 'profil', label: 'Pengaturan', icon: <Gear3DIcon size={24} /> },
      ],
    },
  ];

  const handleResetSeed = () => {
    setState(SEED_STATE);
    setActiveQuizId(SEED_STATE.analysisQuizzes[0]?.id || '');
    setActiveSessionId(SEED_STATE.sessions[0]?.id || '');
    notify('info', 'Data berhasil dikembalikan ke contoh awal.');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <button
        type="button"
        onClick={() => navigate('beranda')}
        className="flex items-center gap-3 px-2 pt-2 pb-4 text-left cursor-pointer shrink-0"
      >
        <LogoBarsIcon size={36} className="shrink-0" />
        <div className="min-w-0">
          <div className="font-display font-extrabold text-[19px] leading-tight text-[#211245] tracking-tight">
            Teman Guru
          </div>
          <div className="text-[11.5px] leading-tight text-[#3E2F63] mt-0.5 truncate">
            {state.profile.mapel} kelas {state.profile.kelas}, semester {state.profile.semester.toLowerCase()}
          </div>
        </div>
      </button>

      <nav className="flex-1 overflow-y-auto pr-1 pb-6 space-y-4" aria-label="Navigasi utama">
        {navGroups.map((group, gi) => (
          <div key={gi} className="space-y-2">
            {group.heading && (
              <div className="px-2 pt-1 text-[12px] font-bold text-[#3C2D63]">
                {group.heading}
              </div>
            )}
            <div className="space-y-2">
              {group.items.map((item) => {
                const isActive = page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-left text-[13px] font-bold leading-tight cursor-pointer ${
                      isActive ? 'tg-nav-btn-active' : 'tg-nav-btn text-[#211245]'
                    }`}
                  >
                    <span className="shrink-0 flex items-center justify-center w-6 h-6">
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#C9BFE3] text-[#211245]">
      <aside className="no-print hidden lg:flex flex-col w-[252px] shrink-0 bg-[#A99BCC] px-3 py-3 border-r-4 border-[#EFEAF9]/70 h-screen sticky top-0 shadow-lg">
        {sidebarContent}
      </aside>

      <div className="no-print lg:hidden fixed top-0 inset-x-0 z-30 h-14 bg-[#A99BCC] border-b border-white/40 px-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2.5">
          <LogoBarsIcon size={28} />
          <span className="font-display font-extrabold text-base text-[#211245] whitespace-nowrap">
            Teman Guru
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="tg-btn-soft p-2 rounded-xl"
          aria-label="Buka menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-[#211245]/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-[264px] max-w-[82vw] bg-[#A99BCC] px-3 py-4 h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <main className="flex-1 min-w-0 px-4 sm:px-7 lg:px-9 py-6 pt-20 lg:pt-7 max-w-[1260px] mx-auto w-full">
        {page === 'beranda' && (
          <BerandaView
            state={state}
            onNavigate={navigate}
            onOpenSession={(sesId) => {
              if (sesId) setActiveSessionId(sesId);
              navigate('jurnal');
            }}
          />
        )}
        {page === 'kelas' && (
          <KelasMuridView state={state} updateState={updateState} notify={notify} onNavigate={navigate} />
        )}
        {page === 'kalender' && (
          <KalenderView state={state} updateState={updateState} notify={notify} onNavigate={navigate} />
        )}
        {page === 'minggu' && (
          <MingguEfektifView state={state} updateState={updateState} notify={notify} onNavigate={navigate} />
        )}
        {page === 'materi' && (
          <MateriTPView state={state} updateState={updateState} notify={notify} />
        )}
        {page === 'atp' && (
          <ATPProtaPromesView state={state} updateState={updateState} notify={notify} />
        )}
        {page === 'iktp' && (
          <IKTPKKTPView state={state} updateState={updateState} notify={notify} />
        )}
        {page === 'perangkat' && (
          <PerangkatViews
            state={state}
            updateState={updateState}
            notify={notify}
            onNavigate={navigate}
            onOpenAnalysis={(id) => setActiveQuizId(id)}
          />
        )}
        {page === 'bahan_media' && (
          <BahanAjarMediaView state={state} updateState={updateState} notify={notify} />
        )}
        {page === 'jurnal' && (
          <JurnalPresensiView
            state={state}
            updateState={updateState}
            notify={notify}
            selectedSessionId={activeSessionId}
            setSelectedSessionId={setActiveSessionId}
          />
        )}
        {page === 'kuis_game' && (
          <KuisPermainanView state={state} updateState={updateState} notify={notify} />
        )}
        {page === 'nilai' && (
          <DaftarNilaiView state={state} updateState={updateState} notify={notify} />
        )}
        {page === 'analisis' && (
          <AnalisisButirView
            state={state}
            updateState={updateState}
            notify={notify}
            onNavigate={navigate}
            activeQuizId={activeQuizId}
            setActiveQuizId={setActiveQuizId}
          />
        )}
        {page === 'remedial' && (
          <RemedialPengayaanView state={state} updateState={updateState} notify={notify} />
        )}
        {page === 'rapor' && (
          <RaporRekapView state={state} updateState={updateState} notify={notify} />
        )}
        {page === 'supervisi' && (
          <SupervisiView state={state} onNavigate={navigate} />
        )}
        {page === 'cetak_unduh' && (
          <CetakUnduhView onNavigate={navigate} />
        )}
        {page === 'aturan_sumber' && (
          <AturanSumberView />
        )}
        {page === 'profil' && (
          <ProfilPengaturanView
            state={state}
            updateState={updateState}
            notify={notify}
            onResetSeed={handleResetSeed}
            onImportState={(data) => {
              setState(data);
              if (data.analysisQuizzes?.[0]?.id) setActiveQuizId(data.analysisQuizzes[0].id);
              if (data.sessions?.[0]?.id) setActiveSessionId(data.sessions[0].id);
            }}
          />
        )}
      </main>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
