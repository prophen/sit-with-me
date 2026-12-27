import type { CreatureLook, PlantLook } from './appearance';
import type { Quirk } from './quirks';

export interface Spot { x: number; z: number }
export type Emote = 'heart' | 'startle' | 'sweat' | 'sulk' | 'music' | 'sleep';
/**
 * One beat of a scene: go somewhere, then do something there. Whole scenes are written ahead of time as a
 * list of beats, so a meeting is one write and every browser plays it at the same moment.
 */
export interface Beat {
  act: 'idle' | 'nap' | 'tend' | 'look' | 'give' | 'startle' | 'hide' | 'peek' | 'spin' | 'celebrate' | 'sulk' | 'eat' | 'work';
  gait: 'walk' | 'creep' | 'run';
  from: Spot; to: Spot;
  /** Direction to face after arriving, in radians. */
  facing?: number;
  startedAt: number; arrivesAt: number; endsAt: number;
  emote?: Emote; targetId?: string;
}
export interface CreatureEntity {
  id: string; kind: 'creature'; name: string; look: CreatureLook; size: number; quirk: Quirk;
  /** The visitor's own words. */
  sentence?: string;
  laidAt: number; hatchesAt: number;
  script: Beat[];
  /** How many scenes it has started. Seeds its next decision. */
  scenes: number;
  /** Mid-scene with someone, or running away. Do not interrupt. */
  busyUntil: number;
  /** Frights come one at a time, or they stop being funny. */
  braveUntil?: number;
  /** A desk of its own, for people visiting. Residents share the main one. */
  seat?: Spot & { scale: number };
}
export interface PlantEntity { id: string; kind: 'plant'; name: string; look: PlantLook; x: number; z: number; size: number; /** Shape, when it should not be left to chance. */ variant?: number; /** Grew from a work session at this moment. Unset for plants that were always here. */ plantedAt?: number }
export interface Gift extends Spot { id: string; from: string; to: string; droppedAt: number; openedAt: number; color: string }
export interface Snack extends Spot { id: string; droppedAt: number; eatenAt: number | null }
/** Scenes are planned ahead, so an event can be dated a few seconds from now. */
export interface IslandEvent { id: string; at: number; who: string[]; text: string }
export interface World { creatures: CreatureEntity[]; plants: PlantEntity[]; gifts: Gift[]; snacks: Snack[]; events: IslandEvent[] }
