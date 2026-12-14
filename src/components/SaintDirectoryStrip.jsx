import { Users } from 'lucide-react';

/**
 * SaintDirectoryStrip
 * Quick-select directory of saints showing linked artwork counts so users can jump
 * directly into any saint's collection view (e.g., St. Rita).
 */
export default function SaintDirectoryStrip({
  saints,
  selectedSaintId,
  onSelectSaint,
}) {
  return (
    <section aria-label="Quick-select saint directory" className="mb-6">
      <div className="flex items-center justify-between mb-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-[#7A6E62] flex items-center gap-1.5 font-sans">
          <Users className="w-3.5 h-3.5 text-[#A34828]" />
          Browse by Saint
        </h2>
        {selectedSaintId && (
          <button
            type="button"
            onClick={() => onSelectSaint(null)}
            className="text-xs font-medium text-[#A34828] hover:text-[#7F351C] underline underline-offset-2 transition"
          >
            View all saints
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onSelectSaint(null)}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
            !selectedSaintId
              ? 'bg-[#231F1D] text-[#FAF7F2] border-[#231F1D] shadow-xs'
              : 'bg-white text-[#5C534A] border-[#DFD5C6] hover:border-[#B6A794] hover:bg-[#FAF7F2]'
          }`}
        >
          <span>All Saints</span>
        </button>

        {saints.map((saint) => {
          const isSelected = saint.id === selectedSaintId;
          return (
            <button
              key={saint.id}
              type="button"
              onClick={() => onSelectSaint(isSelected ? null : saint.id)}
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
      </div>
    </section>
  );
}
