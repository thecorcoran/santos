import { useEffect } from 'react';
import {
  X,
  ExternalLink,
  MapPin,
  Palette,
  Calendar,
  User,
  Sparkles,
  BookOpen,
  Layers,
} from 'lucide-react';
import ArtworkImage from './ArtworkImage';

/**
 * ArtworkDetailModal
 * Full-size archival view with complete artwork metadata, linked saint attributes,
 * quick navigation to the saint's collection, and direct external attribution link.
 */
export default function ArtworkDetailModal({
  artwork,
  onClose,
  onSelectSaint,
  onSelectAttribute,
}) {
  useEffect(() => {
    if (!artwork) return;

    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [artwork, onClose]);

  if (!artwork) return null;

  const saint = artwork.saint;
  const saintName = saint?.primaryName || artwork.saintId;
  const isSanto = artwork.type === 'santo';
  const isPeruvian = artwork.type === 'peruvian-retablo';
  const typeLabel = isSanto
    ? 'Bulto'
    : isPeruvian
    ? 'Peruvian Retablo (Retablo Ayacuchano)'
    : 'Retablo';
  const badgeColor = isSanto
    ? 'bg-[#2F455C] text-white'
    : isPeruvian
    ? 'bg-[#6B3A5E] text-white'
    : 'bg-[#A34828] text-white';
  const hasValidSourceUrl = /^https?:\/\//i.test(artwork.sourceUrl || '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1C1816]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artwork-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl max-h-[90vh] bg-[#FAF7F2] border border-[#DFD5C6] rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-3.5 right-3.5 z-10 p-2 rounded-full bg-white/90 text-[#3B342F] hover:text-[#231F1D] hover:bg-white border border-[#E2D8C8] shadow-xs transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: Full-size artwork image */}
        <div className="md:w-1/2 bg-[#EFE8DC] flex items-center justify-center p-4 sm:p-6 border-b md:border-b-0 md:border-r border-[#E4DACB] shrink-0">
          <div className="w-full max-w-sm aspect-[4/5] rounded-xl overflow-hidden shadow-md border border-[#DFD5C6]">
            <ArtworkImage
              src={artwork.fullImageUrl || artwork.thumbnailUrl}
              alt={`${saintName} — ${typeLabel}`}
              title={saintName}
              subtitle={`${typeLabel} · ${artwork.region}`}
              eager
              fit="contain"
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Right: Metadata & Attribution */}
        <div className="md:w-1/2 p-5 sm:p-7 overflow-y-auto flex flex-col justify-between gap-5">
          <div className="space-y-4">
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2 pr-8">
              <span
                className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${badgeColor}`}
              >
                {typeLabel}
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-[#EFE8DC] text-[#4A413A] border border-[#E2D8C8]">
                {artwork.region}
              </span>
              <span className="text-xs text-[#8E8174] font-mono">
                #{artwork.id}
              </span>
            </div>

            {/* Title & alternate names */}
            <div>
              <h2
                id="artwork-modal-title"
                className="font-display text-3xl font-semibold text-[#231F1D] leading-tight"
              >
                {saintName}
              </h2>
              {saint?.alternateNames?.length > 0 && (
                <p className="text-xs text-[#7A6E62] mt-1 italic">
                  {saint.alternateNames.join(' · ')}
                </p>
              )}
            </div>

            {/* Description */}
            <p className="text-sm text-[#3E3631] leading-relaxed">
              {artwork.description}
            </p>

            {/* Structured Artwork Metadata */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E8DFD1] text-xs">
              <div className="flex items-start gap-2">
                <Palette className="w-4 h-4 text-[#A34828] shrink-0 mt-0.5" />
                <div>
                  <dt className="text-[#7A6E62] uppercase tracking-wider text-[10px] font-semibold">
                    Medium
                  </dt>
                  <dd className="text-[#231F1D] font-medium mt-0.5">
                    {artwork.medium}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-[#A34828] shrink-0 mt-0.5" />
                <div>
                  <dt className="text-[#7A6E62] uppercase tracking-wider text-[10px] font-semibold">
                    Era / Period
                  </dt>
                  <dd className="text-[#231F1D] font-medium mt-0.5">
                    {artwork.era}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-[#A34828] shrink-0 mt-0.5" />
                <div>
                  <dt className="text-[#7A6E62] uppercase tracking-wider text-[10px] font-semibold">
                    Artist / Santero
                  </dt>
                  <dd className="text-[#231F1D] font-medium mt-0.5">
                    {artwork.artist || 'Unknown'}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#A34828] shrink-0 mt-0.5" />
                <div>
                  <dt className="text-[#7A6E62] uppercase tracking-wider text-[10px] font-semibold">
                    Regional Tradition
                  </dt>
                  <dd className="text-[#231F1D] font-medium mt-0.5">
                    {artwork.region}
                  </dd>
                </div>
              </div>
            </dl>

            {/* Saint Iconographic Attributes & Patronage */}
            {saint && (
              <div className="bg-white border border-[#E6DDD0] rounded-xl p-3.5 space-y-2.5">
                {saint.patronage && (
                  <p className="text-xs text-[#4A413A] flex items-start gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-[#B68D40] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#231F1D]">Patronage:</strong>{' '}
                      {saint.patronage}
                    </span>
                  </p>
                )}

                {saint.attributes?.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6E62] flex items-center gap-1 mb-1.5">
                      <Sparkles className="w-3 h-3 text-[#B68D40]" />
                      Saint Attributes
                      <span className="font-normal normal-case tracking-normal text-[#9A8B7C]">
                        (click to browse saints)
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {saint.attributes.map((attr) => (
                        <button
                          key={attr}
                          type="button"
                          onClick={() => {
                            if (onSelectAttribute) {
                              onSelectAttribute(attr);
                              onClose();
                            }
                          }}
                          title={`Show all saints & artworks with "${attr}"`}
                          className="px-2.5 py-1 text-xs rounded-md bg-[#FAF3EB] text-[#7F351C] border border-[#EED9C8] hover:bg-[#A34828] hover:text-white hover:border-[#A34828] transition capitalize cursor-pointer"
                        >
                          {attr}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Archival Citation */}
          {artwork.citation && (
            <div className="rounded-xl bg-[#F4EEE4] border border-[#E4DACB] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6E62]">
                  Archival Citation
                </p>
                {artwork.license && (
                  <span className="px-2 py-0.5 rounded-md bg-white border border-[#DFD5C6] text-[10px] font-semibold text-[#5C534A]">
                    {artwork.license}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#3B342F] leading-relaxed">
                {artwork.citation}
              </p>
            </div>
          )}

          {/* Footer actions: Attribution Link + View Saint Collection */}
          <div className="pt-4 border-t border-[#E6DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {hasValidSourceUrl ? (
              <a
                href={artwork.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#231F1D] text-[#FAF7F2] hover:bg-[#3A332F] text-xs font-medium transition"
              >
                <span>View Record: {artwork.sourceName}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <span className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#EFE8DC] text-[#5C534A] border border-[#E2D8C8] text-xs font-medium">
                Source: {artwork.sourceName || 'Archival Record'}
              </span>
            )}

            {saint && (
              <button
                type="button"
                onClick={() => {
                  onSelectSaint(saint.id);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D7C9B6] bg-white hover:bg-[#FAF3EB] text-xs font-medium text-[#A34828] transition cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                All {saint.primaryName} examples
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
