import React from 'react';
import { Box, ExternalLink, Trash2, Wrench } from 'lucide-react';
import type {
  RepairProgressRecord,
  SavedLibraryItem,
  VehicleConfig,
} from '../types/automotive';

interface SavedLibraryPageProps {
  vehicles: VehicleConfig[];
  savedItems: SavedLibraryItem[];
  repairProgress: RepairProgressRecord[];
  onRemoveItem: (itemId: string) => void;
  onOpenComponentIn3D: (vehicleId: string, componentId: string) => void;
  onOpenRepairGuide: (vehicleId: string, componentId: string) => void;
}

export const SavedLibraryPage: React.FC<SavedLibraryPageProps> = ({
  vehicles,
  savedItems,
  repairProgress,
  onRemoveItem,
  onOpenComponentIn3D,
  onOpenRepairGuide,
}) => {
  const vehicleLabel = (vehicleId: string) => {
    const v = vehicles.find((x) => x.id === vehicleId);
    return v ? `${v.year} ${v.make} ${v.model}` : vehicleId;
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="border-b border-white/10 pb-5 space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#eef1f6]">
          Saved Workshop Library & Repair Progress
        </h1>
        <p className="text-sm text-[#a4acb9]">
          Quickly return to bookmarked 3D components, saved repair guides, instructional videos, and active checklist progress.
        </p>
      </div>

      {/* Active Repair Progress */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#eef1f6]">
          Active Repair Procedures ({repairProgress.length})
        </h2>
        {repairProgress.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#12151c] p-5 text-sm text-[#a4acb9]">
            No repair checklists started yet. Check off steps inside the Repair Center to track your progress automatically.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {repairProgress.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-white/10 bg-[#12151c] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs text-[#38bdf8]">
                    {vehicleLabel(rec.vehicleConfigId)} · {rec.status === 'completed' ? 'Completed' : 'In Progress'}
                  </div>
                  <div className="text-sm font-semibold text-[#eef1f6] truncate">
                    {rec.guideTitle}
                  </div>
                  <div className="font-mono-tabular text-xs text-[#a4acb9]">
                    {rec.completedSteps.length} steps checked off
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenRepairGuide(rec.vehicleConfigId, rec.componentId)}
                  className="px-3.5 py-2 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-white text-xs font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
                >
                  Resume
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Bookmarks (Components, Guides, Videos) */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#eef1f6]">
          Bookmarked Parts, Guides & Videos ({savedItems.length})
        </h2>

        {savedItems.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#12151c] p-5 text-sm text-[#a4acb9]">
            Nothing saved yet. Click Save on any 3D component, repair guide, or repair video tutorial to pin it here.
          </div>
        ) : (
          <div className="space-y-3">
            {savedItems.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-[#12151c] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-medium text-[#38bdf8] uppercase">
                    {item.itemType} · {vehicleLabel(item.vehicleConfigId)}
                  </div>
                  <div className="text-sm font-semibold text-[#eef1f6] truncate">
                    {item.title}
                  </div>
                  <div className="text-xs text-[#a4acb9] truncate">{item.subtitle}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.itemType === 'component' && (
                    <button
                      type="button"
                      onClick={() => onOpenComponentIn3D(item.vehicleConfigId, item.targetId)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2f80ed] text-white text-xs font-semibold min-h-[38px]"
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>Open 3D</span>
                    </button>
                  )}

                  {item.itemType === 'guide' && (
                    <button
                      type="button"
                      onClick={() => onOpenRepairGuide(item.vehicleConfigId, item.targetId)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2f80ed] text-white text-xs font-semibold min-h-[38px]"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Open Guide</span>
                    </button>
                  )}

                  {item.itemType === 'video' && item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2f80ed] text-white text-xs font-semibold min-h-[38px]"
                    >
                      <span>Watch Video</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove '${item.title}' from saved library`}
                    className="p-2 rounded-lg bg-[#181c25] border border-white/10 text-[#a4acb9] hover:text-red-400 min-h-[38px] min-w-[38px] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
