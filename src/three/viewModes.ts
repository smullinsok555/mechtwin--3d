import type { ComponentNode, ViewModeId } from '../types/automotive';

export interface ViewModePreset {
  id: ViewModeId;
  label: string;
  shortLabel: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  cutawayBody: boolean;
  cutawayFloor: boolean;
  openHoodDefault: boolean;
  openDoorsDefault: boolean;
  fadeWheels: boolean;
}

export const VIEW_MODE_PRESETS: ViewModePreset[] = [
  {
    id: 'exterior',
    label: 'Complete Exterior',
    shortLabel: 'Exterior',
    cameraPos: [3.4, 1.55, 3.3],
    cameraTarget: [0, 0.65, 0.1],
    cutawayBody: false,
    cutawayFloor: false,
    openHoodDefault: false,
    openDoorsDefault: false,
    fadeWheels: false,
  },
  {
    id: 'engine_bay',
    label: 'Engine Compartment',
    shortLabel: 'Engine Bay',
    cameraPos: [1.35, 1.85, 2.35],
    cameraTarget: [0.05, 0.78, 1.4],
    cutawayBody: false,
    cutawayFloor: false,
    openHoodDefault: true,
    openDoorsDefault: false,
    fadeWheels: false,
  },
  {
    id: 'undercarriage',
    label: 'Undercarriage',
    shortLabel: 'Undercarriage',
    cameraPos: [2.6, 0.35, -0.35],
    cameraTarget: [0, 0.35, 0.1],
    cutawayBody: true,
    cutawayFloor: true,
    openHoodDefault: false,
    openDoorsDefault: false,
    fadeWheels: false,
  },
  {
    id: 'front_suspension',
    label: 'Front Suspension',
    shortLabel: 'Front Susp',
    cameraPos: [1.95, 0.82, 2.15],
    cameraTarget: [0.2, 0.48, 1.35],
    cutawayBody: true,
    cutawayFloor: true,
    openHoodDefault: false,
    openDoorsDefault: false,
    fadeWheels: true,
  },
  {
    id: 'rear_suspension',
    label: 'Rear Suspension',
    shortLabel: 'Rear Susp',
    cameraPos: [2.0, 0.85, -2.15],
    cameraTarget: [0, 0.45, -1.3],
    cutawayBody: true,
    cutawayFloor: true,
    openHoodDefault: false,
    openDoorsDefault: false,
    fadeWheels: true,
  },
  {
    id: 'transmission',
    label: 'Transmission',
    shortLabel: 'Transaxle',
    cameraPos: [-1.55, 1.05, 2.15],
    cameraTarget: [-0.25, 0.58, 1.38],
    cutawayBody: true,
    cutawayFloor: true,
    openHoodDefault: true,
    openDoorsDefault: false,
    fadeWheels: true,
  },
  {
    id: 'braking',
    label: 'Braking System',
    shortLabel: 'Brakes',
    cameraPos: [1.8, 0.72, 2.05],
    cameraTarget: [0.45, 0.42, 1.35],
    cutawayBody: true,
    cutawayFloor: false,
    openHoodDefault: false,
    openDoorsDefault: false,
    fadeWheels: true,
  },
  {
    id: 'cooling',
    label: 'Cooling System',
    shortLabel: 'Cooling',
    cameraPos: [1.25, 1.25, 2.75],
    cameraTarget: [0.1, 0.72, 1.65],
    cutawayBody: false,
    cutawayFloor: false,
    openHoodDefault: true,
    openDoorsDefault: false,
    fadeWheels: false,
  },
  {
    id: 'electrical',
    label: 'Electrical System',
    shortLabel: 'Electrical',
    cameraPos: [-1.5, 1.4, 2.45],
    cameraTarget: [0, 0.78, 1.4],
    cutawayBody: false,
    cutawayFloor: false,
    openHoodDefault: true,
    openDoorsDefault: false,
    fadeWheels: false,
  },
  {
    id: 'interior',
    label: 'Interior Cabin',
    shortLabel: 'Interior',
    cameraPos: [-1.7, 1.55, 0.65],
    cameraTarget: [0, 0.75, 0.05],
    cutawayBody: false,
    cutawayFloor: false,
    openHoodDefault: false,
    openDoorsDefault: true,
    fadeWheels: false,
  },
];

export function getViewModePreset(mode: ViewModeId): ViewModePreset {
  return VIEW_MODE_PRESETS.find((v) => v.id === mode) ?? VIEW_MODE_PRESETS[0];
}

/**
 * Matches human-readable `connectedTo` strings to actual `ComponentNode` siblings
 * on the same vehicle so 3D connection lines attach cleanly to real coordinates.
 */
export function resolveConnectedComponents(
  selected: ComponentNode,
  vehicleComponents: ComponentNode[],
): ComponentNode[] {
  const results: ComponentNode[] = [];
  const seen = new Set<string>([selected.id]);

  for (const label of selected.connectedTo) {
    const clean = label.toLowerCase();
    const tokens = clean
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !['and', 'the', 'for', 'with', 'from', 'front', 'rear', 'system'].includes(t));

    let bestMatch: ComponentNode | null = null;
    let bestScore = 0;

    for (const candidate of vehicleComponents) {
      if (seen.has(candidate.id)) continue;
      const candName = candidate.name.toLowerCase();
      if (candName === clean || candName.includes(clean) || clean.includes(candName)) {
        bestMatch = candidate;
        bestScore = 100;
        break;
      }
      let score = 0;
      for (const tok of tokens) {
        if (candName.includes(tok)) score += 1;
      }
      if (score > bestScore && score >= 1) {
        bestScore = score;
        bestMatch = candidate;
      }
    }

    if (bestMatch && bestScore >= 1) {
      seen.add(bestMatch.id);
      results.push(bestMatch);
    }
  }

  return results;
}
