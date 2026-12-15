import * as THREE from 'three';
import {
  AUTOMATIONS,
  DEFAULT_SAVE,
  FallingItem,
  GEAR_UPGRADES,
  MATERIALS,
  MaterialDef,
  SaveData,
  TOOL_UPGRADES,
  ToolId,
  WeatherKind,
} from './types';
import { PIT_RIM_RADIUS, QuarryWorld } from './world';
import { AudioManager } from './audio';
import { persistSave } from './platform';

export interface SimCallbacks {
  onCashPopup: (amount: number, fromAuto: boolean) => void;
  onPitCompleted: (tier: number, bonusCash: number) => void;
  onStateChanged: () => void;
}

export class TycoonSimulation {
  public save: SaveData = structuredClone(DEFAULT_SAVE);
  public weather: WeatherKind = 'clear';
  public weatherTimer = 48; // First rainstorm arrives ~48s into shift
  public toolCooldown = 0;
  public pitCompletedPending = false;
  public readonly fallingItems: FallingItem[] = [];

  private nextItemId = 1;
  private readonly autoAccumulators = new Map<string, number>();
  private readonly world: QuarryWorld;
  private readonly audio: AudioManager;
  private readonly callbacks: SimCallbacks;

  constructor(world: QuarryWorld, audio: AudioManager, callbacks: SimCallbacks) {
    this.world = world;
    this.audio = audio;
    this.callbacks = callbacks;
  }

  public applyLoadedSave(loaded: SaveData): void {
    this.save = loaded;
    this.world.setPitTier(this.save.pitTier);
    for (const auto of AUTOMATIONS) {
      const lvl = this.save.automationLevels[auto.id] ?? 0;
      if (lvl > 0) {
        this.world.syncAutomationVisual(auto.bayIndex, lvl);
      }
    }
    this.callbacks.onStateChanged();
  }

  public getRainSlowdownFactor(): number {
    if (this.weather !== 'rain') return 1.0;
    // Base heavy rain slows dropping by 35%; each Rain Gear level recovers 7%
    const rainGear = this.save.gearLevels.rainGear ?? 0;
    const penalty = Math.max(0.07, 0.35 - rainGear * 0.07);
    return 1.0 - penalty;
  }

  public getRainSlowdownPct(): number {
    return Math.round((1 - this.getRainSlowdownFactor()) * 100);
  }

  public getValueMultiplier(): number {
    const boostLvl = this.save.gearLevels.valueBoost ?? 0;
    const tierMult = 1 + (this.save.pitTier - 1) * 0.45;
    return (1 + boostLvl * 0.25) * tierMult;
  }

  public getUnlockedMaterialPool(): MaterialDef[] {
    const list = MATERIALS.filter((m) => this.save.unlockedMaterials.includes(m.id));
    return list.length > 0 ? list : [MATERIALS[0]];
  }

  public pickRandomMaterial(preferHeavy = false): MaterialDef {
    const pool = this.getUnlockedMaterialPool();
    if (pool.length === 1) return pool[0];
    // Bias toward newer unlocked materials so buying better soil/rock immediately feels great
    const r = Math.random();
    if (preferHeavy && r < 0.72) {
      return pool[pool.length - 1];
    }
    if (r < 0.52) return pool[pool.length - 1];
    if (r < 0.82 && pool.length >= 2) return pool[pool.length - 2];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  public getAutomationCost(id: string): number {
    const def = AUTOMATIONS.find((a) => a.id === id);
    if (!def) return 999999;
    const lvl = this.save.automationLevels[id] ?? 0;
    return Math.round(def.baseCost * Math.pow(def.costScale, lvl));
  }

  public getToolCost(id: ToolId): number {
    const def = TOOL_UPGRADES.find((t) => t.id === id);
    if (!def) return 999999;
    const lvl = this.save.toolLevels[id] ?? 1;
    return Math.round(def.baseCost * Math.pow(def.costScale, lvl - 1));
  }

  public getGearCost(id: 'rainGear' | 'valueBoost'): number {
    const def = GEAR_UPGRADES.find((g) => g.id === id);
    if (!def) return 999999;
    const lvl = this.save.gearLevels[id] ?? 0;
    return Math.round(def.baseCost * Math.pow(def.costScale, lvl));
  }

  public getAutoCashPerSec(): number {
    const pool = this.getUnlockedMaterialPool();
    const avgBase = pool.length === 1
      ? pool[0].cashValue
      : pool[pool.length - 1].cashValue * 0.65 + pool[Math.max(0, pool.length - 2)].cashValue * 0.35;
    const rainFactor = this.getRainSlowdownFactor();
    const valMult = this.getValueMultiplier();
    let total = 0;
    for (const def of AUTOMATIONS) {
      const lvl = this.save.automationLevels[def.id] ?? 0;
      if (lvl <= 0) continue;
      const rate = def.baseDropsPerSec * (1 + (lvl - 1) * 0.42) * rainFactor;
      total += rate * avgBase * def.valueMultiplier * valMult;
    }
    return total;
  }

  public getFillPercent(): number {
    return Math.min(100, (this.save.pitFill / Math.max(1, this.save.pitCapacity)) * 100);
  }

  public triggerManualDrop(
    origin: THREE.Vector3,
    aimDir: THREE.Vector3
  ): { fired: boolean; cooldown: number } {
    if (this.toolCooldown > 0 || this.pitCompletedPending) {
      return { fired: false, cooldown: this.toolCooldown };
    }

    const toolId = this.save.activeTool;
    const def = TOOL_UPGRADES.find((t) => t.id === toolId) ?? TOOL_UPGRADES[0];
    const lvl = this.save.toolLevels[toolId] ?? 1;

    const rainFactor = this.getRainSlowdownFactor();
    // Slower dropping speed during rain means longer cooldown between drops
    const speedUpgrade = 1 + (lvl - 1) * 0.14;
    const cooldown = def.baseCooldown / (speedUpgrade * rainFactor);
    this.toolCooldown = cooldown;

    const count = def.baseBatchCount + (lvl - 1) * (toolId === 'wheelbarrow' ? 2 : 1);
    const launchSpeed = (def.baseSpeed + (lvl - 1) * 1.4) * (0.85 + 0.15 * rainFactor);

    // Compute a direction that aims gracefully into the pit when looking roughly toward center
    const toPit = new THREE.Vector3(-origin.x, -4.0, -origin.z).normalize();
    const dir = aimDir.clone().normalize();
    // If player is aiming toward the pit hemisphere, gently ensure arc clears the rim
    if (dir.dot(toPit) > 0.25) {
      dir.y = Math.max(dir.y, toolId === 'launcher' ? 0.12 : 0.04);
      dir.normalize();
    }

    const spread = toolId === 'wheelbarrow' ? 0.26 : toolId === 'shovel' ? 0.16 : 0.05;
    const toolCashBonus = toolId === 'launcher' ? 1.45 : toolId === 'wheelbarrow' ? 1.15 : 1.0;

    for (let i = 0; i < count; i++) {
      const mat = this.pickRandomMaterial(toolId === 'launcher');
      const sx = origin.x + dir.x * 1.15 + (Math.random() - 0.5) * 0.45;
      const sy = origin.y - 0.28 + (Math.random() - 0.5) * 0.2;
      const sz = origin.z + dir.z * 1.15 + (Math.random() - 0.5) * 0.45;

      const vx = (dir.x + (Math.random() - 0.5) * spread) * launchSpeed;
      const vy = (dir.y + 0.18 + Math.random() * 0.14) * launchSpeed;
      const vz = (dir.z + (Math.random() - 0.5) * spread) * launchSpeed;

      this.spawnFallingItem(sx, sy, sz, vx, vy, vz, mat, toolCashBonus, false);
    }

    this.audio.play(toolId, 0.1);
    return { fired: true, cooldown };
  }

  private spawnFallingItem(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    material: MaterialDef,
    cashMultiplier: number,
    fromAuto: boolean
  ): void {
    // Cap active airborne items for silky performance
    // Never award money for an item that did not physically reach the pit.
    // Drop excess spawns while the pool is full; the next frame can spawn again.
    if (this.fallingItems.length >= 100) return;

    const meshIndex = this.world.acquireItemMesh(material);
    this.fallingItems.push({
      id: this.nextItemId++,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      rx: Math.random() * 6,
      ry: Math.random() * 6,
      rz: Math.random() * 6,
      vrx: (Math.random() - 0.5) * 7,
      vry: (Math.random() - 0.5) * 7,
      vrz: (Math.random() - 0.5) * 7,
      material,
      cashMultiplier,
      fromAuto,
      meshIndex,
    });
  }

  private creditItemImpact(item: FallingItem, playFx: boolean): void {
    const val = Math.max(1, Math.round(item.material.cashValue * item.cashMultiplier * this.getValueMultiplier()));
    this.save.cash += val;
    this.save.totalEarned += val;
    this.save.itemsDropped += 1;
    this.save.pitFill = Math.min(this.save.pitCapacity, this.save.pitFill + item.material.fillAmount);

    if (playFx) {
      const sfxKey =
        item.material.soundType === 'metal'
          ? 'impact_metal'
          : item.material.soundType === 'heavy'
          ? 'impact_heavy'
          : 'impact_rock';
      this.audio.play(sfxKey, 0.14, item.fromAuto ? 0.55 : 1.0);
      this.world.spawnImpactBurst(item.x, item.y, item.z, item.material.color);
      this.world.pulseRegister();
      this.callbacks.onCashPopup(val, item.fromAuto);
    }

    if (!this.pitCompletedPending && this.save.pitFill >= this.save.pitCapacity) {
      this.pitCompletedPending = true;
      const bonus = Math.round(180 * Math.pow(2.1, this.save.pitTier - 1));
      this.save.cash += bonus;
      this.save.totalEarned += bonus;
      this.audio.play('upgrade', 0.02);
      persistSave(this.save);
      this.callbacks.onPitCompleted(this.save.pitTier, bonus);
    }
  }

  public advanceToNextPitTier(): void {
    this.save.pitTier += 1;
    this.save.pitFill = 0;
    this.save.pitCapacity = Math.round(260 * Math.pow(2.15, this.save.pitTier - 1));
    this.world.setPitTier(this.save.pitTier);
    this.pitCompletedPending = false;
    persistSave(this.save);
    this.callbacks.onStateChanged();
  }

  public buyAutomation(id: string): boolean {
    const def = AUTOMATIONS.find((a) => a.id === id);
    if (!def) return false;
    const lvl = this.save.automationLevels[id] ?? 0;
    if (lvl >= def.maxLevel) return false;
    const cost = this.getAutomationCost(id);
    if (this.save.cash < cost) return false;

    this.save.cash -= cost;
    this.save.automationLevels[id] = lvl + 1;
    this.world.syncAutomationVisual(def.bayIndex, lvl + 1);
    this.audio.play('upgrade', 0.05);
    persistSave(this.save);
    this.callbacks.onStateChanged();
    return true;
  }

  public buyMaterial(id: string): boolean {
    const def = MATERIALS.find((m) => m.id === id);
    if (!def) return false;
    if (this.save.unlockedMaterials.includes(id)) return false;
    if (this.save.cash < def.cost) return false;

    this.save.cash -= def.cost;
    this.save.unlockedMaterials.push(id);
    this.audio.play('upgrade', 0.05);
    persistSave(this.save);
    this.callbacks.onStateChanged();
    return true;
  }

  public buyToolUpgrade(id: ToolId): boolean {
    const def = TOOL_UPGRADES.find((t) => t.id === id);
    if (!def) return false;
    const lvl = this.save.toolLevels[id] ?? 1;
    if (lvl >= def.maxLevel) return false;
    const cost = this.getToolCost(id);
    if (this.save.cash < cost) return false;

    this.save.cash -= cost;
    this.save.toolLevels[id] = lvl + 1;
    this.audio.play('upgrade', 0.05);
    persistSave(this.save);
    this.callbacks.onStateChanged();
    return true;
  }

  public buyGearUpgrade(id: 'rainGear' | 'valueBoost'): boolean {
    const def = GEAR_UPGRADES.find((g) => g.id === id);
    if (!def) return false;
    const lvl = this.save.gearLevels[id] ?? 0;
    if (lvl >= def.maxLevel) return false;
    const cost = this.getGearCost(id);
    if (this.save.cash < cost) return false;

    this.save.cash -= cost;
    this.save.gearLevels[id] = lvl + 1;
    this.audio.play('upgrade', 0.05);
    persistSave(this.save);
    this.callbacks.onStateChanged();
    return true;
  }

  public triggerRain(durationSec = 26): void {
    this.weather = 'rain';
    this.weatherTimer = durationSec;
    this.audio.setRainIntensity(1.0);
    this.callbacks.onStateChanged();
  }

  public clearWeather(): void {
    this.weather = 'clear';
    this.weatherTimer = 55;
    this.audio.setRainIntensity(0.0);
    this.callbacks.onStateChanged();
  }

  public step(dt: number, isPlaying: boolean): void {
    if (!isPlaying) return;

    if (this.toolCooldown > 0) {
      this.toolCooldown = Math.max(0, this.toolCooldown - dt);
    }

    // Dynamic Weather Cycle
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      if (this.weather === 'clear') {
        this.weather = 'rain';
        this.weatherTimer = 22 + Math.random() * 12;
        this.audio.setRainIntensity(1.0);
      } else {
        this.weather = 'clear';
        this.weatherTimer = 46 + Math.random() * 22;
        this.audio.setRainIntensity(0.0);
      }
      this.callbacks.onStateChanged();
    }

    // Automated Conveyors dropping items over the pit rim
    const rainFactor = this.getRainSlowdownFactor();
    if (!this.pitCompletedPending) {
      for (const def of AUTOMATIONS) {
        const lvl = this.save.automationLevels[def.id] ?? 0;
        if (lvl <= 0) continue;
        const bay = this.world.automationBays[def.bayIndex];
        if (!bay) continue;

        const dropsPerSec = def.baseDropsPerSec * (1 + (lvl - 1) * 0.42) * rainFactor;
        let acc = (this.autoAccumulators.get(def.id) ?? 0) + dt * dropsPerSec;
        // Preserve accumulated work after a slow frame; cap per-frame spawns for stability.
        let spawned = 0;
        while (acc >= 1.0 && spawned < 8 && this.fallingItems.length < 100) {
          acc -= 1.0;
          const mat = this.pickRandomMaterial(def.bayIndex >= 3);
          const tip = bay.chuteTip;
          const dir = bay.inwardDir;
          const speed = 3.2 + Math.random() * 2.2;
          this.spawnFallingItem(
            tip.x + (Math.random() - 0.5) * 0.5,
            tip.y,
            tip.z + (Math.random() - 0.5) * 0.5,
            dir.x * speed + (Math.random() - 0.5) * 0.9,
            0.8 + Math.random() * 0.8,
            dir.z * speed + (Math.random() - 0.5) * 0.9,
            mat,
            def.valueMultiplier,
            true
          );
          spawned += 1;
        }
        this.autoAccumulators.set(def.id, acc);
      }
    }

    // Step Falling Physics
    const fillSurfaceY = this.world.getFillSurfaceY(this.save.pitFill / Math.max(1, this.save.pitCapacity));
    const gravity = 24.0;

    for (let i = this.fallingItems.length - 1; i >= 0; i--) {
      const it = this.fallingItems[i];
      it.vy -= gravity * dt;
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.z += it.vz * dt;
      it.rx += it.vrx * dt;
      it.ry += it.vry * dt;
      it.rz += it.vrz * dt;

      const r = Math.hypot(it.x, it.z);
      const insidePit = r < PIT_RIM_RADIUS - 0.4;

      if (insidePit) {
        // Bounce gently off inner pit walls if tumbling near edge
        const wallR = PIT_RIM_RADIUS * (0.94 + Math.max(0, (it.y / 28) * 0.05));
        if (it.y < -0.5 && r > wallR - 0.6) {
          const nx = -it.x / Math.max(r, 0.001);
          const nz = -it.z / Math.max(r, 0.001);
          it.x = -nx * (wallR - 0.6);
          it.z = -nz * (wallR - 0.6);
          it.vx = nx * Math.abs(it.vx) * 0.5 + nx * 1.5;
          it.vz = nz * Math.abs(it.vz) * 0.5 + nz * 1.5;
        }

        // Hit the dynamic rising pit fill floor!
        if (it.y <= fillSurfaceY + 0.35) {
          this.world.releaseItemMesh(it.meshIndex);
          this.fallingItems.splice(i, 1);
          this.creditItemImpact(it, true);
          continue;
        }
      } else {
        // Outside the pit: if it hits the outer ground, roll/pull inward or clean up
        if (it.y <= 0.3) {
          it.y = 0.3;
          it.vy = Math.abs(it.vy) * 0.25;
          // Nudge items dropped near the lip over into the pit
          if (r < PIT_RIM_RADIUS + 3.2) {
            const nx = -it.x / Math.max(r, 0.001);
            const nz = -it.z / Math.max(r, 0.001);
            it.vx = nx * 5.2;
            it.vz = nz * 5.2;
          } else {
            this.world.releaseItemMesh(it.meshIndex);
            this.fallingItems.splice(i, 1);
          }
        }
      }
    }

    this.world.syncFallingItems(this.fallingItems);
  }
}
