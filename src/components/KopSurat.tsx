import React from 'react';
import { TeacherProfile } from '../types';
import { Printer, FileText, ArrowLeft } from 'lucide-react';

interface KopSuratProps {
  profile: TeacherProfile;
  title: string;
  subtitle?: string;
  showWatermark?: boolean;
}

export const KopSurat: React.FC<KopSuratProps> = ({
  profile,
  title,
  subtitle,
}) => (
  <div className="mb-5">
    <div className="flex items-center justify-between gap-4 pb-3 border-b-[3px] border-[#482B91]">
      {/* Logo Dinas */}
      <div className="w-16 h-16 shrink-0 flex items-center justify-center">
        {profile.logoDinas ? (
          <img
            src={profile.logoDinas}
            alt="Logo Dinas"
            className="w-14 h-14 object-contain"
            referrerPolicy="no-referrer"
          />
        ) : (
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path d="M24 4L40 10V23C40 33 32.5 40.5 24 44C15.5 40.5 8 33 8 23V10L24 4Z" fill="#482B91" />
            <path d="M24 9L35 13.2V22.8C35 29.8 29.8 35.4 24 38.2C18.2 35.4 13 29.8 13 22.8V13.2L24 9Z" fill="#FFFFFF" />
            <path d="M24 14L27.2 20.5L34.4 21.5L29.2 26.5L30.4 33.5L24 30.1L17.6 33.5L18.8 26.5L13.6 21.5L20.8 20.5L24 14Z" fill="#7B5EC4" />
          </svg>
        )}
      </div>

      {/* Instansi & Nama Sekolah */}
      <div className="text-center flex-1 min-w-0">
        <div className="text-xs font-bold tracking-wider uppercase text-[#493B6B]">
          {profile.instansiKop || 'DINAS PENDIDIKAN'}
        </div>
        <div className="text-lg sm:text-xl font-extrabold uppercase text-[#211245] tracking-tight leading-tight">
          {profile.sekolah}
        </div>
        <div className="text-[11px] text-[#5B4D7A] mt-0.5">
          {profile.alamatSekolah || 'Jalan Pelajar No. 1'}
        </div>
      </div>

      {/* Logo Sekolah */}
      <div className="w-16 h-16 shrink-0 flex items-center justify-center">
        {profile.logoSekolah ? (
          <img
            src={profile.logoSekolah}
            alt="Logo Sekolah"
            className="w-14 h-14 object-contain"
            referrerPolicy="no-referrer"
          />
        ) : (
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path d="M24 4L40 10V23C40 33 32.5 40.5 24 44C15.5 40.5 8 33 8 23V10L24 4Z" fill="#6D4EC2" />
            <path d="M24 9L35 13.2V22.8C35 29.8 29.8 35.4 24 38.2C18.2 35.4 13 29.8 13 22.8V13.2L24 9Z" fill="#FFFFFF" />
            <path d="M16 19C19.5 19 22 20.5 24 22.5C26 20.5 28.5 19 32 19V30C28.5 30 26 31.5 24 33C22 31.5 19.5 30 16 30V19Z" fill="#482B91" />
          </svg>
        )}
      </div>
    </div>

    <div className="text-center mt-4">
      <h2 className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-[#211245]">
        {title}
      </h2>
      {subtitle && <p className="text-xs text-[#5B4D7A] mt-0.5">{subtitle}</p>}
    </div>
  </div>
);

interface SignatureFooterProps {
  profile: TeacherProfile;
}

export const SignatureFooter: React.FC<SignatureFooterProps> = ({ profile }) => (
  <div className="grid grid-cols-2 gap-8 pt-8 mt-6 border-t border-[#EAE2F6] text-xs text-[#211245]">
    <div>
      <div>Mengetahui,</div>
      <div>Kepala Sekolah</div>
      <div className="h-14" />
      <div className="font-bold underline">{profile.kepalaSekolah}</div>
      <div className="tabular-nums text-[#5B4D7A]">NIP. {profile.nipKepala || '-'}</div>
    </div>
    <div className="text-left sm:pl-12">
      <div>
        {profile.kotaTandaTangan || 'Kota Contoh'}, {profile.tanggalAktif.split(',').slice(1).join(',').trim() || profile.tanggalAktif}
      </div>
      <div>Guru Mata Pelajaran</div>
      <div className="h-14" />
      <div className="font-bold underline">{profile.namaGuru}</div>
      <div className="tabular-nums text-[#5B4D7A]">NIP. {profile.nip || '-'}</div>
    </div>
  </div>
);

interface PrintPreviewShellProps {
  onBack: () => void;
  onExportWord?: () => void;
  children: React.ReactNode;
}

export const PrintPreviewShell: React.FC<PrintPreviewShellProps> = ({
  onBack,
  onExportWord,
  children,
}) => (
  <div className="space-y-4">
    <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-[#E9E1F6] border border-[#D4C7EB] rounded-2xl px-4 py-2.5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="tg-btn-soft inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali
        </button>
        <span className="text-xs font-medium text-[#493B6B]">
          Pratinjau dokumen siap cetak. Klik teks untuk menyunting sebelum mencetak.
        </span>
      </div>
      <div className="flex items-center gap-2">
        {onExportWord && (
          <button
            type="button"
            onClick={onExportWord}
            className="tg-btn-soft inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Unduh Word
          </button>
        )}
        <button
          type="button"
          onClick={() => window.print()}
          className="tg-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          Cetak / PDF
        </button>
      </div>
    </div>

    <div className="bg-white rounded-[24px] p-6 sm:p-10 shadow-xl print-area">
      {children}
    </div>
  </div>
);
