import type { ComponentNode, DtcRecord, UnitSystem, VehicleSystemId } from '../types/automotive';

export interface SearchHit {
  type: 'component' | 'dtc' | 'symptom' | 'part';
  id: string;
  vehicleId: string;
  title: string;
  subtitle: string;
  componentId?: string;
  dtcCode?: string;
  score: number;
}

export function searchAutomotiveKnowledge(
  query: string,
  components: ComponentNode[],
  dtcs: DtcRecord[],
  activeVehicleId: string,
): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const hits: SearchHit[] = [];

  for (const comp of components) {
    if (comp.vehicleId !== activeVehicleId) continue;

    let score = 0;
    if (comp.name.toLowerCase().includes(q)) score += 10;
    if (comp.partCategory.toLowerCase().includes(q)) score += 6;
    if (comp.description.toLowerCase().includes(q)) score += 4;
    if (comp.location.toLowerCase().includes(q)) score += 3;
    if (comp.relatedDtcs.some((c) => c.toLowerCase().includes(q))) score += 8;
    if (comp.failureSymptoms.some((s) => s.toLowerCase().includes(q))) score += 5;

    for (const part of comp.replacementParts) {
      if (
        part.partName.toLowerCase().includes(q) ||
        part.partNumber.toLowerCase().includes(q) ||
        part.brand.toLowerCase().includes(q)
      ) {
        hits.push({
          type: 'part',
          id: `${comp.id}-${part.partNumber}`,
          vehicleId: comp.vehicleId,
          title: `${part.brand} ${part.partNumber} — ${part.partName}`,
          subtitle: `${part.category} · Fits ${comp.name}`,
          componentId: comp.id,
          score: 9,
        });
      }
    }

    if (score > 0) {
      hits.push({
        type: 'component',
        id: comp.id,
        vehicleId: comp.vehicleId,
        title: comp.name,
        subtitle: `${comp.systemId.toUpperCase()} · ${comp.location}`,
        componentId: comp.id,
        score,
      });
    }
  }

  for (const dtc of dtcs) {
    if (!dtc.vehicleIds.includes(activeVehicleId)) continue;
    let score = 0;
    const codeLower = dtc.code.toLowerCase();
    if (codeLower === q) score += 25;
    else if (codeLower.includes(q)) score += 14;
    if (dtc.title.toLowerCase().includes(q)) score += 8;
    if (dtc.description.toLowerCase().includes(q)) score += 4;
    if (dtc.possibleCauses.some((c) => c.cause.toLowerCase().includes(q))) score += 4;

    if (score > 0) {
      hits.push({
        type: 'dtc',
        id: dtc.code,
        vehicleId: activeVehicleId,
        title: `${dtc.code} — ${dtc.title}`,
        subtitle: `${dtc.severity} Severity · ${dtc.systemId.toUpperCase()}`,
        dtcCode: dtc.code,
        componentId: dtc.suspectedComponentIds.find((id) =>
          components.some((c) => c.id === id && c.vehicleId === activeVehicleId),
        ),
        score,
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, 12);
}

export function filterComponentsBySystem(
  components: ComponentNode[],
  vehicleId: string,
  systemId: VehicleSystemId | 'all',
  query = '',
): ComponentNode[] {
  const q = query.trim().toLowerCase();
  return components.filter((c) => {
    if (c.vehicleId !== vehicleId) return false;
    if (systemId !== 'all' && c.systemId !== systemId) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.partCategory.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.relatedDtcs.some((d) => d.toLowerCase().includes(q)) ||
      c.failureSymptoms.some((s) => s.toLowerCase().includes(q))
    );
  });
}

export function formatSpecValue(
  item: { imperial: string; metric: string },
  unitSystem: UnitSystem,
): string {
  return unitSystem === 'metric' ? item.metric : item.imperial;
}
