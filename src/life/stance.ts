import type { Spot } from '../../shared/entities';

/** Where Loaf's watering can pours, relative to a creature of size 1 that is facing +z. */
export const POUR: Spot = { x: 0.92, z: -1.0 };

/** The spot and direction that put the watering can right above a flower. */
export function wateringStance(flower: Spot, size: number, facing: number): Spot {
  const x = POUR.x * size, z = POUR.z * size;
  return { x: flower.x - (x * Math.cos(facing) + z * Math.sin(facing)), z: flower.z - (-x * Math.sin(facing) + z * Math.cos(facing)) };
}
