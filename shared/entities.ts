import type { CreatureLook, PlantLook } from './appearance';

export interface Spot { x: number; z: number }
/**
 * What a creature is doing. Only these few numbers are stored; browsers fill in the movement between them.
 */
export interface Activity {
  kind: 'idle' | 'wander' | 'nap' | 'tend' | 'visit';
  from: Spot; to: Spot;
  /** Direction to face after arriving, in radians. */
  facing?: number;
  startedAt: number; arrivesAt: number; endsAt: number;
  targetId?: string;
}
export interface CreatureEntity { id: string; kind: 'creature'; name: string; look: CreatureLook; size: number; traits: string[]; activity: Activity }
export interface PlantEntity { id: string; kind: 'plant'; name: string; look: PlantLook; x: number; z: number; size: number }
