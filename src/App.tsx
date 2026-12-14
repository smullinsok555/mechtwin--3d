/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ALL_COMPONENTS,
  DTC_DATABASE,
  getVehicleById,
  LAUNCH_VEHICLES,
} from './data/index';
import type {
  AppPageId,
  ComponentNode,
  RepairProgressRecord,
  RepairVideoResult,
  SavedLibraryItem,
  SavedVehicleEntry,
  UnitSystem,
  VehicleSystemId,
  ViewModeId,
} from './types/automotive';
import type { SearchHit } from './utils/searchAndFilter';
import {
  auth,
  signInWithGoogle,
  signOutGoogle,
  testFirestoreConnection,
} from './lib/firebase';
import {
  deleteGarageVehicle,
  ensureUserProfile,
  fetchGarageVehicles,
  fetchRepairProgress,
  fetchSavedItems,
  removeLibraryItem,
  saveLibraryItem,
  updateUserUnitPreference,
  upsertGarageVehicle,
  upsertRepairProgress,
} from './services/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/TopNav';
import { HomePage } from './components/HomePage';
import { GarageAndSelectorPage } from './components/GarageAndSelectorPage';
import { ExplorerPage } from './components/ExplorerPage';
import { PartsCatalogPage } from './components/PartsCatalogPage';
import { RepairGuideView } from './components/RepairGuideView';
import { DiagnosticsPage } from './components/DiagnosticsPage';
import { SavedLibraryPage } from './components/SavedLibraryPage';
import { SettingsPage } from './components/SettingsPage';

const LS_KEYS = {
  ACTIVE_VEHICLE: 'mechtwin_active_vehicle_id',
  ACTIVE_GARAGE_ENTRY: 'mechtwin_active_garage_entry_id',
  GARAGE: 'mechtwin_garage_vehicles',
  LIBRARY: 'mechtwin_saved_library',
  PROGRESS: 'mechtwin_repair_progress',
  UNIT_SYSTEM: 'mechtwin_unit_system',
};

const DEFAULT_GARAGE_ENTRIES: SavedVehicleEntry[] = [
  {
    id: 'default-monte-carlo',
    vehicleConfigId: '2005-chevrolet-monte-carlo-lt',
    nickname: '2005 Monte Carlo LT (Daily)',
    vin: '2G1WW12K859000001',
    engineCode: 'L36 (3800 Series II)',
    mileage: 118400,
    notes: 'Factory L36 naturally aspirated 3.8L V6 with 4T65-E automatic.',
  },
  {
    id: 'default-vw-gti',
    vehicleConfigId: '2001-volkswagen-gti-18t',
    nickname: '2001 VW GTI 1.8T (Project)',
    vin: '9BWDE61J214000001',
    engineCode: 'AWW (1.8T)',
    mileage: 134200,
    notes: 'Mk4 GLS 1.8T AWW 20V turbo with 02J 5-speed manual.',
  },
];

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<AppPageId>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'explorer';
    return 'home';
  });

  const [activeVehicleId, setActiveVehicleId] = useState<string>(() => {
    const saved = window.localStorage.getItem(LS_KEYS.ACTIVE_VEHICLE);
    return LAUNCH_VEHICLES.some((v) => v.id === saved)
      ? (saved as string)
      : LAUNCH_VEHICLES[0].id;
  });

  const [activeGarageEntryId, setActiveGarageEntryId] = useState<string | null>(() =>
    window.localStorage.getItem(LS_KEYS.ACTIVE_GARAGE_ENTRY),
  );

  const [savedGarage, setSavedGarage] = useState<SavedVehicleEntry[]>(() =>
    readJsonStorage<SavedVehicleEntry[]>(LS_KEYS.GARAGE, DEFAULT_GARAGE_ENTRIES),
  );

  const [savedItems, setSavedItems] = useState<SavedLibraryItem[]>(() =>
    readJsonStorage<SavedLibraryItem[]>(LS_KEYS.LIBRARY, []),
  );

  const [repairProgress, setRepairProgress] = useState<RepairProgressRecord[]>(() =>
    readJsonStorage<RepairProgressRecord[]>(LS_KEYS.PROGRESS, []),
  );

  const [unitSystem, setUnitSystem] = useState<UnitSystem>(() => {
    const u = window.localStorage.getItem(LS_KEYS.UNIT_SYSTEM);
    return u === 'metric' ? 'metric' : 'imperial';
  });

  // 3D Viewport State
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewModeId>('exterior');
  const [explodeAmount, setExplodeAmount] = useState<number>(0);
  const [hoodOpen, setHoodOpen] = useState<boolean>(false);
  const [doorsOpen, setDoorsOpen] = useState<boolean>(false);
  const [trunkOpen, setTrunkOpen] = useState<boolean>(false);
  const [showBodyPanels, setShowBodyPanels] = useState<boolean>(true);
  const [hiddenComponentIds, setHiddenComponentIds] = useState<string[]>([]);

  // Catalog Filters
  const [catalogSystem, setCatalogSystem] = useState<VehicleSystemId | 'all'>('all');
  const [catalogQuery, setCatalogQuery] = useState<string>('');

  // Firebase Auth State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const activeVehicle = useMemo(() => getVehicleById(activeVehicleId), [activeVehicleId]);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const cloudUnits = await ensureUserProfile(unitSystem);
          setUnitSystem(cloudUnits);
          const [cloudGarage, cloudLibrary, cloudProgress] = await Promise.all([
            fetchGarageVehicles(),
            fetchSavedItems(),
            fetchRepairProgress(),
          ]);
          if (cloudGarage.length > 0) setSavedGarage(cloudGarage);
          if (cloudLibrary.length > 0) setSavedItems(cloudLibrary);
          if (cloudProgress.length > 0) setRepairProgress(cloudProgress);
        } catch (err) {
          console.warn('Cloud garage sync deferred:', err);
        }
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist local preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(LS_KEYS.ACTIVE_VEHICLE, activeVehicleId);
      if (activeGarageEntryId) {
        window.localStorage.setItem(LS_KEYS.ACTIVE_GARAGE_ENTRY, activeGarageEntryId);
      } else {
        window.localStorage.removeItem(LS_KEYS.ACTIVE_GARAGE_ENTRY);
      }
      window.localStorage.setItem(LS_KEYS.GARAGE, JSON.stringify(savedGarage));
      window.localStorage.setItem(LS_KEYS.LIBRARY, JSON.stringify(savedItems));
      window.localStorage.setItem(LS_KEYS.PROGRESS, JSON.stringify(repairProgress));
      window.localStorage.setItem(LS_KEYS.UNIT_SYSTEM, unitSystem);
    } catch {
      // Ignore storage quota errors
    }
  }, [activeVehicleId, activeGarageEntryId, savedGarage, savedItems, repairProgress, unitSystem]);

  const handleSelectActiveVehicle = useCallback(
    (vehicleId: string, garageEntryId: string | null = null) => {
      setActiveVehicleId(vehicleId);
      setActiveGarageEntryId(garageEntryId);
      setSelectedComponentId((prev) => {
        if (!prev) return null;
        const belongs = ALL_COMPONENTS.some((c) => c.id === prev && c.vehicleId === vehicleId);
        return belongs ? prev : null;
      });
      setHiddenComponentIds([]);
    },
    [],
  );

  const handleChangeViewMode = useCallback((mode: ViewModeId) => {
    setViewMode(mode);
    if (mode === 'engine_bay' || mode === 'cooling' || mode === 'electrical' || mode === 'transmission') {
      setHoodOpen(true);
    }
    if (mode === 'interior') {
      setDoorsOpen(true);
    }
  }, []);

  const handleReset3DScene = useCallback(() => {
    setViewMode('exterior');
    setExplodeAmount(0);
    setHoodOpen(false);
    setDoorsOpen(false);
    setTrunkOpen(false);
    setShowBodyPanels(true);
    setHiddenComponentIds([]);
    setSelectedComponentId(null);
  }, []);

  const handleInspectIn3D = useCallback((componentId: string, vehicleId?: string) => {
    if (vehicleId) {
      setActiveVehicleId(vehicleId);
    }
    const targetComp = ALL_COMPONENTS.find((c) => c.id === componentId);
    if (targetComp) {
      setActiveVehicleId(targetComp.vehicleId);
      const preferredView = targetComp.viewModes[0] ?? 'engine_bay';
      setViewMode(preferredView);
      if (
        preferredView === 'engine_bay' ||
        preferredView === 'cooling' ||
        preferredView === 'electrical' ||
        preferredView === 'transmission'
      ) {
        setHoodOpen(true);
      }
      setSelectedComponentId(componentId);
      setActivePage('explorer');
    }
  }, []);

  const handleOpenRepairGuide = useCallback((componentId: string, vehicleId?: string) => {
    if (vehicleId) {
      setActiveVehicleId(vehicleId);
    }
    setSelectedComponentId(componentId);
    setActivePage('repair');
  }, []);

  const handleSaveGarageEntry = useCallback(
    (entry: SavedVehicleEntry) => {
      setSavedGarage((prev) => {
        const exists = prev.some((e) => e.id === entry.id);
        return exists ? prev.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...prev];
      });
      setActiveVehicleId(entry.vehicleConfigId);
      setActiveGarageEntryId(entry.id);
      if (user) {
        void upsertGarageVehicle(entry);
      }
    },
    [user],
  );

  const handleDeleteGarageEntry = useCallback(
    (entryId: string) => {
      setSavedGarage((prev) => prev.filter((e) => e.id !== entryId));
      if (activeGarageEntryId === entryId) {
        setActiveGarageEntryId(null);
      }
      if (user) {
        void deleteGarageVehicle(entryId);
      }
    },
    [activeGarageEntryId, user],
  );

  const handleSaveComponent = useCallback(
    (comp: ComponentNode) => {
      const item: SavedLibraryItem = {
        id: `comp-${comp.id}`,
        itemType: 'component',
        vehicleConfigId: comp.vehicleId,
        targetId: comp.id,
        title: comp.name,
        subtitle: `${comp.partCategory} · ${comp.location}`,
      };
      setSavedItems((prev) =>
        prev.some((i) => i.id === item.id) ? prev : [item, ...prev],
      );
      if (user) {
        void saveLibraryItem(item);
      }
    },
    [user],
  );

  const handleSaveGuide = useCallback(
    (comp: ComponentNode) => {
      const item: SavedLibraryItem = {
        id: `guide-${comp.id}`,
        itemType: 'guide',
        vehicleConfigId: comp.vehicleId,
        targetId: comp.id,
        title: `${comp.name} Replacement Guide`,
        subtitle: `${comp.difficulty} · ${comp.estimatedTime}`,
      };
      setSavedItems((prev) =>
        prev.some((i) => i.id === item.id) ? prev : [item, ...prev],
      );
      if (user) {
        void saveLibraryItem(item);
      }
    },
    [user],
  );

  const handleSaveVideo = useCallback(
    (video: RepairVideoResult, comp: ComponentNode) => {
      const item: SavedLibraryItem = {
        id: `video-${video.id}`,
        itemType: 'video',
        vehicleConfigId: comp.vehicleId,
        targetId: video.id,
        title: video.title,
        subtitle: `${video.channelName} · ${video.matchType}`,
        url: video.videoUrl,
      };
      setSavedItems((prev) =>
        prev.some((i) => i.id === item.id) ? prev : [item, ...prev],
      );
      if (user) {
        void saveLibraryItem(item);
      }
    },
    [user],
  );

  const handleRemoveLibraryItem = useCallback(
    (itemId: string) => {
      setSavedItems((prev) => prev.filter((i) => i.id !== itemId));
      if (user) {
        void removeLibraryItem(itemId);
      }
    },
    [user],
  );

  const handleToggleRepairStep = useCallback(
    (comp: ComponentNode, stepIndex: number) => {
      const guide = comp.repairGuide;
      const totalSteps =
        guide.vehiclePreparation.length +
        guide.removalSteps.length +
        guide.installationSteps.length +
        guide.finalInspection.length +
        guide.postRepairTesting.length;

      setRepairProgress((prev) => {
        const recId = `prog-${comp.vehicleId}-${comp.id}`;
        const existing = prev.find((p) => p.id === recId);
        const currentSteps = new Set(existing?.completedSteps ?? []);
        if (currentSteps.has(stepIndex)) {
          currentSteps.delete(stepIndex);
        } else {
          currentSteps.add(stepIndex);
        }
        const sorted = Array.from(currentSteps).sort((a, b) => a - b);
        const updated: RepairProgressRecord = {
          id: recId,
          vehicleConfigId: comp.vehicleId,
          componentId: comp.id,
          guideTitle: `${comp.name} Replacement`,
          completedSteps: sorted,
          status: sorted.length >= totalSteps && totalSteps > 0 ? 'completed' : 'in_progress',
          notes: existing?.notes ?? '',
        };
        if (user) {
          void upsertRepairProgress(updated);
        }
        return existing
          ? prev.map((p) => (p.id === recId ? updated : p))
          : [updated, ...prev];
      });
    },
    [user],
  );

  const handleChangeUnitSystem = useCallback(
    (next: UnitSystem) => {
      setUnitSystem(next);
      if (user) {
        void updateUserUnitPreference(next);
      }
    },
    [user],
  );

  const handleSearchHit = useCallback(
    (hit: SearchHit) => {
      if (hit.type === 'dtc') {
        setActivePage('diagnostics');
        if (hit.componentId) {
          setSelectedComponentId(hit.componentId);
        }
        return;
      }
      if (hit.componentId) {
        handleInspectIn3D(hit.componentId, hit.vehicleId);
      }
    },
    [handleInspectIn3D],
  );

  return (
    <ErrorBoundary>
      <div
        data-active-page={activePage}
        data-active-vehicle={activeVehicle.id}
        className="min-h-screen flex flex-col bg-[#0b0d11] text-[#eef1f6]"
      >
        <TopNav activePage={activePage} onNavigate={setActivePage} />

        <main className="flex-1">
          {activePage === 'home' && (
            <HomePage
              vehicles={LAUNCH_VEHICLES}
              activeVehicle={activeVehicle}
              components={ALL_COMPONENTS}
              dtcs={DTC_DATABASE}
              onSelectVehicle={(id) => handleSelectActiveVehicle(id, null)}
              onNavigate={setActivePage}
              onSelectSystemCatalog={(sysId) => {
                setCatalogSystem(sysId);
                setActivePage('catalog');
              }}
              onSelectSearchHit={handleSearchHit}
            />
          )}

          {activePage === 'garage' && (
            <GarageAndSelectorPage
              vehicles={LAUNCH_VEHICLES}
              activeVehicle={activeVehicle}
              savedGarage={savedGarage}
              activeGarageEntryId={activeGarageEntryId}
              unitSystem={unitSystem}
              onSelectActiveVehicle={handleSelectActiveVehicle}
              onSaveGarageEntry={handleSaveGarageEntry}
              onDeleteGarageEntry={handleDeleteGarageEntry}
              onLaunch3D={() => setActivePage('explorer')}
            />
          )}

          {activePage === 'explorer' && (
            <ExplorerPage
              vehicle={activeVehicle}
              allVehicles={LAUNCH_VEHICLES}
              onSwitchVehicle={(id) => handleSelectActiveVehicle(id, null)}
              components={ALL_COMPONENTS}
              selectedComponentId={selectedComponentId}
              onSelectComponent={setSelectedComponentId}
              viewMode={viewMode}
              onChangeViewMode={handleChangeViewMode}
              explodeAmount={explodeAmount}
              onChangeExplodeAmount={setExplodeAmount}
              hoodOpen={hoodOpen}
              onToggleHood={() => setHoodOpen((v) => !v)}
              doorsOpen={doorsOpen}
              onToggleDoors={() => setDoorsOpen((v) => !v)}
              trunkOpen={trunkOpen}
              onToggleTrunk={() => setTrunkOpen((v) => !v)}
              showBodyPanels={showBodyPanels}
              onToggleBodyPanels={() => setShowBodyPanels((v) => !v)}
              hiddenComponentIds={hiddenComponentIds}
              onToggleHideComponent={(id) =>
                setHiddenComponentIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                )
              }
              onShowAllHidden={() => setHiddenComponentIds([])}
              onResetScene={handleReset3DScene}
              unitSystem={unitSystem}
              savedItems={savedItems}
              onOpenRepairGuide={(id) => handleOpenRepairGuide(id)}
              onSaveComponent={handleSaveComponent}
              onSaveVideo={handleSaveVideo}
              onOpenCatalogForComponent={(id) => {
                const comp = ALL_COMPONENTS.find((c) => c.id === id);
                setCatalogSystem(comp?.systemId ?? 'all');
                setCatalogQuery(comp?.name ?? '');
                setActivePage('catalog');
              }}
            />
          )}

          {activePage === 'catalog' && (
            <PartsCatalogPage
              vehicle={activeVehicle}
              components={ALL_COMPONENTS}
              activeSystem={catalogSystem}
              onChangeSystem={setCatalogSystem}
              searchQuery={catalogQuery}
              onChangeSearchQuery={setCatalogQuery}
              onInspectIn3D={(id) => handleInspectIn3D(id)}
              onOpenRepairGuide={(id) => handleOpenRepairGuide(id)}
            />
          )}

          {activePage === 'repair' && (
            <RepairGuideView
              vehicle={activeVehicle}
              components={ALL_COMPONENTS}
              selectedComponentId={selectedComponentId}
              onSelectComponent={setSelectedComponentId}
              onInspectIn3D={(id) => handleInspectIn3D(id)}
              unitSystem={unitSystem}
              onToggleUnitSystem={handleChangeUnitSystem}
              repairProgress={repairProgress}
              onToggleStep={handleToggleRepairStep}
              savedItems={savedItems}
              onSaveGuide={handleSaveGuide}
              onSaveVideo={handleSaveVideo}
            />
          )}

          {activePage === 'diagnostics' && (
            <DiagnosticsPage
              vehicle={activeVehicle}
              components={ALL_COMPONENTS}
              dtcs={DTC_DATABASE}
              onInspectComponentIn3D={(id) => handleInspectIn3D(id)}
              onOpenRepairGuide={(id) => handleOpenRepairGuide(id)}
            />
          )}

          {activePage === 'library' && (
            <SavedLibraryPage
              vehicles={LAUNCH_VEHICLES}
              savedItems={savedItems}
              repairProgress={repairProgress}
              onRemoveItem={handleRemoveLibraryItem}
              onOpenComponentIn3D={(vehId, compId) => handleInspectIn3D(compId, vehId)}
              onOpenRepairGuide={(vehId, compId) => handleOpenRepairGuide(compId, vehId)}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              unitSystem={unitSystem}
              onChangeUnitSystem={handleChangeUnitSystem}
              user={user}
              authReady={authReady}
              onSignIn={() => {
                void signInWithGoogle().catch((err) => console.error('Sign in failed:', err));
              }}
              onSignOut={() => {
                void signOutGoogle().catch((err) => console.error('Sign out failed:', err));
              }}
              onResetLocalWorkspace={() => {
                setSavedGarage(DEFAULT_GARAGE_ENTRIES);
                setSavedItems([]);
                setRepairProgress([]);
                setUnitSystem('imperial');
                handleSelectActiveVehicle(LAUNCH_VEHICLES[0].id, DEFAULT_GARAGE_ENTRIES[0].id);
              }}
            />
          )}
        </main>

        {activePage !== 'explorer' && (
          <footer className="border-t border-white/10 bg-[#0b0d11] py-6 px-4 sm:px-6 mt-auto">
            <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6e7787]">
              <div>
                MechTwin 3D Automotive Engineering & Repair Reference · Always verify critical fastener torques and safety procedures in your factory service manual.
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => setActivePage('garage')}
                  className="text-[#a4acb9] hover:text-[#eef1f6]"
                >
                  My Garage
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('library')}
                  className="text-[#a4acb9] hover:text-[#eef1f6]"
                >
                  Saved Library
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('settings')}
                  className="text-[#a4acb9] hover:text-[#eef1f6]"
                >
                  Settings
                </button>
              </div>
            </div>
          </footer>
        )}
      </div>
    </ErrorBoundary>
  );
}
