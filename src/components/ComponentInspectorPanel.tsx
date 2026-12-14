import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Eye,
  EyeOff,
  Wrench,
  X,
  ArrowRight,
} from 'lucide-react';
import type {
  ComponentNode,
  RepairVideoResult,
  SavedLibraryItem,
  UnitSystem,
  VehicleConfig,
} from '../types/automotive';
import { formatSpecValue } from '../utils/searchAndFilter';
import { resolveConnectedComponents } from '../three/viewModes';
import { RepairVideoSection } from './RepairVideoSection';

interface ComponentInspectorPanelProps {
  vehicle: VehicleConfig;
  component: ComponentNode;
  allVehicleComponents: ComponentNode[];
  unitSystem: UnitSystem;
  isHiddenIn3D: boolean;
  isSaved: boolean;
  savedItems: SavedLibraryItem[];
  onClose: () => void;
  onToggleHideIn3D: (componentId: string) => void;
  onSelectSiblingComponent: (componentId: string) => void;
  onOpenRepairGuide: (componentId: string) => void;
  onSaveComponent: (component: ComponentNode) => void;
  onSaveVideo: (video: RepairVideoResult, component: ComponentNode) => void;
  onSearchReplacementParts: (componentId: string) => void;
}

type InspectorTab = 'overview' | 'problems' | 'related' | 'specs' | 'videos';

export const ComponentInspectorPanel: React.FC<ComponentInspectorPanelProps> = ({
  vehicle,
  component,
  allVehicleComponents,
  unitSystem,
  isHiddenIn3D,
  isSaved,
  savedItems,
  onClose,
  onToggleHideIn3D,
  onSelectSiblingComponent,
  onOpenRepairGuide,
  onSaveComponent,
  onSaveVideo,
  onSearchReplacementParts,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('overview');
  const connectedComponents = resolveConnectedComponents(component, allVehicleComponents);

  return (
    <aside
      aria-label={`Component Inspector: ${component.name}`}
      className="flex flex-col h-full bg-[#12151c] border-l border-white/10 text-[#eef1f6]"
    >
      {/* Inspector Header */}
      <div className="p-4 border-b border-white/10 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-[#38bdf8] font-medium">
              {component.partCategory} · {component.difficulty} · {component.estimatedTime}
            </div>
            <h2 className="font-display text-lg font-bold text-[#eef1f6] mt-0.5 leading-snug">
              {component.name}
            </h2>
            <p className="text-xs text-[#a4acb9] mt-1">{component.location}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close component inspector"
            className="p-2 rounded-lg bg-[#181c25] border border-white/10 text-[#a4acb9] hover:text-white min-h-[40px] min-w-[40px] shrink-0 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Primary CTA + Secondary Action Strip */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenRepairGuide(component.id)}
            className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-white text-xs font-semibold tracking-wide min-h-[44px] whitespace-nowrap transition-colors"
          >
            <Wrench className="w-4 h-4" />
            <span>HOW TO REPLACE THIS PART</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('videos')}
            className="px-3 py-2.5 rounded-lg bg-[#181c25] border border-white/10 hover:border-[#38bdf8]/50 text-xs font-medium text-[#d4d8e0] hover:text-white min-h-[44px] whitespace-nowrap"
          >
            View Repair Video
          </button>

          <button
            type="button"
            onClick={() => onToggleHideIn3D(component.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#181c25] border border-white/10 text-xs font-medium text-[#d4d8e0] hover:text-white min-h-[44px] whitespace-nowrap"
          >
            {isHiddenIn3D ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{isHiddenIn3D ? 'Show Part' : 'Hide Part'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSaveComponent(component)}
            disabled={isSaved}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#181c25] border border-white/10 text-xs font-medium text-[#d4d8e0] hover:text-white disabled:opacity-70 min-h-[44px] whitespace-nowrap"
          >
            {isSaved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Bookmark className="w-3.5 h-3.5" />}
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>

        {/* Section Tabs */}
        <div role="tablist" aria-label="Component inspection sections" className="flex items-center gap-1 overflow-x-auto pt-1">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'problems', label: 'Problems' },
              { id: 'related', label: 'Related' },
              { id: 'specs', label: 'Specs & Parts' },
              { id: 'videos', label: 'Videos' },
            ] as { id: InspectorTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 min-h-[36px] transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#2f80ed] text-white'
                  : 'bg-[#181c25] text-[#a4acb9] hover:text-[#eef1f6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'overview' && (
          <>
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold text-[#d4d8e0]">What It Does</h3>
              <p className="text-sm text-[#a4acb9] leading-relaxed">{component.description}</p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold text-[#d4d8e0]">How It Works</h3>
              <p className="text-sm text-[#a4acb9] leading-relaxed">{component.howItWorks}</p>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold text-[#d4d8e0]">Required Tools</h3>
              <ul className="space-y-1 text-xs text-[#a4acb9] list-disc pl-4">
                {component.requiredTools.map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-lg border border-white/10 bg-[#181c25] p-3 space-y-1">
              <div className="text-xs font-semibold text-[#d4d8e0]">3D Model Disclosure</div>
              <p className="text-xs text-[#a4acb9] leading-relaxed">
                {component.geometryAccuracyNote}
              </p>
            </section>
          </>
        )}

        {activeTab === 'problems' && (
          <>
            <section className="space-y-2">
              <h3 className="text-xs font-semibold text-[#d4d8e0]">Common Failure Symptoms</h3>
              <ul className="space-y-1.5 text-sm text-[#a4acb9] list-disc pl-4">
                {component.failureSymptoms.map((sym) => (
                  <li key={sym}>{sym}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-1">
              <h3 className="text-xs font-semibold text-amber-300">What Happens When It Fails</h3>
              <p className="text-xs text-[#d4d8e0] leading-relaxed">
                {component.whatHappensOnFailure}
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold text-[#d4d8e0]">Root Failure Causes</h3>
              <ul className="space-y-1.5 text-sm text-[#a4acb9] list-disc pl-4">
                {component.failureCauses.map((cause) => (
                  <li key={cause}>{cause}</li>
                ))}
              </ul>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold text-[#d4d8e0]">Related Diagnostic Trouble Codes</h3>
              {component.relatedDtcs.length > 0 ? (
                <p className="font-mono-tabular text-sm text-[#38bdf8]">
                  {component.relatedDtcs.join(' · ')}
                </p>
              ) : (
                <p className="text-xs text-[#6e7787]">
                  Mechanical / wear component—typically does not trigger a dedicated OBD-II DTC directly.
                </p>
              )}
            </section>
          </>
        )}

        {activeTab === 'related' && (
          <section className="space-y-3">
            <div>
              <h3 className="text-xs font-semibold text-[#d4d8e0]">Connected Assemblies</h3>
              <p className="text-xs text-[#a4acb9] mt-0.5">
                Electric-blue 3D lines connect this component to adjacent assemblies. Select a mapped sibling to inspect it directly.
              </p>
            </div>

            {connectedComponents.length > 0 && (
              <div className="space-y-2">
                {connectedComponents.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectSiblingComponent(rel.id)}
                    className="w-full flex items-center justify-between gap-2 p-3 rounded-lg bg-[#181c25] border border-white/10 hover:border-[#38bdf8]/50 text-left transition-colors min-h-[44px]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#eef1f6] truncate">{rel.name}</div>
                      <div className="text-[11px] text-[#a4acb9] truncate">{rel.location}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#38bdf8] shrink-0" />
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1.5 pt-2">
              <div className="text-xs font-semibold text-[#d4d8e0]">Physical Connection List</div>
              <ul className="space-y-1 text-xs text-[#a4acb9] list-disc pl-4">
                {component.connectedTo.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {activeTab === 'specs' && (
          <>
            <section className="space-y-2">
              <h3 className="text-xs font-semibold text-[#d4d8e0]">
                Component Specifications ({unitSystem === 'metric' ? 'Metric' : 'Imperial'})
              </h3>
              <div className="divide-y divide-white/10 rounded-lg border border-white/10 bg-[#181c25]">
                {component.specifications.map((spec) => (
                  <div key={spec.label} className="p-3 flex items-baseline justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#d4d8e0]">{spec.label}</div>
                      <div className="text-[11px] text-[#6e7787]">{spec.sourceType}</div>
                    </div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#eef1f6] text-right">
                      {formatSpecValue(spec, unitSystem)}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#d4d8e0]">Replacement Part Options</h3>
                <button
                  type="button"
                  onClick={() => onSearchReplacementParts(component.id)}
                  className="text-xs font-medium text-[#38bdf8] hover:underline"
                >
                  Open in Parts Catalog
                </button>
              </div>
              <div className="space-y-2">
                {component.replacementParts.map((part) => (
                  <div
                    key={`${part.brand}-${part.partNumber}`}
                    className="rounded-lg border border-white/10 bg-[#181c25] p-3 space-y-1"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#eef1f6]">{part.partName}</span>
                      <span className="font-mono-tabular text-xs text-[#38bdf8]">
                        {part.estimatedPriceUsd}
                      </span>
                    </div>
                    <div className="text-xs text-[#a4acb9] font-mono-tabular">
                      {part.brand} · {part.partNumber} · {part.category}
                    </div>
                    <p className="text-[11px] text-[#a4acb9]">{part.fitmentNotes}</p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'videos' && (
          <RepairVideoSection
            vehicle={vehicle}
            component={component}
            savedItems={savedItems}
            onSaveVideo={onSaveVideo}
            autoLoad={true}
          />
        )}
      </div>
    </aside>
  );
};
