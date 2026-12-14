import ArtworkImage from './ArtworkImage';

/**
 * ArtworkCard
 * Gallery card displaying a devotional artwork plate with type & region badges,
 * saint title, medium, era, and artist. Clicking opens the full detail modal.
 */
export default function ArtworkCard({ artwork, onSelect }) {
  const saintName = artwork.saint?.primaryName || artwork.saintId;
  const isSanto = artwork.type === 'santo';
  const isPeruvian = artwork.type === 'peruvian-retablo';
  const typeLabel = isSanto
    ? 'Bulto'
    : isPeruvian
    ? 'Peruvian Retablo'
    : 'Retablo';
  const badgeColor = isSanto
    ? 'bg-[#2F455C]/90 text-white'
    : isPeruvian
    ? 'bg-[#6B3A5E]/90 text-white'
    : 'bg-[#A34828]/90 text-white';

  return (
    <article
      onClick={() => onSelect(artwork)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(artwork);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${saintName}, ${typeLabel} from ${artwork.region}`}
      className="group bg-white border border-[#E4DACB] rounded-xl overflow-hidden shadow-xs hover:shadow-md hover:border-[#CBBBA3] transition-all duration-200 flex flex-col cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#A34828]"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFE8DC]">
        <ArtworkImage
          src={artwork.thumbnailUrl}
          alt={`${saintName} — ${typeLabel} (${artwork.region})`}
          title={saintName}
          subtitle={`${typeLabel} · ${artwork.region}`}
          className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
        />

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide shadow-xs backdrop-blur-xs ${badgeColor}`}
          >
            {typeLabel}
          </span>
          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#FAF7F2]/92 text-[#3B342F] border border-[#E2D8C8] shadow-xs">
            {artwork.region}
          </span>
        </div>
      </div>

      <div className="p-3.5 flex flex-col flex-1 justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#231F1D] group-hover:text-[#A34828] transition-colors leading-snug">
            {saintName}
          </h3>
          <p className="text-xs text-[#6B5F53] line-clamp-1 mt-0.5">
            {artwork.title || artwork.medium}
          </p>
        </div>

        <div className="pt-2 border-t border-[#F2ECE1] space-y-1 text-[11px] text-[#7A6E62]">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium text-[#5C534A]">
              {artwork.sourceName}
            </span>
            {artwork.license && (
              <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#F3ECE1] text-[#6B5F53] text-[10px] font-medium">
                {artwork.license}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate">{artwork.artist || 'Unknown'}</span>
            <span className="shrink-0">{artwork.era}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
