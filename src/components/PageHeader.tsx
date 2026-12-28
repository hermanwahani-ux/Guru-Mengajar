import React from 'react';

interface Props {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<Props> = ({ icon, title, subtitle, actions }) => (
  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
    <div className="flex items-center gap-3.5 min-w-0">
      <div className="shrink-0">{icon}</div>
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#211245] truncate">
          {title}
        </h1>
        <p className="text-sm text-[#493B6B] mt-0.5">{subtitle}</p>
      </div>
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
        {actions}
      </div>
    )}
  </div>
);
