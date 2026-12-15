export type ToolId = 'shovel' | 'wheelbarrow' | 'launcher';
export type LedgerTab = 'automation' | 'materials' | 'tools';
export type WeatherKind = 'clear' | 'rain';
export type ScreenState = 'title' | 'playing' | 'gameover';

export interface MaterialDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  cashValue: number;
  fillAmount: number;
  color: number;
  shape: 'clod' | 'gravel' | 'rock' | 'girder' | 'slab' | 'ore';
  scale: number;
  soundType: 'rock' | 'heavy' | 'metal';
}

export interface AutomationDef {
  id: string;
  name: string;
  description: string;
  baseCost: number;
  costScale: number;
  maxLevel: number;
  baseDropsPerSec: number;
  valueMultiplier: number;
  bayIndex: number; // 0..5 around the pit rim
  accentColor: number;
}

export interface ToolUpgradeDef {
  id: ToolId;
  name: string;
  tierNames: string[];
  description: string;
  baseCost: number;
  costScale: number;
  maxLevel: number;
  baseCooldown: number;
  baseBatchCount: number;
  baseSpeed: number;
}

export interface GearUpgradeDef {
  id: 'rainGear' | 'valueBoost';
  name: string;
  description: string;
  baseCost: number;
  costScale: number;
  maxLevel: number;
}

export interface SaveData {
  schemaVersion: number;
  cash: number;
  totalEarned: number;
  pitTier: number;
  pitFill: number;
  pitCapacity: number;
  itemsDropped: number;
  unlockedMaterials: string[];
  automationLevels: Record<string, number>;
  toolLevels: Record<ToolId, number>;
  gearLevels: Record<'rainGear' | 'valueBoost', number>;
  activeTool: ToolId;
}

export interface FallingItem {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  material: MaterialDef;
  cashMultiplier: number;
  fromAuto: boolean;
  meshIndex: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  cash: number;
  pitFill: number;
  pitCapacity: number;
  fillPercent: number;
  pitTier: number;
  itemsDropped: number;
  activeTool: ToolId;
  weather: WeatherKind;
  rainSlowdownPct: number;
  ledgerOpen: boolean;
  nearRegister: boolean;
  autoCashPerSec: number;
  lives: number;
  player: { x: number; y: number; z: number; yaw: number; pitch: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  triggerRain(durationSec?: number): void;
  clearWeather(): void;
  addCash(amount: number): void;
  openLedger(open: boolean): void;
  dropNow(): boolean;
  moveToRegister(): void;
  moveToPitEdge(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        onAutoSave?: (
          callback: (reason: string) => Record<string, unknown> | void,
          options?: { intervalMs?: number; key?: string }
        ) => () => void;
      };
      gamepad?: {
        setControls(controls: Record<string, unknown> | null): void;
      };
    };
  }
}

export const MATERIALS: MaterialDef[] = [
  {
    id: 'topsoil',
    name: 'Topsoil & Clay',
    description: 'Basic quarry dirt clods. Cheap, abundant, and easy to shovel.',
    cost: 0,
    cashValue: 3,
    fillAmount: 1.0,
    color: 0x7b5230,
    shape: 'clod',
    scale: 0.42,
    soundType: 'rock',
  },
  {
    id: 'gravel',
    name: 'Crushed Gravel',
    description: 'Dense aggregate gravel deliveries. Packs down fast for higher payouts.',
    cost: 90,
    cashValue: 10,
    fillAmount: 1.8,
    color: 0x8b9299,
    shape: 'gravel',
    scale: 0.48,
    soundType: 'rock',
  },
  {
    id: 'limestone',
    name: 'Quarry Limestone',
    description: 'Chunky pale quarry boulders that thud deep into the pit floor.',
    cost: 280,
    cashValue: 24,
    fillAmount: 3.2,
    color: 0xd1c4a8,
    shape: 'rock',
    scale: 0.62,
    soundType: 'heavy',
  },
  {
    id: 'scrap_iron',
    name: 'Scrap Iron & Girders',
    description: 'Rusty steel I-beams and heavy salvage scrap with metallic clangs.',
    cost: 640,
    cashValue: 51,
    fillAmount: 5.5,
    color: 0x8a4b32,
    shape: 'girder',
    scale: 0.72,
    soundType: 'metal',
  },
  {
    id: 'concrete',
    name: 'Concrete Rubble',
    description: 'Demolition slabs and broken highway blocks for huge pit volume.',
    cost: 1360,
    cashValue: 108,
    fillAmount: 9.5,
    color: 0xa2a7ab,
    shape: 'slab',
    scale: 0.80,
    soundType: 'heavy',
  },
  {
    id: 'ore_geode',
    name: 'Raw Mineral Ore',
    description: 'High-density glittering mineral boulders worth top site bonuses.',
    cost: 2800,
    cashValue: 248,
    fillAmount: 16.0,
    color: 0x3eb8c9,
    shape: 'ore',
    scale: 0.78,
    soundType: 'heavy',
  },
];

export const AUTOMATIONS: AutomationDef[] = [
  {
    id: 'chute_1',
    name: 'Gravity Chute Bay',
    description: 'Installs an automated rim chute that tips material into the pit.',
    baseCost: 220,
    costScale: 1.75,
    maxLevel: 5,
    baseDropsPerSec: 0.65,
    valueMultiplier: 1.0,
    bayIndex: 0,
    accentColor: 0xf5a623,
  },
  {
    id: 'belt_2',
    name: 'Sorting Conveyor Belt',
    description: 'Motorized roller belt continuously feeding sorted gravel and stone.',
    baseCost: 340,
    costScale: 1.8,
    maxLevel: 5,
    baseDropsPerSec: 1.15,
    valueMultiplier: 1.25,
    bayIndex: 1,
    accentColor: 0xe67e22,
  },
  {
    id: 'hopper_3',
    name: 'Dual Hopper Loader',
    description: 'Twin-bin quarry feeder pouring steady streams over the cliff.',
    baseCost: 840,
    costScale: 1.85,
    maxLevel: 5,
    baseDropsPerSec: 1.7,
    valueMultiplier: 1.5,
    bayIndex: 2,
    accentColor: 0x38c97a,
  },
  {
    id: 'crane_4',
    name: 'Heavy Dump Conveyor',
    description: 'Reinforced industrial line dropping heavy rubble & iron salvage.',
    baseCost: 1900,
    costScale: 1.9,
    maxLevel: 5,
    baseDropsPerSec: 2.3,
    valueMultiplier: 1.9,
    bayIndex: 3,
    accentColor: 0x4aa3df,
  },
  {
    id: 'feeder_5',
    name: 'Excavator Rim Feeder',
    description: 'High-throughput sorting rig built for deep quarry operations.',
    baseCost: 4200,
    costScale: 1.95,
    maxLevel: 5,
    baseDropsPerSec: 3.0,
    valueMultiplier: 2.5,
    bayIndex: 4,
    accentColor: 0xd94f4f,
  },
  {
    id: 'mega_6',
    name: 'Mega Quarry Line',
    description: 'Top-tier automated sorting complex raining massive payouts nonstop.',
    baseCost: 9000,
    costScale: 2.0,
    maxLevel: 5,
    baseDropsPerSec: 4.0,
    valueMultiplier: 3.4,
    bayIndex: 5,
    accentColor: 0xc56cf0,
  },
];

export const TOOL_UPGRADES: ToolUpgradeDef[] = [
  {
    id: 'shovel',
    name: 'Handheld Shovel',
    tierNames: ['Rusty Shovel', 'Steel Spade', 'Trench Scoop', 'Hydraulic Shovel', 'Quarry Auger'],
    description: 'Fast scoops over the rim. Upgrades add more clods per swing and faster rhythm.',
    baseCost: 70,
    costScale: 2.1,
    maxLevel: 5,
    baseCooldown: 0.36,
    baseBatchCount: 2,
    baseSpeed: 10.5,
  },
  {
    id: 'wheelbarrow',
    name: 'Junker Wheelbarrow',
    tierNames: ['Junker Barrow', 'Steel Barrow', 'Dual-Wheel Cart', 'Motor Dump Cart', 'Loader Bucket'],
    description: 'Heaves a heavy avalanche of mixed debris into the pit in one dump.',
    baseCost: 130,
    costScale: 2.15,
    maxLevel: 5,
    baseCooldown: 0.85,
    baseBatchCount: 5,
    baseSpeed: 8.8,
  },
  {
    id: 'launcher',
    name: 'Gravity Launcher',
    tierNames: ['Gravity Launcher', 'Pneumatic Cannon', 'Heavy Mortar', 'Mag-Rail Chute', 'Mass Driver'],
    description: 'Fires high-value boulders & girders deep into the center of the pit.',
    baseCost: 190,
    costScale: 2.2,
    maxLevel: 5,
    baseCooldown: 0.62,
    baseBatchCount: 1,
    baseSpeed: 19.5,
  },
];

export const GEAR_UPGRADES: GearUpgradeDef[] = [
  {
    id: 'rainGear',
    name: 'All-Weather Grip Rig',
    description: 'Reduces heavy rain slickness slowdown so you keep dropping fast in storms.',
    baseCost: 110,
    costScale: 2.2,
    maxLevel: 4,
  },
  {
    id: 'valueBoost',
    name: 'Site Assay Contract',
    description: 'Increases cash payout for every item hitting the pit floor by +25% per level.',
    baseCost: 320,
    costScale: 2.25,
    maxLevel: 5,
  },
];

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  cash: 0,
  totalEarned: 0,
  pitTier: 1,
  pitFill: 0,
  pitCapacity: 260,
  itemsDropped: 0,
  unlockedMaterials: ['topsoil'],
  automationLevels: {},
  toolLevels: { shovel: 1, wheelbarrow: 1, launcher: 1 },
  gearLevels: { rainGear: 0, valueBoost: 0 },
  activeTool: 'shovel',
};
