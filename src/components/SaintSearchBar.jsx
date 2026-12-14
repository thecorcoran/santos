import { useState, useEffect, useRef } from 'react';
import { Search, X, Sparkles } from 'lucide-react';
import { getSaints } from '../services/dataService';

/**
 * SaintSearchBar
 * Real-time accent- & case-insensitive saint search with an interactive autocomplete list
 * showing primaryName, alternateNames, and linked artwork counts.
 */
export default function SaintSearchBar({
  query,
  onQueryChange,
  selectedSaintId,
  onSelectSaint,
}) {
  const [matches, setMatches] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    getSaints({ query }).then((results) => {
      if (!cancelled) {
        setMatches(results);
        setActiveIndex(-1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleSelect(saint) {
    onSelectSaint(saint.id);
    onQueryChange('');
    setIsOpen(false);
  }

  function handleKeyDown(e) {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < matches.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : matches.length - 1));
    } else if (e.key === 'Enter' && isOpen && activeIndex >= 0 && matches[activeIndex]) {
      e.preventDefault();
      handleSelect(matches[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-[#7D7064] absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder='Search saints (e.g., "San Jose", "Santa Rita")...'
          aria-label="Search saints by English or Spanish name"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          className="w-full pl-10 pr-9 py-2 text-sm bg-white border border-[#DCD2C3] rounded-lg text-[#231F1D] placeholder:text-[#8E8174] focus:outline-none focus:ring-2 focus:ring-[#A34828]/25 focus:border-[#A34828] transition"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 p-1 rounded-full text-[#7D7064] hover:text-[#231F1D] hover:bg-[#F2ECE1] transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          role="listbox"
          className="absolute z-40 mt-1.5 w-full bg-white border border-[#DFD5C6] rounded-xl shadow-lg overflow-hidden"
        >
          <div className="px-3.5 py-2 bg-[#FAF7F2] border-b border-[#ECE4D8] flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[#7A6E62]">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#B68D40]" />
              {query.trim() ? `Matching Saints (${matches.length})` : `Saint Directory (${matches.length})`}
            </span>
            <span>Examples</span>
          </div>

          {matches.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-[#7A6E62]">
              No saints matched &ldquo;{query}&rdquo;. Try another spelling or alternate name.
            </div>
          ) : (
            <ul className="max-h-72 overflow-y-auto divide-y divide-[#F2ECE1]">
              {matches.map((saint, index) => {
                const isSelected = saint.id === selectedSaintId;
                const isActive = index === activeIndex;
                return (
                  <li key={saint.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => handleSelect(saint)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition ${
                        isActive
                          ? 'bg-[#FAF3EB]'
                          : isSelected
                          ? 'bg-[#F5EDE2]'
                          : 'hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#231F1D] truncate">
                          {saint.primaryName}
                        </p>
                        {saint.alternateNames?.length > 0 && (
                          <p className="text-xs text-[#7A6E62] truncate">
                            {saint.alternateNames.join(' · ')}
                          </p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center justify-center px-2 py-0.5 text-xs font-semibold rounded-full ${
                          isSelected
                            ? 'bg-[#A34828] text-white'
                            : 'bg-[#F0E8DC] text-[#5C534A]'
                        }`}
                      >
                        {saint.artworkCount}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
