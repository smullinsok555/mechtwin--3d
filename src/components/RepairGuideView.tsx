import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Box,
  Check,
  CheckSquare,
  Square,
  Wrench,
} from 'lucide-react';
import type {
  ComponentNode,
  RepairProgressRecord,
  RepairVideoResult,
  SavedLibraryItem,
  UnitSystem,
  VehicleConfig,
} from '../types/automotive';
import { formatSpecValue } from '../utils/searchAndFilter';
import { RepairVideoSection } from './RepairVideoSection';

interface RepairGuideViewProps {
  vehicle: VehicleConfig;
  components: ComponentNode[];
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string) => void;
  onInspectIn3D: (componentId: string) => void;
  unitSystem: UnitSystem;
  onToggleUnitSystem: (u: UnitSystem) => void;
  repairProgress: RepairProgressRecord[];
  onToggleStep: (component: ComponentNode, stepIndex: number) => void;
  savedItems: SavedLibraryItem[];
  onSaveGuide: (component: ComponentNode) => void;
  onSaveVideo: (video: RepairVideoResult, component: ComponentNode) => void;
}

export const RepairGuideView: React.FC<RepairGuideViewProps> = ({
  vehicle,
  components,
  selectedComponentId,
  onSelectComponent,
  onInspectIn3D,
  unitSystem,
  onToggleUnitSystem,
  repairProgress,
  onToggleStep,
  savedItems,
  onSaveGuide,
  onSaveVideo,
}) => {
  const vehicleComponents = useMemo(
    () => components.filter((c) => c.vehicleId === vehicle.id),
    [components, vehicle.id],
  );

  const component =
    vehicleComponents.find((c) => c.id === selectedComponentId) ?? vehicleComponents[0];

  const guide = component.repairGuide;
  const totalSteps =
    guide.vehiclePreparation.length +
    guide.removalSteps.length +
    guide.installationSteps.length +
    guide.finalInspection.length +
    guide.postRepairTesting.length;

  const progressRecord = repairProgress.find(
    (p) => p.vehicleConfigId === vehicle.id && p.componentId === component.id,
  );
  const completedSteps = new Set(progressRecord?.completedSteps ?? []);
  const isSaved = savedItems.some(
    (s) => s.itemType === 'guide' && s.targetId === component.id,
  );

  const renderChecklist = (title: string, steps: string[], offset: number) => (
    <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-3">
      <h3 className="font-display text-base font-semibold text-[#eef1f6]">{title}</h3>
      <div className="space-y-2">
        {steps.map((step, idx) => {
          const globalIdx = offset + idx;
          const checked = completedSteps.has(globalIdx);
          return (
            <button
              key={globalIdx}
              type="button"
              onClick={() => onToggleStep(component, globalIdx)}
              aria-pressed={checked}
              className={`w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-colors min-h-[44px] ${
                checked
                  ? 'bg-[#2f80ed]/10 border-[#38bdf8]/40 text-[#eef1f6]'
                  : 'bg-[#181c25] border-white/10 text-[#d4d8e0] hover:border-white/25'
              }`}
            >
              {checked ? (
                <CheckSquare className="w-4 h-4 text-[#38bdf8] mt-0.5 shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-[#6e7787] mt-0.5 shrink-0" />
              )}
              <div className="text-sm leading-relaxed">
                <span className="font-mono-tabular text-xs text-[#38bdf8] mr-2">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span className={checked ? 'line-through text-[#a4acb9]' : ''}>{step}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );

  const prepOffset = 0;
  const remOffset = prepOffset + guide.vehiclePreparation.length;
  const instOffset = remOffset + guide.removalSteps.length;
  const inspOffset = instOffset + guide.installationSteps.length;
  const testOffset = inspOffset + guide.finalInspection.length;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header & Procedure Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#38bdf8]">
            {vehicle.year} {vehicle.make} {vehicle.model} · {vehicle.engineCode} · {vehicle.transmission}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#eef1f6]">
            {component.name} Replacement Guide
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#a4acb9]">
            <span>Difficulty: {guide.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span>Estimated Time: {guide.estimatedTime}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Progress: {completedSteps.size}/{totalSteps} steps completed
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onInspectIn3D(component.id)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-white text-xs font-semibold min-h-[44px] whitespace-nowrap"
          >
            <Box className="w-4 h-4" />
            <span>View in 3D Explorer</span>
          </button>

          <button
            type="button"
            onClick={() => onSaveGuide(component)}
            disabled={isSaved}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#12151c] border border-white/15 text-xs font-medium text-[#eef1f6] hover:border-[#38bdf8]/50 disabled:opacity-70 min-h-[44px] whitespace-nowrap"
          >
            {isSaved ? <Check className="w-4 h-4 text-emerald-400" /> : <Bookmark className="w-4 h-4" />}
            <span>{isSaved ? 'Guide Saved' : 'Save Guide'}</span>
          </button>
        </div>
      </div>

      {/* Component Selector + Unit Toggle Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <label className="flex-1 flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#a4acb9]">Select Component Procedure</span>
          <select
            value={component.id}
            onChange={(e) => onSelectComponent(e.target.value)}
            className="w-full rounded-lg bg-[#12151c] border border-white/15 px-3.5 py-2.5 text-sm text-[#eef1f6] focus:outline-none focus:border-[#38bdf8] min-h-[44px]"
          >
            {vehicleComponents.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.partCategory} · {c.difficulty})
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#a4acb9]">Torque & Spec Units</span>
          <div className="inline-flex rounded-lg bg-[#12151c] border border-white/15 p-1">
            <button
              type="button"
              onClick={() => onToggleUnitSystem('imperial')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium min-h-[36px] whitespace-nowrap ${
                unitSystem === 'imperial'
                  ? 'bg-[#2f80ed] text-white'
                  : 'text-[#a4acb9] hover:text-white'
              }`}
            >
              Imperial (lb-ft / qt)
            </button>
            <button
              type="button"
              onClick={() => onToggleUnitSystem('metric')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium min-h-[36px] whitespace-nowrap ${
                unitSystem === 'metric'
                  ? 'bg-[#2f80ed] text-white'
                  : 'text-[#a4acb9] hover:text-white'
              }`}
            >
              Metric (Nm / L)
            </button>
          </div>
        </div>
      </div>

      {/* Overview & Safety Warnings (All-around hairline border, zero border-l-4) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#eef1f6]">
            <Wrench className="w-4 h-4 text-[#38bdf8]" />
            <h2>Procedure Overview</h2>
          </div>
          <p className="text-sm text-[#a4acb9] leading-relaxed">{guide.overview}</p>
          <p className="text-xs text-[#6e7787]">{guide.verificationNote}</p>
        </section>

        <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h2>Critical Safety Warnings</h2>
          </div>
          <ul className="space-y-1.5 text-sm text-[#eef1f6] list-disc pl-4">
            {guide.safetyWarnings.map((warn) => (
              <li key={warn}>{warn}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Tools & Required Hardware */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-2.5">
          <h3 className="font-display text-base font-semibold text-[#eef1f6]">Required Tools</h3>
          <ul className="space-y-1.5 text-sm text-[#a4acb9] list-disc pl-4">
            {guide.requiredTools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-2.5">
          <h3 className="font-display text-base font-semibold text-[#eef1f6]">
            Replacement Parts & Hardware
          </h3>
          <ul className="space-y-1.5 text-sm text-[#a4acb9] list-disc pl-4">
            {guide.requiredPartsAndHardware.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Torque Specifications & Fluids */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#eef1f6]">
            Fastener Torque Specifications
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#a4acb9]">
                  <th className="py-2 pr-4 font-medium">Fastener</th>
                  <th className="py-2 pr-4 font-medium">Specification</th>
                  <th className="py-2 font-medium">Verification Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {guide.torqueSpecs.map((tq) => (
                  <tr key={tq.fastener}>
                    <td className="py-2.5 pr-4 text-[#eef1f6]">
                      <div>{tq.fastener}</div>
                      {tq.sequenceNote && (
                        <div className="text-xs text-[#a4acb9] mt-0.5">{tq.sequenceNote}</div>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-tabular text-[#38bdf8] font-medium whitespace-nowrap">
                      {formatSpecValue(tq, unitSystem)}
                    </td>
                    <td className="py-2.5 text-xs text-[#a4acb9]">{tq.sourceType}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#eef1f6]">
            Fluids & Consumables
          </h3>
          <ul className="space-y-2 text-sm text-[#a4acb9] list-disc pl-4">
            {guide.fluidSpecs.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Interactive Step-by-Step Checklists */}
      <div className="space-y-5">
        {renderChecklist('01. Vehicle Preparation', guide.vehiclePreparation, prepOffset)}
        {renderChecklist('02. Removal Steps', guide.removalSteps, remOffset)}
        {renderChecklist('03. Installation Steps', guide.installationSteps, instOffset)}
        {renderChecklist('04. Final Inspection', guide.finalInspection, inspOffset)}
        {renderChecklist('05. Post-Repair Testing', guide.postRepairTesting, testOffset)}
      </div>

      {/* Embedded Repair Video Tutorials */}
      <section className="rounded-xl border border-white/10 bg-[#12151c] p-5">
        <RepairVideoSection
          vehicle={vehicle}
          component={component}
          savedItems={savedItems}
          onSaveVideo={onSaveVideo}
          autoLoad={false}
        />
      </section>
    </div>
  );
};
