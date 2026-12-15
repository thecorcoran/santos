import { useState } from 'react';
import { Users, ChevronDown, ChevronUp } from 'lucide-react';

const COLLAPSED_LIMIT = 10;

/**
 * SaintDirectoryStrip
 * Compact, collapsible quick-select directory of saints so the artwork gallery
 * remains immediately visible above the fold even with 45+ saints.
 */
export default function SaintDirectoryStrip({
  saints,
  selectedSaintId,
  onSelectSaint,
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  const visibleSaints = (() => {
    if (isExpanded || saints.length <= COLLAPSED_LIMIT) return saints;
    const top = saints.slice(0, COLLAPSED_LIMIT);
    if (selectedSaintId && !top.some((s) => s.id === selectedSaintId)) {
      const selected = saints.find((s) => s.id === selectedSaintId);
      if (selected) return [selected, ...top.slice(0, COLLAPSED_LIMIT - 1)];
    }
    return top;
  })();

  const hiddenCount = Math.max(0, saints.length - COLLAPSED_LIMIT);

  return (
    <section aria-label="Quick-select saint directory" className="mb-5">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-[#7A6E62] flex items-center gap-1.5 font-sans">
          <Users className="w-3.5 h-3.5 text-[#A34828]" />
          Browse by Saint ({saints.length})
        </h2>
        <div className="flex items-center gap-3">
          {selectedSaintId && (
            <button
              type="button"
              onClick={() => {
                onSelectSaint(null);
                setIsExpanded(false);
              }}
              className="text-xs font-medium text-[#A34828] hover:text-[#7F351C] underline underline-offset-2 transition cursor-pointer"
            >
              View all saints
            </button>
          )}
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5C534A] hover:text-[#231F1D] transition cursor-pointer"
            >
              {isExpanded ? (
                <>
                  <span>Show fewer</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>Show all {saints.length} saints</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            onSelectSaint(null);
            setIsExpanded(false);
          }}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
            !selectedSaintId
              ? 'bg-[#231F1D] text-[#FAF7F2] border-[#231F1D] shadow-xs'
              : 'bg-white text-[#5C534A] border-[#DFD5C6] hover:border-[#B6A794] hover:bg-[#FAF7F2]'
          }`}
        >
          <span>All Saints</span>
        </button>

        {visibleSaints.map((saint) => {
          const isSelected = saint.id === selectedSaintId;
          return (
            <button
              key={saint.id}
              type="button"
              onClick={() => {
                onSelectSaint(isSelected ? null : saint.id);
                setIsExpanded(false);
              }}
              title={
                saint.alternateNames?.length
                  ? `Also known as: ${saint.alternateNames.join(', ')}`
                  : saint.primaryName
              }
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                isSelected
                  ? 'bg-[#A34828] text-white border-[#A34828] shadow-xs'
                  : 'bg-white text-[#3B342F] border-[#DFD5C6] hover:border-[#A34828]/50 hover:bg-[#FAF3EB]'
              }`}
            >
              <span>{saint.primaryName}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] font-semibold ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F0E8DC] text-[#6B5F53]'
                }`}
              >
                {saint.artworkCount}
              </span>
            </button>
          );
        })}

        {!isExpanded && hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-dashed border-[#CBBBA3] bg-[#FAF7F2] text-[#7F351C] hover:bg-[#FAF3EB] hover:border-[#A34828] transition cursor-pointer"
          >
            <span>+{hiddenCount} more saints</span>
          </button>
        )}
      </div>
    </section>
  );
}
