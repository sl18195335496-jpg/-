import React from 'react';
import {
  Award,
  BarChart3,
  Compass,
  Home,
  MessageSquareText,
  Music,
  ScanEye,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppView, ChapterId } from '../types/game';

interface TopBarProps {
  currentView: AppView;
  activeChapterId: ChapterId | null;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  onToggleSfx: () => void;
  onToggleBgm: () => void;
  onNavigate: (view: AppView) => void;
  onOpenSpirit: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentView,
  activeChapterId,
  sfxEnabled,
  bgmEnabled,
  onToggleSfx,
  onToggleBgm,
  onNavigate,
  onOpenSpirit,
}) => {
  const isLightTheme =
    currentView === 'map' ||
    (currentView === 'chapter' && (activeChapterId === 1 || activeChapterId === 2));

  const isGeoLight = currentView === 'chapter' && activeChapterId === 2;

  const headerClass = isGeoLight
    ? 'bg-[#ECEAE4]/94 border-[#1C2426]/14 text-[#1C2426]'
    : isLightTheme
    ? 'bg-[#F3EBDC]/94 border-[#1E1B18]/12 text-[#1E1B18]'
    : currentView === 'chapter' && activeChapterId === 5
    ? 'bg-[#211310]/94 border-[#C59348]/20 text-[#F4ECE0]'
    : currentView === 'archive'
    ? 'bg-[#0D0C0B]/94 border-[#D6B067]/16 text-[#F5EFE4]'
    : currentView === 'dashboard'
    ? 'bg-[#071117]/95 border-[#C8A15A]/22 text-[#F3EDE2]'
    : 'bg-[#06131A]/85 border-[#F3EDE2]/10 text-[#F3EDE2]';

  const activeColor = isGeoLight
    ? 'text-[#2B6E73] border-b border-[#2B6E73]'
    : isLightTheme
    ? 'text-[#B33A2E] border-b border-[#B33A2E]'
    : 'text-[#D6B067] border-b border-[#D6B067]';

  const buttonClass = isGeoLight
    ? 'bg-[#2B6E73] text-[#F4F8F7] hover:bg-[#225A5E]'
    : isLightTheme
    ? 'bg-[#B33A2E] text-[#FAF5EB] hover:bg-[#992F24]'
    : 'bg-[#C8A15A] text-[#0A1318] hover:bg-[#D8B572]';

  const navItems: Array<{ view: AppView; label: string; mobileLabel: string; icon: React.ReactNode }> = [
    { view: 'home', label: '首页', mobileLabel: '首页', icon: <Home className="w-4 h-4" strokeWidth={1.6} /> },
    { view: 'map', label: '寻龙图', mobileLabel: '寻龙图', icon: <Compass className="w-4 h-4" strokeWidth={1.6} /> },
    { view: 'smart-lab', label: '智慧体验', mobileLabel: '智慧', icon: <ScanEye className="w-4 h-4" strokeWidth={1.6} /> },
    { view: 'archive', label: '探秘护照', mobileLabel: '护照', icon: <Award className="w-4 h-4" strokeWidth={1.6} /> },
    { view: 'dashboard', label: '运营驾驶舱', mobileLabel: '驾驶舱', icon: <BarChart3 className="w-4 h-4" strokeWidth={1.6} /> },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-40 h-14 border-b backdrop-blur-md transition-colors duration-200 ${headerClass}`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-lg font-semibold tracking-wider whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none"
          >
            梅山龙宫·寻龙纪
          </button>

          <nav className="hidden md:flex items-center gap-6 lg:gap-7 text-sm">
            {navItems.map((item) => {
              const active =
                currentView === item.view || (currentView === 'chapter' && item.view === 'map');
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors ${
                    active ? `${activeColor} font-medium` : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSfx}
              aria-label={sfxEnabled ? '关闭交互音效' : '开启交互音效'}
              title={sfxEnabled ? '交互音效：开' : '交互音效：关'}
              className={`w-8 h-8 rounded-sm flex items-center justify-center transition-colors cursor-pointer ${
                sfxEnabled ? 'opacity-90 hover:opacity-100' : 'opacity-40 hover:opacity-75'
              }`}
            >
              {sfxEnabled ? (
                <Volume2 className="w-4 h-4" strokeWidth={1.7} />
              ) : (
                <VolumeX className="w-4 h-4" strokeWidth={1.7} />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleBgm}
              aria-label={bgmEnabled ? '关闭背景氛围音' : '开启背景氛围音'}
              title={bgmEnabled ? '背景氛围音：开' : '背景氛围音：关'}
              className={`w-8 h-8 rounded-sm flex items-center justify-center transition-colors cursor-pointer ${
                bgmEnabled
                  ? isGeoLight
                    ? 'text-[#2B6E73] opacity-100'
                    : isLightTheme
                    ? 'text-[#B33A2E] opacity-100'
                    : 'text-[#D6B067] opacity-100'
                  : 'opacity-40 hover:opacity-75'
              }`}
            >
              <Music className="w-4 h-4" strokeWidth={1.7} />
            </button>
            <button
              type="button"
              onClick={onOpenSpirit}
              className={`px-3.5 sm:px-4 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] flex items-center gap-1.5 ${buttonClass}`}
            >
              <MessageSquareText className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>AI龙灵</span>
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="移动端导航"
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md pb-safe ${headerClass}`}
      >
        <div className="grid grid-cols-5 h-[52px]">
          {navItems.map((item) => {
            const active =
              currentView === item.view || (currentView === 'chapter' && item.view === 'map');
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] cursor-pointer transition-colors ${
                  active
                    ? isGeoLight
                      ? 'text-[#2B6E73] font-semibold'
                      : isLightTheme
                      ? 'text-[#B33A2E] font-semibold'
                      : 'text-[#D6B067] font-semibold'
                    : 'opacity-58'
                }`}
              >
                {item.icon}
                <span className="leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
