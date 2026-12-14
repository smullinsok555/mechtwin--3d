import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, FolderTree, Search, X } from 'lucide-react';
import type {
  ComponentNode,
  RepairVideoResult,
  SavedLibraryItem,
  UnitSystem,
  VehicleConfig,
  VehicleSystemId,
  ViewModeId,
} from '../types/automotive';
import { VEHICLE_SYSTEMS } from '../data/index';
import { filterComponentsBySystem } from '../utils/searchAndFilter';
import { VehicleViewport3D } from './VehicleViewport3D';
import { ComponentInspectorPanel } from './ComponentInspectorPanel';

interface ExplorerPageProps {
  vehicle: VehicleConfig;
  allVehicles: VehicleConfig[];
  onSwitchVehicle: (vehicleId: string) => void;
  components: ComponentNode[];
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null) => void;
  viewMode: ViewModeId;
  onChangeViewMode: (mode: ViewModeId) => void;
  explodeAmount: number;
  onChangeExplodeAmount: (val: number) => void;
  hoodOpen: boolean;
  onToggleHood: () => void;
  doorsOpen: boolean;
  onToggleDoors: () => void;
  trunkOpen: boolean;
  onToggleTrunk: () => void;
  showBodyPanels: boolean;
  onToggleBodyPanels: () => void;
  hiddenComponentIds: string[];
  onToggleHideComponent: (componentId: string) => void;
  onShowAllHidden: () => void;
  onResetScene: () => void;
  unitSystem: UnitSystem;
  savedItems: SavedLibraryItem[];
  onOpenRepairGuide: (componentId: string) => void;
  onSaveComponent: (component: ComponentNode) => void;
  onSaveVideo: (video: RepairVideoResult, component: ComponentNode) => void;
  onOpenCatalogForComponent: (componentId: string) => void;
}

export const ExplorerPage: React.FC<ExplorerPageProps> = ({
  vehicle,
  allVehicles,
  onSwitchVehicle,
  components,
  selectedComponentId,
  onSelectComponent,
  viewMode,
  onChangeViewMode,
  explodeAmount,
  onChangeExplodeAmount,
  hoodOpen,
  onToggleHood,
  doorsOpen,
  onToggleDoors,
  trunkOpen,
  onToggleTrunk,
  showBodyPanels,
  onToggleBodyPanels,
  hiddenComponentIds,
  onToggleHideComponent,
  onShowAllHidden,
  onResetScene,
  unitSystem,
  savedItems,
  onOpenRepairGuide,
  onSaveComponent,
  onSaveVideo,
  onOpenCatalogForComponent,
}) => {
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [systemFilter, setSystemFilter] = useState<VehicleSystemId | 'all'>('all');
  const [partQuery, setPartQuery] = useState('');

  const vehicleComponents = useMemo(
    () => components.filter((c) => c.vehicleId === vehicle.id),
    [components, vehicle.id],
  );

  const filteredComponents = useMemo(
    () => filterComponentsBySystem(components, vehicle.id, systemFilter, partQuery),
    [components, vehicle.id, systemFilter, partQuery],
  );

  const selectedComponent = useMemo(
    () => vehicleComponents.find((c) => c.id === selectedComponentId) ?? null,
    [vehicleComponents, selectedComponentId],
  );

  const isSelectedSaved = selectedComponent
    ? savedItems.some(
        (s) => s.itemType === 'component' && s.targetId === selectedComponent.id,
      )
    : false;

  return (
    <div className="flex flex-col h-[calc(100vh-57px)] bg-[#0b0d11]">
      {/* Compact Workspace Bar (Vehicle Switcher + Directory Trigger + Hidden Parts Indicator) */}
      <div className="border-b border-white/10 bg-[#12151c] px-3 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setDirectoryOpen((v) => !v)}
            aria-expanded={directoryOpen}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium min-h-[38px] border transition-colors whitespace-nowrap shrink-0 ${
              directoryOpen
                ? 'bg-[#2f80ed] border-[#2f80ed] text-white'
                : 'bg-[#181c25] border-white/10 text-[#eef1f6] hover:border-[#38bdf8]/50'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span className="sm:hidden">Parts ({vehicleComponents.length})</span>
            <span className="hidden sm:inline">Parts Directory ({vehicleComponents.length})</span>
          </button>

          <label className="flex items-center gap-2 text-xs text-[#a4acb9] min-w-0 flex-1 sm:flex-initial">
            <span className="hidden md:inline shrink-0">Active Vehicle:</span>
            <select
              value={vehicle.id}
              onChange={(e) => onSwitchVehicle(e.target.value)}
              aria-label="Switch Active Vehicle in 3D Explorer"
              className="w-full sm:w-auto max-w-[260px] sm:max-w-none truncate rounded-lg bg-[#181c25] border border-white/15 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#eef1f6] focus:outline-none focus:border-[#38bdf8] min-h-[38px]"
            >
              {allVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.year} {v.make} {v.model} ({v.engineSize} {v.engineCode})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#a4acb9]">
          {hiddenComponentIds.length > 0 && (
            <button
              type="button"
              onClick={onShowAllHidden}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181c25] border border-amber-500/30 text-amber-300 hover:text-white text-xs font-medium min-h-[36px] whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Restore {hiddenComponentIds.length} Hidden</span>
            </button>
          )}
          <span className="hidden lg:inline text-xs text-[#6e7787]">
            Drag to orbit · Scroll or pinch to zoom · Click any mechanical component
          </span>
        </div>
      </div>

      {/* Main Split Workspace: Optional Left Directory + Center Unobstructed 3D Canvas + Optional Right Inspector */}
      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        {/* Left Parts Directory Drawer (Overlay on mobile, side column when toggled on desktop) */}
        {directoryOpen && (
          <aside
            aria-label="Vehicle Mechanical Parts Directory"
            className="absolute inset-y-0 left-0 z-30 lg:static w-80 max-w-[90vw] bg-[#12151c] border-r border-white/10 flex flex-col shrink-0"
          >
            <div className="p-3 border-b border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-[#eef1f6]">
                  Mapped 3D Components
                </h2>
                <button
                  type="button"
                  onClick={() => setDirectoryOpen(false)}
                  aria-label="Close parts directory"
                  className="p-1.5 rounded-md text-[#a4acb9] hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6e7787] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={partQuery}
                  onChange={(e) => setPartQuery(e.target.value)}
                  aria-label="Filter parts directory"
                  placeholder="Filter parts or DTC..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#181c25] border border-white/10 text-xs text-[#eef1f6] placeholder:text-[#6e7787] focus:outline-none focus:border-[#38bdf8] min-h-[38px]"
                />
              </div>

              <select
                value={systemFilter}
                onChange={(e) => setSystemFilter(e.target.value as VehicleSystemId | 'all')}
                aria-label="Filter directory by automotive system"
                className="w-full rounded-lg bg-[#181c25] border border-white/10 px-2.5 py-2 text-xs text-[#eef1f6] focus:outline-none focus:border-[#38bdf8] min-h-[38px]"
              >
                <option value="all">All 9 Automotive Systems</option>
                {VEHICLE_SYSTEMS.map((sys) => (
                  <option key={sys.id} value={sys.id}>
                    {sys.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/10">
              {filteredComponents.map((comp) => {
                const isSelected = comp.id === selectedComponentId;
                const isHidden = hiddenComponentIds.includes(comp.id);
                return (
                  <div
                    key={comp.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                      isSelected ? 'bg-[#2f80ed]/15' : 'hover:bg-[#181c25]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectComponent(comp.id)}
                      className="flex-1 text-left min-w-0 py-1"
                    >
                      <div
                        className={`text-xs font-semibold truncate ${
                          isSelected ? 'text-[#38bdf8]' : 'text-[#eef1f6]'
                        }`}
                      >
                        {comp.name}
                      </div>
                      <div className="text-[11px] text-[#a4acb9] truncate">
                        {comp.partCategory} · {comp.difficulty}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHideComponent(comp.id)}
                      aria-label={isHidden ? `Show ${comp.name} in 3D` : `Hide ${comp.name} in 3D`}
                      className="p-2 rounded-md text-[#a4acb9] hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
                    >
                      {isHidden ? <EyeOff className="w-3.5 h-3.5 text-amber-300" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Center 3D Scene Canvas */}
        <div className="flex-1 min-w-0 relative">
          <VehicleViewport3D
            vehicle={vehicle}
            components={vehicleComponents}
            selectedComponentId={selectedComponentId}
            onSelectComponent={onSelectComponent}
            viewMode={viewMode}
            onChangeViewMode={onChangeViewMode}
            explodeAmount={explodeAmount}
            onChangeExplodeAmount={onChangeExplodeAmount}
            hoodOpen={hoodOpen}
            onToggleHood={onToggleHood}
            doorsOpen={doorsOpen}
            onToggleDoors={onToggleDoors}
            trunkOpen={trunkOpen}
            onToggleTrunk={onToggleTrunk}
            showBodyPanels={showBodyPanels}
            onToggleBodyPanels={onToggleBodyPanels}
            hiddenComponentIds={hiddenComponentIds}
            onResetScene={onResetScene}
          />
        </div>

        {/* Right Component Inspector Drawer (Appears on click/selection) */}
        {selectedComponent && (
          <div className="absolute inset-0 z-30 lg:static lg:w-[420px] xl:w-[450px] shrink-0 h-full">
            <ComponentInspectorPanel
              vehicle={vehicle}
              component={selectedComponent}
              allVehicleComponents={vehicleComponents}
              unitSystem={unitSystem}
              isHiddenIn3D={hiddenComponentIds.includes(selectedComponent.id)}
              isSaved={isSelectedSaved}
              savedItems={savedItems}
              onClose={() => onSelectComponent(null)}
              onToggleHideIn3D={onToggleHideComponent}
              onSelectSiblingComponent={(id) => onSelectComponent(id)}
              onOpenRepairGuide={onOpenRepairGuide}
              onSaveComponent={onSaveComponent}
              onSaveVideo={onSaveVideo}
              onSearchReplacementParts={onOpenCatalogForComponent}
            />
          </div>
        )}
      </div>
    </div>
  );
};
