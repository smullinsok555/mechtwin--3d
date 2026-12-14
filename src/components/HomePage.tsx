import React from 'react';
import { ArrowRight, Box, Search, Stethoscope, Wrench } from 'lucide-react';
import type {
  AppPageId,
  ComponentNode,
  DtcRecord,
  VehicleConfig,
  VehicleSystemId,
} from '../types/automotive';
import { VEHICLE_SYSTEMS } from '../data/index';
import type { SearchHit } from '../utils/searchAndFilter';
import { UniversalSearchBar } from './UniversalSearchBar';

interface HomePageProps {
  vehicles: VehicleConfig[];
  activeVehicle: VehicleConfig;
  components: ComponentNode[];
  dtcs: DtcRecord[];
  onSelectVehicle: (vehicleId: string) => void;
  onNavigate: (page: AppPageId) => void;
  onSelectSystemCatalog: (systemId: VehicleSystemId) => void;
  onSelectSearchHit: (hit: SearchHit) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  vehicles,
  activeVehicle,
  components,
  dtcs,
  onSelectVehicle,
  onNavigate,
  onSelectSystemCatalog,
  onSelectSearchHit,
}) => {
  const activeCount = components.filter((c) => c.vehicleId === activeVehicle.id).length;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Hero Section: Focused Primary Action + Vehicle Switcher */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="text-xs font-medium text-[#38bdf8]">
              Interactive 3D Vehicle Twin · {activeVehicle.platformCode}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#eef1f6] leading-[1.12]">
              Explore Every Part. Diagnose Smarter. Repair With Confidence.
            </h1>
            <p className="text-base text-[#a4acb9] max-w-2xl leading-relaxed">
              Inspect vehicle-specific 3D mechanical assemblies, look up OEM and aftermarket replacement parts, follow torque-verified procedures, and find real repair tutorials for your exact powertrain.
            </p>
          </div>

          <div className="space-y-4">
            <UniversalSearchBar
              vehicle={activeVehicle}
              components={components}
              dtcs={dtcs}
              onSelectHit={onSelectSearchHit}
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('explorer')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-white text-sm font-semibold min-h-[46px] whitespace-nowrap transition-colors"
              >
                <Box className="w-4 h-4" />
                <span>Launch 3D Vehicle Explorer</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('diagnostics')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#12151c] border border-white/15 hover:border-[#38bdf8]/50 text-[#eef1f6] text-sm font-medium min-h-[46px] whitespace-nowrap transition-colors"
              >
                <Stethoscope className="w-4 h-4 text-[#38bdf8]" />
                <span>Diagnostic Assistant</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('garage')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#12151c] border border-white/15 hover:border-white/30 text-[#d4d8e0] text-sm font-medium min-h-[46px] whitespace-nowrap transition-colors"
              >
                <span>Decode VIN / Switch Car</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active Supported Vehicle Cards */}
        <div className="lg:col-span-5 flex flex-col gap-4 justify-between">
          {vehicles.map((veh) => {
            const isActive = veh.id === activeVehicle.id;
            const partCount = components.filter((c) => c.vehicleId === veh.id).length;
            return (
              <div
                key={veh.id}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isActive
                    ? 'border-[#38bdf8]/70 bg-[#12151c]'
                    : 'border-white/10 bg-[#12151c]/70 hover:border-white/25'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#38bdf8]">
                      {isActive ? 'Active Vehicle' : 'Supported Platform'} · {veh.engineCode}
                    </span>
                    <span className="font-mono-tabular text-xs text-[#a4acb9]">
                      {partCount} 3D Parts
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#eef1f6]">
                    {veh.year} {veh.make} {veh.model} {veh.trim}
                  </h2>
                  <p className="text-xs text-[#a4acb9]">
                    {veh.engineSize} {veh.engineConfig} · {veh.aspiration} · {veh.transmission}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <span className="text-[11px] font-mono-tabular text-[#6e7787] truncate">
                    {veh.vinPatternHint}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectVehicle(veh.id);
                      if (isActive) onNavigate('explorer');
                    }}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 min-h-[38px] ${
                      isActive
                        ? 'bg-[#2f80ed] text-white hover:bg-[#2563eb]'
                        : 'bg-[#181c25] border border-white/15 text-[#eef1f6] hover:border-[#38bdf8]'
                    }`}
                  >
                    {isActive ? 'Open 3D Twin' : 'Select Vehicle'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Column Capability Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-y border-white/10 py-6">
        <div className="space-y-1">
          <div className="font-mono-tabular text-xl font-bold text-[#eef1f6]">
            {activeCount} Mapped Parts
          </div>
          <p className="text-xs text-[#a4acb9]">
            Individually selectable 3D assemblies across {activeVehicle.model} subsystems
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-mono-tabular text-xl font-bold text-[#eef1f6]">
            10 View Modes
          </div>
          <p className="text-xs text-[#a4acb9]">
            Exterior, engine bay, undercarriage, suspension, braking, cooling, electrical, interior
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-mono-tabular text-xl font-bold text-[#eef1f6]">
            OEM & Aftermarket
          </div>
          <p className="text-xs text-[#a4acb9]">
            Cross-referenced replacement part numbers and vehicle-specific fitment notes
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-mono-tabular text-xl font-bold text-[#eef1f6]">
            Verified Guides
          </div>
          <p className="text-xs text-[#a4acb9]">
            Step-by-step checklists, torque specs, and live YouTube repair video discovery
          </p>
        </div>
      </section>

      {/* 9 Automotive Systems Browser */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#eef1f6]">
              Browse {activeVehicle.year} {activeVehicle.model} Systems
            </h2>
            <p className="text-sm text-[#a4acb9]">
              Jump directly to any mechanical or electrical subsystem in the Parts Catalog.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38bdf8] hover:underline min-h-[36px]"
          >
            <span>Open Full Parts Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {VEHICLE_SYSTEMS.map((sys) => {
            const count = components.filter(
              (c) => c.vehicleId === activeVehicle.id && c.systemId === sys.id,
            ).length;
            return (
              <button
                key={sys.id}
                type="button"
                onClick={() => onSelectSystemCatalog(sys.id)}
                className="rounded-xl border border-white/10 bg-[#12151c] hover:border-[#38bdf8]/50 p-4 text-left transition-colors flex flex-col justify-between gap-3 min-h-[108px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#eef1f6]">
                    {sys.name}
                  </h3>
                  <span className="font-mono-tabular text-xs text-[#38bdf8] shrink-0">
                    {count} parts
                  </span>
                </div>
                <p className="text-xs text-[#a4acb9] leading-relaxed">{sys.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Direct Workshop Tools Row */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('repair')}
          className="rounded-xl border border-white/10 bg-[#12151c] hover:border-[#38bdf8]/50 p-5 text-left space-y-2 transition-colors"
        >
          <Wrench className="w-5 h-5 text-[#38bdf8]" />
          <h3 className="font-display text-base font-semibold text-[#eef1f6]">
            Interactive Repair Center
          </h3>
          <p className="text-xs text-[#a4acb9]">
            Follow step-by-step removal and installation instructions with torque specifications and progress tracking.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('diagnostics')}
          className="rounded-xl border border-white/10 bg-[#12151c] hover:border-[#38bdf8]/50 p-5 text-left space-y-2 transition-colors"
        >
          <Stethoscope className="w-5 h-5 text-[#38bdf8]" />
          <h3 className="font-display text-base font-semibold text-[#eef1f6]">
            Symptom & DTC Troubleshooting
          </h3>
          <p className="text-xs text-[#a4acb9]">
            Decode OBD-II trouble codes and run AI-assisted diagnostic checks mapped straight to 3D parts.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="rounded-xl border border-white/10 bg-[#12151c] hover:border-[#38bdf8]/50 p-5 text-left space-y-2 transition-colors"
        >
          <Search className="w-5 h-5 text-[#38bdf8]" />
          <h3 className="font-display text-base font-semibold text-[#eef1f6]">
            OEM & Aftermarket Fitment
          </h3>
          <p className="text-xs text-[#a4acb9]">
            Compare factory OEM part numbers and verified aftermarket options tailored to your engine code.
          </p>
        </button>
      </section>
    </div>
  );
};
