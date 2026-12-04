import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, Search, X } from 'lucide-react';
import { SECTORS } from '../data/presetsCatalog';

interface StudioSelectorRowProps {
  label: string;
  selectedText: string;
  onClick: () => void;
}

export const StudioSelectorRow: React.FC<StudioSelectorRowProps> = ({
  label,
  selectedText,
  onClick,
}) => {
  return (
    <div className="w-full">
      <label className="block text-[13px] text-[#CBD5E1] mb-1.5">{label}</label>
      <button
        type="button"
        onClick={onClick}
        className="w-full min-h-[48px] rounded-[14px] bg-[#0F172A] border border-[rgba(148,163,184,0.18)] hover:border-[#F59E0B]/60 px-3.5 py-3 flex items-center justify-between gap-2 text-right transition-colors cursor-pointer"
      >
        <span className="text-[15px] text-[#F8FAFC] line-clamp-2 flex-1">{selectedText}</span>
        <ChevronDown className="w-5 h-5 text-[#F59E0B] shrink-0" />
      </button>
    </div>
  );
};

function useModalBehavior(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);
}

interface OptionListModalProps<T> {
  isOpen: boolean;
  title: string;
  items: T[];
  itemLabel: (item: T) => string;
  isSelected: (item: T) => boolean;
  onSelect: (item: T) => void;
  onClose: () => void;
}

export function OptionListModal<T>({
  isOpen,
  title,
  items,
  itemLabel,
  isSelected,
  onSelect,
  onClose,
}: OptionListModalProps<T>) {
  useModalBehavior(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#0F172A] border border-[rgba(148,163,184,0.22)] p-5 shadow-2xl max-h-[82vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h3 className="text-base font-extrabold text-[#F59E0B]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-[#1E293B] text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-2 pr-0.5">
          {items.map((item, idx) => {
            const selected = isSelected(item);
            const label = itemLabel(item);
            return (
              <button
                key={`${idx}-${label}`}
                type="button"
                onClick={() => {
                  onSelect(item);
                  onClose();
                }}
                className={`w-full min-h-[46px] rounded-[14px] px-3.5 py-3 flex items-center justify-between gap-3 text-right border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#FBBF24] font-bold'
                    : 'bg-[#1E293B] border-[rgba(148,163,184,0.18)] text-[#F8FAFC] hover:border-[#F59E0B]/45'
                }`}
              >
                <span className="text-[13px] leading-5 flex-1">{label}</span>
                {selected && <CheckCircle2 className="w-5 h-5 text-[#F59E0B] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface VideoStylePickerModalProps {
  isOpen: boolean;
  allStyles: string[];
  selectedStyle: string;
  onSelectStyle: (style: string) => void;
  onClose: () => void;
}

export const VideoStylePickerModal: React.FC<VideoStylePickerModalProps> = ({
  isOpen,
  allStyles,
  selectedStyle,
  onSelectStyle,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState<string | null>(null);

  useModalBehavior(isOpen, onClose);

  const filteredStyles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allStyles.filter((style) => {
      const matchesSector = selectedSector === null || style.startsWith(selectedSector);
      const matchesQuery = !q || style.toLowerCase().includes(q);
      return matchesSector && matchesQuery;
    });
  }, [allStyles, searchQuery, selectedSector]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="اختيار نمط الفيديو"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl bg-[#0F172A] border border-[rgba(148,163,184,0.22)] p-5 shadow-2xl max-h-[86vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="text-base font-extrabold text-[#38BDF8]">
            اختر شكل ونمط الفيديو ({allStyles.length} خيار متنوع)
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-[#1E293B] text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="w-4 h-4 text-[#94A3B8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالقطاع أو الأسلوب..."
            className="w-full rounded-[14px] bg-[#070B14] border border-[rgba(148,163,184,0.2)] focus:border-[#F59E0B] focus:outline-none pr-10 pl-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-2 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedSector(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              selectedSector === null
                ? 'bg-[#F59E0B] text-[#070B14] border-[#F59E0B]'
                : 'bg-[#1E293B] text-[#CBD5E1] border-[rgba(148,163,184,0.18)] hover:border-[#F59E0B]/40'
            }`}
          >
            الكل ({allStyles.length})
          </button>
          {SECTORS.map((sector) => {
            const active = selectedSector === sector;
            return (
              <button
                key={sector}
                type="button"
                onClick={() => setSelectedSector(active ? null : sector)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F59E0B] text-[#070B14] border-[#F59E0B]'
                    : 'bg-[#1E293B] text-[#CBD5E1] border-[rgba(148,163,184,0.18)] hover:border-[#F59E0B]/40'
                }`}
              >
                {sector}
              </button>
            );
          })}
        </div>

        <div className="overflow-y-auto space-y-2 flex-1 pr-0.5">
          {filteredStyles.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#94A3B8]">
              لا توجد نتائج مطابقة للبحث الحالي.
            </div>
          ) : (
            filteredStyles.map((style) => {
              const isSelected = style === selectedStyle;
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => {
                    onSelectStyle(style);
                    onClose();
                  }}
                  className={`w-full min-h-[46px] rounded-[14px] px-3.5 py-3 flex items-center justify-between gap-3 text-right border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#FBBF24] font-bold'
                      : 'bg-[#1E293B] border-[rgba(148,163,184,0.18)] text-[#F8FAFC] hover:border-[#F59E0B]/45'
                  }`}
                >
                  <span className="text-[13px] leading-5 flex-1">{style}</span>
                  {isSelected && <CheckCircle2 className="w-5 h-5 text-[#F59E0B] shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

interface SceneTypesPickerModalProps {
  isOpen: boolean;
  options: Array<{ id: string; label: string; description: string; accentHex: string }>;
  selectedIds: string[];
  onChangeSelected: (ids: string[]) => void;
  onClose: () => void;
}

export const SceneTypesPickerModal: React.FC<SceneTypesPickerModalProps> = ({
  isOpen,
  options,
  selectedIds,
  onChangeSelected,
  onClose,
}) => {
  useModalBehavior(isOpen, onClose);
  if (!isOpen) return null;

  const isAutoMode = selectedIds.length === 0;

  const toggleOption = (id: string) => {
    if (selectedIds.includes(id)) {
      onChangeSelected(selectedIds.filter((x) => x !== id));
    } else {
      onChangeSelected([...selectedIds, id]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="اختيار أنواع المشاهدة والمشاهد"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-[#0F172A] border border-[rgba(148,163,184,0.22)] p-5 shadow-2xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-2">
          <h3 className="text-base font-extrabold text-[#F59E0B]">
            أنواع المشاهد والمشاهدة المطلوبة
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-[#1E293B] text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#94A3B8] mb-3 leading-5">
          اختر مشهداً واحداً أو عدة مشاهد ليتم وضع صورة المنتج المقصوصة داخلها بالتناغم مع التعليق
          الصوتي، أو اتركه تلقائياً لتنويع المشاهد ذكياً.
        </p>

        <div className="overflow-y-auto space-y-2 flex-1 pr-0.5">
          <button
            type="button"
            onClick={() => onChangeSelected([])}
            className={`w-full rounded-[14px] px-3.5 py-3 flex items-center justify-between gap-3 text-right border transition-colors cursor-pointer ${
              isAutoMode
                ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#FBBF24]'
                : 'bg-[#1E293B] border-[rgba(148,163,184,0.18)] text-[#F8FAFC] hover:border-[#F59E0B]/45'
            }`}
          >
            <div className="flex-1">
              <div className="text-[13px] font-bold">
                تلقائي متنوع متناسق مع التعليق الصوتي (موصى به)
              </div>
              <div className="text-[11px] text-[#94A3B8] mt-0.5">
                يختار محرك الذكاء الاصطناعي أفضل مزيج من المشاهد الواقعية لكل جملة في الإعلان.
              </div>
            </div>
            {isAutoMode && <CheckCircle2 className="w-5 h-5 text-[#F59E0B] shrink-0" />}
          </button>

          {options.map((opt) => {
            const selected = selectedIds.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleOption(opt.id)}
                style={{
                  borderColor: selected ? opt.accentHex : 'rgba(148, 163, 184, 0.18)',
                  backgroundColor: selected ? `${opt.accentHex}1F` : '#1E293B',
                }}
                className="w-full rounded-[14px] px-3.5 py-3 flex items-center justify-between gap-3 text-right border transition-colors cursor-pointer"
              >
                <div className="flex-1">
                  <div className="text-[13px] font-bold text-[#F8FAFC]">{opt.label}</div>
                  <div className="text-[11px] text-[#94A3B8] mt-0.5">{opt.description}</div>
                </div>
                {selected && (
                  <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: opt.accentHex }} />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3.5 w-full h-11 rounded-[14px] bg-[#F59E0B] hover:bg-[#D97706] text-[#070B14] font-bold text-sm transition-colors cursor-pointer"
        >
          تأكيد الاختيار ({isAutoMode ? 'تلقائي متنوع' : `${selectedIds.length} مشاهد مختارة`})
        </button>
      </div>
    </div>
  );
};

