import type {
  ComponentNode,
  DiagnosticAiResponse,
  DtcRecord,
  VehicleConfig,
} from '../types/automotive';

export function buildLocalDiagnosticFallback(params: {
  vehicle: VehicleConfig;
  symptoms: string;
  dtcCodes: string[];
  vehicleDtcs: DtcRecord[];
  vehicleComponents: ComponentNode[];
}): DiagnosticAiResponse {
  const { vehicle, symptoms, dtcCodes, vehicleDtcs, vehicleComponents } = params;
  const normalizedQuery = symptoms.trim().toLowerCase();
  const tokens = normalizedQuery
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);

  const matchedDtcs = vehicleDtcs.filter((d) => dtcCodes.includes(d.code.toUpperCase()));

  const decodedCodes = dtcCodes.map((code) => {
    const found = vehicleDtcs.find((d) => d.code.toUpperCase() === code.toUpperCase());
    return {
      code: code.toUpperCase(),
      meaning: found
        ? `${found.title} — ${found.description}`
        : `OBD-II trouble code ${code.toUpperCase()} reported. Verify freeze-frame data and OEM fault tree for ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.engineCode}).`,
    };
  });

  // Score vehicle components against entered DTCs and symptom keywords
  const scoredComponents = vehicleComponents
    .map((comp) => {
      let score = 0;
      for (const code of dtcCodes) {
        if (comp.relatedDtcs.some((d) => d.toUpperCase() === code.toUpperCase())) {
          score += 20;
        }
      }
      for (const dtc of matchedDtcs) {
        if (dtc.suspectedComponentIds.includes(comp.id)) {
          score += 18;
        }
      }
      const haystack = [
        comp.name,
        comp.partCategory,
        ...comp.failureSymptoms,
        ...comp.failureCauses,
        comp.whatHappensOnFailure,
      ]
        .join(' ')
        .toLowerCase();

      for (const tok of tokens) {
        if (haystack.includes(tok)) {
          score += 5;
        }
      }
      return { comp, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const rankedCauses: DiagnosticAiResponse['rankedCauses'] = [];

  for (const dtc of matchedDtcs) {
    for (const c of dtc.possibleCauses.slice(0, 2)) {
      const suspectId = dtc.suspectedComponentIds[0] ?? null;
      const suspectComp = suspectId
        ? vehicleComponents.find((comp) => comp.id === suspectId) ?? null
        : null;
      rankedCauses.push({
        cause: `${dtc.code}: ${c.cause}`,
        likelihood: c.likelihood,
        explanation: `${dtc.description} ${dtc.verificationNote}`,
        relatedComponentId: suspectComp?.id ?? null,
        relatedComponentName: suspectComp?.name ?? null,
      });
    }
  }

  for (const { comp, score } of scoredComponents) {
    if (rankedCauses.some((rc) => rc.relatedComponentId === comp.id)) continue;
    rankedCauses.push({
      cause: `${comp.name} (${comp.partCategory})`,
      likelihood: score >= 18 ? 'High' : score >= 10 ? 'Medium' : 'Low',
      explanation: `Common failure symptoms include: ${comp.failureSymptoms.slice(0, 3).join('; ')}. ${comp.whatHappensOnFailure}`,
      relatedComponentId: comp.id,
      relatedComponentName: comp.name,
    });
  }

  if (rankedCauses.length === 0) {
    const fallbackComp = vehicleComponents[0] ?? null;
    rankedCauses.push({
      cause: `Powertrain Inspection Needed (${vehicle.engineCode})`,
      likelihood: 'Medium',
      explanation:
        'No exact single fault pattern matched your description in the built-in vehicle database. Scan for pending OBD-II codes, inspect vacuum/coolant lines, and check live fuel trims.',
      relatedComponentId: fallbackComp?.id ?? null,
      relatedComponentName: fallbackComp?.name ?? null,
    });
  }

  const recommendedTests: DiagnosticAiResponse['recommendedTests'] = [];
  for (const dtc of matchedDtcs) {
    for (const test of dtc.diagnosticTests.slice(0, 3)) {
      recommendedTests.push({
        step: `[${dtc.code}] ${test}`,
        expectedResult: dtc.verificationNote,
      });
    }
  }
  if (recommendedTests.length === 0) {
    recommendedTests.push(
      {
        step: `Read live OBD-II short-term and long-term fuel trims, coolant temp, and battery charging voltage on your ${vehicle.year} ${vehicle.model}`,
        expectedResult:
          'Combined fuel trims within ±10%, charging voltage 13.8–14.6V engine running, and zero vacuum leaks.',
      },
      {
        step: 'Visually inspect wiring harnesses, vacuum hoses, fluid levels, and connectors around the highest-ranked components before removing parts',
        expectedResult:
          'Confirm mechanical/electrical failure directly with a multimeter, smoke tester, or pressure gauge prior to ordering replacement parts.',
      },
    );
  }

  return {
    summary:
      matchedDtcs.length > 0
        ? `Built-In Diagnostic Match: ${matchedDtcs.map((d) => d.code).join(', ')} on ${vehicle.year} ${vehicle.make} ${vehicle.model}`
        : `Built-In Symptom Analysis for ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.engineCode})`,
    vehicleSpecificContext: `Matched directly against the verified ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.engineSize} ${vehicle.engineCode}, ${vehicle.transmission}) component & DTC engineering database (static/offline mode active).`,
    disclaimer:
      'Never replace components from a code or symptom match alone—always run the verification tests below first.',
    decodedCodes,
    rankedCauses: rankedCauses.slice(0, 5),
    recommendedTests: recommendedTests.slice(0, 5),
    safetyNotice:
      'Allow hot coolant/exhaust systems to cool completely, support the vehicle on rated jack stands on level ground, and disconnect the negative battery terminal before electrical service.',
  };
}
