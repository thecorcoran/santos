import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import { REGIONS, ARTWORK_TYPES } from '../services/dataService';

const PAGE_SIZE_OPTIONS = [6, 12, 24, 48];

/**
 * FilterBar
 * Provides sub-filters for Type (Retablo vs. Bulto),
 * Region (New Mexico, Mexico, Other Latino), result count summary,
 * and configurable page size (default 24) for testing pagination / Load More.
 */
export default function FilterBar({
  activeType,
  onTypeChange,
  activeRegion,
  onRegionChange,
  showTypeSubfilter,
  typeCounts,
  regionCounts,
  totalCount,
  shownCount,
  pageSize,
  onPageSizeChange,
  onResetFilters,
  hasActiveFilters,
}) {
  return (
    <div className="mb-6 bg-white/80 backdrop-blur-xs border border-[#E4DACB] rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7A6E62]">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#A34828]" />
          Filters
        </span>

        {/* Type sub-filter (prominent in Saint Collection View) */}
        {showTypeSubfilter && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-[#7A6E62] mr-0.5">Type:</span>
            <button
              type="button"
              onClick={() => onTypeChange('all')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                activeType === 'all'
                  ? 'bg-[#231F1D] text-white'
                  : 'bg-[#F5EFE6] text-[#5C534A] hover:bg-[#EAE1D3]'
              }`}
            >
              <span>All Types</span>
              {typeof typeCounts?.all === 'number' && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                    activeType === 'all'
                      ? 'bg-white/20 text-white'
                      : 'bg-[#E8DFD1] text-[#6B5F53]'
                  }`}
                >
                  {typeCounts.all}
                </span>
              )}
            </button>
            {ARTWORK_TYPES.map((t) => {
              const count = typeCounts?.[t.id];
              const isSelected = activeType === t.id;
              const isEmpty = typeof count === 'number' && count === 0 && !isSelected;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={isEmpty}
                  onClick={() => onTypeChange(t.id)}
                  title={isEmpty ? `No ${t.label.toLowerCase()} in current selection` : undefined}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition ${
                    isSelected
                      ? 'bg-[#231F1D] text-white cursor-pointer'
                      : isEmpty
                      ? 'bg-[#F7F3EC] text-[#B0A496] cursor-not-allowed opacity-60'
                      : 'bg-[#F5EFE6] text-[#5C534A] hover:bg-[#EAE1D3] cursor-pointer'
                  }`}
                >
                  <span>{t.label}</span>
                  {typeof count === 'number' && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : isEmpty
                          ? 'bg-[#EFE9DF] text-[#B0A496]'
                          : 'bg-[#E8DFD1] text-[#6B5F53]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Region sub-filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-[#7A6E62] mr-0.5">Region:</span>
          <button
            type="button"
            onClick={() => onRegionChange('all')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              activeRegion === 'all'
                ? 'bg-[#A34828] text-white'
                : 'bg-[#F5EFE6] text-[#5C534A] hover:bg-[#EAE1D3]'
            }`}
          >
            <span>All Regions</span>
            {typeof regionCounts?.all === 'number' && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                  activeRegion === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#E8DFD1] text-[#6B5F53]'
                }`}
              >
                {regionCounts.all}
              </span>
            )}
          </button>
          {REGIONS.map((region) => {
            const count = regionCounts?.[region];
            const isSelected = activeRegion === region;
            const isEmpty = typeof count === 'number' && count === 0 && !isSelected;
            return (
              <button
                key={region}
                type="button"
                disabled={isEmpty}
                onClick={() => onRegionChange(region)}
                title={isEmpty ? `No ${region} works in current selection` : undefined}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  isSelected
                    ? 'bg-[#A34828] text-white cursor-pointer'
                    : isEmpty
                    ? 'bg-[#F7F3EC] text-[#B0A496] cursor-not-allowed opacity-60'
                    : 'bg-[#F5EFE6] text-[#5C534A] hover:bg-[#EAE1D3] cursor-pointer'
                }`}
              >
                <span>{region}</span>
                {typeof count === 'number' && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : isEmpty
                        ? 'bg-[#EFE9DF] text-[#B0A496]'
                        : 'bg-[#E8DFD1] text-[#6B5F53]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#A34828] hover:text-[#7F351C] transition cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>

      {/* Right side: result count + configurable page size */}
      <div className="flex items-center justify-between lg:justify-end gap-4 text-xs text-[#6B5F53] pt-2 lg:pt-0 border-t lg:border-t-0 border-[#EFE8DC]">
        <span>
          Showing <strong className="text-[#231F1D]">{shownCount}</strong> of{' '}
          <strong className="text-[#231F1D]">{totalCount}</strong>{' '}
          {totalCount === 1 ? 'artwork' : 'artworks'}
        </span>

        <label className="inline-flex items-center gap-1.5">
          <span className="text-[#7A6E62]">Per page:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label="Items per page"
            className="bg-[#FAF7F2] border border-[#DCD2C3] rounded-md px-2 py-1 text-xs font-medium text-[#231F1D] focus:outline-none focus:ring-2 focus:ring-[#A34828]/25 focus:border-[#A34828] cursor-pointer"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
