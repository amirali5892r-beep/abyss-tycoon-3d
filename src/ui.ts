import {
  AUTOMATIONS,
  GEAR_UPGRADES,
  LedgerTab,
  MATERIALS,
  TOOL_UPGRADES,
  ToolId,
} from './types';
import { TycoonSimulation } from './simulation';

export interface UIHooks {
  onStart: () => void;
  onSelectTool: (tool: ToolId) => void;
  onToggleLedger: (force?: boolean) => void;
  onToggleMute: () => void;
  onNextPitTier: () => void;
  onBuyAutomation: (id: string) => void;
  onBuyMaterial: (id: string) => void;
  onBuyToolUpgrade: (id: ToolId) => void;
  onBuyGearUpgrade: (id: 'rainGear' | 'valueBoost') => void;
}

export class GameUI {
  public ledgerOpen = false;
  public activeTab: LedgerTab = 'automation';

  private readonly titleScreen = document.getElementById('title-screen') as HTMLElement;
  private readonly hud = document.getElementById('hud') as HTMLElement;
  private readonly crosshair = document.getElementById('crosshair') as HTMLElement;
  private readonly contextPrompt = document.getElementById('context-prompt') as HTMLButtonElement;
  private readonly cashPopups = document.getElementById('cash-popups') as HTMLElement;
  private readonly ledgerModal = document.getElementById('ledger-modal') as HTMLElement;
  private readonly ledgerBody = document.getElementById('ledger-body') as HTMLElement;
  private readonly ledgerCash = document.getElementById('ledger-cash') as HTMLElement;
  private readonly stageBanner = document.getElementById('stage-banner') as HTMLElement;
  private readonly stageBannerMsg = document.getElementById('stage-banner-msg') as HTMLElement;

  private readonly hudCash = document.getElementById('hud-cash') as HTMLElement;
  private readonly hudRate = document.getElementById('hud-rate') as HTMLElement;
  private readonly hudPitTier = document.getElementById('hud-pit-tier') as HTMLElement;
  private readonly hudFillPct = document.getElementById('hud-fill-pct') as HTMLElement;
  private readonly hudFillBar = document.getElementById('hud-fill-bar') as HTMLElement;
  private readonly hudWeather = document.getElementById('hud-weather') as HTMLElement;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private readonly titleControlsHint = document.getElementById('title-controls-hint') as HTMLElement;

  private readonly toolSlots = Array.from(document.querySelectorAll<HTMLButtonElement>('.tool-slot'));
  private readonly ledgerTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('.ledger-tab'));

  private readonly sim: TycoonSimulation;
  private readonly hooks: UIHooks;

  constructor(sim: TycoonSimulation, hooks: UIHooks) {
    this.sim = sim;
    this.hooks = hooks;
    this.bindEvents();
    this.updateDeviceCopy();
  }

  private updateDeviceCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse && this.titleControlsHint) {
      this.titleControlsHint.innerHTML =
        '<span><b>Stick</b> Move</span><span><b>Drag</b> Look</span><span><b>DROP</b> Dump</span><span><b>LEDGER</b> Shop</span>';
    }
  }

  private bindEvents(): void {
    const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    btnStart.addEventListener('click', () => this.hooks.onStart());

    const btnLedger = document.getElementById('btn-ledger') as HTMLButtonElement;
    btnLedger.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hooks.onToggleLedger();
    });

    const btnLedgerClose = document.getElementById('btn-ledger-close') as HTMLButtonElement;
    btnLedgerClose.addEventListener('click', () => this.hooks.onToggleLedger(false));

    this.contextPrompt.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hooks.onToggleLedger(true);
    });

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hooks.onToggleMute();
    });

    const btnNextPit = document.getElementById('btn-next-pit') as HTMLButtonElement;
    btnNextPit.addEventListener('click', () => {
      this.stageBanner.classList.remove('open');
      this.hooks.onNextPitTier();
    });

    for (const slot of this.toolSlots) {
      slot.addEventListener('click', (e) => {
        e.stopPropagation();
        const t = slot.dataset.tool as ToolId;
        if (t) this.hooks.onSelectTool(t);
      });
    }

    for (const tab of this.ledgerTabs) {
      tab.addEventListener('click', () => {
        const next = tab.dataset.tab as LedgerTab;
        if (!next) return;
        this.activeTab = next;
        for (const el of this.ledgerTabs) {
          el.classList.toggle('active', el.dataset.tab === next);
        }
        this.renderLedger();
      });
    }
  }

  public setPlaying(active: boolean): void {
    this.titleScreen.classList.toggle('hidden', active);
    this.hud.classList.toggle('active', active);
    this.crosshair.classList.toggle('active', active && !this.ledgerOpen);
  }

  public setLedgerOpen(open: boolean): void {
    this.ledgerOpen = open;
    this.ledgerModal.classList.toggle('open', open);
    this.crosshair.classList.toggle('active', !open && this.hud.classList.contains('active'));
    if (open) {
      this.renderLedger();
    }
  }

  public setRegisterPromptVisible(visible: boolean): void {
    this.contextPrompt.classList.toggle('visible', visible && !this.ledgerOpen);
  }

  public setMutedState(muted: boolean): void {
    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
    this.btnMute.classList.toggle('muted', muted);
  }

  public showStageComplete(tier: number, bonusCash: number): void {
    this.stageBannerMsg.textContent = `Pit Tier ${tier} is 100% filled! Site Completion Bonus: +$${this.formatMoney(bonusCash)}. Ready to excavate a deeper, richer abyss?`;
    this.stageBanner.classList.add('open');
  }

  public spawnCashPopup(amount: number, fromAuto: boolean): void {
    // Keep popup DOM clean & readable
    if (this.cashPopups.childElementCount > 4) return;
    const el = document.createElement('div');
    el.className = 'cash-popup';
    el.textContent = fromAuto ? `+$${this.formatMoney(amount)} AUTO` : `+$${this.formatMoney(amount)}`;
    if (fromAuto) {
      el.style.fontSize = '16px';
      el.style.color = '#ffd15c';
    }
    this.cashPopups.appendChild(el);
    window.setTimeout(() => el.remove(), 900);
  }

  public formatMoney(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
    return Math.floor(n).toLocaleString('en-US');
  }

  public updateHud(): void {
    const s = this.sim.save;
    const cashText = `$${this.formatMoney(s.cash)}`;
    this.hudCash.textContent = cashText;
    this.ledgerCash.textContent = cashText;

    const autoRate = this.sim.getAutoCashPerSec();
    this.hudRate.textContent = `Auto: $${autoRate >= 10 ? Math.round(autoRate) : autoRate.toFixed(1)}/s`;

    const pct = this.sim.getFillPercent();
    this.hudPitTier.textContent = `PIT TIER ${s.pitTier}`;
    this.hudFillPct.textContent = `${pct.toFixed(1)}%`;
    this.hudFillBar.style.width = `${pct}%`;

    const isRain = this.sim.weather === 'rain';
    this.hudWeather.classList.toggle('storm', isRain);
    if (isRain) {
      const slow = this.sim.getRainSlowdownPct();
      this.hudWeather.innerHTML = `<span>HEAVY RAIN · SLICK</span><span>-${slow}% DROP SPEED</span>`;
    } else {
      this.hudWeather.innerHTML = `<span>CLEAR SKIES</span><span>DROP SPEED 100%</span>`;
    }

    for (const slot of this.toolSlots) {
      const id = slot.dataset.tool as ToolId;
      slot.classList.toggle('selected', id === s.activeTool);
      const tierEl = document.getElementById(`tool-tier-${id}`);
      if (tierEl) tierEl.textContent = `Lv.${s.toolLevels[id] ?? 1}`;
    }

    if (this.ledgerOpen) {
      this.refreshLedgerAffordability();
    }
  }

  private refreshLedgerAffordability(): void {
    const cash = this.sim.save.cash;
    const buttons = this.ledgerBody.querySelectorAll<HTMLButtonElement>('button[data-cost]');
    for (const btn of buttons) {
      const cost = Number(btn.dataset.cost);
      if (Number.isFinite(cost)) {
        btn.disabled = cash < cost;
      }
    }
  }

  public renderLedger(): void {
    this.ledgerBody.innerHTML = '';
    const s = this.sim.save;

    if (this.activeTab === 'automation') {
      for (const def of AUTOMATIONS) {
        const lvl = s.automationLevels[def.id] ?? 0;
        const maxed = lvl >= def.maxLevel;
        const cost = this.sim.getAutomationCost(def.id);
        const rate = (def.baseDropsPerSec * (1 + Math.max(0, lvl - 1) * 0.42)).toFixed(1);
        const card = this.createCard(
          def.name,
          lvl === 0 ? 'UNBUILT' : `LV.${lvl}/${def.maxLevel}`,
          def.description,
          lvl === 0
            ? `Installs Bay #${def.bayIndex + 1} (${def.baseDropsPerSec.toFixed(1)} drops/s)`
            : `Active Bay #${def.bayIndex + 1} · ${rate} drops/s · ${def.valueMultiplier}x value`,
          maxed ? 'MAX LEVEL' : lvl === 0 ? `BUILD · $${this.formatMoney(cost)}` : `UPGRADE · $${this.formatMoney(cost)}`,
          cost,
          maxed,
          () => this.hooks.onBuyAutomation(def.id)
        );
        this.ledgerBody.appendChild(card);
      }
    } else if (this.activeTab === 'materials') {
      for (const def of MATERIALS) {
        const owned = s.unlockedMaterials.includes(def.id);
        const card = this.createCard(
          def.name,
          owned ? 'UNLOCKED' : 'DELIVERY',
          def.description,
          `Base Payout: $${def.cashValue}/item · Pit Fill: +${def.fillAmount}`,
          owned ? 'ACTIVE IN LOADS' : `UNLOCK · $${this.formatMoney(def.cost)}`,
          def.cost,
          owned,
          () => this.hooks.onBuyMaterial(def.id)
        );
        this.ledgerBody.appendChild(card);
      }
    } else {
      for (const def of TOOL_UPGRADES) {
        const lvl = s.toolLevels[def.id] ?? 1;
        const maxed = lvl >= def.maxLevel;
        const cost = this.sim.getToolCost(def.id);
        const tierName = def.tierNames[Math.min(lvl - 1, def.tierNames.length - 1)];
        const card = this.createCard(
          `${def.name}`,
          `LV.${lvl}/${def.maxLevel}`,
          def.description,
          `Current: ${tierName}`,
          maxed ? 'MAX TIER' : `UPGRADE · $${this.formatMoney(cost)}`,
          cost,
          maxed,
          () => this.hooks.onBuyToolUpgrade(def.id)
        );
        this.ledgerBody.appendChild(card);
      }
      for (const def of GEAR_UPGRADES) {
        const lvl = s.gearLevels[def.id] ?? 0;
        const maxed = lvl >= def.maxLevel;
        const cost = this.sim.getGearCost(def.id);
        const statText =
          def.id === 'rainGear'
            ? `Rain Slowdown: -${this.sim.getRainSlowdownPct()}% in storms`
            : `Cash Multiplier: ${this.sim.getValueMultiplier().toFixed(2)}x`;
        const card = this.createCard(
          def.name,
          `LV.${lvl}/${def.maxLevel}`,
          def.description,
          statText,
          maxed ? 'MAX LEVEL' : `BUY · $${this.formatMoney(cost)}`,
          cost,
          maxed,
          () => this.hooks.onBuyGearUpgrade(def.id)
        );
        this.ledgerBody.appendChild(card);
      }
    }
  }

  private createCard(
    title: string,
    badge: string,
    desc: string,
    stat: string,
    btnText: string,
    cost: number,
    maxed: boolean,
    onClick: () => void
  ): HTMLElement {
    const card = document.createElement('div');
    card.className = maxed ? 'upgrade-card maxed' : 'upgrade-card';

    card.innerHTML = `
      <div>
        <div class="upgrade-top">
          <div class="upgrade-name">${title}</div>
          <div class="upgrade-lvl">${badge}</div>
        </div>
        <div class="upgrade-desc">${desc}</div>
      </div>
      <div>
        <div class="upgrade-stat">${stat}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'upgrade-buy-btn';
    btn.textContent = btnText;
    if (maxed) {
      btn.disabled = true;
    } else {
      btn.dataset.cost = String(cost);
      btn.disabled = this.sim.save.cash < cost;
      btn.addEventListener('click', () => {
        onClick();
        this.renderLedger();
      });
    }
    card.appendChild(btn);
    return card;
  }
}
