import { ArrowLeft, Sparkles, BookOpen } from 'lucide-react';

/**
 * SaintCollectionHeader
 * Displays archival context when a user enters a single Saint Collection View:
 * primaryName, alternateNames, patronage, iconographic attributes, and counts.
 */
export default function SaintCollectionHeader({
  saint,
  onClear,
  onSelectAttribute,
}) {
  if (!saint) return null;

  return (
    <section className="mb-6 bg-white border border-[#E2D8C8] rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A34828] hover:text-[#7F351C] transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Full Directory
          </button>

          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#231F1D] tracking-tight">
              {saint.primaryName}
            </h2>
            {saint.alternateNames?.length > 0 && (
              <p className="text-sm text-[#6E6358] mt-0.5 italic">
                Also known as: {saint.alternateNames.join(' · ')}
              </p>
            )}
          </div>

          {saint.patronage && (
            <p className="text-sm text-[#4A413A] flex items-start gap-2 pt-1">
              <BookOpen className="w-4 h-4 text-[#B68D40] shrink-0 mt-0.5" />
              <span>
                <span className="font-medium text-[#231F1D]">Patronage:</span>{' '}
                {saint.patronage}
              </span>
            </p>
          )}
        </div>

        <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0 bg-[#FAF7F2] border border-[#EAE1D3] rounded-xl px-4 py-3">
          <div className="text-left sm:text-right">
            <span className="block font-display text-2xl font-bold text-[#A34828] leading-none">
              {saint.artworkCount}
            </span>
            <span className="text-[11px] uppercase tracking-wider text-[#7A6E62]">
              Cataloged {saint.artworkCount === 1 ? 'Example' : 'Examples'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C534A] sm:pt-1 sm:border-t sm:border-[#E6DDD0]">
            <span>{saint.retabloCount} Retablos</span>
            <span aria-hidden="true">·</span>
            <span>{saint.santoCount} Bultos</span>
            {saint.peruvianRetabloCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{saint.peruvianRetabloCount} Peruvian</span>
              </>
            )}
          </div>
        </div>
      </div>

      {saint.attributes?.length > 0 && (
        <div className="mt-4 pt-4 border-t border-[#F0E8DC] flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#7A6E62] flex items-center gap-1 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-[#B68D40]" />
            Iconography:
          </span>
          {saint.attributes.map((attr) => (
            <button
              key={attr}
              type="button"
              onClick={() => onSelectAttribute?.(attr)}
              title={`Show all saints & artworks with "${attr}"`}
              className="px-2.5 py-1 text-xs rounded-md bg-[#FAF3EB] text-[#7F351C] border border-[#EED9C8] hover:bg-[#A34828] hover:text-white hover:border-[#A34828] transition capitalize cursor-pointer"
            >
              {attr}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
