import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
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
  onOpenVoiceOverStudio: () => void;
}

function renderTemplateIcon(iconKey: string, color: string) {
  const props = { className: 'w-[22px] h-[22px]', style: { color } };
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
  onOpenVoiceOverStudio,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory>(TemplateCategory.ALL);

  const filteredTemplates = useMemo(() => {
    if (selectedCategory === TemplateCategory.ALL) return templates;
    return templates.filter((t) => t.category === selectedCategory);
  }, [templates, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col">
      {/* Hero Header */}
      <header className="relative border-b border-[rgba(148,163,184,0.18)] bg-[#020617]/90 overflow-hidden">
        <img
          src="/images/img_studio_hero.jpg"
          alt=""
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 w-full h-full object-cover opacity-22 pointer-events-none"
        />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-[#F59E0B] shrink-0" />
            <h1 className="text-base sm:text-lg font-extrabold text-[#FBBF24]">
              اختر قالب الحملة التسويقية
            </h1>
          </div>
          <p className="text-[13px] text-[#CBD5E1] leading-5">
            يوجّه القالب المختار محرك Gemini لصياغة السيناريو، نوع الخطاف الافتتاحي، وإيقاع
            المشاهد.
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3 pb-6">
        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3">
          {Object.values(TemplateCategory).map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#F59E0B] text-[#070B14] border-[#F59E0B]'
                    : 'bg-[#0F172A] text-[#CBD5E1] border-[rgba(148,163,184,0.18)] hover:border-[#F59E0B]/50'
                }`}
              >
                {TEMPLATE_CATEGORY_LABELS[category]}
              </button>
            );
          })}
        </div>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredTemplates.map((template) => {
            const isSelected = selectedTemplate.id === template.id;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => onSelectTemplate(template)}
                style={{
                  borderColor: isSelected ? template.accentHex : 'rgba(148, 163, 184, 0.18)',
                  backgroundColor: isSelected
                    ? `${template.accentHex}1F`
                    : 'rgba(15, 23, 42, 0.92)',
                }}
                className={`w-full text-right rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-all cursor-pointer ${
                  isSelected ? 'border-2' : 'border hover:border-[#94A3B8]/40'
                }`}
              >
                <div className="w-full space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className="w-[42px] h-[42px] rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${template.accentHex}2E` }}
                      >
                        {renderTemplateIcon(template.iconKey, template.accentHex)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[#F8FAFC] truncate">
                          {template.title}
                        </div>
                        <span
                          className="inline-block mt-0.5 px-2 py-0.5 rounded-lg text-[11px] font-semibold"
                          style={{
                            backgroundColor: `${template.accentHex}29`,
                            color: template.accentHex,
                          }}
                        >
                          {template.badge}
                        </span>
                      </div>
                    </div>

                    {isSelected && (
                      <CheckCircle2
                        className="w-6 h-6 shrink-0"
                        style={{ color: template.accentHex }}
                      />
                    )}
                  </div>

                  <p className="text-[13px] text-[#CBD5E1] leading-5">{template.subtitle}</p>

                  <div className="rounded-xl bg-[#070B14]/85 border border-[rgba(148,163,184,0.18)] p-2.5">
                    <div
                      className="text-[11px] font-bold mb-0.5"
                      style={{ color: template.accentHex }}
                    >
                      توجيه الذكاء الاصطناعي (Gemini):
                    </div>
                    <p className="text-[11px] text-[#94A3B8] leading-4 line-clamp-3">
                      {template.promptDirective}
                    </p>
                  </div>
                </div>

                <div className="w-full flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1 text-[11px] text-[#94A3B8] tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    <span>المدة المقترحة: {template.recommendedDuration} ثانية</span>
                  </div>
                  <span
                    className="text-[11px] font-bold"
                    style={{ color: isSelected ? template.accentHex : '#94A3B8' }}
                  >
                    {isSelected ? 'مختار حالياً' : 'اضغط للاختيار'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Bottom Sticky Action Bar */}
      <footer className="sticky bottom-0 z-20 border-t border-[rgba(148,163,184,0.18)] bg-[#070B14]/95 backdrop-blur-sm">
        <div className="max-w-xl mx-auto px-4 py-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={onContinueToStudio}
            className="w-full h-[52px] rounded-2xl bg-gradient-to-l from-[#E11D48] to-[#F59E0B] hover:brightness-110 text-white font-bold text-sm px-4 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
          >
            <span className="truncate">
              المتابعة بهذا القالب: {selectedTemplate.title}
            </span>
            <ArrowLeft className="w-5 h-5 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenVoiceOverStudio}
            className="w-full h-[46px] rounded-[14px] border border-[#38BDF8]/70 text-[#38BDF8] hover:bg-[#38BDF8]/10 font-bold text-sm px-4 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Mic className="w-[18px] h-[18px]" />
            <span>استوديو التعليق الصوتي (WAV)</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
