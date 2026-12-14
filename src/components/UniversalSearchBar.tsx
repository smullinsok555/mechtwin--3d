import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { ComponentNode, DtcRecord, VehicleConfig } from '../types/automotive';
import { searchAutomotiveKnowledge, type SearchHit } from '../utils/searchAndFilter';

interface UniversalSearchBarProps {
  vehicle: VehicleConfig;
  components: ComponentNode[];
  dtcs: DtcRecord[];
  onSelectHit: (hit: SearchHit) => void;
  placeholder?: string;
}

export const UniversalSearchBar: React.FC<UniversalSearchBarProps> = ({
  vehicle,
  components,
  dtcs,
  onSelectHit,
  placeholder,
}) => {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const hits = useMemo(
    () => searchAutomotiveKnowledge(query, components, dtcs, vehicle.id),
    [query, components, dtcs, vehicle.id],
  );

  const showDropdown = focused && query.trim().length > 0;

  return (
    <div className="relative w-full">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-[#6e7787] absolute left-3.5 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 180)}
          aria-label={`Search parts, DTC codes, symptoms, or part numbers for ${vehicle.year} ${vehicle.make} ${vehicle.model}`}
          placeholder={
            placeholder ||
            `Search ${vehicle.year} ${vehicle.model} parts, DTCs (${
              vehicle.aspiration === 'Turbocharged' ? 'P0299, P0171' : 'P0300, P0741'
            }), symptoms, or OEM numbers...`
          }
          className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#12151c] border border-white/15 text-sm text-[#eef1f6] placeholder:text-[#6e7787] focus:outline-none focus:border-[#38bdf8] min-h-[44px]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-2 p-1.5 rounded-md text-[#a4acb9] hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 top-full mt-1.5 z-40 max-h-80 overflow-y-auto rounded-xl bg-[#12151c] border border-white/15 shadow-2xl divide-y divide-white/10"
        >
          {hits.length === 0 ? (
            <div className="p-4 text-xs text-[#a4acb9]">
              No matching components, DTCs, or part numbers found for {vehicle.year} {vehicle.make} {vehicle.model}.
            </div>
          ) : (
            hits.map((hit) => (
              <button
                key={`${hit.type}-${hit.id}`}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelectHit(hit);
                  setFocused(false);
                }}
                className="w-full text-left px-4 py-3 hover:bg-[#181c25] transition-colors flex flex-col gap-0.5 min-h-[44px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#eef1f6] truncate">
                    {hit.title}
                  </span>
                  <span className="text-[11px] font-medium text-[#38bdf8] shrink-0 uppercase">
                    {hit.type}
                  </span>
                </div>
                <span className="text-xs text-[#a4acb9] truncate">{hit.subtitle}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
