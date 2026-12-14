import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  RepairProgressRecord,
  SavedLibraryItem,
  SavedVehicleEntry,
  UnitSystem,
} from '../types/automotive';

export async function ensureUserProfile(unitSystem: UnitSystem): Promise<UnitSystem> {
  const user = auth.currentUser;
  if (!user || !user.email) return unitSystem;
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: user.email,
        displayName: (user.displayName || 'Workshop User').slice(0, 100),
        unitSystem,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return unitSystem;
    }
    const data = snap.data();
    return data.unitSystem === 'metric' ? 'metric' : 'imperial';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserUnitPreference(unitSystem: UnitSystem): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      unitSystem,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchGarageVehicles(): Promise<SavedVehicleEntry[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'garage_vehicles';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        vehicleConfigId: String(data.vehicleConfigId),
        nickname: String(data.nickname),
        vin: String(data.vin ?? ''),
        engineCode: String(data.engineCode ?? ''),
        mileage: Number(data.mileage ?? 0),
        notes: String(data.notes ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertGarageVehicle(entry: SavedVehicleEntry): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeId = entry.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `garage_vehicles/${safeId}`;
  try {
    const ref = doc(db, 'garage_vehicles', safeId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        nickname: entry.nickname.slice(0, 80),
        vin: entry.vin.slice(0, 17),
        engineCode: entry.engineCode.slice(0, 32),
        mileage: Math.max(0, Math.min(2000000, Number(entry.mileage) || 0)),
        notes: entry.notes.slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        vehicleConfigId: entry.vehicleConfigId,
        nickname: entry.nickname.slice(0, 80),
        vin: entry.vin.slice(0, 17),
        engineCode: entry.engineCode.slice(0, 32),
        mileage: Math.max(0, Math.min(2000000, Number(entry.mileage) || 0)),
        notes: entry.notes.slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGarageVehicle(entryId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const path = `garage_vehicles/${entryId}`;
  try {
    await deleteDoc(doc(db, 'garage_vehicles', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSavedItems(): Promise<SavedLibraryItem[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'saved_items';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        itemType: data.itemType,
        vehicleConfigId: String(data.vehicleConfigId),
        targetId: String(data.targetId),
        title: String(data.title),
        subtitle: String(data.subtitle ?? ''),
        url: data.url ? String(data.url) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLibraryItem(item: SavedLibraryItem): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeId = item.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `saved_items/${safeId}`;
  try {
    await setDoc(doc(db, 'saved_items', safeId), {
      ownerId: uid,
      itemType: item.itemType,
      vehicleConfigId: item.vehicleConfigId,
      targetId: item.targetId.slice(0, 128),
      title: item.title.slice(0, 180),
      subtitle: (item.subtitle || '').slice(0, 240),
      ...(item.url ? { url: item.url.slice(0, 512) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeLibraryItem(itemId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const path = `saved_items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'saved_items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchRepairProgress(): Promise<RepairProgressRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'repair_progress';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        vehicleConfigId: String(data.vehicleConfigId),
        componentId: String(data.componentId),
        guideTitle: String(data.guideTitle),
        completedSteps: Array.isArray(data.completedSteps) ? data.completedSteps.map(Number) : [],
        status: data.status === 'completed' ? 'completed' : 'in_progress',
        notes: String(data.notes ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertRepairProgress(record: RepairProgressRecord): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `repair_progress/${safeId}`;
  try {
    const ref = doc(db, 'repair_progress', safeId);
    const existing = await getDoc(ref);
    const steps = record.completedSteps.slice(0, 30);
    if (existing.exists()) {
      const prevStatus = existing.data().status;
      if (prevStatus === 'completed' && record.status === 'in_progress') {
        await updateDoc(ref, {
          completedSteps: steps,
          status: 'in_progress',
          updatedAt: serverTimestamp(),
        });
      } else if (prevStatus !== 'completed') {
        await updateDoc(ref, {
          completedSteps: steps,
          status: record.status,
          notes: record.notes.slice(0, 500),
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      await setDoc(ref, {
        ownerId: uid,
        vehicleConfigId: record.vehicleConfigId,
        componentId: record.componentId,
        guideTitle: record.guideTitle.slice(0, 180),
        completedSteps: steps,
        status: record.status,
        notes: record.notes.slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
