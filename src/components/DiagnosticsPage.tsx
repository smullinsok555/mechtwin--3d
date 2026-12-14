import React, { useMemo, useState } from 'react';
import { AlertTriangle, Box, Sparkles, Stethoscope } from 'lucide-react';
import type {
  ComponentNode,
  DiagnosticAiResponse,
  DtcRecord,
  VehicleConfig,
} from '../types/automotive';
import { buildLocalDiagnosticFallback } from '../utils/localDiagnostics';

interface DiagnosticsPageProps {
  vehicle: VehicleConfig;
  components: ComponentNode[];
  dtcs: DtcRecord[];
  onInspectComponentIn3D: (componentId: string) => void;
  onOpenRepairGuide: (componentId: string) => void;
}

export const DiagnosticsPage: React.FC<DiagnosticsPageProps> = ({
  vehicle,
  components,
  dtcs,
  onInspectComponentIn3D,
  onOpenRepairGuide,
}) => {
  const [symptoms, setSymptoms] = useState('');
  const [dtcInput, setDtcInput] = useState('');
  const [selectedLocalDtc, setSelectedLocalDtc] = useState<string>('');
  const [aiResult, setAiResult] = useState<DiagnosticAiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const vehicleComponents = useMemo(
    () => components.filter((c) => c.vehicleId === vehicle.id),
    [components, vehicle.id],
  );

  const vehicleDtcs = useMemo(
    () => dtcs.filter((d) => d.vehicleIds.includes(vehicle.id)),
    [dtcs, vehicle.id],
  );

  const activeDtcRecord = useMemo(() => {
    const code = (selectedLocalDtc || dtcInput).trim().toUpperCase().split(/[\s,]+/)[0];
    return vehicleDtcs.find((d) => d.code === code) ?? null;
  }, [selectedLocalDtc, dtcInput, vehicleDtcs]);

  const handleRunDiagnostics = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCodes = dtcInput
      .split(/[\s,;]+/)
      .map((s) => s.trim().toUpperCase())
      .filter((s) => /^[PCBU][0-9A-F]{4}$/i.test(s));

    if (!symptoms.trim() && parsedCodes.length === 0) {
      setError('Enter symptoms or at least one OBD-II trouble code (e.g., P0300, P0171).');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/diagnostics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicle: {
            id: vehicle.id,
            year: vehicle.year,
            make: vehicle.make,
            model: vehicle.model,
            trim: vehicle.trim,
            engineSize: vehicle.engineSize,
            engineConfig: vehicle.engineConfig,
            engineCode: vehicle.engineCode,
            transmission: vehicle.transmission,
          },
          symptoms: symptoms.trim(),
          dtcCodes: parsedCodes,
          componentCatalog: vehicleComponents.map((c) => ({
            id: c.id,
            name: c.name,
            systemId: c.systemId,
          })),
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Server diagnostics API unavailable.');
      }
      const data = await res.json();
      setAiResult(data as DiagnosticAiResponse);
    } catch {
      const localFallback = buildLocalDiagnosticFallback({
        vehicle,
        symptoms: symptoms.trim(),
        dtcCodes: parsedCodes,
        vehicleDtcs,
        vehicleComponents,
      });
      setAiResult(localFallback);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="border-b border-white/10 pb-5 space-y-1.5">
        <div className="text-xs font-medium text-[#38bdf8]">
          {vehicle.year} {vehicle.make} {vehicle.model} · {vehicle.engineCode} · {vehicle.transmission}
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#eef1f6]">
          Automotive Diagnostic & Troubleshooting Assistant
        </h1>
        <p className="text-sm text-[#a4acb9] max-w-3xl">
          Analyze symptoms and OBD-II fault codes against your exact powertrain. Causes are ranked by likelihood and paired with verification tests before replacing parts.
        </p>
      </div>

      {/* Top Split: Diagnostic Inquiry Form + Verified DTC Lookup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-[#38bdf8]" />
            <h2 className="font-display text-base font-semibold text-[#eef1f6]">
              Symptom & Trouble Code Analyzer
            </h2>
          </div>

          <form onSubmit={handleRunDiagnostics} className="space-y-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-[#a4acb9]">OBD-II Diagnostic Trouble Codes (optional)</span>
              <input
                type="text"
                value={dtcInput}
                onChange={(e) => setDtcInput(e.target.value.toUpperCase())}
                placeholder={
                  vehicle.id === '2001-volkswagen-gti-18t'
                    ? 'e.g. P0299, P0171, P0300'
                    : 'e.g. P0300, P0741, P0335'
                }
                className="rounded-lg bg-[#181c25] border border-white/15 px-3.5 py-2.5 font-mono-tabular text-sm text-[#eef1f6] placeholder:text-[#6e7787] min-h-[44px]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-[#a4acb9]">Describe Symptoms, Conditions & Noises</span>
              <textarea
                rows={4}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="e.g. Rough idle when cold, hesitation under boost, coolant smell near intake, or stalling after reaching operating temperature..."
                className="rounded-lg bg-[#181c25] border border-white/15 px-3.5 py-2.5 text-sm text-[#eef1f6] placeholder:text-[#6e7787]"
              />
            </label>

            {error && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] disabled:opacity-60 text-white text-sm font-semibold min-h-[44px]"
            >
              <Sparkles className="w-4 h-4" />
              <span>{loading ? 'Analyzing Powertrain...' : 'Run Vehicle-Specific Diagnostic'}</span>
            </button>
          </form>
        </section>

        {/* Quick Verified DTC Reference */}
        <section className="lg:col-span-5 rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#eef1f6]">
            Common {vehicle.model} DTC Reference
          </h2>

          <div className="flex flex-wrap gap-2">
            {vehicleDtcs.map((dtc) => {
              const selected = activeDtcRecord?.code === dtc.code;
              return (
                <button
                  key={dtc.code}
                  type="button"
                  onClick={() => {
                    setSelectedLocalDtc(dtc.code);
                    setDtcInput(dtc.code);
                  }}
                  className={`px-3 py-2 rounded-lg font-mono-tabular text-xs font-semibold min-h-[40px] border transition-colors ${
                    selected
                      ? 'bg-[#2f80ed] border-[#2f80ed] text-white'
                      : 'bg-[#181c25] border-white/10 text-[#d4d8e0] hover:border-[#38bdf8]'
                  }`}
                >
                  {dtc.code}
                </button>
              );
            })}
          </div>

          {activeDtcRecord ? (
            <div className="rounded-lg border border-white/10 bg-[#181c25] p-4 space-y-3">
              <div>
                <div className="text-xs font-medium text-[#38bdf8]">
                  {activeDtcRecord.code} · {activeDtcRecord.severity} Severity · {activeDtcRecord.systemId.toUpperCase()}
                </div>
                <h3 className="font-display text-sm font-bold text-[#eef1f6] mt-0.5">
                  {activeDtcRecord.title}
                </h3>
                <p className="text-xs text-[#a4acb9] mt-1 leading-relaxed">
                  {activeDtcRecord.description}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#d4d8e0]">Suspected 3D Components</div>
                <div className="flex flex-wrap gap-1.5">
                  {activeDtcRecord.suspectedComponentIds
                    .map((id) => vehicleComponents.find((c) => c.id === id))
                    .filter((c): c is ComponentNode => Boolean(c))
                    .map((comp) => (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => onInspectComponentIn3D(comp.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#12151c] border border-white/15 hover:border-[#38bdf8] text-xs text-[#eef1f6] min-h-[36px]"
                      >
                        <Box className="w-3 h-3 text-[#38bdf8]" />
                        <span>{comp.name}</span>
                      </button>
                    ))}
                </div>
              </div>

              <p className="text-[11px] text-amber-300/90">
                Verification Rule: {activeDtcRecord.verificationNote}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#a4acb9]">
              Select a trouble code above to inspect verified causes, diagnostic tests, and mapped 3D components.
            </p>
          )}
        </section>
      </div>

      {/* Verified Local DTC Deep Tests */}
      {activeDtcRecord && (
        <section className="rounded-xl border border-white/10 bg-[#12151c] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#eef1f6]">
            {activeDtcRecord.code} Probable Causes & Recommended Verification Tests
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#a4acb9]">Ranked Possible Causes</div>
              <div className="space-y-2">
                {activeDtcRecord.possibleCauses.map((c) => (
                  <div
                    key={c.cause}
                    className="rounded-lg bg-[#181c25] border border-white/10 p-3 flex items-baseline justify-between gap-3"
                  >
                    <span className="text-sm text-[#eef1f6]">{c.cause}</span>
                    <span className="text-xs font-medium text-[#38bdf8] shrink-0">
                      {c.likelihood} Likelihood
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#a4acb9]">Verification Tests Before Ordering Parts</div>
              <ul className="space-y-2 text-sm text-[#d4d8e0] list-disc pl-4">
                {activeDtcRecord.diagnosticTests.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* AI Diagnostic Result Section */}
      {aiResult && (
        <section className="rounded-xl border border-[#38bdf8]/40 bg-[#12151c] p-6 space-y-6">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#38bdf8]">
              Diagnostic Analysis · {vehicle.year} {vehicle.make} {vehicle.model} ({vehicle.engineCode})
            </div>
            <h2 className="font-display text-xl font-bold text-[#eef1f6]">
              {aiResult.summary}
            </h2>
            <p className="text-sm text-[#a4acb9] leading-relaxed">
              {aiResult.vehicleSpecificContext}
            </p>
          </div>

          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <div>
              <strong>Diagnostic Verification Principle:</strong> {aiResult.disclaimer}{' '}
              {aiResult.safetyNotice}
            </div>
          </div>

          {aiResult.decodedCodes?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#eef1f6]">Decoded Fault Codes</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {aiResult.decodedCodes.map((dc) => (
                  <div key={dc.code} className="rounded-lg bg-[#181c25] border border-white/10 p-3">
                    <div className="font-mono-tabular text-xs font-semibold text-[#38bdf8]">
                      {dc.code}
                    </div>
                    <div className="text-xs text-[#d4d8e0] mt-1">{dc.meaning}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#eef1f6]">Ranked Suspected Causes</h3>
            <div className="space-y-2.5">
              {aiResult.rankedCauses.map((cause, i) => {
                const mappedComp = cause.relatedComponentId
                  ? vehicleComponents.find((c) => c.id === cause.relatedComponentId)
                  : undefined;
                return (
                  <div
                    key={`${cause.cause}-${i}`}
                    className="rounded-lg bg-[#181c25] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#38bdf8] font-medium">
                        <span>{cause.likelihood} Likelihood</span>
                      </div>
                      <div className="text-sm font-semibold text-[#eef1f6]">{cause.cause}</div>
                      <p className="text-xs text-[#a4acb9] leading-relaxed">{cause.explanation}</p>
                    </div>
                    {mappedComp && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInspectComponentIn3D(mappedComp.id)}
                          className="px-3 py-2 rounded-lg bg-[#2f80ed] hover:bg-[#2563eb] text-white text-xs font-semibold min-h-[38px] whitespace-nowrap"
                        >
                          Inspect in 3D
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenRepairGuide(mappedComp.id)}
                          className="px-3 py-2 rounded-lg bg-[#12151c] border border-white/15 text-[#eef1f6] text-xs font-medium min-h-[38px] whitespace-nowrap"
                        >
                          Repair Guide
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#eef1f6]">Recommended Diagnostic Tests</h3>
            <div className="space-y-2">
              {aiResult.recommendedTests.map((t, i) => (
                <div key={i} className="rounded-lg bg-[#181c25] border border-white/10 p-3.5 space-y-1">
                  <div className="text-sm font-medium text-[#eef1f6]">{t.step}</div>
                  <div className="text-xs text-[#a4acb9]">
                    Expected / Diagnostic Interpretation: {t.expectedResult}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
