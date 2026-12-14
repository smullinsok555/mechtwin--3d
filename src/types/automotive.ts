export type VehicleSystemId =
  | 'engine'
  | 'cooling'
  | 'transmission'
  | 'fuel'
  | 'braking'
  | 'suspension'
  | 'electrical'
  | 'exhaust'
  | 'ac';

export type ViewModeId =
  | 'exterior'
  | 'engine_bay'
  | 'undercarriage'
  | 'front_suspension'
  | 'rear_suspension'
  | 'transmission'
  | 'braking'
  | 'cooling'
  | 'electrical'
  | 'interior';

export type UnitSystem = 'imperial' | 'metric';

export interface VehicleSystemMeta {
  id: VehicleSystemId;
  name: string;
  shortName: string;
  description: string;
}

export interface VehicleSpecItem {
  label: string;
  imperial: string;
  metric: string;
  sourceType: 'Factory Service Manual' | 'Verified Reference' | 'Verify in Factory Manual' | 'Verify on Vehicle';
}

export interface VehicleConfig {
  id: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  engineSize: string;
  engineConfig: string;
  engineCode: string;
  aspiration: 'Naturally Aspirated' | 'Turbocharged';
  transmission: string;
  transmissionType: 'Automatic' | 'Manual';
  drivetrain: string;
  platformCode: string;
  bodyStyle: 'coupe' | 'hatchback';
  paintColorHex: string;
  vinPatternHint: string;
  summary: string;
  verificationNotes: string[];
  specs: VehicleSpecItem[];
}

export interface ReplacementPartOption {
  partName: string;
  brand: string;
  partNumber: string;
  category: 'Factory OEM' | 'Verified Aftermarket';
  estimatedPriceUsd: string;
  fitmentVerified: boolean;
  fitmentNotes: string;
}

export interface RepairTorqueSpec {
  fastener: string;
  imperial: string;
  metric: string;
  sequenceNote?: string;
  sourceType: 'Factory Service Manual' | 'Verified Reference' | 'Verify in Factory Manual' | 'Verify on Vehicle';
}

export interface RepairGuide {
  overview: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Shop Required';
  estimatedTime: string;
  safetyWarnings: string[];
  requiredTools: string[];
  requiredPartsAndHardware: string[];
  vehiclePreparation: string[];
  removalSteps: string[];
  installationSteps: string[];
  torqueSpecs: RepairTorqueSpec[];
  fluidSpecs: string[];
  finalInspection: string[];
  postRepairTesting: string[];
  verificationNote: string;
}

export interface ComponentNode {
  id: string;
  vehicleId: string;
  systemId: VehicleSystemId;
  viewModes: ViewModeId[];
  name: string;
  partCategory: string;
  location: string;
  description: string;
  howItWorks: string;
  connectedTo: string[];
  failureSymptoms: string[];
  whatHappensOnFailure: string;
  relatedDtcs: string[];
  failureCauses: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Shop Required';
  estimatedTime: string;
  requiredTools: string[];
  replacementParts: ReplacementPartOption[];
  specifications: VehicleSpecItem[];
  meshId: string;
  cameraTarget: [number, number, number];
  cameraOffset: [number, number, number];
  explodedOffset: [number, number, number];
  geometryAccuracyNote: string;
  repairGuide: RepairGuide;
}

export interface DtcRecord {
  code: string;
  vehicleIds: string[];
  title: string;
  systemId: VehicleSystemId;
  severity: 'Low' | 'Moderate' | 'High';
  description: string;
  possibleCauses: { cause: string; likelihood: 'High' | 'Medium' | 'Low' }[];
  diagnosticTests: string[];
  suspectedComponentIds: string[];
  verificationNote: string;
}

export interface VinDecodeResult {
  vin: string;
  isValidFormat: boolean;
  wmi: string;
  modelYear: number | null;
  matchedVehicleId: string | null;
  detectedMake: string | null;
  detectedModel: string | null;
  detectedEngineCode: string | null;
  confidence: 'exact_match' | 'partial_match' | 'unrecognized';
  notes: string[];
}

export interface RepairVideoResult {
  id: string;
  title: string;
  channelName: string;
  duration: string;
  thumbnailUrl: string;
  videoUrl: string;
  embedId: string | null;
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  matchType: 'Exact Vehicle & Engine' | 'Closest Compatible Platform';
  vehicleDifferencesNote?: string;
  source: 'youtube_api' | 'gemini_search';
}

export interface SavedVehicleEntry {
  id: string;
  vehicleConfigId: string;
  nickname: string;
  vin: string;
  engineCode: string;
  mileage: number;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavedLibraryItem {
  id: string;
  itemType: 'component' | 'guide' | 'video';
  vehicleConfigId: string;
  targetId: string;
  title: string;
  subtitle: string;
  url?: string;
  createdAt?: string;
}

export interface RepairProgressRecord {
  id: string;
  vehicleConfigId: string;
  componentId: string;
  guideTitle: string;
  completedSteps: number[];
  status: 'in_progress' | 'completed';
  notes: string;
  updatedAt?: string;
}

export interface DiagnosticAiResponse {
  summary: string;
  vehicleSpecificContext: string;
  disclaimer: string;
  decodedCodes: {
    code: string;
    meaning: string;
  }[];
  rankedCauses: {
    cause: string;
    likelihood: 'High' | 'Medium' | 'Low';
    explanation: string;
    relatedComponentId: string | null;
    relatedComponentName: string | null;
  }[];
  recommendedTests: {
    step: string;
    expectedResult: string;
  }[];
  safetyNotice: string;
}

export type AppPageId =
  | 'home'
  | 'garage'
  | 'explorer'
  | 'catalog'
  | 'repair'
  | 'diagnostics'
  | 'library'
  | 'settings';
