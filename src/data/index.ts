import { MC_ENGINE_COOLING_COMPONENTS } from './mcEngineCooling';
import { MC_CHASSIS_DRIVETRAIN_COMPONENTS } from './mcChassisDrivetrain';
import { GTI_ENGINE_COOLING_COMPONENTS } from './gtiEngineCooling';
import { GTI_CHASSIS_DRIVETRAIN_COMPONENTS } from './gtiChassisDrivetrain';
import { LAUNCH_VEHICLES, VEHICLE_SYSTEMS, getVehicleById } from './vehicles';
import { DTC_DATABASE } from './dtcs';
import type { ComponentNode, VehicleSystemId } from '../types/automotive';

export const ALL_COMPONENTS: ComponentNode[] = [
  ...MC_ENGINE_COOLING_COMPONENTS,
  ...MC_CHASSIS_DRIVETRAIN_COMPONENTS,
  ...GTI_ENGINE_COOLING_COMPONENTS,
  ...GTI_CHASSIS_DRIVETRAIN_COMPONENTS,
];

export function getComponentsForVehicle(vehicleId: string): ComponentNode[] {
  return ALL_COMPONENTS.filter((c) => c.vehicleId === vehicleId);
}

export function getComponentById(componentId: string): ComponentNode | undefined {
  return ALL_COMPONENTS.find((c) => c.id === componentId);
}

export function getSystemsForVehicle(vehicleId: string): VehicleSystemId[] {
  const comps = getComponentsForVehicle(vehicleId);
  return Array.from(new Set(comps.map((c) => c.systemId)));
}

export { LAUNCH_VEHICLES, VEHICLE_SYSTEMS, getVehicleById, DTC_DATABASE };
