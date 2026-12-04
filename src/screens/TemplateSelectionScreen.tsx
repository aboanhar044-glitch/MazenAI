import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Diamond,
  Handshake,
  Mic,
  PartyPopper,
  Receipt,
  Rocket,
  Sparkles,
  Tag,
  Truck,
  Wallet,
  Wand2,
  Zap,
} from 'lucide-react';
import { StudioHeader, StudioRoute } from '../components/StudioHeader';
import {
  MarketingTemplate,
  TEMPLATE_CATEGORY_LABELS,
  TemplateCategory,
} from '../data/studioModels';

interface TemplateSelectionScreenProps {
  templates: MarketingTemplate[];
  selectedTemplate: MarketingTemplate;
  onSelectTemplate: (template: MarketingTemplate) => void;
  onContinueToStudio: () => void;
  onNavigate: (route: StudioRoute) => void;
}

function renderTemplateIcon(iconKey: string, color: string) {
  const props = { className: 'w-5 h-5', style: { color } };
  switch (iconKey) {
    case 'rocket':
      return <Rocket {...props} />;
    case 'offer':
      return <Tag {...props} />;
    case 'flash':
      return <Zap {...props} />;
    case 'voice':
      return <Mic {...props} />;
    case 'diamond':
      return <Diamond {...props} />;
    case 'shipping':
      return <Truck {...props} />;
    case 'celebration':
      return <PartyPopper {...props} />;
    case 'handshake':
      return <Handshake {...props} />;
    case 'receipt':
      return <Receipt {...props} />;
    case 'wallet':
      return <Wallet {...props} />;
    default:
      return <Wand2 {...props} />;
  }
}

export const TemplateSelectionScreen: React.FC<TemplateSelectionScreenProps> = ({
  templates,
  selectedTemplate,
  onSelectTemplate,
  onContinueToStudio,
  onNavigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory>(TemplateCategory.ALL);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { [TemplateCategory.ALL]: templates.length };
    for (const t of templates) {
      counts[t.category] = (counts[t.category] ?? 0) + 1;
    }
    return counts;
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    if (selectedCategory === TemplateCategory.ALL) return templates;
    return templates.filter((t) => t.category === selectedCategory);
  }, [templates, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col">
      <StudioHeader
        activeRoute="templates"
        onNavigate={onNavigate}
        selectedTemplateTitle={selectedTemplate.title}
      />

      {/* Editorial Intro Band */}
      <section className="relative border-b border-slate-800/75 bg-[#090F1D] overflow-hidden">
        <img
          src="/images/img_studio_hero.jpg"
          alt=""
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-9 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-400">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>تصاميم فيديو عمودية 9:16 للمتاجر — جميع الحقول اختيارية</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-50 leading-snug">
              اختر تصميم الفيديو المناسب لمتجرك
            </h1>
            <p className="text-sm text-slate-300 leading-6">
              تشكيلة متجددة من تصاميم التذكير العام بالسداد لعملاء المتجر وتصاميم التسويق والعروض،
              مع تعليق صوتي نقي واختيار كامل لكل التفاصيل.
            </p>
          </div>

          <button
            type="button"
            onClick={onContinueToStudio}
            className="h-11 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
          >
            <span>بدء التصميم الآن</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24">
        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 border-b border-slate-800/70 mb-5">
          {Object.values(TemplateCategory).map((category) => {
            const isSelected = selectedCategory === category;
            const count = categoryCounts[category] ?? 0;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`h-10 px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer inline-flex items-center gap-2 ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-[#0B1220] text-slate-300 border-slate-800 hover:border-amber-500/45 hover:text-white'
                }`}
              >
                <span>{TEMPLATE_CATEGORY_LABELS[category]}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    isSelected ? 'text-slate-900/80' : 'text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTemplates.map((template) => {
            const isSelected = selectedTemplate.id === template.id;
            const isCollection = template.category === TemplateCategory.COLLECTION;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => onSelectTemplate(template)}
                style={{
                  borderColor: isSelected ? template.accentHex : undefined,
                  backgroundColor: isSelected ? `${template.accentHex}14` : undefined,
                }}
                className={`group w-full text-right rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-all cursor-pointer ${
                  isSelected
                    ? 'ring-1 ring-inset'
                    : 'bg-[#0B1220] border-slate-800/90 hover:border-slate-600/80 hover:bg-[#0F172A]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${template.accentHex}22` }}
                      >
                        {renderTemplateIcon(template.iconKey, template.accentHex)}
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-[15px] font-bold text-slate-50 leading-snug">
                          {template.title}
                        </h2>
                        <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                          <span style={{ color: template.accentHex }} className="font-semibold">
                            {template.badge}
                          </span>
                          <span>·</span>
                          <span className="tabular-nums">{template.recommendedDuration} ثانية</span>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'border-transparent text-slate-950'
                          : 'border-slate-700 text-transparent group-hover:border-slate-500'
                      }`}
                      style={isSelected ? { backgroundColor: template.accentHex } : undefined}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  </div>

                  <p className="text-[13px] text-slate-300 leading-6 line-clamp-2">
                    {template.subtitle}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {isCollection ? 'تذكير عام لعملاء المتجر' : 'تسويق وإعلان'}
                  </span>
                  <span
                    className="font-bold transition-colors"
                    style={{ color: isSelected ? template.accentHex : '#94A3B8' }}
                  >
                    {isSelected ? 'التصميم المختار' : 'اختيار التصميم'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Compact Sticky Bottom Action Bar */}
      <footer className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-800/90 bg-[#070B14]/95 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0 hidden sm:block">
            <div className="text-[11px] text-slate-400">التصميم المختار حالياً</div>
            <div className="text-sm font-bold text-slate-100 truncate">
              {selectedTemplate.title}
            </div>
          </div>
          <button
            type="button"
            onClick={onContinueToStudio}
            className="w-full sm:w-auto sm:min-w-[260px] h-11 rounded-xl bg-gradient-to-l from-[#E11D48] to-[#F59E0B] hover:brightness-110 text-white font-bold text-sm px-5 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
          >
            <span className="truncate">المتابعة: {selectedTemplate.title}</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </footer>
    </div>
  );
};
