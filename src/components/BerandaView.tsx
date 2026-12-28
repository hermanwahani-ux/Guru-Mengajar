import React from 'react';
import { AppState, NavPage } from '../types';
import { House3DIcon } from './Icons';
import { IsometricStairChart, StageStep } from './IsometricStairChart';
import { CalendarDays, ClipboardEdit, ArrowRight, Settings2 } from 'lucide-react';

interface Props {
  state: AppState;
  onNavigate: (page: NavPage) => void;
  onOpenSession: (sessionId?: string) => void;
}

export const BerandaView: React.FC<Props> = ({ state, onNavigate, onOpenSession }) => {
  const { profile, classes, calendar, effectiveWeeks, materiList, modulAjarList, sessions, assessments, remedialPlans } = state;

  // Stage 1: Siapkan (classes, calendar, effectiveWeeks)
  const siapScore = [
    classes.length > 0 && classes.every((c) => c.students.length > 0),
    calendar.length >= 4,
    effectiveWeeks.length >= 5,
  ].filter(Boolean).length;
  const siapPct = Math.round((siapScore / 3) * 100);

  // Stage 2: Rencanakan (TP, ATP, Modul Ajar dibaca/siap)
  const tpTotal = Math.max(1, materiList.length);
  const modulRead = modulAjarList.filter((m) => m.dibaca).length;
  const planPct = Math.min(
    100,
    Math.round(
      ((state.atpRows.length > 0 ? 1 : 0) * 35) +
        ((state.iktpList.length > 0 ? 1 : 0) * 25) +
        (Math.min(1, modulAjarList.length / Math.max(1, Math.min(2, tpTotal))) * 25) +
        (Math.min(1, state.bahanAjarList.length / 1) * 15)
    )
  );

  // Stage 3: Laksanakan (presensi / jurnal tercatat)
  const totalSes = sessions.length;
  const tercatatSes = sessions.filter((s) => s.tercatat).length;
  const lakPct = totalSes === 0 ? 0 : Math.round((tercatatSes / totalSes) * 100);

  // Stage 4: Nilai & Remedial
  const remTotal = remedialPlans.length;
  const remDone = remedialPlans.filter((r) => r.tindakLanjutSelesai).length;
  const analysisDone = state.analysisQuizzes.filter((q) => Object.keys(q.answers).length >= 4).length;
  const nilaiPct = Math.min(
    100,
    Math.round(
      (assessments.length > 0 ? 45 : 0) +
        (analysisDone > 0 ? 25 : 5) +
        (remTotal === 0 ? 30 : Math.round((remDone / remTotal) * 30))
    )
  );

  // Stage 5: Laporkan (kelengkapan nilai murid)
  const primaryClass = classes[0];
  const totalMurid = primaryClass?.students.length || 0;
  const muridComplete =
    primaryClass?.students.filter((s) =>
      assessments
        .filter((a) => a.classId === primaryClass.id)
        .every((a) => typeof a.scores[s.id] === 'number')
    ).length || 0;
  const laporPct = totalMurid === 0 ? 0 : Math.round((muridComplete / totalMurid) * 100);

  const steps: StageStep[] = [
    {
      num: 1,
      label: 'Siapkan',
      detail: siapPct === 100 ? 'Semua lengkap' : `${siapScore} dari 3 bagian siap`,
      percent: siapPct,
      color: '#7B96C8',
      topColor: '#98B0DC',
      sideColor: '#617BAD',
      target: 'kelas',
    },
    {
      num: 2,
      label: 'Rencanakan',
      detail: `Modul & perangkat siap: ${modulRead} dari ${materiList.length} TP`,
      percent: planPct,
      color: '#C78BA5',
      topColor: '#DFACC2',
      sideColor: '#A96F89',
      target: 'perangkat',
    },
    {
      num: 3,
      label: 'Laksanakan',
      detail: `Presensi terisi: ${tercatatSes} dari ${totalSes} pertemuan`,
      percent: lakPct,
      color: '#6DB39A',
      topColor: '#8ECBB5',
      sideColor: '#52937C',
      target: 'jurnal',
    },
    {
      num: 4,
      label: 'Nilai',
      detail: `Remedial ditindaklanjuti: ${remDone} dari ${remTotal} kebutuhan`,
      percent: nilaiPct,
      color: '#DDB45A',
      topColor: '#EFCD7D',
      sideColor: '#BD943D',
      target: 'nilai',
    },
    {
      num: 5,
      label: 'Laporkan',
      detail: `Nilai murid lengkap: ${muridComplete} dari ${totalMurid} murid`,
      percent: laporPct,
      color: '#8668B8',
      topColor: '#A68BD1',
      sideColor: '#6A4D9B',
      target: 'rapor',
    },
  ];

  // Today's classes & unrecorded sessions
  const todayDay = profile.tanggalAktif.split(',')[0]?.trim() || 'Rabu';
  const todaySchedules = state.schedules.filter(
    (s) => s.hari.toLowerCase() === todayDay.toLowerCase()
  );
  const unrecordedSessions = sessions.filter((s) => !s.tercatat);

  return (
    <div className="space-y-6">
      {/* Greeting Header matching Screenshot 1 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="shrink-0">
            <House3DIcon size={58} />
          </div>
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#211245] text-balance">
              Halo, {profile.namaGuru}
            </h1>
            <p className="text-sm sm:text-base text-[#493B6B] mt-0.5">
              {profile.tanggalAktif}. Semester {profile.semester} {profile.tahunAjaran} · {profile.mapel} Kelas {profile.kelas} (Fase {profile.fase})
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profil')}
          className="tg-btn-soft inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings2 className="w-4 h-4 text-[#482B91]" />
          <span>Profil Guru</span>
        </button>
      </div>

      {/* Main Stage Card: Isometric 5-step Staircase + Step Progress Cards */}
      <section className="tg-stage rounded-[28px] p-5 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6">
            <IsometricStairChart steps={steps} onNavigate={onNavigate} />
          </div>
          <div className="lg:col-span-6 space-y-3">
            {steps.map((step) => (
              <button
                key={step.num}
                type="button"
                onClick={() => onNavigate(step.target)}
                className="tg-step-card w-full text-left flex items-center gap-3.5 px-4 py-3 rounded-2xl cursor-pointer"
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base shrink-0 text-[#211245]"
                  style={{ backgroundColor: `${step.color}55` }}
                >
                  {step.num}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[#211245] text-[15px] leading-tight">
                    {step.label}
                  </div>
                  <div className="text-xs text-[#5B4D7A] mt-0.5 truncate">
                    {step.detail}
                  </div>
                </div>
                <div className="font-bold text-[#211245] text-[15px] tabular-nums shrink-0">
                  {step.percent}%
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Dual Panels matching Screenshot 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <section className="tg-surface rounded-[24px] p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold text-[#211245] flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#482B91]" />
              Mengajar hari ini
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('kelas')}
              className="text-xs font-semibold text-[#482B91] hover:underline whitespace-nowrap cursor-pointer"
            >
              Atur jadwal
            </button>
          </div>
          {todaySchedules.length === 0 ? (
            <p className="text-sm text-[#665888] py-4">
              Tidak ada jadwal mengajar pada hari {todayDay}.
            </p>
          ) : (
            <div className="space-y-3 flex-1">
              {todaySchedules.map((slot) => {
                const cls = classes.find((c) => c.id === slot.classId);
                return (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F5F1FC] border border-[#E3DAF5]"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#211245] text-sm">
                        Kelas {cls?.nama || '-'} · Jam ke-{slot.jamKe}
                      </div>
                      <div className="text-xs text-[#5B4D7A] mt-0.5 tabular-nums">
                        {slot.waktu} · {slot.ruang} · {cls?.students.length || 0} murid
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('jurnal')}
                      className="tg-btn-primary px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Buka Jurnal
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="tg-surface rounded-[24px] p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold text-[#211245] flex items-center gap-2">
              <ClipboardEdit className="w-5 h-5 text-[#482B91]" />
              Pertemuan belum dicatat
            </h2>
            <span className="text-xs font-semibold text-[#5B4D7A] tabular-nums">
              {unrecordedSessions.length} pertemuan
            </span>
          </div>
          {unrecordedSessions.length === 0 ? (
            <div className="py-4 text-sm text-[#4E967D] font-medium">
              Semua pertemuan sudah memiliki catatan jurnal dan presensi.
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {unrecordedSessions.map((ses) => {
                const cls = classes.find((c) => c.id === ses.classId);
                return (
                  <div
                    key={ses.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FBF5E8] border border-[#F0DFB6]"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#211245] text-sm truncate">
                        {ses.materi}
                      </div>
                      <div className="text-xs text-[#6B5A33] mt-0.5 tabular-nums">
                        {cls?.nama || '-'} · {ses.tanggal} · Jam ke-{ses.jamKe}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenSession(ses.id)}
                      className="tg-btn-soft inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Catat
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
