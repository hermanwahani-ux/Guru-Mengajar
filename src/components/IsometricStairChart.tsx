import React, { useState } from 'react';
import { NavPage } from '../types';

export interface StageStep {
  num: number;
  label: string;
  detail: string;
  percent: number;
  color: string;
  topColor: string;
  sideColor: string;
  target: NavPage;
}

interface Props {
  steps: StageStep[];
  onNavigate: (page: NavPage) => void;
}

// Isometric projection helper for crisp 3D stepped bars with dashed target wireframe
const drawIsoBar = (
  cx: number,
  baseY: number,
  dx: number,
  dy: number,
  height: number
) => {
  const topY = baseY - height;
  const topFace = `${cx},${topY - dy} ${cx + dx},${topY} ${cx},${topY + dy} ${cx - dx},${topY}`;
  const leftFace = `${cx - dx},${topY} ${cx},${topY + dy} ${cx},${baseY + dy} ${cx - dx},${baseY}`;
  const rightFace = `${cx + dx},${topY} ${cx},${topY + dy} ${cx},${baseY + dy} ${cx + dx},${baseY}`;
  return { topFace, leftFace, rightFace, topCenterY: topY };
};

export const IsometricStairChart: React.FC<Props> = ({ steps, onNavigate }) => {
  const [hovered, setHovered] = useState<number | null>(null);

  const positions = [
    { cx: 74, baseY: 266, maxH: 56 },
    { cx: 146, baseY: 278, maxH: 96 },
    { cx: 218, baseY: 290, maxH: 138 },
    { cx: 290, baseY: 302, maxH: 178 },
    { cx: 362, baseY: 314, maxH: 222 },
  ];
  const dx = 33;
  const dy = 18;

  return (
    <div className="relative flex items-center justify-center w-full h-full min-h-[300px] select-none">
      <svg
        viewBox="0 0 436 355"
        className="w-full max-w-[440px] h-auto overflow-visible"
        role="img"
        aria-label="Diagram tangga progres 5 tahap kerja guru"
      >
        {/* Subtle ground shadow ellipse */}
        <ellipse cx="222" cy="306" rx="184" ry="30" fill="rgba(45, 25, 96, 0.14)" />

        {steps.map((step, i) => {
          const pos = positions[i];
          const clampedPct = Math.max(8, Math.min(100, step.percent));
          const actualH = Math.round((pos.maxH * clampedPct) / 100);
          const fullGeo = drawIsoBar(pos.cx, pos.baseY, dx, dy, pos.maxH);
          const geo = drawIsoBar(pos.cx, pos.baseY, dx, dy, actualH);
          const isHovered = hovered === step.num;
          const showWireframe = step.percent < 98;

          return (
            <g
              key={step.num}
              className="cursor-pointer transition-transform duration-200"
              style={{
                transform: isHovered ? 'translateY(-7px)' : 'translateY(0px)',
                transformOrigin: `${pos.cx}px ${pos.baseY}px`,
              }}
              onMouseEnter={() => setHovered(step.num)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onNavigate(step.target)}
              role="button"
              tabIndex={0}
              aria-label={`Tahap ${step.num} ${step.label}: ${step.percent}%`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate(step.target);
                }
              }}
            >
              {/* Solid 3D bar */}
              <polygon points={geo.leftFace} fill={step.color} />
              <polygon points={geo.rightFace} fill={step.sideColor} />
              <polygon points={geo.topFace} fill={step.topColor} />

              {/* Subtle edge highlight */}
              <polyline
                points={`${pos.cx - dx},${pos.baseY - actualH} ${pos.cx},${pos.baseY - actualH + dy} ${pos.cx + dx},${pos.baseY - actualH}`}
                fill="none"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="1.2"
              />

              {/* Dashed wireframe cap when below 100% */}
              {showWireframe && (
                <g opacity={isHovered ? 0.95 : 0.72}>
                  <polygon
                    points={fullGeo.topFace}
                    fill="rgba(255,255,255,0.08)"
                    stroke="#FFFFFF"
                    strokeWidth="1.4"
                    strokeDasharray="3.5 3"
                  />
                  <line
                    x1={pos.cx - dx}
                    y1={pos.baseY - pos.maxH}
                    x2={pos.cx - dx}
                    y2={pos.baseY - actualH}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={pos.cx + dx}
                    y1={pos.baseY - pos.maxH}
                    x2={pos.cx + dx}
                    y2={pos.baseY - actualH}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={pos.cx}
                    y1={pos.baseY - pos.maxH + dy}
                    x2={pos.cx}
                    y2={pos.baseY - actualH + dy}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                </g>
              )}

              {/* Number label on top face */}
              <text
                x={pos.cx}
                y={geo.topCenterY + 6}
                textAnchor="middle"
                fill="#211245"
                fontSize="20"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {step.num}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
