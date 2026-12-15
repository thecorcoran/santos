import { useState, useEffect, useCallback, useRef } from 'react';
import { Loader2, BookMarked, ChevronDown, Sparkles, X } from 'lucide-react';
import {
  getSaints,
  getSaintById,
  getSaintsByAttribute,
  getArtworks,
  getFilterFacets,
  getCollectionStats,
} from './services/dataService';
import SaintSearchBar from './components/SaintSearchBar';
import SaintDirectoryStrip from './components/SaintDirectoryStrip';
import SaintCollectionHeader from './components/SaintCollectionHeader';
import FilterBar from './components/FilterBar';
import ArtworkCard from './components/ArtworkCard';
import ArtworkDetailModal from './components/ArtworkDetailModal';

const TOP_TABS = [
  { id: 'all', label: 'All' },
  { id: 'retablo', label: 'Retablos' },
  { id: 'santo', label: 'Bultos' },
  { id: 'peruvian-retablo', label: 'Peruvian Retablos' },
];

export default function App() {
  // Navigation & filter state
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'retablo' | 'santo'
  const [activeRegion, setActiveRegion] = useState('all'); // 'all' | 'New Mexico' | 'Mexico' | 'Other Latino'
  const [selectedSaintId, setSelectedSaintId] = useState(null);
  const [activeAttribute, setActiveAttribute] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination state (default 24 per page; configurable for testing)
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);

  // Data state (exclusively populated via dataService)
  const [saints, setSaints] = useState([]);
  const [selectedSaint, setSelectedSaint] = useState(null);
  const [attributeSaints, setAttributeSaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [artworks, setArtworks] = useState([]);
  const [facets, setFacets] = useState({ typeCounts: null, regionCounts: null });
  const [totalArtworks, setTotalArtworks] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Modal state
  const [activeArtwork, setActiveArtwork] = useState(null);
  const resultsRef = useRef(null);

  // Initial directory metadata load
  useEffect(() => {
    let cancelled = false;
    Promise.all([getSaints(), getCollectionStats()]).then(([saintsList, collectionStats]) => {
      if (!cancelled) {
        setSaints(saintsList);
        setStats(collectionStats);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load selected saint details when entering Saint Collection View
  useEffect(() => {
    let cancelled = false;
    if (!selectedSaintId) {
      setSelectedSaint(null);
      return;
    }
    getSaintById(selectedSaintId).then((saint) => {
      if (!cancelled) setSelectedSaint(saint);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedSaintId]);

  // Load matching saints when filtering by an iconographic attribute tag
  useEffect(() => {
    let cancelled = false;
    if (!activeAttribute) {
      setAttributeSaints([]);
      return;
    }
    getSaintsByAttribute(activeAttribute).then((matching) => {
      if (!cancelled) setAttributeSaints(matching);
    });
    return () => {
      cancelled = true;
    };
  }, [activeAttribute]);

  // Fetch page 1 whenever filters, search, attribute, or pageSize change
  useEffect(() => {
    let cancelled = false;
    setPage(1);

    Promise.all([
      getArtworks({
        saintId: selectedSaintId,
        type: activeTab,
        region: activeRegion,
        searchQuery: selectedSaintId ? '' : searchQuery,
        attribute: activeAttribute,
        page: 1,
        pageSize,
      }),
      getFilterFacets({
        saintId: selectedSaintId,
        type: activeTab,
        region: activeRegion,
        searchQuery: selectedSaintId ? '' : searchQuery,
        attribute: activeAttribute,
      }),
    ]).then(([result, facetCounts]) => {
      if (!cancelled) {
        setArtworks(result.items);
        setTotalArtworks(result.total);
        setHasMore(result.hasMore);
        setFacets(facetCounts);
        setIsLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedSaintId, activeTab, activeRegion, searchQuery, activeAttribute, pageSize]);

  // Incremental "Load More" pagination handler
  const handleLoadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore) return;
    const nextPage = page + 1;
    setIsLoadingMore(true);

    const result = await getArtworks({
      saintId: selectedSaintId,
      type: activeTab,
      region: activeRegion,
      searchQuery: selectedSaintId ? '' : searchQuery,
      attribute: activeAttribute,
      page: nextPage,
      pageSize,
    });

    setArtworks((prev) => [...prev, ...result.items]);
    setTotalArtworks(result.total);
    setHasMore(result.hasMore);
    setPage(nextPage);
    setIsLoadingMore(false);
  }, [hasMore, isLoadingMore, page, selectedSaintId, activeTab, activeRegion, searchQuery, activeAttribute, pageSize]);

  function handleSelectSaint(saintId) {
    setSelectedSaintId(saintId);
    setActiveTab('all');
    setActiveRegion('all');
    setSearchQuery('');
    setActiveAttribute(null);
    if (saintId) {
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  function handleSelectAttribute(attribute) {
    setActiveAttribute(attribute);
    setSelectedSaintId(null);
    setActiveTab('all');
    setActiveRegion('all');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleResetFilters() {
    setActiveTab('all');
    setActiveRegion('all');
    setSelectedSaintId(null);
    setActiveAttribute(null);
    setSearchQuery('');
  }

  const hasActiveFilters =
    activeTab !== 'all' ||
    activeRegion !== 'all' ||
    Boolean(selectedSaintId) ||
    Boolean(activeAttribute) ||
    Boolean(searchQuery.trim());

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#231F1D]">
      {/* Sticky Archival Header */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E4DACB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3.5">
            {/* Brand */}
            <button
              type="button"
              onClick={handleResetFilters}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#A34828] text-[#FAF7F2] flex items-center justify-center shadow-xs group-hover:bg-[#8B3B1F] transition">
                <BookMarked className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#231F1D] leading-none">
                  Santos &amp; Retablos
                </h1>
                <p className="text-xs text-[#7A6E62] mt-0.5">
                  Pictorial Directory of Devotional Folk Art
                </p>
              </div>
            </button>

            {/* Real-time Accent- & Case-Insensitive Saint Search */}
            <SaintSearchBar
              query={searchQuery}
              onQueryChange={(val) => {
                setSearchQuery(val);
                if (val && selectedSaintId) setSelectedSaintId(null);
              }}
              selectedSaintId={selectedSaintId}
              onSelectSaint={handleSelectSaint}
            />
          </div>

          {/* Top-Level Navigation Tabs */}
          <nav
            aria-label="Primary artwork categories"
            className="mt-3.5 flex items-center gap-1 border-t border-[#EDE5D9] pt-2.5 overflow-x-auto"
          >
            {TOP_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const count =
                tab.id === 'all'
                  ? stats?.totalArtworks
                  : tab.id === 'retablo'
                  ? stats?.retabloCount
                  : tab.id === 'santo'
                  ? stats?.santoCount
                  : stats?.peruvianRetabloCount;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-[#231F1D] text-[#FAF7F2] shadow-xs'
                      : 'text-[#5C534A] hover:bg-[#EFE8DC] hover:text-[#231F1D]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof count === 'number' && !selectedSaintId && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[11px] font-semibold ${
                        isActive
                          ? 'bg-white/20 text-[#FAF7F2]'
                          : 'bg-[#E8DFD1] text-[#6B5F53]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Quick-select Saint Directory */}
        <SaintDirectoryStrip
          saints={saints}
          selectedSaintId={selectedSaintId}
          onSelectSaint={handleSelectSaint}
        />

        {/* Results anchor for smooth scroll on saint selection */}
        <div ref={resultsRef} className="scroll-mt-36">
          {/* Saint Collection View Banner */}
          {selectedSaint && (
            <SaintCollectionHeader
              saint={selectedSaint}
              onClear={() => setSelectedSaintId(null)}
              onSelectAttribute={handleSelectAttribute}
            />
          )}
        </div>

        {/* Active Iconography Attribute Banner */}
        {activeAttribute && (
          <section className="mb-6 bg-white border border-[#E2D8C8] rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#FAF3EB] border border-[#EED9C8] flex items-center justify-center text-[#A34828]">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6E62]">
                    Iconography Attribute Filter
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#231F1D] capitalize leading-tight">
                    {activeAttribute}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveAttribute(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFD5C6] bg-[#FAF7F2] hover:bg-[#EFE8DC] text-xs font-medium text-[#3B342F] transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Clear attribute
              </button>
            </div>

            {attributeSaints.length > 0 && (
              <div className="pt-2 border-t border-[#F0E8DC]">
                <p className="text-xs text-[#6B5F53] mb-2">
                  Saints sharing <strong className="text-[#231F1D] capitalize">&ldquo;{activeAttribute}&rdquo;</strong> ({attributeSaints.length}):
                </p>
                <div className="flex flex-wrap gap-2">
                  {attributeSaints.map((saint) => (
                    <button
                      key={saint.id}
                      type="button"
                      onClick={() => handleSelectSaint(saint.id)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-[#FAF3EB] text-[#7F351C] border border-[#EED9C8] hover:bg-[#A34828] hover:text-white hover:border-[#A34828] transition cursor-pointer"
                    >
                      <span>{saint.primaryName}</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-white/80 text-[#5C534A]">
                        {saint.artworkCount}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Sub-Filter Bar (Region + Type in Saint View + Page Size) */}
        <FilterBar
          activeType={activeTab}
          onTypeChange={setActiveTab}
          activeRegion={activeRegion}
          onRegionChange={setActiveRegion}
          showTypeSubfilter={Boolean(selectedSaintId)}
          typeCounts={facets.typeCounts}
          regionCounts={facets.regionCounts}
          totalCount={totalArtworks}
          shownCount={artworks.length}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          onResetFilters={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Gallery Grid */}
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-[#7A6E62] gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#A34828]" />
            <p className="text-sm">Loading devotional catalog…</p>
          </div>
        ) : artworks.length === 0 ? (
          <div className="py-16 px-6 text-center bg-white border border-[#E4DACB] rounded-2xl">
            <p className="font-display text-2xl font-semibold text-[#231F1D]">
              No matching artworks found
            </p>
            <p className="text-sm text-[#7A6E62] mt-1.5 max-w-md mx-auto">
              Try clearing a region or type sub-filter, or search for another saint by their
              English or Spanish name.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 px-4 py-2 rounded-lg bg-[#A34828] text-white text-xs font-medium hover:bg-[#8B3B1F] transition cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {artworks.map((artwork) => (
                <ArtworkCard
                  key={artwork.id}
                  artwork={artwork}
                  onSelect={setActiveArtwork}
                />
              ))}
            </div>

            {/* Load More Pagination */}
            {hasMore && (
              <div className="mt-10 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white border border-[#D4C6B2] text-sm font-medium text-[#231F1D] hover:bg-[#FAF3EB] hover:border-[#A34828] shadow-xs transition disabled:opacity-60 cursor-pointer"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#A34828]" />
                      Loading more…
                    </>
                  ) : (
                    <>
                      <span>
                        Load More ({totalArtworks - artworks.length} remaining)
                      </span>
                      <ChevronDown className="w-4 h-4 text-[#A34828]" />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E4DACB] bg-[#F4EFE6] py-5 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7A6E62]">
          <p>
            Santos &amp; Retablos Pictorial Directory · New Mexico, Mexican &amp; Latino Devotional Art
          </p>
          <p className="font-mono text-[11px] text-[#8E8174]">
            Build {typeof __BUILD_COMMIT__ !== 'undefined' ? __BUILD_COMMIT__ : 'dev'} ·{' '}
            {typeof __BUILD_TIME__ !== 'undefined'
              ? new Date(__BUILD_TIME__).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZoneName: 'short',
                })
              : 'local'}
          </p>
        </div>
      </footer>

      {/* Artwork Detail Modal */}
      <ArtworkDetailModal
        artwork={activeArtwork}
        onClose={() => setActiveArtwork(null)}
        onSelectSaint={handleSelectSaint}
        onSelectAttribute={handleSelectAttribute}
      />
    </div>
  );
}
