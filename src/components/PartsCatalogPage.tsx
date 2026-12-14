import React, { useMemo } from 'react';
import { Box, Search, Wrench } from 'lucide-react';
import type {
  ComponentNode,
  VehicleConfig,
  VehicleSystemId,
} from '../types/automotive';
import { VEHICLE_SYSTEMS } from '../data/index';
import { filterComponentsBySystem } from '../utils/searchAndFilter';

interface PartsCatalogPageProps {
  vehicle: VehicleConfig;
  components: ComponentNode[];
  activeSystem: VehicleSystemId | 'all';
  onChangeSystem: (sys: VehicleSystemId | 'all') => void;
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  onInspectIn3D: (componentId: string) => void;
  onOpenRepairGuide: (componentId: string) => void;
}

export const PartsCatalogPage: React.FC<PartsCatalogPageProps> = ({
  vehicle,
  components,
  activeSystem,
  onChangeSystem,
  searchQuery,
  onChangeSearchQuery,
  onInspectIn3D,
  onOpenRepairGuide,
}) => {
  const filtered = useMemo(
    () => filterComponentsBySystem(components, vehicle.id, activeSystem, searchQuery),
    [components, vehicle.id, activeSystem, searchQuery],
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[#38bdf8]">
            {vehicle.year} {vehicle.make} {vehicle.model} · {vehicle.engineCode}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#eef1f6]">
            Interactive Automotive Parts Catalog
          </h1>
          <p className="text-sm text-[#a4acb9]">
            Browse OEM and aftermarket replacement parts, DTC mappings, and jump directly to 3D assemblies or replacement guides.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#6e7787] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            aria-label="Filter parts catalog"
            placeholder="Filter by part name, symptom, or DTC..."
            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#12151c] border border-white/15 text-sm text-[#eef1f6] placeholder:text-[#6e7787] min-h-[44px]"
          />
        </div>
      </div>

      {/* System Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onChangeSystem('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] ${
            activeSystem === 'all'
              ? 'bg-[#2f80ed] text-white'
              : 'bg-[#12151c] border border-white/10 text-[#a4acb9] hover:text-white'
          }`}
        >
          All Systems
        </button>
        {VEHICLE_SYSTEMS.map((sys) => (
          <button
            key={sys.id}
            type="button"
            onClick={() => onChangeSystem(sys.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] ${
              activeSystem === sys.id
                ? 'bg-[#2f80ed] text-white'
                : 'bg-[#12151c] border border-white/10 text-[#a4acb9] hover:text-white'
            }`}
          >
            {sys.shortName}
          </button>
        ))}
      </div>

      {/* Results Count */}
      <div className="text-xs text-[#a4acb9] font-mono-tabular">
        Showing {filtered.length} component assemblies for {vehicle.year} {vehicle.make} {vehicle.model}
      </div>

      {/* Parts Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#12151c] p-8 text-center space-y-2">
          <p className="text-sm font-medium text-[#eef1f6]">No matching parts found</p>
          <p className="text-xs text-[#a4acb9]">
            Clear your search filter or switch to All Systems to inspect every mapped assembly.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((comp) => (
            <article
              key={comp.id}
              className="rounded-xl border border-white/10 bg-[#12151c] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-[#38bdf8]">
                    {comp.partCategory} · {comp.difficulty} · {comp.estimatedTime}
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#eef1f6]">
                    {comp.name}
                  </h2>
                  <p className="text-xs text-[#a4acb9]">{comp.location}</p>
                </div>

                <p className="text-sm text-[#d4d8e0] leading-relaxed line-clamp-2">
                  {comp.description}
                </p>

                {/* Replacement Part Numbers Preview */}
                <div className="rounded-lg bg-[#181c25] border border-white/10 p-3 space-y-2">
                  <div className="text-[11px] font-semibold text-[#a4acb9]">
                    Verified Replacement Fitment Options
                  </div>
                  {comp.replacementParts.slice(0, 2).map((part) => (
                    <div
                      key={`${part.brand}-${part.partNumber}`}
                      className="flex items-baseline justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 truncate text-[#eef1f6]">
                        <span className="font-semibold">{part.brand}</span>{' '}
                        <span className="font-mono-tabular text-[#38bdf8]">{part.partNumber}</span>
                        <span className="text-[#a4acb9]"> · {part.category}</span>
                      </div>
                      <span className="font-mono-tabular text-[#d4d8e0] shrink-0">
                        {part.estimatedPriceUsd}
                      </span>
                    </div>
                  ))}
                </div>

                {comp.relatedDtcs.length > 0 && (
                  <div className="text-xs text-[#a4acb9] font-mono-tabular">
                    Related Codes: <span className="text-[#38bdf8]">{comp.relatedDtcs.join(', ')}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => onInspectIn3D(comp.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-white text-xs font-semibold min-h-[40px] whitespace-nowrap"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Inspect in 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRepairGuide(comp.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#181c25] border border-white/15 hover:border-[#38bdf8]/50 text-[#eef1f6] text-xs font-medium min-h-[40px] whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>How to Replace</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
