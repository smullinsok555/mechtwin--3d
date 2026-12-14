import React, { useMemo, useState } from 'react';
import { Box, Check, Plus, Trash2 } from 'lucide-react';
import type { SavedVehicleEntry, UnitSystem, VehicleConfig, VinDecodeResult } from '../types/automotive';
import { decodeVehicleVin } from '../utils/vinDecoder';
import { formatSpecValue } from '../utils/searchAndFilter';

interface GarageAndSelectorPageProps {
  vehicles: VehicleConfig[];
  activeVehicle: VehicleConfig;
  savedGarage: SavedVehicleEntry[];
  activeGarageEntryId: string | null;
  unitSystem: UnitSystem;
  onSelectActiveVehicle: (vehicleId: string, garageEntryId?: string | null) => void;
  onSaveGarageEntry: (entry: SavedVehicleEntry) => void;
  onDeleteGarageEntry: (entryId: string) => void;
  onLaunch3D: () => void;
}

export const GarageAndSelectorPage: React.FC<GarageAndSelectorPageProps> = ({
  vehicles,
  activeVehicle,
  savedGarage,
  activeGarageEntryId,
  unitSystem,
  onSelectActiveVehicle,
  onSaveGarageEntry,
  onDeleteGarageEntry,
  onLaunch3D,
}) => {
  // Structured Spec Selector State
  const [filterYear, setFilterYear] = useState<string>(String(activeVehicle.year));
  const [filterMake, setFilterMake] = useState<string>(activeVehicle.make);
  const [filterModel, setFilterModel] = useState<string>(activeVehicle.model);
  const [filterTrim, setFilterTrim] = useState<string>(activeVehicle.trim);
  const [filterEngineSize, setFilterEngineSize] = useState<string>(activeVehicle.engineSize);
  const [filterEngineConfig, setFilterEngineConfig] = useState<string>(activeVehicle.engineConfig);
  const [filterTransmission, setFilterTransmission] = useState<string>(activeVehicle.transmission);

  // VIN Decoder State
  const [vinInput, setVinInput] = useState('');
  const [vinResult, setVinResult] = useState<VinDecodeResult | null>(null);

  // Add/Edit Garage Form State
  const [nickname, setNickname] = useState(
    `${activeVehicle.year} ${activeVehicle.make} ${activeVehicle.model}`,
  );
  const [garageVin, setGarageVin] = useState('');
  const [mileage, setMileage] = useState('112500');
  const [notes, setNotes] = useState('');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);

  const uniqueYears = useMemo(
    () => Array.from(new Set(vehicles.map((v) => String(v.year)))),
    [vehicles],
  );
  const uniqueMakes = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.make))),
    [vehicles],
  );
  const uniqueModels = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.model))),
    [vehicles],
  );
  const uniqueTrims = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.trim))),
    [vehicles],
  );
  const uniqueEngineSizes = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.engineSize))),
    [vehicles],
  );
  const uniqueEngineConfigs = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.engineConfig))),
    [vehicles],
  );
  const uniqueTransmissions = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.transmission))),
    [vehicles],
  );

  const syncSelectorsToVehicle = (v: VehicleConfig) => {
    setFilterYear(String(v.year));
    setFilterMake(v.make);
    setFilterModel(v.model);
    setFilterTrim(v.trim);
    setFilterEngineSize(v.engineSize);
    setFilterEngineConfig(v.engineConfig);
    setFilterTransmission(v.transmission);
    if (!editingEntryId) {
      setNickname(`${v.year} ${v.make} ${v.model}`);
    }
    onSelectActiveVehicle(v.id, null);
  };

  const handleFieldChange = (
    field: 'year' | 'make' | 'model' | 'trim' | 'engineSize' | 'engineConfig' | 'transmission',
    value: string,
  ) => {
    const match =
      vehicles.find((v) => {
        if (field === 'year') return String(v.year) === value;
        if (field === 'make') return v.make === value;
        if (field === 'model') return v.model === value;
        if (field === 'trim') return v.trim === value;
        if (field === 'engineSize') return v.engineSize === value;
        if (field === 'engineConfig') return v.engineConfig === value;
        return v.transmission === value;
      }) ?? activeVehicle;
    syncSelectorsToVehicle(match);
  };

  const handleDecodeVin = (e: React.FormEvent) => {
    e.preventDefault();
    const res = decodeVehicleVin(vinInput);
    setVinResult(res);
    if (res.matchedVehicleId) {
      const matched = vehicles.find((v) => v.id === res.matchedVehicleId);
      if (matched) {
        syncSelectorsToVehicle(matched);
        setGarageVin(res.vin);
      }
    }
  };

  const handleSaveToGarage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nickname.trim() || `${activeVehicle.year} ${activeVehicle.make} ${activeVehicle.model}`;
    const entryId = editingEntryId || `veh-${activeVehicle.id}-${Date.now()}`;
    const cleanVin = garageVin.trim().toUpperCase().slice(0, 17);
    const decoded = cleanVin.length >= 10 ? decodeVehicleVin(cleanVin) : null;

    onSaveGarageEntry({
      id: entryId,
      vehicleConfigId: activeVehicle.id,
      nickname: trimmedName,
      vin: cleanVin,
      engineCode: decoded?.detectedEngineCode || activeVehicle.engineCode,
      mileage: Math.max(0, Number(mileage) || 0),
      notes: notes.trim(),
    });
    setEditingEntryId(null);
    setNotes('');
  };

  const startEditingEntry = (entry: SavedVehicleEntry) => {
    const matched = vehicles.find((v) => v.id === entry.vehicleConfigId) ?? activeVehicle;
    syncSelectorsToVehicle(matched);
    setEditingEntryId(entry.id);
    setNickname(entry.nickname);
    setGarageVin(entry.vin);
    setMileage(String(entry.mileage));
    setNotes(entry.notes);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#eef1f6]">
            Vehicle Selector & Personal Garage
          </h1>
          <p className="text-sm text-[#a4acb9] max-w-2xl">
            Identify your exact powertrain by year, make, model, trim, engine code, transmission, or 17-character VIN. Switch saved vehicles anytime without losing your repair context.
          </p>
        </div>

        <button
          type="button"
          onClick={onLaunch3D}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-white text-sm font-semibold min-h-[44px] whitespace-nowrap shrink-0"
        >
          <Box className="w-4 h-4" />
          <span>Explore {activeVehicle.model} in 3D</span>
        </button>
      </div>

      {/* Top Grid: Multi-Attribute Selector + VIN Decoder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Structured Vehicle Spec Selector */}
        <section className="lg:col-span-7 rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#eef1f6]">
            Select Vehicle Configuration
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#a4acb9]">Year</span>
              <select
                value={filterYear}
                onChange={(e) => handleFieldChange('year', e.target.value)}
                className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 text-sm text-[#eef1f6] min-h-[44px]"
              >
                {uniqueYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#a4acb9]">Manufacturer</span>
              <select
                value={filterMake}
                onChange={(e) => handleFieldChange('make', e.target.value)}
                className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 text-sm text-[#eef1f6] min-h-[44px]"
              >
                {uniqueMakes.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#a4acb9]">Model</span>
              <select
                value={filterModel}
                onChange={(e) => handleFieldChange('model', e.target.value)}
                className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 text-sm text-[#eef1f6] min-h-[44px]"
              >
                {uniqueModels.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#a4acb9]">Trim</span>
              <select
                value={filterTrim}
                onChange={(e) => handleFieldChange('trim', e.target.value)}
                className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 text-sm text-[#eef1f6] min-h-[44px]"
              >
                {uniqueTrims.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#a4acb9]">Engine Size</span>
              <select
                value={filterEngineSize}
                onChange={(e) => handleFieldChange('engineSize', e.target.value)}
                className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 text-sm text-[#eef1f6] min-h-[44px]"
              >
                {uniqueEngineSizes.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#a4acb9]">Configuration</span>
              <select
                value={filterEngineConfig}
                onChange={(e) => handleFieldChange('engineConfig', e.target.value)}
                className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 text-sm text-[#eef1f6] min-h-[44px]"
              >
                {uniqueEngineConfigs.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <label className="sm:col-span-2 lg:col-span-3 flex flex-col gap-1">
              <span className="text-xs text-[#a4acb9]">Transmission</span>
              <select
                value={filterTransmission}
                onChange={(e) => handleFieldChange('transmission', e.target.value)}
                className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 text-sm text-[#eef1f6] min-h-[44px]"
              >
                {uniqueTransmissions.map((tr) => (
                  <option key={tr} value={tr}>{tr}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="text-xs font-semibold text-[#38bdf8]">
              Active Platform: {activeVehicle.year} {activeVehicle.make} {activeVehicle.model} {activeVehicle.trim} · Engine Code {activeVehicle.engineCode}
            </div>
            <p className="text-xs text-[#a4acb9] leading-relaxed">{activeVehicle.summary}</p>
          </div>
        </section>

        {/* VIN Verification & Decoder */}
        <section className="lg:col-span-5 rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#eef1f6]">
            VIN & Engine Code Verification
          </h2>

          <form onSubmit={handleDecodeVin} className="space-y-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-[#a4acb9]">Enter 17-Character VIN</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={17}
                  value={vinInput}
                  onChange={(e) => setVinInput(e.target.value.toUpperCase())}
                  placeholder="e.g. 2G1WW12K859123456"
                  className="flex-1 rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 font-mono-tabular text-sm text-[#eef1f6] placeholder:text-[#6e7787] min-h-[44px]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-white text-xs font-semibold min-h-[44px] whitespace-nowrap shrink-0"
                >
                  Decode VIN
                </button>
              </div>
            </label>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#6e7787]">Test VINs:</span>
              <button
                type="button"
                onClick={() => setVinInput('2G1WW12K859123456')}
                className="text-[#38bdf8] hover:underline font-mono-tabular"
              >
                Monte Carlo (L36)
              </button>
              <span aria-hidden="true" className="text-[#6e7787]">·</span>
              <button
                type="button"
                onClick={() => setVinInput('9BWDE61J214012345')}
                className="text-[#38bdf8] hover:underline font-mono-tabular"
              >
                VW GTI (1.8T)
              </button>
            </div>
          </form>

          {vinResult && (
            <div className="rounded-lg border border-white/10 bg-[#181c25] p-3.5 space-y-1.5">
              <div className="text-xs font-semibold text-[#eef1f6]">
                {vinResult.confidence === 'exact_match'
                  ? `Exact Match: ${vinResult.modelYear ?? ''} ${vinResult.detectedMake ?? ''} ${vinResult.detectedModel ?? ''}`
                  : vinResult.confidence === 'partial_match'
                    ? 'Partial VIN Match — Verify Engine Code'
                    : 'Unrecognized / Invalid VIN'}
              </div>
              {vinResult.detectedEngineCode && (
                <div className="text-xs text-[#38bdf8] font-mono-tabular">
                  Engine Code: {vinResult.detectedEngineCode}
                </div>
              )}
              <ul className="text-xs text-[#a4acb9] space-y-1 list-disc pl-4">
                {vinResult.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-1.5 pt-1">
            <div className="text-xs font-semibold text-[#d4d8e0]">Verification Notes</div>
            <ul className="space-y-1 text-xs text-[#a4acb9] list-disc pl-4">
              {activeVehicle.verificationNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Saved Personal Garage + Save Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Saved Vehicles List */}
        <section className="lg:col-span-7 rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#eef1f6]">
              Saved Personal Garage ({savedGarage.length})
            </h2>
          </div>

          {savedGarage.length === 0 ? (
            <p className="text-sm text-[#a4acb9]">
              No vehicles saved in your personal garage yet. Save your current vehicle using the form on the right.
            </p>
          ) : (
            <div className="space-y-3">
              {savedGarage.map((entry) => {
                const cfg = vehicles.find((v) => v.id === entry.vehicleConfigId) ?? activeVehicle;
                const isActive =
                  activeGarageEntryId === entry.id ||
                  (!activeGarageEntryId && activeVehicle.id === entry.vehicleConfigId);
                return (
                  <div
                    key={entry.id}
                    className={`rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isActive
                        ? 'border-[#38bdf8]/60 bg-[#181c25]'
                        : 'border-white/10 bg-[#0b0d11]'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-sm font-semibold text-[#eef1f6] truncate">
                        {entry.nickname}
                      </div>
                      <div className="text-xs text-[#a4acb9] font-mono-tabular">
                        {cfg.year} {cfg.make} {cfg.model} · {entry.engineCode || cfg.engineCode} ·{' '}
                        {entry.mileage.toLocaleString()} mi
                      </div>
                      {entry.vin && (
                        <div className="text-xs text-[#6e7787] font-mono-tabular">
                          VIN: {entry.vin}
                        </div>
                      )}
                      {entry.notes && (
                        <p className="text-xs text-[#a4acb9]">{entry.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectActiveVehicle(cfg.id, entry.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium min-h-[40px] whitespace-nowrap ${
                          isActive
                            ? 'bg-[#2f80ed] text-white'
                            : 'bg-[#12151c] border border-white/15 text-[#eef1f6] hover:border-[#38bdf8]'
                        }`}
                      >
                        {isActive && <Check className="w-3.5 h-3.5" />}
                        <span>{isActive ? 'Active' : 'Switch To'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditingEntry(entry)}
                        className="px-3 py-2 rounded-lg bg-[#12151c] border border-white/15 text-xs text-[#d4d8e0] hover:text-white min-h-[40px]"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteGarageEntry(entry.id)}
                        aria-label={`Remove '${entry.nickname}' from garage`}
                        className="p-2 rounded-lg bg-[#12151c] border border-white/10 text-[#a4acb9] hover:text-red-400 min-h-[40px] min-w-[40px] flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Save / Edit Vehicle Form */}
        <section className="lg:col-span-5 rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#eef1f6]">
            {editingEntryId ? 'Update Saved Vehicle' : 'Save Vehicle to Garage'}
          </h2>

          <form onSubmit={handleSaveToGarage} className="space-y-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#a4acb9]">Vehicle Nickname</span>
              <input
                type="text"
                required
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="e.g. Daily 05 Monte Carlo"
                className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 text-sm text-[#eef1f6] min-h-[44px]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-[#a4acb9]">VIN (Optional)</span>
                <input
                  type="text"
                  maxLength={17}
                  value={garageVin}
                  onChange={(e) => setGarageVin(e.target.value.toUpperCase())}
                  placeholder="17-char VIN"
                  className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 font-mono-tabular text-sm text-[#eef1f6] min-h-[44px]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-[#a4acb9]">Odometer Mileage</span>
                <input
                  type="number"
                  min={0}
                  max={2000000}
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 font-mono-tabular text-sm text-[#eef1f6] min-h-[44px]"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#a4acb9]">Maintenance & Modification Notes</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Aluminum LIM gaskets replaced at 98k mi, Dexron-VI fluid..."
                className="rounded-lg bg-[#181c25] border border-white/15 px-3 py-2 text-sm text-[#eef1f6]"
              />
            </label>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-white text-sm font-semibold min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                <span>{editingEntryId ? 'Save Changes' : 'Save to Garage'}</span>
              </button>
              {editingEntryId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEntryId(null);
                    setNotes('');
                  }}
                  className="px-4 py-2.5 rounded-lg bg-[#181c25] border border-white/15 text-sm text-[#d4d8e0] min-h-[44px]"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
      </div>

      {/* Factory Specifications Table */}
      <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-3">
        <h2 className="font-display text-base font-semibold text-[#eef1f6]">
          {activeVehicle.year} {activeVehicle.make} {activeVehicle.model} Technical Specifications
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#a4acb9]">
                <th className="py-2 pr-4 font-medium">Specification</th>
                <th className="py-2 pr-4 font-medium">Value ({unitSystem === 'metric' ? 'Metric' : 'Imperial'})</th>
                <th className="py-2 font-medium">Reference Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm">
              {activeVehicle.specs.map((spec) => (
                <tr key={spec.label}>
                  <td className="py-2.5 pr-4 text-[#d4d8e0]">{spec.label}</td>
                  <td className="py-2.5 pr-4 font-mono-tabular font-medium text-[#eef1f6]">
                    {formatSpecValue(spec, unitSystem)}
                  </td>
                  <td className="py-2.5 text-xs text-[#a4acb9]">{spec.sourceType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
