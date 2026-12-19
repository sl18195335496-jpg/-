import React from 'react';
import { useWorkbench } from '../context/WorkbenchContext';
import type { ScenicZone } from '../types/workbench';

interface ZoneMeta {
  zone: ScenicZone;
  x: number;
  y: number;
  shortDesc: string;
}

const ZONES: ZoneMeta[] = [
  { zone: '洞口游客中心', x: 82, y: 78, shortDesc: '检票与电瓶车接驳' },
  { zone: '龙宫大厅', x: 236, y: 112, shortDesc: '巨型穹顶与防滑主通道' },
  { zone: '地下河泛舟段', x: 406, y: 146, shortDesc: '暗河游船码头与排队区' },
  { zone: '哪吒出世景点', x: 576, y: 106, shortDesc: '标志石笋群与科普点' },
  { zone: '碧水莲宫', x: 736, y: 138, shortDesc: '水中倒影与光影导览' },
  { zone: '溶洞主步道', x: 878, y: 90, shortDesc: '渗水坡道与出洞走廊' },
];

export const KarstZoneMap: React.FC = () => {
  const { filteredEvidence, tasks, selectedZone, setSelectedZone, db } = useWorkbench();

  const getZoneStats = (zone: ScenicZone) => {
    const allEvidence = (db?.evidence_records ?? []).filter((e) => e.zone === zone);
    const activeNegative = filteredEvidence.filter(
      (e) => e.zone === zone && e.sentiment === '负面'
    ).length;
    const linkedTasks = tasks.filter((t) =>
      t.evidenceIds.some((eid) => allEvidence.some((e) => e.id === eid))
    ).length;
    return {
      total: filteredEvidence.filter((e) => e.zone === zone).length,
      negative: activeNegative,
      tasks: linkedTasks,
    };
  };

  return (
    <div className="karst-panel rounded-xl p-5 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <div>
          <h3 className="text-[15px] font-semibold text-[#F1F5F9]">
            梅山龙宫溶洞地下河 · 动线诊断热力图
          </h3>
          <p className="text-[12px] text-[#7890AA] mt-0.5">
            点击任意洞穴节点，即可联动过滤全工作台证据与对应整改任务
          </p>
        </div>
        <div className="flex items-center gap-2 text-[12px]">
          <span className="text-[#8FA5BE]">
            当前聚焦：<strong className="text-teal-300 font-medium">{selectedZone}</strong>
          </span>
          {selectedZone !== '全部区域' && (
            <button
              onClick={() => setSelectedZone('全部区域')}
              className="px-2.5 py-1 rounded-md bg-[#0E2036] border border-[#223C59] text-[#CBD5E1] hover:text-white text-[11px]"
            >
              查看全区
            </button>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 960 226"
          className="w-full min-w-[660px] h-[214px] rounded-xl bg-[#030914] border border-[#1B3450]"
          role="img"
          aria-label="梅山龙宫地下河溶洞游览动线诊断图"
        >
          <defs>
            <linearGradient id="karstRoof3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#17324F" />
              <stop offset="100%" stopColor="#06101D" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="karstBackGlow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0D9488" stopOpacity="0.14" />
              <stop offset="50%" stopColor="#0284C7" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="riverFlow3" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0D9488" stopOpacity="0.22" />
              <stop offset="45%" stopColor="#2DD4BF" stopOpacity="0.65" />
              <stop offset="80%" stopColor="#38BDF8" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#0D9488" stopOpacity="0.24" />
            </linearGradient>
            <linearGradient id="routeLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.7" />
            </linearGradient>
            <filter id="nodeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ambient cavern backlight */}
          <rect x="0" y="0" width="960" height="226" fill="url(#karstBackGlow)" />

          {/* Far stalactite silhouettes */}
          <path
            d="M0,0 L960,0 L960,52 L925,35 L890,62 L845,28 L800,56 L750,24 L700,54 L650,20 L595,58 L545,25 L490,62 L440,26 L385,60 L330,22 L275,54 L220,24 L165,50 L110,22 L55,48 L0,30 Z"
            fill="url(#karstRoof3)"
          />

          {/* Glowing subterranean river */}
          <path
            d="M0,188 Q120,168 250,184 T510,178 T770,184 T960,174 L960,226 L0,226 Z"
            fill="url(#riverFlow3)"
          />
          <path
            d="M0,192 Q150,178 300,190 T620,185 T960,182"
            fill="none"
            stroke="#5EEAD4"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />

          {/* Luminous tour route path */}
          <path
            d="M82,78 L236,112 L406,146 L576,106 L736,138 L878,90"
            fill="none"
            stroke="url(#routeLine)"
            strokeWidth="2.5"
            strokeDasharray="6 5"
          />

          {ZONES.map((item, idx) => {
            const stats = getZoneStats(item.zone);
            const isSelected = selectedZone === item.zone;
            const isAlert = stats.negative >= 2;
            const stroke = isSelected ? '#5EEAD4' : isAlert ? '#FBBF24' : '#35608A';
            const fill = isSelected ? '#0E3A4A' : isAlert ? '#241B11' : '#09192D';

            return (
              <g
                key={item.zone}
                className="cursor-pointer"
                filter={isSelected || isAlert ? 'url(#nodeGlow)' : undefined}
                onClick={() => setSelectedZone(isSelected ? '全部区域' : item.zone)}
              >
                <rect
                  x={item.x - 67}
                  y={item.y - 34}
                  width="134"
                  height="64"
                  rx="9"
                  fill={fill}
                  fillOpacity="0.94"
                  stroke={stroke}
                  strokeWidth={isSelected ? 2 : 1.25}
                />
                <text
                  x={item.x - 55}
                  y={item.y - 14}
                  fill={isSelected ? '#CCFBF1' : '#F1F5F9'}
                  fontSize="12"
                  fontWeight="600"
                >
                  0{idx + 1}. {item.zone}
                </text>
                <text x={item.x - 55} y={item.y + 3} fill="#8FA5BE" fontSize="10">
                  {item.shortDesc}
                </text>
                <text
                  x={item.x - 55}
                  y={item.y + 20}
                  fill={isAlert ? '#FCD34D' : '#5EEAD4'}
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`证据${stats.total} · 负面${stats.negative} · 任务${stats.tasks}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
