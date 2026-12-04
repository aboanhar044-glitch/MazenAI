import React from 'react';
import { Clapperboard, LayoutGrid, Mic } from 'lucide-react';

export type StudioRoute = 'templates' | 'studio' | 'voiceover';

interface StudioHeaderProps {
  activeRoute: StudioRoute;
  onNavigate: (route: StudioRoute) => void;
  selectedTemplateTitle?: string;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  activeRoute,
  onNavigate,
  selectedTemplateTitle,
}) => {
  const navItems: Array<{ id: StudioRoute; label: string; icon: React.ReactNode }> = [
    {
      id: 'templates',
      label: 'التصاميم والقوالب',
      icon: <LayoutGrid className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'studio',
      label: 'استوديو الفيديو',
      icon: <Clapperboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'voiceover',
      label: 'التعليق الصوتي',
      icon: <Mic className="w-4 h-4 shrink-0" />,
    },
  ];

  const primaryCta =
    activeRoute === 'studio'
      ? { label: 'التعليق الصوتي', target: 'voiceover' as StudioRoute }
      : { label: 'فتح استوديو الفيديو', target: 'studio' as StudioRoute };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070B14]/92 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand */}
        <button
          type="button"
          onClick={() => onNavigate('templates')}
          className="flex items-center gap-2.5 shrink-0 cursor-pointer text-right group"
        >
          <img
            src="/images/studio_launcher_icon.jpg"
            alt="استوديو التسويق"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-9 h-9 rounded-xl object-cover border border-amber-500/30 shrink-0"
          />
          <div className="whitespace-nowrap">
            <div className="text-sm sm:text-base font-extrabold text-slate-50 group-hover:text-amber-400 transition-colors leading-tight">
              استوديو التسويق
            </div>
            {selectedTemplateTitle && (
              <div className="hidden xl:block text-[11px] text-slate-400 truncate max-w-[190px]">
                {selectedTemplateTitle}
              </div>
            )}
          </div>
        </button>

        {/* Zone 2: Primary Navigation (single-line) */}
        <nav
          aria-label="التنقل الرئيسي"
          className="flex items-center gap-1 sm:gap-6 overflow-x-auto no-scrollbar"
        >
          {navItems.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative h-16 px-2.5 sm:px-1 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-amber-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-400 rounded-t-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Contextual Action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(primaryCta.target)}
            className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {primaryCta.label}
          </button>
        </div>
      </div>
    </header>
  );
};
