import { DEFAULT_SAVE, SaveData, ToolId } from './types';

const SAVE_KEY = 'abyss_tycoon_save_v1';
const memoryFallback = new Map<string, string>();

function safeLocalGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}

function safeLocalSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memoryFallback.set(key, value);
  }
}

export function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const obj = raw as Record<string, unknown>;
  const toolLevelsRaw = (obj.toolLevels && typeof obj.toolLevels === 'object' ? obj.toolLevels : {}) as Record<string, unknown>;
  const gearLevelsRaw = (obj.gearLevels && typeof obj.gearLevels === 'object' ? obj.gearLevels : {}) as Record<string, unknown>;
  const autoLevelsRaw = (obj.automationLevels && typeof obj.automationLevels === 'object' ? obj.automationLevels : {}) as Record<string, unknown>;

  const autoClean: Record<string, number> = {};
  for (const [k, v] of Object.entries(autoLevelsRaw)) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      autoClean[k] = Math.min(10, Math.floor(v));
    }
  }

  const unlocked = Array.isArray(obj.unlockedMaterials)
    ? obj.unlockedMaterials.filter((x): x is string => typeof x === 'string')
    : ['topsoil'];
  if (!unlocked.includes('topsoil')) unlocked.unshift('topsoil');

  const activeTool = (obj.activeTool === 'shovel' || obj.activeTool === 'wheelbarrow' || obj.activeTool === 'launcher')
    ? (obj.activeTool as ToolId)
    : 'shovel';

  return {
    schemaVersion: 1,
    cash: typeof obj.cash === 'number' && Number.isFinite(obj.cash) && obj.cash >= 0 ? obj.cash : 0,
    totalEarned: typeof obj.totalEarned === 'number' && Number.isFinite(obj.totalEarned) && obj.totalEarned >= 0 ? obj.totalEarned : 0,
    pitTier: typeof obj.pitTier === 'number' && Number.isFinite(obj.pitTier) && obj.pitTier >= 1 ? Math.floor(obj.pitTier) : 1,
    pitFill: typeof obj.pitFill === 'number' && Number.isFinite(obj.pitFill) && obj.pitFill >= 0 ? obj.pitFill : 0,
    pitCapacity: typeof obj.pitCapacity === 'number' && Number.isFinite(obj.pitCapacity) && obj.pitCapacity > 50 ? obj.pitCapacity : 260,
    itemsDropped: typeof obj.itemsDropped === 'number' && Number.isFinite(obj.itemsDropped) && obj.itemsDropped >= 0 ? Math.floor(obj.itemsDropped) : 0,
    unlockedMaterials: unlocked,
    automationLevels: autoClean,
    toolLevels: {
      shovel: typeof toolLevelsRaw.shovel === 'number' && Number.isFinite(toolLevelsRaw.shovel) ? Math.max(1, Math.floor(toolLevelsRaw.shovel)) : 1,
      wheelbarrow: typeof toolLevelsRaw.wheelbarrow === 'number' && Number.isFinite(toolLevelsRaw.wheelbarrow) ? Math.max(1, Math.floor(toolLevelsRaw.wheelbarrow)) : 1,
      launcher: typeof toolLevelsRaw.launcher === 'number' && Number.isFinite(toolLevelsRaw.launcher) ? Math.max(1, Math.floor(toolLevelsRaw.launcher)) : 1,
    },
    gearLevels: {
      rainGear: typeof gearLevelsRaw.rainGear === 'number' && Number.isFinite(gearLevelsRaw.rainGear) ? Math.max(0, Math.floor(gearLevelsRaw.rainGear)) : 0,
      valueBoost: typeof gearLevelsRaw.valueBoost === 'number' && Number.isFinite(gearLevelsRaw.valueBoost) ? Math.max(0, Math.floor(gearLevelsRaw.valueBoost)) : 0,
    },
    activeTool,
  };
}

export async function loadSave(): Promise<SaveData> {
  const storage = window.pillowfort?.storage;
  if (storage) {
    try {
      const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200));
      const loaded = await Promise.race([storage.get(SAVE_KEY, null), timeout]);
      if (loaded !== null && loaded !== undefined) return hydrateSave(loaded);
    } catch {
      // Continue to the browser save instead of silently resetting progress.
    }
  }

  const raw = safeLocalGet(SAVE_KEY);
  if (!raw) return structuredClone(DEFAULT_SAVE);
  try {
    return hydrateSave(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSave(data: SaveData): void {
  // Keep a local backup even when the host storage API is available.
  safeLocalSet(SAVE_KEY, JSON.stringify(data));
  const storage = window.pillowfort?.storage;
  if (storage) {
    void storage.set(SAVE_KEY, data).catch(() => {});
  }
}

export function registerAutoSave(getSnapshot: () => SaveData): () => void {
  const storage = window.pillowfort?.storage;
  if (storage?.onAutoSave) {
    return storage.onAutoSave(
      () => ({ [SAVE_KEY]: getSnapshot() }),
      { intervalMs: 10000 }
    );
  }
  const handler = () => persistSave(getSnapshot());
  window.addEventListener('pagehide', handler);
  return () => window.removeEventListener('pagehide', handler);
}

export function setTouchControls(
  active: boolean,
  onLook?: (dx: number, dy: number) => void
): void {
  if (!active) {
    window.pillowfort?.gamepad?.setControls(null);
    return;
  }
  window.pillowfort?.gamepad?.setControls({
    dpad: 'wasd',
    a: { label: 'DROP', key: 'Space' },
    b: { label: 'LEDGER', key: 'KeyE' },
    y: { label: 'TOOL', key: 'KeyQ' },
    look: onLook,
  });
}
