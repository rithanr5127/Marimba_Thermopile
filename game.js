/* ==========================================================================
   MARIMBA THERMOPILE — Core 2D Simulation & Canvas Engine
   Pure Vanilla JavaScript + HTML5 Canvas API (No External Libraries)
   ========================================================================== */

(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // Constants & Configuration
  // --------------------------------------------------------------------------
  const WORLD_W = 1280;
  const WORLD_H = 720;

  const STAGE = {
    left: 118,
    right: 1030,
    top: 162,
    bottom: 536,
    doorX: 1066,
    doorY: 148,
    doorW: 172,
    doorH: 430,
    hearthY: 596
  };

  const AMBIENT_TEMP_C = 24;
  const MAX_NODE_TEMP_C = 260;

  const STATES = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    WIN: 'WIN',
    LOSE: 'LOSE'
  };

  const VALID_TRANSITIONS = {
    [STATES.MENU]: new Set([STATES.MENU, STATES.PLAYING]),
    [STATES.PLAYING]: new Set([STATES.PLAYING, STATES.PAUSED, STATES.WIN, STATES.LOSE, STATES.MENU]),
    [STATES.PAUSED]: new Set([STATES.PAUSED, STATES.PLAYING, STATES.MENU]),
    [STATES.WIN]: new Set([STATES.WIN, STATES.PLAYING, STATES.MENU]),
    [STATES.LOSE]: new Set([STATES.LOSE, STATES.PLAYING, STATES.MENU])
  };

  // Marimba pentatonic frequencies (Hz) from bass (bottom rail) to treble (top rail)
  const RAIL_FREQUENCIES = [220.0, 261.63, 293.66, 329.63, 392.0];

  const LEVELS = [
    {
      id: 0,
      code: '01',
      name: 'Introductory Amphitheater',
      difficulty: 'INTRODUCTORY',
      difficultyClass: '',
      mechanicSpec: 'No Dampeners',
      barTheme: 'gold',
      cardDescription: '1 metallic rail · 2 thermopile nodes · 100 TH goal. Harvest heat gradients from cooling embers to power the auxiliary door.',
      objective: 'Harvest heat gradients to power the Auxiliary Door (100 TH)',
      railCount: 1,
      colCount: 9,
      energyTarget: 100,
      ambientCoolRate: 0.14,
      stabilityDecayPerShort: 14,
      stabilityRecovery: 4.5,
      baseHarvestRate: 4.2,
      synergyMultiplier: 1.45,
      hasDampeners: false,
      dampenerBpm: 0,
      initialNodes: [
        { polarity: 1, rail: 0, col: 0 },
        { polarity: -1, rail: 0, col: 8 }
      ],
      hearths: [
        { col: 2.0, width: 1.35, maxHeat: 65, driftAmp: 0.0, driftSpeed: 0.0, phase: 0.0 },
        { col: 4.5, width: 1.45, maxHeat: 65, driftAmp: 0.0, driftSpeed: 0.0, phase: 1.2 },
        { col: 6.5, width: 1.35, maxHeat: 65, driftAmp: 0.0, driftSpeed: 0.0, phase: 2.4 }
      ]
    },
    {
      id: 1,
      code: '02',
      name: 'Advanced Percussion Amphitheater',
      difficulty: 'OFF-BEAT HAZARDS',
      difficultyClass: 'advanced',
      mechanicSpec: '76 BPM Clamps',
      barTheme: 'cyan',
      cardDescription: '5 metallic rails · 6 thermopile nodes · 180 TH goal. Evade off-beat acoustic dampeners without touching identical charges on any rail.',
      objective: 'Power Auxiliary Door (180 TH) while evading off-beat dampeners',
      railCount: 5,
      colCount: 9,
      energyTarget: 180,
      ambientCoolRate: 0.24,
      stabilityDecayPerShort: 19,
      stabilityRecovery: 3.2,
      baseHarvestRate: 3.8,
      synergyMultiplier: 1.75,
      hasDampeners: true,
      dampenerBpm: 76,
      initialNodes: [
        { polarity: 1, rail: 0, col: 1 },
        { polarity: -1, rail: 0, col: 7 },
        { polarity: 1, rail: 1, col: 3 },
        { polarity: -1, rail: 2, col: 5 },
        { polarity: 1, rail: 3, col: 6 },
        { polarity: -1, rail: 4, col: 2 }
      ],
      hearths: [
        { col: 1.5, width: 1.25, maxHeat: 75, driftAmp: 0.95, driftSpeed: 0.34, phase: 0.0 },
        { col: 3.6, width: 1.30, maxHeat: 75, driftAmp: 1.15, driftSpeed: 0.29, phase: 1.6 },
        { col: 5.8, width: 1.30, maxHeat: 75, driftAmp: 1.10, driftSpeed: 0.32, phase: 3.3 },
        { col: 7.4, width: 1.20, maxHeat: 75, driftAmp: 0.80, driftSpeed: 0.38, phase: 4.9 }
      ]
    },
    {
      id: 2,
      code: '03',
      name: 'Harmonic Ember Gallery',
      difficulty: 'STAGGERED · 84 BPM',
      difficultyClass: 'gallery',
      mechanicSpec: 'Migrating Hearths',
      barTheme: 'ember',
      cardDescription: '5 metallic rails · 6 thermopile nodes · 230 TH goal. Harvest 5 migrating ember hearths while evading staggered off-beat dampeners.',
      objective: 'Power Auxiliary Door (230 TH) across 5 migrating hearths & staggered dampeners',
      railCount: 5,
      colCount: 9,
      energyTarget: 230,
      ambientCoolRate: 0.22,
      stabilityDecayPerShort: 20,
      stabilityRecovery: 3.0,
      baseHarvestRate: 4.1,
      synergyMultiplier: 1.8,
      hasDampeners: true,
      dampenerBpm: 84,
      dampenerStaggered: true,
      galleryTheme: true,
      initialNodes: [
        { polarity: 1, rail: 0, col: 1 },
        { polarity: -1, rail: 0, col: 7 },
        { polarity: 1, rail: 1, col: 3 },
        { polarity: -1, rail: 2, col: 5 },
        { polarity: 1, rail: 3, col: 2 },
        { polarity: -1, rail: 4, col: 6 }
      ],
      hearths: [
        { col: 1.3, width: 1.18, maxHeat: 70, driftAmp: 0.85, driftSpeed: 0.22, phase: 0.0, migrationMode: 'slow_glide' },
        { col: 3.1, width: 1.20, maxHeat: 70, driftAmp: 1.10, driftSpeed: 0.42, phase: 0.8, migrationMode: 'interval_reverse', reversePeriod: 4.5 },
        { col: 4.5, width: 1.26, maxHeat: 70, driftAmp: 1.35, driftSpeed: 0.36, phase: 1.57, migrationMode: 'slow_glide' },
        { col: 5.9, width: 1.20, maxHeat: 70, driftAmp: 1.10, driftSpeed: 0.42, phase: 2.6, migrationMode: 'interval_reverse', reversePeriod: 4.5 },
        { col: 7.7, width: 1.18, maxHeat: 70, driftAmp: 0.85, driftSpeed: 0.22, phase: 3.14, migrationMode: 'slow_glide' }
      ]
    },
    {
      id: 3,
      code: '04',
      name: 'Resonance Storm Foundry',
      difficulty: 'STORM FOUNDRY · 92 BPM',
      difficultyClass: 'foundry',
      mechanicSpec: 'Thermal Vent Pulses',
      barTheme: 'bronze-storm',
      cardDescription: '5 metallic rails · 6 thermopile nodes · 280 TH goal. Evade pulsing thermal vents and alternating dampener lanes.',
      objective: 'Power Auxiliary Door (280 TH) across thermal vents & alternating dampener lanes',
      railCount: 5,
      colCount: 9,
      energyTarget: 280,
      ambientCoolRate: 0.20,
      stabilityDecayPerShort: 21,
      stabilityRecovery: 2.8,
      baseHarvestRate: 4.5,
      synergyMultiplier: 1.85,
      hasDampeners: true,
      dampenerBpm: 92,
      dampenerAlternatingLanes: true,
      hasThermalVents: true,
      foundryTheme: true,
      initialNodes: [
        { polarity: 1, rail: 0, col: 1 },
        { polarity: -1, rail: 0, col: 7 },
        { polarity: 1, rail: 1, col: 3 },
        { polarity: -1, rail: 2, col: 5 },
        { polarity: 1, rail: 3, col: 2 },
        { polarity: -1, rail: 4, col: 6 }
      ],
      hearths: [
        { col: 1.4, width: 1.20, maxHeat: 80, driftAmp: 0.90, driftSpeed: 0.26, phase: 0.0, migrationMode: 'slow_glide' },
        { col: 3.2, width: 1.22, maxHeat: 80, driftAmp: 1.15, driftSpeed: 0.44, phase: 0.6, migrationMode: 'interval_reverse', reversePeriod: 4.0 },
        { col: 4.6, width: 1.28, maxHeat: 80, driftAmp: 1.30, driftSpeed: 0.34, phase: 1.4, migrationMode: 'slow_glide' },
        { col: 6.0, width: 1.22, maxHeat: 80, driftAmp: 1.15, driftSpeed: 0.44, phase: 2.3, migrationMode: 'interval_reverse', reversePeriod: 4.0 },
        { col: 7.6, width: 1.20, maxHeat: 80, driftAmp: 0.90, driftSpeed: 0.26, phase: 3.0, migrationMode: 'slow_glide' }
      ]
    },
    {
      id: 4,
      code: '05',
      name: 'Grand Thermopile Crucible',
      difficulty: 'CRUCIBLE · 100 BPM',
      difficultyClass: 'crucible',
      mechanicSpec: 'Thermal Surge Cycles',
      barTheme: 'crucible-gold',
      cardDescription: '5 metallic rails · 6 nodes · 340 TH master goal. Master 6 migrating hearths, thermal surge cycles, and overlapping dampener waves.',
      objective: 'Power Grand Vault Door (340 TH) through thermal surges & overlapping 100 BPM dampeners',
      railCount: 5,
      colCount: 9,
      energyTarget: 340,
      ambientCoolRate: 0.18,
      stabilityDecayPerShort: 22,
      stabilityRecovery: 2.7,
      baseHarvestRate: 4.8,
      synergyMultiplier: 1.9,
      hasDampeners: true,
      dampenerBpm: 100,
      dampenerOverlapping: true,
      hasThermalSurges: true,
      crucibleTheme: true,
      initialNodes: [
        { polarity: 1, rail: 0, col: 1 },
        { polarity: -1, rail: 0, col: 7 },
        { polarity: 1, rail: 1, col: 3 },
        { polarity: -1, rail: 2, col: 5 },
        { polarity: 1, rail: 3, col: 2 },
        { polarity: -1, rail: 4, col: 6 }
      ],
      hearths: [
        { col: 1.0, width: 1.15, maxHeat: 80, driftAmp: 0.70, driftSpeed: 0.25, phase: 0.0, migrationMode: 'slow_glide' },
        { col: 2.4, width: 1.16, maxHeat: 80, driftAmp: 0.95, driftSpeed: 0.45, phase: 0.4, migrationMode: 'interval_reverse', reversePeriod: 3.8 },
        { col: 3.9, width: 1.18, maxHeat: 80, driftAmp: 1.15, driftSpeed: 0.34, phase: 1.2, migrationMode: 'counter_harmonic' },
        { col: 5.1, width: 1.18, maxHeat: 80, driftAmp: 1.15, driftSpeed: 0.34, phase: 4.34, migrationMode: 'counter_harmonic' },
        { col: 6.6, width: 1.16, maxHeat: 80, driftAmp: 0.95, driftSpeed: 0.45, phase: 2.3, migrationMode: 'interval_reverse', reversePeriod: 3.8 },
        { col: 8.0, width: 1.15, maxHeat: 80, driftAmp: 0.70, driftSpeed: 0.25, phase: 3.14, migrationMode: 'slow_glide' }
      ]
    }
  ];

  // --------------------------------------------------------------------------
  // DOM References
  // --------------------------------------------------------------------------
  const dom = {
    container: document.getElementById('game-container'),
    srAnnouncer: document.getElementById('sr-announcer'),
    canvas: document.getElementById('game-canvas'),
    hud: document.getElementById('game-hud'),
    hudFooter: document.getElementById('hud-footer'),
    levelNum: document.getElementById('hud-level-num'),
    networkStatus: document.getElementById('hud-network-status'),
    levelName: document.getElementById('hud-level-name'),
    levelObjective: document.getElementById('hud-level-objective'),
    nodeStrip: document.getElementById('node-status-strip'),
    energyFill: document.getElementById('hud-energy-fill'),
    energyValue: document.getElementById('hud-energy-value'),
    stabilityFill: document.getElementById('hud-stability-fill'),
    stabilityValue: document.getElementById('hud-stability-value'),
    emberFill: document.getElementById('hud-ember-fill'),
    emberValue: document.getElementById('hud-ember-value'),
    alertBanner: document.getElementById('hud-alert-banner'),
    homeScreen: document.getElementById('home-screen'),
    btnHomePlay: document.getElementById('btn-home-play'),
    btnBackHome: document.getElementById('btn-back-home'),
    homePlayerName: document.getElementById('home-player-name'),
    homePlayerNameInput: document.getElementById('home-player-name-input'),
    btnEditPlayerName: document.getElementById('btn-edit-player-name'),
    homePlayerRank: document.getElementById('home-player-rank'),
    homeStatGames: document.getElementById('home-stat-games'),
    homeStatWins: document.getElementById('home-stat-wins'),
    homeStatAwards: document.getElementById('home-stat-awards'),
    homeStatChambers: document.getElementById('home-stat-chambers'),
    homeProgressPct: document.getElementById('home-progress-pct'),
    homeProgressFill: document.getElementById('home-progress-fill'),
    mainMenu: document.getElementById('main-menu'),
    instructionsPanel: document.getElementById('instructions-panel'),
    pauseOverlay: document.getElementById('pause-overlay'),
    completionOverlay: document.getElementById('completion-overlay'),
    completionCard: document.getElementById('completion-card'),
    completionEyebrow: document.getElementById('completion-eyebrow'),
    completionTitle: document.getElementById('completion-title'),
    completionMessage: document.getElementById('completion-message'),
    statEnergy: document.getElementById('stat-energy'),
    statStability: document.getElementById('stat-stability'),
    statTime: document.getElementById('stat-time'),
    btnPlay: document.getElementById('btn-play'),
    btnHowToPlay: document.getElementById('btn-how-to-play'),
    btnCloseInstructions: document.getElementById('btn-close-instructions'),
    btnInstructionsStart: document.getElementById('btn-instructions-start'),
    btnFlipPolarity: document.getElementById('btn-flip-polarity'),
    btnHudHelp: document.getElementById('btn-hud-help'),
    btnPause: document.getElementById('btn-pause'),
    btnRestart: document.getElementById('btn-restart'),
    btnMute: document.getElementById('btn-mute'),
    btnMenuMute: document.getElementById('btn-menu-mute'),
    muteIcon: document.getElementById('mute-icon'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),
    btnNextLevel: document.getElementById('btn-next-level'),
    btnNextLevelLabel: document.getElementById('btn-next-level-label'),
    btnCompletionRestart: document.getElementById('btn-completion-restart'),
    btnCompletionMenu: document.getElementById('btn-completion-menu'),
    btnCompletionAwards: document.getElementById('btn-completion-awards'),
    btnSettings: document.getElementById('btn-settings'),
    btnPauseSettings: document.getElementById('btn-pause-settings'),
    btnCompletionSettings: document.getElementById('btn-completion-settings'),
    settingsPanel: document.getElementById('settings-panel'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    btnSettingsDone: document.getElementById('btn-settings-done'),
    btnResetSettings: document.getElementById('btn-reset-settings'),
    settingSoundEnabled: document.getElementById('setting-sound-enabled'),
    settingMusicEnabled: document.getElementById('setting-music-enabled'),
    settingMasterVolume: document.getElementById('setting-master-volume'),
    settingMasterVolumeVal: document.getElementById('setting-master-volume-val'),
    settingSfxVolume: document.getElementById('setting-sfx-volume'),
    settingSfxVolumeVal: document.getElementById('setting-sfx-volume-val'),
    settingVfxQuality: document.getElementById('setting-vfx-quality'),
    settingScreenShake: document.getElementById('setting-screen-shake'),
    settingAnimIntensity: document.getElementById('setting-anim-intensity'),
    settingMotionNote: document.getElementById('setting-motion-note'),
    settingHighContrast: document.getElementById('setting-high-contrast'),
    settingLargeText: document.getElementById('setting-large-text'),
    settingTouchAssist: document.getElementById('setting-touch-assist'),
    settingKeyHints: document.getElementById('setting-key-hints'),
    toastStack: document.getElementById('achievement-toast-stack'),
    btnAchievements: document.getElementById('btn-achievements'),
    menuAwardsLabel: document.getElementById('menu-awards-label'),
    achievementsPanel: document.getElementById('achievements-panel'),
    btnCloseAchievements: document.getElementById('btn-close-achievements'),
    btnAchievementsDone: document.getElementById('btn-achievements-done'),
    achRankValue: document.getElementById('ach-rank-value'),
    achCountValue: document.getElementById('ach-count-value'),
    achScoreValue: document.getElementById('ach-score-value'),
    achTierBronze: document.getElementById('ach-tier-bronze'),
    achTierSilver: document.getElementById('ach-tier-silver'),
    achTierGold: document.getElementById('ach-tier-gold'),
    achTierSpecial: document.getElementById('ach-tier-special'),
    achFilterAll: document.getElementById('ach-filter-all'),
    achFilterUnlocked: document.getElementById('ach-filter-unlocked'),
    achFilterLocked: document.getElementById('ach-filter-locked'),
    achievementsGrid: document.getElementById('achievements-grid'),
    btnAnalytics: document.getElementById('btn-analytics'),
    analyticsPanel: document.getElementById('analytics-panel'),
    btnCloseAnalytics: document.getElementById('btn-close-analytics'),
    btnAnalyticsDone: document.getElementById('btn-analytics-done'),
    btnCompletionAnalytics: document.getElementById('btn-completion-analytics'),
    anaGamesPlayed: document.getElementById('ana-games-played'),
    anaPlaytime: document.getElementById('ana-playtime'),
    anaWinLoss: document.getElementById('ana-win-loss'),
    anaWinRate: document.getElementById('ana-win-rate'),
    anaBestScore: document.getElementById('ana-best-score'),
    anaBestGrade: document.getElementById('ana-best-grade'),
    anaTotalEnergy: document.getElementById('ana-total-energy'),
    anaHarvestRate: document.getElementById('ana-harvest-rate'),
    anaShortsCount: document.getElementById('ana-shorts-count'),
    anaStabilityLost: document.getElementById('ana-stability-lost'),
    anaSynergyEff: document.getElementById('ana-synergy-eff'),
    anaUptimeEff: document.getElementById('ana-uptime-eff'),
    anaDonutFail: document.getElementById('ana-donut-fail'),
    anaDonutWin: document.getElementById('ana-donut-win'),
    anaDonutPct: document.getElementById('ana-donut-pct'),
    anaLevelBars: document.getElementById('ana-level-bars'),
    anaEffSynergyVal: document.getElementById('ana-eff-synergy-val'),
    anaEffSynergyBar: document.getElementById('ana-eff-synergy-bar'),
    anaEffUptimeVal: document.getElementById('ana-eff-uptime-val'),
    anaEffUptimeBar: document.getElementById('ana-eff-uptime-bar'),
    anaEffCleanVal: document.getElementById('ana-eff-clean-val'),
    anaEffCleanBar: document.getElementById('ana-eff-clean-bar'),
    anaHistoryChart: document.getElementById('ana-history-chart'),
    anaHistoryList: document.getElementById('ana-history-list'),
    btnResetStats: document.getElementById('btn-reset-stats'),
    statsResetConfirm: document.getElementById('stats-reset-confirm'),
    btnConfirmResetStats: document.getElementById('btn-confirm-reset-stats'),
    btnCancelResetStats: document.getElementById('btn-cancel-reset-stats'),
    stateCurtain: document.getElementById('state-curtain'),
    introSequence: document.getElementById('intro-sequence'),
    btnSkipIntro: document.getElementById('btn-skip-intro'),
    btnReplayIntro: document.getElementById('btn-replay-intro'),
    completionSeal: document.getElementById('completion-seal'),
    levelCardsContainer: document.getElementById('level-cards')
  };

  function getLevelCardElements() {
    const merged = [];
    const seen = new Set();
    if (dom.levelCardsContainer && Array.isArray(dom.levelCardsContainer.children)) {
      for (const child of dom.levelCardsContainer.children) {
        if (!seen.has(child)) {
          seen.add(child);
          merged.push(child);
        }
      }
    }
    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      const queried = document.querySelectorAll('.level-card');
      if (queried) {
        for (const el of queried) {
          if (!seen.has(el)) {
            seen.add(el);
            merged.push(el);
          }
        }
      }
    }
    return merged;
  }

  function selectMenuLevel(idx, shouldLoad = true) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= LEVELS.length) return;
    sim.selectedLevelIndex = idx;
    const cards = getLevelCardElements();
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const cardIdx = Number(card && card.dataset ? card.dataset.level : -1);
      const sel = cardIdx === idx;
      if (card && card.classList) card.classList.toggle('selected', sel);
      setAriaAttr(card, 'aria-pressed', sel);
    }
    if (shouldLoad) loadLevel(idx);
  }

  function buildLevelSelectionCards() {
    if (!dom.levelCardsContainer ||
      typeof dom.levelCardsContainer.replaceChildren !== 'function' ||
      typeof document === 'undefined' ||
      typeof document.createElement !== 'function') {
      return;
    }

    const cards = [];
    for (let i = 0; i < LEVELS.length; i++) {
      const lvl = LEVELS[i];
      const card = document.createElement('button');
      card.type = 'button';
      card.id = `select-level-${i + 1}`;
      card.className = `level-card${lvl.crucibleTheme ? ' level-card-finale' : ''}${i === sim.selectedLevelIndex ? ' selected' : ''}`;
      if (card.dataset) card.dataset.level = String(lvl.id);
      if (typeof card.setAttribute === 'function') {
        card.setAttribute('data-level', String(lvl.id));
        card.setAttribute('aria-pressed', i === sim.selectedLevelIndex ? 'true' : 'false');
      }

      const header = document.createElement('div');
      header.className = 'level-card-header';
      const badge = document.createElement('span');
      badge.className = 'level-badge';
      badge.textContent = lvl.crucibleTheme ? `LEVEL ${lvl.code} · FINALE` : `LEVEL ${lvl.code}`;
      const diff = document.createElement('span');
      diff.className = `difficulty-tag${lvl.difficultyClass ? ' ' + lvl.difficultyClass : ''}`;
      diff.textContent = lvl.difficulty;
      header.appendChild(badge);
      header.appendChild(diff);

      const title = document.createElement('h3');
      title.textContent = lvl.name;

      const desc = document.createElement('p');
      desc.textContent = lvl.cardDescription;

      const specs = document.createElement('div');
      specs.className = 'level-specs';
      const nodeCount = lvl.initialNodes.length;
      const posCount = lvl.initialNodes.filter((n) => n.polarity > 0).length;
      const negCount = nodeCount - posCount;
      const nodeSpec = nodeCount <= 2 ? `${nodeCount} Nodes (+ / −)` : `${nodeCount} Nodes (${posCount}+ / ${negCount}−)`;
      const specItems = [
        `${lvl.railCount} Rail${lvl.railCount === 1 ? '' : 's'}`,
        nodeSpec,
        `${lvl.hearths.length} Hearths · ${lvl.energyTarget} TH`,
        lvl.mechanicSpec
      ];
      for (const label of specItems) {
        const sp = document.createElement('span');
        sp.textContent = label;
        specs.appendChild(sp);
      }

      card.appendChild(header);
      card.appendChild(title);
      card.appendChild(desc);
      card.appendChild(specs);
      cards.push(card);
    }

    dom.levelCardsContainer.replaceChildren(...cards);
  }

  const ctx = dom.canvas ? dom.canvas.getContext('2d') : null;

  function onClick(el, handler) {
    if (el) el.addEventListener('click', handler);
  }

  function blurIfPointerActivated(event, el) {
    if (el && event && event.detail > 0 && typeof el.blur === 'function') {
      el.blur();
    }
  }

  function setAriaAttr(el, name, value) {
    if (el && typeof el.setAttribute === 'function') {
      el.setAttribute(name, String(value));
    }
  }

  function safeFocus(el) {
    if (el && typeof el.focus === 'function') {
      try { el.focus({ preventScroll: true }); } catch (_) { try { el.focus(); } catch (__) {} }
    }
  }

  let lastAnnouncement = '';
  function announce(message) {
    if (!message || message === lastAnnouncement) return;
    lastAnnouncement = message;
    if (dom.srAnnouncer) {
      dom.srAnnouncer.textContent = message;
    }
  }

  // --------------------------------------------------------------------------
  // Web Audio Synthesizer (Marimba Chimes, Energy Pulses, Dampener Ticks)
  // --------------------------------------------------------------------------
  class AcousticSynth {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.enabled = true;
      this.musicEnabled = true;
      this.masterVolume = 1.0;
      this.sfxVolume = 1.0;
      this.lastRawCtxTime = -1;
      this.simTimeAtCtxAnchor = 0;
      this.lastUiClick = -10;
      this.lastPolarityTime = -10;
      this.lastMarimbaTime = -10;
      this.lastShortBuzz = -10;
      this.lastHarvestChime = -10;
      this.lastTickTime = -10;
      this.lastClampTime = -10;
      this.lastVentTime = -10;
      this.activeVoiceEnds = [];
      this.maxVoices = 16;
    }

    getClock() {
      const rawCtx = this.ctx && Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0;
      const simT = Number.isFinite(sim.time) ? sim.time : 0;
      if (rawCtx > this.lastRawCtxTime) {
        this.lastRawCtxTime = rawCtx;
        this.simTimeAtCtxAnchor = simT;
        return rawCtx;
      }
      return rawCtx + Math.max(0, simT - this.simTimeAtCtxAnchor);
    }

    resetFallbackTiming() {
      const rawCtx = this.ctx && Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0;
      if (rawCtx > this.lastRawCtxTime && this.lastRawCtxTime >= 0) {
        this.simTimeAtCtxAnchor = Number.isFinite(sim.time) ? sim.time : 0;
        return;
      }
      this.lastRawCtxTime = -1;
      this.simTimeAtCtxAnchor = 0;
      this.activeVoiceEnds.length = 0;
      this.lastUiClick = -10;
      this.lastPolarityTime = -10;
      this.lastMarimbaTime = -10;
      this.lastShortBuzz = -10;
      this.lastHarvestChime = -10;
      this.lastTickTime = -10;
      this.lastClampTime = -10;
    }

    isReady() {
      return Boolean(
        this.enabled &&
        this.ctx &&
        this.ctx.state === 'running' &&
        typeof this.ctx.createOscillator === 'function' &&
        typeof this.ctx.createGain === 'function'
      );
    }

    pruneVoices(nowClock) {
      for (let i = this.activeVoiceEnds.length - 1; i >= 0; i--) {
        if (this.activeVoiceEnds[i] <= nowClock) {
          this.activeVoiceEnds[i] = this.activeVoiceEnds[this.activeVoiceEnds.length - 1];
          this.activeVoiceEnds.pop();
        }
      }
    }

    ensureMasterGain() {
      if (!this.ctx || typeof this.ctx.createGain !== 'function') return null;
      if (!this.masterGain) {
        try {
          const master = this.ctx.createGain();
          if (master && master.gain && typeof master.connect === 'function') {
            master.gain.setValueAtTime(this.enabled ? this.masterVolume : 0, this.ctx.currentTime || 0);
            master.connect(this.ctx.destination);
            this.masterGain = master;
          }
        } catch (_) {
          this.masterGain = null;
        }
      }
      return this.masterGain;
    }

    unlock() {
      if (!this.enabled || typeof window === 'undefined') return;
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (typeof AudioCtx === 'function') {
            this.ctx = new AudioCtx();
          }
        }
        if (!this.ctx) return;
        this.ensureMasterGain();
        if (this.masterGain && this.masterGain.gain) {
          this.masterGain.gain.setValueAtTime(this.enabled ? this.masterVolume : 0, this.ctx.currentTime || 0);
        }
        if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
          const res = this.ctx.resume();
          if (res && typeof res.catch === 'function') res.catch(() => { });
        }
      } catch (_) {
        this.ctx = null;
        this.masterGain = null;
      }
    }

    suspend() {
      this.activeVoiceEnds.length = 0;
      try {
        if (this.ctx && this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
          const res = this.ctx.suspend();
          if (res && typeof res.catch === 'function') res.catch(() => { });
        }
      } catch (_) { }
    }

    syncMuteControls() {
      if (dom.muteIcon) dom.muteIcon.textContent = this.enabled ? '♪ ON' : '♪ OFF';
      if (dom.btnMenuMute) dom.btnMenuMute.textContent = this.enabled ? 'SOUND: ON' : 'SOUND: OFF';
      const muteLabel = this.enabled ? 'Toggle sound, currently on' : 'Toggle sound, currently muted';
      setAriaAttr(dom.btnMute, 'aria-pressed', this.enabled);
      setAriaAttr(dom.btnMute, 'aria-label', muteLabel);
      setAriaAttr(dom.btnMenuMute, 'aria-pressed', this.enabled);
      setAriaAttr(dom.btnMenuMute, 'aria-label', muteLabel);
      if (dom.settingSoundEnabled) dom.settingSoundEnabled.checked = this.enabled;
    }

    applyVolumeState() {
      try {
        if (this.masterGain && this.masterGain.gain && this.ctx) {
          this.masterGain.gain.setValueAtTime(this.enabled ? this.masterVolume : 0, this.ctx.currentTime || 0);
        }
      } catch (_) { }
    }

    setMasterVolume(norm) {
      const clamped = Number.isFinite(norm) ? Math.max(0, Math.min(1, norm)) : 1;
      this.masterVolume = clamped;
      this.applyVolumeState();
    }

    setSfxVolume(norm) {
      const clamped = Number.isFinite(norm) ? Math.max(0, Math.min(1, norm)) : 1;
      this.sfxVolume = clamped;
    }

    setMusicEnabled(flag) {
      this.musicEnabled = Boolean(flag);
    }

    setEnabled(flag, fromUser = false) {
      const next = Boolean(flag);
      if (this.enabled === next) return;
      this.enabled = next;
      this.syncMuteControls();
      this.applyVolumeState();
      if (this.enabled) {
        if (fromUser) {
          this.unlock();
          this.playUiClick();
        }
      } else {
        this.activeVoiceEnds.length = 0;
      }
    }

    toggle() {
      this.enabled = !this.enabled;
      this.syncMuteControls();
      announce(this.enabled ? 'Sound enabled' : 'Sound muted');
      this.applyVolumeState();
      if (this.enabled) {
        this.unlock();
        this.playUiClick();
      } else {
        this.activeVoiceEnds.length = 0;
      }
      if (typeof settingsStore === 'object' && settingsStore) {
        settingsStore.soundEnabled = this.enabled;
        if (typeof saveSettingsStore === 'function') saveSettingsStore();
      }
    }

    triggerTone({
      type = 'sine',
      freq = 440,
      endFreq = null,
      rampMode = 'exp',
      peakGain = 0.06,
      attack = 0,
      duration = 0.1,
      stopPad = 0.02,
      delay = 0,
      channel = 'sfx'
    }) {
      if (!this.isReady()) return false;
      if (channel === 'music') {
        if (!this.musicEnabled) return false;
      } else if (this.sfxVolume <= 0.001) {
        return false;
      }
      const scaledPeakGain = channel === 'music' ? peakGain : Math.max(0.0009, peakGain * this.sfxVolume);
      const clockNow = this.getClock();
      this.pruneVoices(clockNow);
      if (this.activeVoiceEnds.length >= this.maxVoices) return false;

      try {
        const audioNow = (Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0) + Math.max(0, delay);
        const stopAt = audioNow + duration + stopPad;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        if (!osc || !gain || !osc.frequency || !gain.gain) return false;

        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioNow);
        if (endFreq !== null && endFreq > 0) {
          if (rampMode === 'linear' && typeof osc.frequency.linearRampToValueAtTime === 'function') {
            osc.frequency.linearRampToValueAtTime(endFreq, audioNow + duration);
          } else if (typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
            osc.frequency.exponentialRampToValueAtTime(endFreq, audioNow + duration);
          }
        }

        if (attack > 0) {
          gain.gain.setValueAtTime(0.001, audioNow);
          gain.gain.exponentialRampToValueAtTime(scaledPeakGain, audioNow + attack);
        } else {
          gain.gain.setValueAtTime(scaledPeakGain, audioNow);
        }
        gain.gain.exponentialRampToValueAtTime(0.0008, audioNow + duration);

        const dest = this.ensureMasterGain() || this.ctx.destination;
        osc.connect(gain);
        gain.connect(dest);
        osc.onended = () => {
          try { if (typeof osc.disconnect === 'function') osc.disconnect(); } catch (_) { }
          try { if (typeof gain.disconnect === 'function') gain.disconnect(); } catch (_) { }
        };
        osc.start(audioNow);
        osc.stop(stopAt);

        this.activeVoiceEnds.push(clockNow + Math.max(0, delay) + duration + stopPad);
        return true;
      } catch (_) {
        return false;
      }
    }

    playUiClick() {
      const clockNow = this.getClock();
      if (clockNow - this.lastUiClick < 0.04) return;
      if (this.triggerTone({
        type: 'triangle',
        freq: 520,
        endFreq: 280,
        peakGain: 0.055,
        duration: 0.055,
        stopPad: 0.005
      })) {
        this.lastUiClick = clockNow;
      }
    }

    playPolarityFlip() {
      const clockNow = this.getClock();
      if (clockNow - this.lastPolarityTime < 0.05) return;
      if (this.triggerTone({
        type: 'sine',
        freq: 420,
        endFreq: 640,
        peakGain: 0.075,
        duration: 0.09,
        stopPad: 0.01
      })) {
        this.lastPolarityTime = clockNow;
      }
    }

    playHarvestPulse(synergy = false) {
      const clockNow = this.getClock();
      if (clockNow - this.lastHarvestChime < 0.28) return;
      if (this.triggerTone({
        type: 'sine',
        freq: synergy ? 784.0 : 587.33,
        peakGain: 0.032,
        attack: 0.012,
        duration: 0.18,
        stopPad: 0.02
      })) {
        this.lastHarvestChime = clockNow;
      }
    }

    playDoorUnlock() {
      this.triggerTone({
        type: 'triangle',
        freq: 140,
        endFreq: 280,
        peakGain: 0.09,
        duration: 0.42,
        stopPad: 0.02
      });
    }

    playDefeatTone() {
      [329.63, 261.63, 196.0].forEach((freq, i) => {
        this.triggerTone({
          type: 'triangle',
          freq,
          peakGain: 0.08,
          duration: 0.36,
          stopPad: 0.02,
          delay: i * 0.11
        });
      });
    }

    playMarimba(railIndex, railCount, gainVal = 0.14, colOffset = 0) {
      const clockNow = this.getClock();
      if (clockNow - this.lastMarimbaTime < 0.05) return;
      const pitchIdx = Math.max(0, Math.min(RAIL_FREQUENCIES.length - 1, railCount - 1 - railIndex));
      const baseFreq = RAIL_FREQUENCIES[pitchIdx];
      // For single-rail Level 1, shift pitch subtly by column like marimba bars
      const freq = railCount === 1 ? baseFreq * Math.pow(2, (colOffset % 5) / 12) : baseFreq;

      const playedBase = this.triggerTone({
        type: 'sine',
        freq,
        peakGain: gainVal,
        attack: 0.012,
        duration: 0.42,
        stopPad: 0.03
      });
      if (playedBase) {
        this.lastMarimbaTime = clockNow;
        this.triggerTone({
          type: 'triangle',
          freq: freq * 4,
          peakGain: gainVal * 0.35,
          duration: 0.09,
          stopPad: 0.03
        });
      }
    }

    playShortWarning() {
      const clockNow = this.getClock();
      if (clockNow - this.lastShortBuzz < 0.65) return;
      if (this.triggerTone({
        type: 'sawtooth',
        freq: 118,
        endFreq: 84,
        rampMode: 'linear',
        peakGain: 0.055,
        duration: 0.2,
        stopPad: 0.02
      })) {
        this.lastShortBuzz = clockNow;
      }
    }

    playDampenerTick(beatIndex = 0) {
      const clockNow = this.getClock();
      if (clockNow - this.lastTickTime < 0.12) return;
      if (this.triggerTone({
        type: 'triangle',
        freq: beatIndex === 0 ? 480 : 390,
        endFreq: 220,
        peakGain: 0.035,
        duration: 0.05,
        stopPad: 0.01
      })) {
        this.lastTickTime = clockNow;
      }
    }

    playDampenerClamp() {
      const clockNow = this.getClock();
      if (clockNow - this.lastClampTime < 0.18) return;
      if (this.triggerTone({
        type: 'triangle',
        freq: 155,
        endFreq: 62,
        peakGain: 0.11,
        duration: 0.12,
        stopPad: 0.01
      })) {
        this.lastClampTime = clockNow;
      }
    }

    playVentPulse() {
      const clockNow = this.getClock();
      if (clockNow - this.lastVentTime < 0.45) return;
      if (this.triggerTone({
        type: 'sawtooth',
        freq: 190,
        endFreq: 105,
        rampMode: 'linear',
        peakGain: 0.042,
        attack: 0.03,
        duration: 0.22,
        stopPad: 0.02
      })) {
        this.lastVentTime = clockNow;
      }
    }

    playVictoryChord() {
      [0, 1, 2, 4].forEach((idx, i) => {
        this.triggerTone({
          type: 'sine',
          freq: RAIL_FREQUENCIES[idx],
          peakGain: 0.12,
          attack: 0.02,
          duration: 0.8,
          stopPad: 0.05,
          delay: i * 0.085
        });
      });
    }

    playAchievementUnlock(tier = 'bronze') {
      const patterns = {
        bronze: [392.0, 523.25],
        silver: [392.0, 523.25, 659.25],
        gold: [392.0, 523.25, 659.25, 784.0],
        special: [440.0, 554.37, 659.25, 784.0, 880.0]
      };
      const notes = patterns[tier] || patterns.bronze;
      notes.forEach((freq, i) => {
        this.triggerTone({
          type: tier === 'special' ? 'triangle' : 'sine',
          freq,
          peakGain: 0.085,
          attack: 0.012,
          duration: 0.34,
          stopPad: 0.03,
          delay: i * 0.065
        });
      });
    }

    playAmbientPadNote(stepIndex = 0) {
      if (!this.musicEnabled || !this.isReady()) return;
      const roots = [130.81, 146.83, 164.81, 196.0];
      const fifths = [196.0, 220.0, 246.94, 293.66];
      const idx = Math.abs(Math.floor(stepIndex)) % roots.length;
      this.triggerTone({
        type: 'sine',
        freq: roots[idx],
        peakGain: 0.018,
        attack: 0.35,
        duration: 2.2,
        stopPad: 0.1,
        channel: 'music'
      });
      this.triggerTone({
        type: 'sine',
        freq: fifths[idx],
        peakGain: 0.012,
        attack: 0.45,
        duration: 2.1,
        stopPad: 0.1,
        delay: 0.18,
        channel: 'music'
      });
    }
  }

  const audio = new AcousticSynth();

  // --------------------------------------------------------------------------
  // Simulation State
  // --------------------------------------------------------------------------
  const sim = {
    state: STATES.MENU,
    selectedLevelIndex: 0,
    level: LEVELS[0],
    time: 0,
    elapsedPlayTime: 0,
    doorEnergy: 0,
    doorPulse: 0,
    doorOpenProgress: 0,
    stability: 100,
    emberRemaining: 100,
    totalAvailableHeat: 0,
    networkHarvestRate: 0,
    sessionEnded: false,
    lastStabilityPenaltyCause: '',
    pausedByInstructions: false,
    pausedBySettings: false,
    musicClock: 0,
    musicStep: 0,

    // Entities
    nodes: [],
    hearths: [],
    rails: [],
    colPositions: [],
    dampeners: [],
    dampenerClock: 0,
    dampenerBeatPhase: 0,
    dampenerCycleNorm: 0,
    dampenerLastBeat: -1,
    dampenerPhaseState: 'TELEGRAPH',
    dampenerGroupState: ['TELEGRAPH', 'RELEASE'],
    thermalVents: [],
    ventCycleIndex: 0,
    thermalSurge: {
      phase: 'CALM',
      timer: 4.5,
      duration: 4.5,
      multiplier: 1.0,
      intensity: 0
    },
    lastHudKey: '',

    // Cinematic & Camera State
    introTimer: 0,
    levelBannerTimer: 0,
    cameraShake: 0,
    cameraZoom: 1,
    doorCelebrationTimer: 0,
    defeatAnimTimer: 0,
    curtainTimer: 0,

    // Particles
    embers: [],
    energyStreams: [],
    sparks: [],
    ambientDust: [],

    // Input & Interaction
    selectedNodeId: 0,
    draggingNodeId: null,
    activePointerId: null,
    hoveredNodeId: null,
    pointerWorld: { x: 0, y: 0 },
    dragOffset: { x: 0, y: 0 },

    // Viewport transform & cached rect
    view: {
      cssW: 1280,
      cssH: 720,
      dpr: 1,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      hudTopInset: 0,
      canvasRect: null
    }
  };

  const renderCache = {
    bgGrad: null,
    bgW: 0,
    bgH: 0,
    staticCanvas: null,
    staticDpr: 0,
    staticRailCount: -1,
    staticTheme: '',
    staticDirty: true,
    orbNormal: null,
    orbSynergy: null,
    emberGlowSprite: null,
    goldGlowSprite: null,
    nodeShellPos: null,
    nodeShellNeg: null,
    nodeShellShort: null,
    nodeCoreSprite: null,
    doorFrameGrad: null,
    doorLeafGrad: null,
    railYs: [],
    railYsCount: 0,
    particleLimits: { embers: 54, streams: 80, sparks: 72 },
    activeCols: []
  };

  const EMBER_CORE_PALETTE = Array.from({ length: 16 }, (_, idx) => {
    const g = Math.round(90 + (idx / 15) * 110);
    return `rgb(255, ${g}, 24)`;
  });

  let prefersReducedMotion = false;
  let motionMediaQuery = null;
  let onMotionChangeHandler = null;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      motionMediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      prefersReducedMotion = Boolean(motionMediaQuery && motionMediaQuery.matches);
      onMotionChangeHandler = (ev) => {
        prefersReducedMotion = Boolean(ev && ev.matches);
        if (typeof applySettings === 'function') applySettings(false);
      };
      if (motionMediaQuery && typeof motionMediaQuery.addEventListener === 'function') {
        motionMediaQuery.addEventListener('change', onMotionChangeHandler);
      } else if (motionMediaQuery && typeof motionMediaQuery.addListener === 'function') {
        motionMediaQuery.addListener(onMotionChangeHandler);
      }
    } catch (_) { }
  }

  const SETTINGS_KEY = 'marimba_thermopile_settings_v1';
  const DEFAULT_SETTINGS = Object.freeze({
    soundEnabled: true,
    musicEnabled: true,
    masterVolume: 100,
    sfxVolume: 100,
    vfxQuality: 'high',
    screenShake: true,
    animIntensity: 'full',
    highContrast: false,
    largeText: false,
    touchAssist: false,
    showKeyHints: true
  });

  function createDefaultSettings() {
    return {
      soundEnabled: DEFAULT_SETTINGS.soundEnabled,
      musicEnabled: DEFAULT_SETTINGS.musicEnabled,
      masterVolume: DEFAULT_SETTINGS.masterVolume,
      sfxVolume: DEFAULT_SETTINGS.sfxVolume,
      vfxQuality: DEFAULT_SETTINGS.vfxQuality,
      screenShake: DEFAULT_SETTINGS.screenShake,
      animIntensity: DEFAULT_SETTINGS.animIntensity,
      highContrast: DEFAULT_SETTINGS.highContrast,
      largeText: DEFAULT_SETTINGS.largeText,
      touchAssist: DEFAULT_SETTINGS.touchAssist,
      showKeyHints: DEFAULT_SETTINGS.showKeyHints
    };
  }

  let settingsStore = createDefaultSettings();

  function normalizeVolumePct(val, fallback = 100) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  function isReducedMotionEffective() {
    return Boolean(prefersReducedMotion || settingsStore.animIntensity === 'minimal');
  }

  function getAnimScale() {
    if (prefersReducedMotion || settingsStore.animIntensity === 'minimal') return 0;
    return settingsStore.animIntensity === 'subtle' ? 0.5 : 1;
  }

  function getVfxLevel() {
    if (settingsStore.vfxQuality === 'low') return 0;
    if (settingsStore.vfxQuality === 'balanced') return 1;
    return 2;
  }

  function syncContainerAccessibilityClasses() {
    if (!dom.container || !dom.container.classList) return;
    dom.container.classList.toggle('high-contrast', Boolean(settingsStore.highContrast));
    dom.container.classList.toggle('large-ui-text', Boolean(settingsStore.largeText));
    dom.container.classList.toggle('touch-assist-ui', Boolean(settingsStore.touchAssist));
    dom.container.classList.toggle('reduced-motion', isReducedMotionEffective());
  }

  function loadSettingsStore() {
    const next = createDefaultSettings();
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            if (typeof parsed.soundEnabled === 'boolean') next.soundEnabled = parsed.soundEnabled;
            if (typeof parsed.musicEnabled === 'boolean') next.musicEnabled = parsed.musicEnabled;
            next.masterVolume = normalizeVolumePct(parsed.masterVolume, DEFAULT_SETTINGS.masterVolume);
            next.sfxVolume = normalizeVolumePct(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume);
            if (parsed.vfxQuality === 'high' || parsed.vfxQuality === 'balanced' || parsed.vfxQuality === 'low') {
              next.vfxQuality = parsed.vfxQuality;
            }
            if (typeof parsed.screenShake === 'boolean') next.screenShake = parsed.screenShake;
            if (parsed.animIntensity === 'full' || parsed.animIntensity === 'subtle' || parsed.animIntensity === 'minimal') {
              next.animIntensity = parsed.animIntensity;
            }
            if (typeof parsed.highContrast === 'boolean') next.highContrast = parsed.highContrast;
            if (typeof parsed.largeText === 'boolean') next.largeText = parsed.largeText;
            if (typeof parsed.touchAssist === 'boolean') next.touchAssist = parsed.touchAssist;
            if (typeof parsed.showKeyHints === 'boolean') next.showKeyHints = parsed.showKeyHints;
          }
        }
      } catch (_) { }
    }
    settingsStore = next;
  }

  function saveSettingsStore() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settingsStore));
    } catch (_) { }
  }

  function updateSettingsUI() {
    if (dom.settingSoundEnabled) dom.settingSoundEnabled.checked = Boolean(settingsStore.soundEnabled);
    if (dom.settingMusicEnabled) dom.settingMusicEnabled.checked = Boolean(settingsStore.musicEnabled);
    if (dom.settingMasterVolume) dom.settingMasterVolume.value = String(settingsStore.masterVolume);
    if (dom.settingMasterVolumeVal) dom.settingMasterVolumeVal.textContent = `${settingsStore.masterVolume}%`;
    if (dom.settingSfxVolume) dom.settingSfxVolume.value = String(settingsStore.sfxVolume);
    if (dom.settingSfxVolumeVal) dom.settingSfxVolumeVal.textContent = `${settingsStore.sfxVolume}%`;
    if (dom.settingVfxQuality) dom.settingVfxQuality.value = settingsStore.vfxQuality;
    if (dom.settingScreenShake) dom.settingScreenShake.checked = Boolean(settingsStore.screenShake);
    if (dom.settingAnimIntensity) dom.settingAnimIntensity.value = settingsStore.animIntensity;
    if (dom.settingMotionNote) dom.settingMotionNote.classList.toggle('hidden', !prefersReducedMotion);
    if (dom.settingHighContrast) dom.settingHighContrast.checked = Boolean(settingsStore.highContrast);
    if (dom.settingLargeText) dom.settingLargeText.checked = Boolean(settingsStore.largeText);
    if (dom.settingTouchAssist) dom.settingTouchAssist.checked = Boolean(settingsStore.touchAssist);
    if (dom.settingKeyHints) dom.settingKeyHints.checked = Boolean(settingsStore.showKeyHints);
  }

  function applySettings(persist = true) {
    audio.setMasterVolume(settingsStore.masterVolume / 100);
    audio.setSfxVolume(settingsStore.sfxVolume / 100);
    audio.setMusicEnabled(settingsStore.musicEnabled);
    audio.setEnabled(settingsStore.soundEnabled, false);
    audio.syncMuteControls();
    syncContainerAccessibilityClasses();
    if (dom.hudFooter) {
      dom.hudFooter.classList.toggle('hidden', sim.state !== STATES.PLAYING || !settingsStore.showKeyHints);
    }
    if (isReducedMotionEffective() || !settingsStore.screenShake) {
      sim.cameraShake = 0;
    }
    const limits = refreshParticleLimits();
    if (sim.embers.length > limits.embers) sim.embers.length = limits.embers;
    if (sim.energyStreams.length > limits.streams) sim.energyStreams.length = limits.streams;
    if (sim.sparks.length > limits.sparks) sim.sparks.length = limits.sparks;
    updateSettingsUI();
    resizeCanvas();
    if (persist) saveSettingsStore();
  }

  function resetSettingsToDefault() {
    settingsStore = createDefaultSettings();
    applySettings(true);
    announce('Settings restored to defaults');
  }

  const MAX_POOL_PER_TYPE = 96;
  const particlePools = {
    embers: [],
    streams: [],
    sparks: []
  };

  function computeParticleLimits() {
    if (isReducedMotionEffective()) {
      return { embers: 16, streams: 28, sparks: 22 };
    }
    const vfx = getVfxLevel();
    if (vfx === 0) {
      return { embers: 14, streams: 22, sparks: 18 };
    }
    const isCompact = sim.view.cssW <= 900 || sim.view.cssH <= 540;
    if (vfx === 1 || isCompact) {
      return { embers: 32, streams: 48, sparks: 44 };
    }
    return { embers: 54, streams: 80, sparks: 72 };
  }

  function refreshParticleLimits() {
    const next = computeParticleLimits();
    renderCache.particleLimits.embers = next.embers;
    renderCache.particleLimits.streams = next.streams;
    renderCache.particleLimits.sparks = next.sparks;
    return renderCache.particleLimits;
  }

  function getParticleLimits() {
    return renderCache.particleLimits;
  }

  function releaseToPool(pool, item) {
    if (pool && item && pool.length < MAX_POOL_PER_TYPE) {
      pool.push(item);
    }
  }

  function clearAllParticles() {
    while (sim.embers.length > 0) releaseToPool(particlePools.embers, sim.embers.pop());
    while (sim.energyStreams.length > 0) releaseToPool(particlePools.streams, sim.energyStreams.pop());
    while (sim.sparks.length > 0) releaseToPool(particlePools.sparks, sim.sparks.pop());
  }

  // --------------------------------------------------------------------------
  // Geometry Helpers
  // --------------------------------------------------------------------------
  function cacheRailYs(railCount) {
    renderCache.railYsCount = railCount;
    renderCache.railYs.length = railCount;
    if (railCount <= 1) {
      if (railCount === 1) renderCache.railYs[0] = (STAGE.top + STAGE.bottom) * 0.5;
      return;
    }
    const span = STAGE.bottom - STAGE.top;
    const denom = railCount - 1;
    for (let r = 0; r < railCount; r++) {
      renderCache.railYs[r] = STAGE.top + (span * r) / denom;
    }
  }

  function getRailY(railIndex, railCount) {
    if (renderCache.railYsCount === railCount &&
      Number.isInteger(railIndex) && railIndex >= 0 && railIndex < railCount) {
      return renderCache.railYs[railIndex];
    }
    if (railCount <= 1) return (STAGE.top + STAGE.bottom) * 0.5;
    const span = STAGE.bottom - STAGE.top;
    return STAGE.top + (span * railIndex) / (railCount - 1);
  }

  function getColX(colIndex, colCount) {
    if (colCount <= 1) return (STAGE.left + STAGE.right) * 0.5;
    if (sim.colPositions.length === colCount && Number.isInteger(colIndex) && colIndex >= 0 && colIndex < colCount) {
      return sim.colPositions[colIndex];
    }
    const pad = 54;
    const usable = STAGE.right - STAGE.left - pad * 2;
    return STAGE.left + pad + (usable * colIndex) / (colCount - 1);
  }

  function getNodeById(nodeId) {
    if (nodeId === null || nodeId === undefined) return null;
    if (sim.nodes[nodeId] && sim.nodes[nodeId].id === nodeId) return sim.nodes[nodeId];
    return sim.nodes.find((n) => n.id === nodeId) || null;
  }

  function releaseDraggedNode() {
    if (sim.draggingNodeId === null) return;
    const node = getNodeById(sim.draggingNodeId);
    const pointerId = sim.activePointerId;
    sim.draggingNodeId = null;
    sim.activePointerId = null;
    if (dom.canvas) {
      dom.canvas.style.cursor = 'default';
      if (pointerId !== null && typeof dom.canvas.releasePointerCapture === 'function') {
        try { dom.canvas.releasePointerCapture(pointerId); } catch (_) { }
      }
    }
    if (node) {
      const prevRail = node.rail;
      const prevCol = node.col;
      const slot = snapToGrid(node.x, node.y, sim.level.railCount, sim.level.colCount);
      moveNodeTo(node, slot.rail, slot.col, true);
      if (node.rail === prevRail && node.col === prevCol) {
        evaluateRailNetwork(0, 0);
        if (node.shorted) {
          emitShortConflictFeedback(node.rail);
        } else {
          audio.playMarimba(node.rail, sim.level.railCount, 0.13, node.col);
        }
        updateHUD();
      }
    }
  }

  function selectNodeById(nodeId) {
    const node = getNodeById(nodeId);
    if (!node) return null;
    const changed = sim.selectedNodeId !== node.id;
    sim.selectedNodeId = node.id;
    if (changed && sim.state === STATES.PLAYING) {
      node.selectPulse = 1.0;
    }
    updateHUD();
    return node;
  }

  function snapToGrid(wx, wy, railCount, colCount) {
    let bestRail = 0;
    let bestRailDist = Infinity;
    for (let r = 0; r < railCount; r++) {
      const ry = getRailY(r, railCount);
      const d = Math.abs(wy - ry);
      if (d < bestRailDist) {
        bestRailDist = d;
        bestRail = r;
      }
    }

    let bestCol = 0;
    let bestColDist = Infinity;
    for (let c = 0; c < colCount; c++) {
      const cx = getColX(c, colCount);
      const d = Math.abs(wx - cx);
      if (d < bestColDist) {
        bestColDist = d;
        bestCol = c;
      }
    }

    return { rail: bestRail, col: bestCol };
  }

  function refreshCanvasRect() {
    if (!dom.canvas || typeof dom.canvas.getBoundingClientRect !== 'function') return null;
    const rect = dom.canvas.getBoundingClientRect();
    if (rect && Number.isFinite(rect.left) && Number.isFinite(rect.top) &&
      Number.isFinite(rect.width) && Number.isFinite(rect.height) &&
      rect.width > 0 && rect.height > 0) {
      sim.view.canvasRect = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height
      };
    }
    return sim.view.canvasRect;
  }

  function invalidateCanvasRect() {
    sim.view.canvasRect = null;
  }

  function screenToWorld(clientX, clientY, refreshRect = false) {
    if (!dom.canvas) return { x: 0, y: 0 };
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) {
      return { x: sim.pointerWorld.x || 0, y: sim.pointerWorld.y || 0 };
    }
    const rect = (refreshRect || !sim.view.canvasRect) ? refreshCanvasRect() : sim.view.canvasRect;
    const fallbackRect = rect || dom.canvas.getBoundingClientRect();
    const scale = Number.isFinite(sim.view.scale) && sim.view.scale > 0 ? sim.view.scale : 1;
    const rectW = fallbackRect && Number.isFinite(fallbackRect.width) && fallbackRect.width > 0 ? fallbackRect.width : sim.view.cssW;
    const rectH = fallbackRect && Number.isFinite(fallbackRect.height) && fallbackRect.height > 0 ? fallbackRect.height : sim.view.cssH;
    const rectL = fallbackRect && Number.isFinite(fallbackRect.left) ? fallbackRect.left : 0;
    const rectT = fallbackRect && Number.isFinite(fallbackRect.top) ? fallbackRect.top : 0;
    const scaleX = rectW > 0 ? sim.view.cssW / rectW : 1;
    const scaleY = rectH > 0 ? sim.view.cssH / rectH : 1;
    const sx = (clientX - rectL) * scaleX;
    const sy = (clientY - rectT) * scaleY;
    const wx = (sx - sim.view.offsetX) / scale;
    const wy = (sy - sim.view.offsetY) / scale;
    return {
      x: Number.isFinite(wx) ? wx : 0,
      y: Number.isFinite(wy) ? wy : 0
    };
  }

  function worldToScreen(wx, wy) {
    const safeX = Number.isFinite(wx) ? wx : 0;
    const safeY = Number.isFinite(wy) ? wy : 0;
    const scale = Number.isFinite(sim.view.scale) && sim.view.scale > 0 ? sim.view.scale : 1;
    const rect = sim.view.canvasRect || (dom.canvas ? dom.canvas.getBoundingClientRect() : null);
    const rectW = rect && Number.isFinite(rect.width) && rect.width > 0 ? rect.width : sim.view.cssW;
    const rectH = rect && Number.isFinite(rect.height) && rect.height > 0 ? rect.height : sim.view.cssH;
    const rectL = rect && Number.isFinite(rect.left) ? rect.left : 0;
    const rectT = rect && Number.isFinite(rect.top) ? rect.top : 0;
    const cssX = sim.view.offsetX + safeX * scale;
    const cssY = sim.view.offsetY + safeY * scale;
    const invScaleX = sim.view.cssW > 0 ? rectW / sim.view.cssW : 1;
    const invScaleY = sim.view.cssH > 0 ? rectH / sim.view.cssH : 1;
    return {
      x: rectL + cssX * invScaleX,
      y: rectT + cssY * invScaleY
    };
  }

  function safeFinite(value, fallback = 0) {
    return Number.isFinite(value) ? value : fallback;
  }

  function normalizePolarity(value) {
    return value === -1 ? -1 : 1;
  }

  function getTemperatureLabel(tempC) {
    if (tempC >= 165) return 'HOT';
    if (tempC >= 75) return 'WARM';
    return 'COOL';
  }

  // --------------------------------------------------------------------------
  // Achievement & Reward Ecosystem (Persistent via localStorage)
  // --------------------------------------------------------------------------
  const ACH_STORAGE_KEY = 'marimba_thermopile_achievements_v1';
  const ACHIEVEMENT_DEFS = [
    {
      id: 'first_spark',
      tier: 'bronze',
      badge: 'I',
      title: 'First Ignition',
      desc: 'Harvest 25 TH cumulative thermal energy across chambers.',
      metric: 'cumulativeEnergy',
      target: 25,
      points: 15,
      unit: 'TH'
    },
    {
      id: 'harmonic_pair',
      tier: 'bronze',
      badge: 'ΔT',
      title: 'Harmonic Couple',
      desc: 'Activate an opposite-charge synergy rail at ΔT ≥ 40°C.',
      metric: 'harmonicPairHit',
      target: 1,
      points: 20,
      unit: ''
    },
    {
      id: 'polarity_virtuoso',
      tier: 'silver',
      badge: '±',
      title: 'Polarity Virtuoso',
      desc: 'Perform 6 safe polarity flips without causing a rail short.',
      metric: 'safeFlips',
      target: 6,
      points: 30,
      unit: ''
    },
    {
      id: 'ember_steward',
      tier: 'silver',
      badge: '01',
      title: 'Introductory Steward',
      desc: 'Complete Level 01 (Introductory Amphitheater).',
      metric: 'level1Wins',
      target: 1,
      points: 35,
      unit: ''
    },
    {
      id: 'multi_rail_conductor',
      tier: 'gold',
      badge: '×3',
      title: 'Multi-Rail Conductor',
      desc: 'Sustain 3 active opposite-charge synergy rails simultaneously.',
      metric: 'maxSynergyRails',
      target: 3,
      points: 50,
      unit: ''
    },
    {
      id: 'vault_unsealed',
      tier: 'gold',
      badge: '02',
      title: 'Vault Unsealed',
      desc: 'Complete Level 02 (Advanced Percussion Amphitheater).',
      metric: 'level2Wins',
      target: 1,
      points: 60,
      unit: ''
    },
    {
      id: 'pristine_equilibrium',
      tier: 'special',
      badge: '★',
      title: 'Pristine Equilibrium',
      desc: 'Complete any chamber with 95% or higher System Stability.',
      metric: 'pristineWins',
      target: 1,
      points: 75,
      unit: ''
    },
    {
      id: 'offbeat_acrobat',
      tier: 'special',
      badge: '♪',
      title: 'Off-Beat Acrobat',
      desc: 'Evade 4 consecutive Level 02 dampener clamps cleanly.',
      metric: 'maxDampenerStreak',
      target: 4,
      points: 80,
      unit: ''
    },
    {
      id: 'gallery_maestro',
      tier: 'gold',
      badge: '03',
      title: 'Gallery Maestro',
      desc: 'Complete Level 03 (Harmonic Ember Gallery).',
      metric: 'level3Wins',
      target: 1,
      points: 65,
      unit: ''
    },
    {
      id: 'foundry_tamer',
      tier: 'gold',
      badge: '04',
      title: 'Foundry Tamer',
      desc: 'Complete Level 04 (Resonance Storm Foundry).',
      metric: 'level4Wins',
      target: 1,
      points: 75,
      unit: ''
    },
    {
      id: 'crucible_conqueror',
      tier: 'special',
      badge: '05',
      title: 'Crucible Conqueror',
      desc: 'Complete Level 05 (Grand Thermopile Crucible).',
      metric: 'level5Wins',
      target: 1,
      points: 100,
      unit: ''
    },
    {
      id: 'grand_chambers_master',
      tier: 'special',
      badge: '★5',
      title: 'Grand Chambers Master',
      desc: 'Complete all five Amphitheater chambers.',
      metric: 'allLevelsCleared',
      target: 1,
      points: 125,
      unit: ''
    }
  ];

  const achStore = {
    unlocked: {},
    progress: {
      cumulativeEnergy: 0,
      harmonicPairHit: 0,
      safeFlips: 0,
      level1Wins: 0,
      maxSynergyRails: 0,
      level2Wins: 0,
      level3Wins: 0,
      level4Wins: 0,
      level5Wins: 0,
      allLevelsCleared: 0,
      pristineWins: 0,
      maxDampenerStreak: 0
    },
    score: 0
  };

  let achFilter = 'all';
  let achSaveTimer = 0;
  let achDirty = false;
  let currentDampenerStreak = 0;
  const activeToasts = [];

  function getSafeStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
      if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
    } catch (_) { }
    return null;
  }

  function computeAchievementScore() {
    let total = 0;
    for (let i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
      const def = ACHIEVEMENT_DEFS[i];
      if (achStore.unlocked[def.id]) total += def.points;
    }
    achStore.score = total;
    return total;
  }

  function getMasteryRank(score) {
    if (score >= 520) return 'Supreme Resonance Laureate';
    if (score >= 300) return 'Grandmaster Conductor';
    if (score >= 200) return 'Thermopile Virtuoso';
    if (score >= 100) return 'Harmonic Architect';
    if (score >= 35) return 'Copper Resonator';
    return 'Initiate';
  }

  function syncAllLevelsAchievementProgress() {
    if (achStore.unlocked.ember_steward) achStore.progress.level1Wins = Math.max(achStore.progress.level1Wins, 1);
    if (achStore.unlocked.vault_unsealed) achStore.progress.level2Wins = Math.max(achStore.progress.level2Wins, 1);
    if (achStore.unlocked.gallery_maestro) achStore.progress.level3Wins = Math.max(achStore.progress.level3Wins, 1);
    if (achStore.unlocked.foundry_tamer) achStore.progress.level4Wins = Math.max(achStore.progress.level4Wins, 1);
    if (achStore.unlocked.crucible_conqueror) achStore.progress.level5Wins = Math.max(achStore.progress.level5Wins, 1);
    if (achStore.progress.level1Wins >= 1 &&
      achStore.progress.level2Wins >= 1 &&
      achStore.progress.level3Wins >= 1 &&
      achStore.progress.level4Wins >= 1 &&
      achStore.progress.level5Wins >= 1) {
      achStore.progress.allLevelsCleared = Math.max(achStore.progress.allLevelsCleared, 1);
    }
  }

  function loadAchievementStore() {
    const store = getSafeStorage();
    if (!store || typeof store.getItem !== 'function') {
      syncAllLevelsAchievementProgress();
      computeAchievementScore();
      return;
    }
    try {
      const raw = store.getItem(ACH_STORAGE_KEY);
      if (!raw) {
        syncAllLevelsAchievementProgress();
        computeAchievementScore();
        return;
      }
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.unlocked && typeof parsed.unlocked === 'object') {
          for (let i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
            const id = ACHIEVEMENT_DEFS[i].id;
            if (parsed.unlocked[id]) {
              achStore.unlocked[id] = Number.isFinite(parsed.unlocked[id]) ? parsed.unlocked[id] : 1;
            }
          }
        }
        if (parsed.progress && typeof parsed.progress === 'object') {
          for (const key of Object.keys(achStore.progress)) {
            const val = Number(parsed.progress[key]);
            if (Number.isFinite(val) && val >= 0) {
              achStore.progress[key] = val;
            }
          }
        }
      }
    } catch (_) { }
    syncAllLevelsAchievementProgress();
    computeAchievementScore();
  }

  function saveAchievementStore() {
    achDirty = false;
    achSaveTimer = 0;
    const store = getSafeStorage();
    if (!store || typeof store.setItem !== 'function') return;
    try {
      store.setItem(ACH_STORAGE_KEY, JSON.stringify({
        unlocked: achStore.unlocked,
        progress: achStore.progress,
        score: achStore.score
      }));
    } catch (_) { }
  }

  function pushAchievementToast(def) {
    if (!dom.toastStack || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    while (activeToasts.length >= 3) {
      const oldest = activeToasts.shift();
      if (oldest && oldest.el && oldest.el.parentNode && typeof oldest.el.parentNode.removeChild === 'function') {
        oldest.el.parentNode.removeChild(oldest.el);
      } else if (oldest && oldest.el && typeof oldest.el.remove === 'function') {
        oldest.el.remove();
      }
    }

    const toast = document.createElement('div');
    toast.className = `ach-toast ${def.tier}`;

    const emblem = document.createElement('div');
    emblem.className = `ach-emblem ${def.tier}`;
    emblem.textContent = def.badge;

    const body = document.createElement('div');
    body.className = 'ach-toast-body';
    const eyebrow = document.createElement('span');
    eyebrow.className = 'ach-toast-eyebrow';
    eyebrow.textContent = `${def.tier.toUpperCase()} AWARD UNLOCKED`;
    const title = document.createElement('div');
    title.className = 'ach-toast-title';
    title.textContent = def.title;
    const desc = document.createElement('div');
    desc.className = 'ach-toast-desc';
    desc.textContent = def.desc;
    body.appendChild(eyebrow);
    body.appendChild(title);
    body.appendChild(desc);

    const reward = document.createElement('span');
    reward.className = 'ach-reward-pill';
    reward.textContent = `+${def.points} PTS`;

    toast.appendChild(emblem);
    toast.appendChild(body);
    toast.appendChild(reward);
    dom.toastStack.appendChild(toast);

    activeToasts.push({ el: toast, age: 0, leaving: false });
  }

  function updateAchievementToasts(dt) {
    if (activeToasts.length === 0 || !(dt > 0)) return;
    for (let i = activeToasts.length - 1; i >= 0; i--) {
      const t = activeToasts[i];
      t.age += dt;
      if (t.age >= 3.8 && !t.leaving) {
        t.leaving = true;
        if (t.el && t.el.classList) t.el.classList.add('leaving');
      }
      if (t.age >= 4.2) {
        if (t.el && t.el.parentNode && typeof t.el.parentNode.removeChild === 'function') {
          t.el.parentNode.removeChild(t.el);
        } else if (t.el && typeof t.el.remove === 'function') {
          t.el.remove();
        }
        activeToasts.splice(i, 1);
      }
    }
  }

  function updateAchievementUI() {
    const unlockedCount = Object.keys(achStore.unlocked).length;
    const totalCount = ACHIEVEMENT_DEFS.length;
    const totalScore = computeAchievementScore();

    if (dom.menuAwardsLabel) dom.menuAwardsLabel.textContent = `AWARDS (${unlockedCount}/${totalCount})`;
    if (dom.achCountValue) dom.achCountValue.textContent = `${unlockedCount} / ${totalCount}`;
    if (dom.achScoreValue) dom.achScoreValue.textContent = `${totalScore} PTS`;
    if (dom.achRankValue) dom.achRankValue.textContent = getMasteryRank(totalScore);
    updateHomeProfileUI();

    const tierStats = {
      bronze: [0, 0],
      silver: [0, 0],
      gold: [0, 0],
      special: [0, 0]
    };
    for (let i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
      const def = ACHIEVEMENT_DEFS[i];
      tierStats[def.tier][1]++;
      if (achStore.unlocked[def.id]) tierStats[def.tier][0]++;
    }
    if (dom.achTierBronze) dom.achTierBronze.textContent = `Bronze ${tierStats.bronze[0]}/${tierStats.bronze[1]}`;
    if (dom.achTierSilver) dom.achTierSilver.textContent = `Silver ${tierStats.silver[0]}/${tierStats.silver[1]}`;
    if (dom.achTierGold) dom.achTierGold.textContent = `Gold ${tierStats.gold[0]}/${tierStats.gold[1]}`;
    if (dom.achTierSpecial) dom.achTierSpecial.textContent = `Special ${tierStats.special[0]}/${tierStats.special[1]}`;

    if (dom.achFilterAll) {
      dom.achFilterAll.textContent = `All (${totalCount})`;
      dom.achFilterAll.classList.toggle('active', achFilter === 'all');
      setAriaAttr(dom.achFilterAll, 'aria-pressed', achFilter === 'all');
    }
    if (dom.achFilterUnlocked) {
      dom.achFilterUnlocked.textContent = `Unlocked (${unlockedCount})`;
      dom.achFilterUnlocked.classList.toggle('active', achFilter === 'unlocked');
      setAriaAttr(dom.achFilterUnlocked, 'aria-pressed', achFilter === 'unlocked');
    }
    if (dom.achFilterLocked) {
      dom.achFilterLocked.textContent = `Locked (${totalCount - unlockedCount})`;
      dom.achFilterLocked.classList.toggle('active', achFilter === 'locked');
      setAriaAttr(dom.achFilterLocked, 'aria-pressed', achFilter === 'locked');
    }

    if (!dom.achievementsGrid || typeof dom.achievementsGrid.replaceChildren !== 'function' ||
      typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return;
    }

    const cards = [];
    for (let i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
      const def = ACHIEVEMENT_DEFS[i];
      const isUnlocked = Boolean(achStore.unlocked[def.id]);
      if (achFilter === 'unlocked' && !isUnlocked) continue;
      if (achFilter === 'locked' && isUnlocked) continue;

      const rawProg = Math.max(0, safeFinite(achStore.progress[def.metric], 0));
      const clampedProg = isUnlocked ? def.target : Math.min(def.target, rawProg);
      const pct = Math.max(0, Math.min(100, (clampedProg / Math.max(1, def.target)) * 100));

      const card = document.createElement('div');
      card.className = `ach-card ${def.tier} ${isUnlocked ? 'unlocked' : 'locked'}`;

      const emblem = document.createElement('div');
      emblem.className = `ach-emblem ${def.tier}`;
      emblem.textContent = def.badge;

      const body = document.createElement('div');
      body.className = 'ach-card-body';

      const top = document.createElement('div');
      top.className = 'ach-card-top';
      const title = document.createElement('span');
      title.className = 'ach-card-title';
      title.textContent = def.title;
      const stateTag = document.createElement('span');
      stateTag.className = 'ach-state-tag';
      stateTag.textContent = isUnlocked ? `UNLOCKED +${def.points}` : `${def.tier.toUpperCase()} +${def.points}`;
      top.appendChild(title);
      top.appendChild(stateTag);

      const desc = document.createElement('p');
      desc.className = 'ach-card-desc';
      desc.textContent = def.desc;

      const progRow = document.createElement('div');
      progRow.className = 'ach-progress-row';
      const progTrack = document.createElement('div');
      progTrack.className = 'ach-progress-track';
      const progFill = document.createElement('div');
      progFill.className = 'ach-progress-fill';
      progFill.style.width = `${pct.toFixed(0)}%`;
      progTrack.appendChild(progFill);

      const progVal = def.target > 1 ? `${Math.floor(clampedProg)}/${def.target}` : (isUnlocked ? '1/1' : '0/1');
      const progText = document.createElement('span');
      progText.className = 'ach-progress-text';
      progText.textContent = def.unit && def.target > 1 ? `${progVal} ${def.unit}` : progVal;

      progRow.appendChild(progTrack);
      progRow.appendChild(progText);

      body.appendChild(top);
      body.appendChild(desc);
      body.appendChild(progRow);
      card.appendChild(emblem);
      card.appendChild(body);
      cards.push(card);
    }

    dom.achievementsGrid.replaceChildren(...cards);
  }

  function evaluateAchievements(suppressAnnounce = false) {
    const unlockedNow = [];
    for (let i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
      const def = ACHIEVEMENT_DEFS[i];
      // Prevent duplicate rewards for the same achievement
      if (achStore.unlocked[def.id]) continue;

      const currentVal = safeFinite(achStore.progress[def.metric], 0);
      if (currentVal >= def.target) {
        achStore.unlocked[def.id] = Date.now ? Date.now() : 1;
        unlockedNow.push(def.title);
        computeAchievementScore();
        pushAchievementToast(def);
        audio.playAchievementUnlock(def.tier);
        if (!suppressAnnounce) {
          announce(`Achievement unlocked: ${def.title}, plus ${def.points} points.`);
        }

        if (sim.state === STATES.PLAYING) {
          sim.doorPulse = Math.max(sim.doorPulse, 0.9);
          const focal = getNodeById(sim.selectedNodeId) || sim.nodes[0];
          if (focal) {
            const burst = isReducedMotionEffective() ? 3 : 8;
            for (let k = 0; k < burst; k++) {
              spawnSpark(focal.x, focal.y, def.tier === 'special' ? '#85ebff' : '#ffe484');
            }
          }
        }
      }
    }

    if (unlockedNow.length > 0) {
      saveAchievementStore();
      updateAchievementUI();
    } else if (achDirty) {
      updateAchievementUI();
    }
    return unlockedNow;
  }

  function openAchievementsModal() {
    if (sim.state === STATES.PLAYING || sim.state === STATES.PAUSED) return;
    lastFocusBeforeModal = typeof document !== 'undefined' ? document.activeElement : null;
    updateAchievementUI();
    if (dom.achievementsPanel) {
      dom.achievementsPanel.classList.remove('hidden');
      setAriaAttr(dom.achievementsPanel, 'aria-hidden', false);
      safeFocus(dom.btnCloseAchievements);
      announce('Achievement collection opened');
    }
  }

  function closeAchievementsModal() {
    if (dom.achievementsPanel) {
      dom.achievementsPanel.classList.add('hidden');
      setAriaAttr(dom.achievementsPanel, 'aria-hidden', true);
    }
    announce('Achievement collection closed');
    if (lastFocusBeforeModal) {
      safeFocus(lastFocusBeforeModal);
      lastFocusBeforeModal = null;
    }
  }

  // --------------------------------------------------------------------------
  // Gaming Home Page Profile & Screen View (Persistent Display Name)
  // --------------------------------------------------------------------------
  const PROFILE_STORAGE_KEY = 'marimba_thermopile_profile_v1';
  const DEFAULT_PLAYER_NAME = 'Acoustic Operator';
  const profileStore = {
    displayName: DEFAULT_PLAYER_NAME
  };
  let menuScreen = 'home';

  function sanitizePlayerName(raw) {
    if (typeof raw !== 'string') return DEFAULT_PLAYER_NAME;
    const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
    return cleaned.length > 0 ? cleaned : DEFAULT_PLAYER_NAME;
  }

  function loadProfileStore() {
    profileStore.displayName = DEFAULT_PLAYER_NAME;
    const store = getSafeStorage();
    if (!store || typeof store.getItem !== 'function') return;
    try {
      const raw = store.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        profileStore.displayName = sanitizePlayerName(parsed.displayName);
      }
    } catch (_) {}
  }

  function saveProfileStore() {
    const store = getSafeStorage();
    if (!store || typeof store.setItem !== 'function') return;
    try {
      store.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profileStore));
    } catch (_) {}
  }

  function updateHomeProfileUI() {
    const totalAwards = ACHIEVEMENT_DEFS.length;
    const unlockedCount = Object.keys(achStore.unlocked).length;
    const rankLabel = getMasteryRank(computeAchievementScore());
    const gamesCount = Math.round(safeFinite(statsStore.gamesPlayed, 0));
    const winsCount = Math.round(safeFinite(statsStore.completedRuns, 0));
    let chambersCleared = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      const entry = statsStore.levels[String(i + 1)];
      if (entry && entry.wins > 0) chambersCleared++;
    }
    const chamberShare = LEVELS.length > 0 ? chambersCleared / LEVELS.length : 0;
    const awardShare = totalAwards > 0 ? unlockedCount / totalAwards : 0;
    const overallPct = Math.max(0, Math.min(100, Math.round((chamberShare * 0.7 + awardShare * 0.3) * 100)));

    if (dom.homePlayerName) dom.homePlayerName.textContent = profileStore.displayName;
    if (dom.homePlayerRank) dom.homePlayerRank.textContent = rankLabel;
    if (dom.homeStatGames) dom.homeStatGames.textContent = String(gamesCount);
    if (dom.homeStatWins) dom.homeStatWins.textContent = String(winsCount);
    if (dom.homeStatAwards) dom.homeStatAwards.textContent = `${unlockedCount} / ${totalAwards}`;
    if (dom.homeStatChambers) dom.homeStatChambers.textContent = `${chambersCleared} / ${LEVELS.length}`;
    if (dom.homeProgressPct) {
      dom.homeProgressPct.textContent = `${overallPct}% Mastery · Best Score ${Math.round(safeFinite(statsStore.bestScore, 0))}`;
    }
    if (dom.homeProgressFill && dom.homeProgressFill.style) {
      dom.homeProgressFill.style.width = `${overallPct}%`;
    }
  }

  function setPlayerNameEditing(editing, commit = false) {
    if (commit && dom.homePlayerNameInput) {
      profileStore.displayName = sanitizePlayerName(dom.homePlayerNameInput.value);
      saveProfileStore();
      updateHomeProfileUI();
      announce(`Operator display name set to ${profileStore.displayName}`);
    }
    if (dom.homePlayerName) dom.homePlayerName.classList.toggle('hidden', editing);
    if (dom.btnEditPlayerName) dom.btnEditPlayerName.classList.toggle('hidden', editing);
    if (dom.homePlayerNameInput) {
      dom.homePlayerNameInput.classList.toggle('hidden', !editing);
      if (editing) {
        dom.homePlayerNameInput.value = profileStore.displayName;
        safeFocus(dom.homePlayerNameInput);
        if (typeof dom.homePlayerNameInput.select === 'function') dom.homePlayerNameInput.select();
      }
    }
  }

  function setMenuScreen(targetScreen, useCurtain = false) {
    const nextScreen = targetScreen === 'select' ? 'select' : 'home';
    menuScreen = nextScreen;
    if (nextScreen !== 'home') {
      setPlayerNameEditing(false, false);
    } else {
      updateHomeProfileUI();
    }
    if (sim.state === STATES.MENU) {
      if (useCurtain) triggerStateCurtain();
      if (dom.homeScreen) {
        const hideHome = nextScreen !== 'home';
        dom.homeScreen.classList.toggle('hidden', hideHome);
        setAriaAttr(dom.homeScreen, 'aria-hidden', hideHome);
      }
      if (dom.mainMenu) {
        const hideSelect = nextScreen !== 'select';
        dom.mainMenu.classList.toggle('hidden', hideSelect);
        setAriaAttr(dom.mainMenu, 'aria-hidden', hideSelect);
      }
      if (dom.container && dom.container.classList) {
        dom.container.classList.toggle('view-home', nextScreen === 'home');
        dom.container.classList.toggle('view-select', nextScreen === 'select');
      }
    }
  }

  // --------------------------------------------------------------------------
  // Player Statistics & Performance Analytics (Persistent via localStorage)
  // --------------------------------------------------------------------------
  const STATS_STORAGE_KEY = 'marimba_thermopile_stats_v1';
  const DONUT_CIRCUMFERENCE = 238.76;

  function createDefaultStats() {
    const levels = {};
    for (let i = 0; i < LEVELS.length; i++) {
      levels[String(i + 1)] = { attempts: 0, wins: 0, fails: 0, bestTimeSec: null, bestStability: 0, bestScore: 0 };
    }
    return {
      gamesPlayed: 0,
      completedRuns: 0,
      failedRuns: 0,
      bestScore: 0,
      bestGrade: '',
      totalPlaySeconds: 0,
      activeHarvestSeconds: 0,
      totalEnergyHarvested: 0,
      synergyEnergyHarvested: 0,
      shortsTriggered: 0,
      stabilityLostTotal: 0,
      levels,
      history: []
    };
  }

  let statsStore = createDefaultStats();
  let statsDirty = false;
  let statsSaveTimer = 0;
  const runMetrics = {
    shorts: 0,
    stabilityLost: 0
  };
  const anaLevelRows = {};

  function buildAnalyticsLevelRows() {
    if (!dom.anaLevelBars ||
      typeof dom.anaLevelBars.replaceChildren !== 'function' ||
      typeof document === 'undefined' ||
      typeof document.createElement !== 'function') {
      return;
    }

    const rowEls = [];
    for (let i = 0; i < LEVELS.length; i++) {
      const cfg = LEVELS[i];
      const lvlNum = i + 1;
      const row = document.createElement('div');
      row.className = 'ana-bar-row';

      const head = document.createElement('div');
      head.className = 'ana-bar-head';
      const label = document.createElement('span');
      label.textContent = `Level ${cfg.code}`;
      label.title = cfg.name;
      const meta = document.createElement('span');
      meta.id = `ana-l${lvlNum}-meta`;
      meta.textContent = '0W / 0A · Best --';
      head.appendChild(label);
      head.appendChild(meta);

      const track = document.createElement('div');
      track.className = 'ana-bar-track';
      const bar = document.createElement('div');
      bar.id = `ana-l${lvlNum}-bar`;
      bar.className = `ana-bar-fill ${cfg.barTheme || 'gold'}`;
      if (bar.style) bar.style.width = '0%';
      track.appendChild(bar);

      row.appendChild(head);
      row.appendChild(track);
      rowEls.push(row);
      anaLevelRows[String(lvlNum)] = { metaEl: meta, barEl: bar };
    }
    dom.anaLevelBars.replaceChildren(...rowEls);
  }

  function loadStatsStore() {
    statsStore = createDefaultStats();
    const store = getSafeStorage();
    if (!store || typeof store.getItem !== 'function') return;
    try {
      const raw = store.getItem(STATS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      for (const numKey of [
        'gamesPlayed', 'completedRuns', 'failedRuns', 'bestScore',
        'totalPlaySeconds', 'activeHarvestSeconds', 'totalEnergyHarvested',
        'synergyEnergyHarvested', 'shortsTriggered', 'stabilityLostTotal'
      ]) {
        const val = Number(parsed[numKey]);
        if (Number.isFinite(val) && val >= 0) {
          statsStore[numKey] = val;
        }
      }
      if (typeof parsed.bestGrade === 'string' && /^[SABCF]$/.test(parsed.bestGrade)) {
        statsStore.bestGrade = parsed.bestGrade;
      }
      if (parsed.levels && typeof parsed.levels === 'object') {
        for (let i = 0; i < LEVELS.length; i++) {
          const lvlKey = String(i + 1);
          const src = parsed.levels[lvlKey];
          if (!src || typeof src !== 'object') continue;
          const dst = statsStore.levels[lvlKey];
          for (const k of ['attempts', 'wins', 'fails', 'bestStability', 'bestScore']) {
            const v = Number(src[k]);
            if (Number.isFinite(v) && v >= 0) dst[k] = v;
          }
          if (src.bestTimeSec !== null && src.bestTimeSec !== undefined) {
            const bt = Number(src.bestTimeSec);
            if (Number.isFinite(bt) && bt >= 0) dst.bestTimeSec = bt;
          }
        }
      }
      if (Array.isArray(parsed.history)) {
        const valid = [];
        for (let i = 0; i < parsed.history.length && valid.length < 10; i++) {
          const item = parsed.history[i];
          if (!item || typeof item !== 'object') continue;
          const rawLvl = Number(item.level);
          const lvl = Number.isInteger(rawLvl) && rawLvl >= 1 && rawLvl <= LEVELS.length
            ? rawLvl
            : Math.max(1, Math.min(LEVELS.length, Math.round(Number.isFinite(rawLvl) ? rawLvl : 1)));
          const lvlCfg = LEVELS[lvl - 1];
          const won = Boolean(item.won);
          const energy = Math.max(0, safeFinite(Number(item.energy), 0));
          const target = Math.max(1, safeFinite(Number(item.target), lvlCfg ? lvlCfg.energyTarget : 100));
          const stability = Math.max(0, Math.min(100, safeFinite(Number(item.stability), 0)));
          const timeSec = Math.max(0, safeFinite(Number(item.timeSec), 0));
          const score = Math.max(0, Math.round(safeFinite(Number(item.score), 0)));
          const shorts = Math.max(0, Math.round(safeFinite(Number(item.shorts), 0)));
          valid.push({ level: lvl, won, energy, target, stability, timeSec, score, shorts });
        }
        statsStore.history = valid;
      }
    } catch (_) { }
  }

  function saveStatsStore() {
    statsDirty = false;
    statsSaveTimer = 0;
    const store = getSafeStorage();
    if (!store || typeof store.setItem !== 'function') return;
    try {
      store.setItem(STATS_STORAGE_KEY, JSON.stringify(statsStore));
    } catch (_) { }
  }

  function formatDurationMMSS(totalSec) {
    const safeSec = Math.max(0, Math.floor(safeFinite(totalSec, 0)));
    const mins = Math.floor(safeSec / 60);
    const secs = safeSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function updateAnalyticsUI() {
    const totalFinished = statsStore.completedRuns + statsStore.failedRuns;
    const winRate = totalFinished > 0 ? Math.round((statsStore.completedRuns / totalFinished) * 100) : 0;
    const avgHarvestRate = statsStore.totalPlaySeconds > 0.1
      ? statsStore.totalEnergyHarvested / statsStore.totalPlaySeconds
      : 0;
    const synergyEff = statsStore.totalEnergyHarvested > 0.05
      ? Math.min(100, Math.round((statsStore.synergyEnergyHarvested / statsStore.totalEnergyHarvested) * 100))
      : 0;
    const uptimeEff = statsStore.totalPlaySeconds > 0.1
      ? Math.min(100, Math.round((statsStore.activeHarvestSeconds / statsStore.totalPlaySeconds) * 100))
      : 0;
    const cleanRuns = statsStore.history.filter((r) => r.won && r.shorts === 0).length;
    const cleanPct = statsStore.history.length > 0
      ? Math.round((cleanRuns / statsStore.history.length) * 100)
      : 0;

    if (dom.anaGamesPlayed) dom.anaGamesPlayed.textContent = String(Math.round(statsStore.gamesPlayed));
    if (dom.anaPlaytime) dom.anaPlaytime.textContent = `${formatDurationMMSS(statsStore.totalPlaySeconds)} total`;
    if (dom.anaWinLoss) dom.anaWinLoss.textContent = `${statsStore.completedRuns} / ${statsStore.failedRuns}`;
    if (dom.anaWinRate) dom.anaWinRate.textContent = `${winRate}% win rate`;
    if (dom.anaBestScore) dom.anaBestScore.textContent = String(Math.round(statsStore.bestScore));
    if (dom.anaBestGrade) {
      dom.anaBestGrade.textContent = statsStore.bestGrade ? `Grade ${statsStore.bestGrade}` : 'No grade yet';
    }
    if (dom.anaTotalEnergy) dom.anaTotalEnergy.textContent = `${Math.round(statsStore.totalEnergyHarvested)} TH`;
    if (dom.anaHarvestRate) dom.anaHarvestRate.textContent = `${avgHarvestRate.toFixed(1)} TH/s avg`;
    if (dom.anaShortsCount) dom.anaShortsCount.textContent = String(Math.round(statsStore.shortsTriggered));
    if (dom.anaStabilityLost) dom.anaStabilityLost.textContent = `${Math.round(statsStore.stabilityLostTotal)}% stability lost`;
    if (dom.anaSynergyEff) dom.anaSynergyEff.textContent = `${synergyEff}%`;
    if (dom.anaUptimeEff) dom.anaUptimeEff.textContent = `${uptimeEff}% harvest uptime`;

    if (dom.anaDonutPct) dom.anaDonutPct.textContent = `${winRate}%`;
    if (dom.anaDonutFail) {
      const failOffset = totalFinished > 0 && statsStore.failedRuns > 0 ? 0 : DONUT_CIRCUMFERENCE;
      setAriaAttr(dom.anaDonutFail, 'stroke-dashoffset', failOffset.toFixed(2));
    }
    if (dom.anaDonutWin) {
      const winRatio = totalFinished > 0 ? statsStore.completedRuns / totalFinished : 0;
      const winOffset = DONUT_CIRCUMFERENCE * (1 - winRatio);
      setAriaAttr(dom.anaDonutWin, 'stroke-dashoffset', winOffset.toFixed(2));
    }

    for (let i = 0; i < LEVELS.length; i++) {
      const lvlNum = i + 1;
      const lvlKey = String(lvlNum);
      const lvlStats = statsStore.levels[lvlKey];
      const pct = lvlStats && lvlStats.attempts > 0
        ? Math.min(100, Math.round((lvlStats.wins / lvlStats.attempts) * 100))
        : 0;
      const bestT = lvlStats && lvlStats.bestTimeSec !== null ? formatDurationMMSS(lvlStats.bestTimeSec) : '--';
      const metaText = lvlStats ? `${lvlStats.wins}W / ${lvlStats.attempts}A · Best ${bestT}` : '0W / 0A · Best --';
      const dynRow = anaLevelRows[lvlKey];
      if (dynRow) {
        if (dynRow.metaEl) dynRow.metaEl.textContent = metaText;
        if (dynRow.barEl && dynRow.barEl.style) dynRow.barEl.style.width = `${pct}%`;
      }
      if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
        const legacyMeta = document.getElementById(`ana-l${lvlNum}-meta`);
        if (legacyMeta && (!dynRow || legacyMeta !== dynRow.metaEl)) legacyMeta.textContent = metaText;
        const legacyBar = document.getElementById(`ana-l${lvlNum}-bar`);
        if (legacyBar && legacyBar.style && (!dynRow || legacyBar !== dynRow.barEl)) legacyBar.style.width = `${pct}%`;
      }
    }

    if (dom.anaEffSynergyVal) dom.anaEffSynergyVal.textContent = `${synergyEff}%`;
    if (dom.anaEffSynergyBar) dom.anaEffSynergyBar.style.width = `${synergyEff}%`;
    if (dom.anaEffUptimeVal) dom.anaEffUptimeVal.textContent = `${uptimeEff}%`;
    if (dom.anaEffUptimeBar) dom.anaEffUptimeBar.style.width = `${uptimeEff}%`;
    if (dom.anaEffCleanVal) dom.anaEffCleanVal.textContent = `${cleanPct}%`;
    if (dom.anaEffCleanBar) dom.anaEffCleanBar.style.width = `${cleanPct}%`;

    if (dom.anaHistoryChart && typeof dom.anaHistoryChart.replaceChildren === 'function' &&
      typeof document !== 'undefined' && typeof document.createElement === 'function') {
      if (statsStore.history.length === 0) {
        const empty = document.createElement('span');
        empty.className = 'ana-chart-empty';
        empty.textContent = 'Play a chamber to populate run telemetry';
        dom.anaHistoryChart.replaceChildren(empty);
      } else {
        const ordered = statsStore.history.slice().reverse();
        let maxScore = 1;
        for (let i = 0; i < ordered.length; i++) {
          if (ordered[i].score > maxScore) maxScore = ordered[i].score;
        }
        const cols = ordered.map((run) => {
          const col = document.createElement('div');
          col.className = `ana-chart-col ${run.won ? 'win' : 'fail'}`;
          const hPct = Math.max(14, Math.min(100, Math.round((run.score / maxScore) * 100)));
          col.style.height = `${hPct}%`;
          col.title = `Level ${String(run.level).padStart(2, '0')} · ${run.won ? 'Victory' : 'Collapse'} · ${run.score} pts`;
          return col;
        });
        dom.anaHistoryChart.replaceChildren(...cols);
      }
    }

    if (dom.anaHistoryList && typeof dom.anaHistoryList.replaceChildren === 'function' &&
      typeof document !== 'undefined' && typeof document.createElement === 'function') {
      if (statsStore.history.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'ana-chart-empty';
        empty.textContent = 'No completed or failed chamber attempts recorded yet.';
        dom.anaHistoryList.replaceChildren(empty);
      } else {
        const rows = statsStore.history.map((run) => {
          const row = document.createElement('div');
          row.className = 'ana-run-row';

          const badge = document.createElement('span');
          badge.className = `ana-run-badge ${run.won ? 'win' : 'fail'}`;
          badge.textContent = run.won ? 'WIN' : 'FAIL';

          const lvl = document.createElement('span');
          lvl.textContent = `Chamber ${String(run.level).padStart(2, '0')}`;

          const en = document.createElement('span');
          en.textContent = `${Math.round(run.energy)}/${run.target} TH`;

          const stab = document.createElement('span');
          stab.textContent = `${Math.round(run.stability)}% STAB`;

          const meta = document.createElement('span');
          meta.textContent = `${formatDurationMMSS(run.timeSec)} · ${run.score} pts`;

          row.appendChild(badge);
          row.appendChild(lvl);
          row.appendChild(en);
          row.appendChild(stab);
          row.appendChild(meta);
          return row;
        });
        dom.anaHistoryList.replaceChildren(...rows);
      }
    }
    updateHomeProfileUI();
  }

  function openAnalyticsModal() {
    if (sim.state === STATES.PLAYING || sim.state === STATES.PAUSED) return;
    lastFocusBeforeModal = typeof document !== 'undefined' ? document.activeElement : null;
    if (dom.statsResetConfirm) dom.statsResetConfirm.classList.add('hidden');
    updateAnalyticsUI();
    if (dom.analyticsPanel) {
      dom.analyticsPanel.classList.remove('hidden');
      setAriaAttr(dom.analyticsPanel, 'aria-hidden', false);
      safeFocus(dom.btnCloseAnalytics);
      announce('Player statistics and analytics opened');
    }
  }

  function closeAnalyticsModal() {
    if (dom.statsResetConfirm) dom.statsResetConfirm.classList.add('hidden');
    if (dom.analyticsPanel) {
      dom.analyticsPanel.classList.add('hidden');
      setAriaAttr(dom.analyticsPanel, 'aria-hidden', true);
    }
    announce('Player statistics and analytics closed');
    if (lastFocusBeforeModal) {
      safeFocus(lastFocusBeforeModal);
      lastFocusBeforeModal = null;
    }
  }

  function resetPlayerStats() {
    statsStore = createDefaultStats();
    runMetrics.shorts = 0;
    runMetrics.stabilityLost = 0;
    saveStatsStore();
    if (dom.statsResetConfirm) dom.statsResetConfirm.classList.add('hidden');
    updateAnalyticsUI();
    announce('Player statistics reset');
  }

  // --------------------------------------------------------------------------
  // Initialization & Level Loading
  // --------------------------------------------------------------------------
  function initAmbientBackdrop() {
    sim.ambientDust = [];
    for (let i = 0; i < 42; i++) {
      sim.ambientDust.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        r: 1 + Math.random() * 2.1,
        vy: -8 - Math.random() * 14,
        vx: (Math.random() - 0.5) * 6,
        alpha: 0.15 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2
      });
    }

    sim.embers = [];
    for (let i = 0; i < 36; i++) {
      spawnEmberParticle(true);
    }
  }

  function loadLevel(levelIdx) {
    const safeIdx = Number.isInteger(levelIdx) && levelIdx >= 0 && levelIdx < LEVELS.length ? levelIdx : 0;
    const cfg = LEVELS[safeIdx];
    sim.selectedLevelIndex = cfg.id;
    sim.level = cfg;
    sim.time = 0;
    sim.elapsedPlayTime = 0;
    sim.doorEnergy = 0;
    sim.doorPulse = 0;
    sim.doorOpenProgress = 0;
    sim.stability = 100;
    sim.emberRemaining = 100;
    sim.totalAvailableHeat = cfg.hearths.reduce((acc, h) => acc + (Number.isFinite(h.maxHeat) && h.maxHeat > 0 ? h.maxHeat : 50), 0);
    sim.networkHarvestRate = 0;
    sim.sessionEnded = false;
    sim.lastStabilityPenaltyCause = '';
    sim.pausedByInstructions = false;
    sim.pausedBySettings = false;
    sim.musicClock = 0;
    sim.musicStep = 0;
    sim.draggingNodeId = null;
    sim.activePointerId = null;
    sim.hoveredNodeId = null;
    sim.selectedNodeId = 0;
    clearAllParticles();
    audio.resetFallbackTiming();
    sim.dampenerClock = 0;
    sim.dampenerBeatPhase = 0;
    sim.dampenerCycleNorm = 0;
    sim.dampenerLastBeat = -1;
    sim.dampenerPhaseState = 'TELEGRAPH';
    sim.dampenerGroupState[0] = 'TELEGRAPH';
    sim.dampenerGroupState[1] = 'RELEASE';
    sim.thermalVents = [];
    sim.ventCycleIndex = 0;
    sim.thermalSurge = {
      phase: 'CALM',
      timer: 4.5,
      duration: 4.5,
      multiplier: 1.0,
      intensity: 0
    };
    sim.lastHudKey = '';
    sim.levelBannerTimer = 0;
    sim.cameraShake = 0;
    sim.cameraZoom = 1;
    sim.doorCelebrationTimer = 0;
    sim.defeatAnimTimer = 0;
    currentDampenerStreak = 0;
    runMetrics.shorts = 0;
    runMetrics.stabilityLost = 0;

    // Precompute column X and rail Y positions once per level load
    cacheRailYs(cfg.railCount);
    sim.colPositions = [];
    const pad = 54;
    const usable = STAGE.right - STAGE.left - pad * 2;
    const denom = Math.max(1, cfg.colCount - 1);
    for (let c = 0; c < cfg.colCount; c++) {
      sim.colPositions.push(cfg.colCount <= 1 ? (STAGE.left + STAGE.right) * 0.5 : STAGE.left + pad + (usable * c) / denom);
    }

    // Initialize rails
    sim.rails = [];
    for (let r = 0; r < cfg.railCount; r++) {
      sim.rails.push({
        index: r,
        y: getRailY(r, cfg.railCount),
        shorted: false,
        wasShorted: false,
        synergy: false,
        deltaT: 0,
        resonanceFlash: 0,
        harmonicAmp: 0
      });
    }

    // Initialize cooling ember hearths with finite validated maxHeat and cached drift bounds
    sim.hearths = cfg.hearths.map((h, idx) => {
      const validMaxHeat = Number.isFinite(h.maxHeat) && h.maxHeat > 0 ? h.maxHeat : 50;
      const driftMinX = h.driftAmp > 0 ? getColX(Math.max(0.4, h.col - h.driftAmp), cfg.colCount) : 0;
      const driftMaxX = h.driftAmp > 0 ? getColX(Math.min(cfg.colCount - 1.4, h.col + h.driftAmp), cfg.colCount) : 0;
      return {
        id: idx,
        baseCol: h.col,
        currentCol: h.col,
        x: getColX(h.col, cfg.colCount),
        widthCols: h.width,
        widthPx: (h.width / denom) * usable,
        driftAmp: h.driftAmp,
        driftSpeed: h.driftSpeed,
        migrationMode: h.migrationMode || 'sine',
        reversePeriod: Number.isFinite(h.reversePeriod) && h.reversePeriod > 0 ? h.reversePeriod : 4.5,
        driftDir: 0,
        driftMinX,
        driftMaxX,
        phase: h.phase,
        maxHeat: validMaxHeat,
        availableHeat: validMaxHeat,
        intensity: 1.0,
        beingHarvested: false,
        exhausted: false
      };
    });

    // Initialize thermopile nodes with full state properties
    sim.nodes = cfg.initialNodes.map((n, idx) => {
      const x = getColX(n.col, cfg.colCount);
      const y = getRailY(n.rail, cfg.railCount);
      return {
        id: idx,
        label: String(idx + 1),
        polarity: normalizePolarity(n.polarity), // Strictly +1 (Anode) or -1 (Cathode)
        rail: n.rail,
        col: n.col,
        x,
        y,
        targetX: x,
        targetY: y,
        radius: cfg.railCount === 1 ? 26 : 23,
        energy: 0, // Thermal energy harvested via this node
        temperature: AMBIENT_TEMP_C, // Temperature state in Celsius
        tempState: 'COOL',
        tempTrend: 0,
        harvestRate: 0,
        inPlume: false,
        activeHearth: null,
        shorted: false,
        dampened: false,
        vented: false,
        ventFactor: 1.0,
        pulsePhase: idx * 1.1,
        selectPulse: 0,
        clampFlash: 0,
        emitTimer: 0
      };
    });

    // Initialize dampeners & thermal vents ONLY when enabled on the active chamber
    sim.dampeners = [];
    if (cfg.hasDampeners) {
      createNextDampenerWave();
    }
    if (cfg.hasThermalVents) {
      createThermalVents();
    }

    // Seed ember particles up to tier cap
    clearAllParticles();
    const seedCount = Math.min(getParticleLimits().embers, 38);
    for (let i = 0; i < seedCount; i++) {
      spawnEmberParticle(true);
    }

    const expectedTheme = cfg.crucibleTheme
      ? 'crucible'
      : cfg.foundryTheme
        ? 'foundry'
        : (cfg.galleryTheme ? 'gallery' : 'amphitheater');
    if (renderCache.staticRailCount !== cfg.railCount ||
      renderCache.staticTheme !== expectedTheme) {
      renderCache.staticDirty = true;
    }

    // Sync HUD labels & build Node Status Strip
    if (dom.levelNum) dom.levelNum.textContent = cfg.code;
    if (dom.levelName) dom.levelName.textContent = cfg.name;
    if (dom.levelObjective) dom.levelObjective.textContent = cfg.objective;
    buildNodeStatusStrip();
    evaluateRailNetwork(0, 0);
    updateHUD();
  }

  function buildNodeStatusStrip() {
    if (!dom.nodeStrip || !dom.nodeStrip.replaceChildren) return;
    const chips = sim.nodes.map((node) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'node-chip';
      btn.dataset.nodeId = String(node.id);
      btn.addEventListener('click', (e) => {
        selectNodeById(node.id);
        blurIfPointerActivated(e, btn);
      });

      const polSpan = document.createElement('span');
      polSpan.className = 'chip-pol';
      const metaSpan = document.createElement('span');
      metaSpan.className = 'chip-meta';

      btn.appendChild(polSpan);
      btn.appendChild(metaSpan);
      node._chipEl = btn;
      node._chipPol = polSpan;
      node._chipMeta = metaSpan;
      return btn;
    });
    dom.nodeStrip.replaceChildren(...chips);
  }

  function getRailChargeConflict(railIndex, polarity, excludeNodeId) {
    return sim.nodes.find(
      (n) => n.id !== excludeNodeId && n.rail === railIndex && n.polarity === polarity
    ) || null;
  }

  function configureVentGeometry(vent, cfg) {
    const x1 = getColX(vent.colStart, cfg.colCount) - 38;
    const x2 = getColX(vent.colEnd, cfg.colCount) + 38;
    vent.x = (x1 + x2) * 0.5;
    vent.w = x2 - x1;
    const minRail = Math.min(...vent.rails);
    const maxRail = Math.max(...vent.rails);
    vent.yTop = getRailY(minRail, cfg.railCount) - 32;
    vent.yBottom = getRailY(maxRail, cfg.railCount) + 32;
  }

  function createThermalVents() {
    const cfg = sim.level;
    if (!cfg.hasThermalVents) {
      sim.thermalVents = [];
      return;
    }
    const ventSpecs = [
      { colStart: 1, colEnd: 2, rails: [0, 1, 2], state: 'WARN', timer: 1.9, duration: 1.9, cycleStep: 0 },
      { colStart: 5, colEnd: 6, rails: [2, 3, 4], state: 'RECOVER', timer: 2.2, duration: 2.2, cycleStep: 1 }
    ];
    sim.thermalVents = ventSpecs.map((spec, idx) => {
      const vent = {
        id: idx,
        colStart: spec.colStart,
        colEnd: spec.colEnd,
        rails: spec.rails.slice(),
        state: spec.state,
        timer: spec.timer,
        duration: spec.duration,
        intensity: spec.state === 'WARN' ? 0.35 : 0,
        cycleStep: spec.cycleStep,
        x: 0,
        w: 0,
        yTop: 0,
        yBottom: 0
      };
      configureVentGeometry(vent, cfg);
      return vent;
    });
  }

  function advanceVentTarget(vent, cfg) {
    vent.cycleStep++;
    const colPatterns = [
      [1, 2],
      [3, 4],
      [5, 6],
      [7, 8],
      [2, 3],
      [6, 7]
    ];
    const railPatterns = [
      [0, 1, 2],
      [2, 3, 4],
      [1, 2, 3],
      [0, 2, 4]
    ];
    const cPick = colPatterns[(vent.cycleStep + vent.id * 2) % colPatterns.length];
    const rPick = railPatterns[(vent.cycleStep + vent.id) % railPatterns.length];
    vent.colStart = Math.max(0, Math.min(cfg.colCount - 2, cPick[0]));
    vent.colEnd = Math.min(cfg.colCount - 1, cPick[1]);
    vent.rails = rPick.filter((r) => r >= 0 && r < cfg.railCount);
    if (vent.rails.length === 0) vent.rails = [0];
    configureVentGeometry(vent, cfg);
  }

  function updateThermalVents(dt) {
    const cfg = sim.level;
    if (!cfg.hasThermalVents || sim.thermalVents.length === 0) return;

    for (const vent of sim.thermalVents) {
      vent.timer -= dt;
      if (vent.timer <= 0) {
        if (vent.state === 'WARN') {
          vent.state = 'ACTIVE';
          vent.duration = 3.2;
          vent.timer = 3.2;
          audio.playVentPulse();
          if (!isReducedMotionEffective()) {
            const sparks = getVfxLevel() === 0 ? 2 : 5;
            for (let k = 0; k < sparks; k++) {
              spawnSpark(
                vent.x + (Math.random() - 0.5) * vent.w * 0.7,
                vent.yBottom - 10,
                '#ffaa44'
              );
            }
          }
        } else if (vent.state === 'ACTIVE') {
          vent.state = 'RECOVER';
          vent.duration = 1.8;
          vent.timer = 1.8;
        } else {
          advanceVentTarget(vent, cfg);
          vent.state = 'WARN';
          vent.duration = 2.1;
          vent.timer = 2.1;
        }
      }
      const targetInt = vent.state === 'ACTIVE' ? 1.0 : (vent.state === 'WARN' ? 0.42 : 0.0);
      vent.intensity += (targetInt - vent.intensity) * Math.min(1, dt * 8);
      if (vent.state === 'ACTIVE' && sim.embers.length < getParticleLimits().embers && Math.random() < 0.28) {
        spawnSpark(vent.x + (Math.random() - 0.5) * vent.w * 0.65, vent.yBottom - Math.random() * (vent.yBottom - vent.yTop), '#ff9438');
      }
    }
  }

  function updateThermalSurge(dt) {
    const cfg = sim.level;
    if (!cfg.hasThermalSurges) return;

    const surge = sim.thermalSurge;
    surge.timer -= dt;
    if (surge.timer <= 0) {
      if (surge.phase === 'CALM') {
        surge.phase = 'CHARGING';
        surge.duration = 2.0;
        surge.timer = 2.0;
        surge.multiplier = 1.15;
      } else if (surge.phase === 'CHARGING') {
        surge.phase = 'OVERDRIVE';
        surge.duration = 3.5;
        surge.timer = 3.5;
        surge.multiplier = 1.50;
        audio.playVentPulse();
      } else if (surge.phase === 'OVERDRIVE') {
        surge.phase = 'COOLDOWN';
        surge.duration = 2.5;
        surge.timer = 2.5;
        surge.multiplier = 0.70;
      } else {
        surge.phase = 'CALM';
        surge.duration = 4.5;
        surge.timer = 4.5;
        surge.multiplier = 1.0;
      }
    }
    const targetInt = surge.phase === 'OVERDRIVE'
      ? 1.0
      : surge.phase === 'CHARGING'
        ? 0.55
        : surge.phase === 'COOLDOWN'
          ? 0.15
          : 0.3;
    surge.intensity += (targetInt - surge.intensity) * Math.min(1, dt * 6);
  }

  function createNextDampenerWave() {
    const cfg = sim.level;
    if (!cfg.hasDampeners) return;

    const alternating = Boolean(cfg.dampenerAlternatingLanes);
    const overlapping = Boolean(cfg.dampenerOverlapping);
    const staggered = Boolean(cfg.dampenerStaggered);
    const count = overlapping
      ? 5
      : alternating
        ? 4
        : staggered
          ? (Math.random() < 0.55 ? 4 : 3)
          : (2 + (Math.random() < 0.45 ? 1 : 0));
    const wave = [];
    let attempts = 0;

    while (wave.length < count && attempts < 100) {
      attempts++;
      let rail;
      let group;
      if (alternating) {
        // Alternate strictly between Even rails (0,2,4 -> Lane 0) and Odd rails (1,3 -> Lane 1)
        const targetParity = wave.length % 2;
        const laneRails = targetParity === 0 ? [0, 2, 4] : [1, 3];
        rail = laneRails[Math.floor(Math.random() * laneRails.length)] % cfg.railCount;
        group = targetParity;
      } else if (overlapping) {
        // Spread up to 1 overlapping pair across rails without saturating any single rail
        rail = wave.length % cfg.railCount;
        group = wave.length % 2;
      } else {
        rail = Math.floor(Math.random() * cfg.railCount);
        group = staggered ? (wave.length % 2) : 0;
      }
      const colStart = Math.floor(Math.random() * (cfg.colCount - 1));
      // Prevent overlapping or adjacent dampeners on the same rail
      const overlaps = wave.some((w) => w.rail === rail && Math.abs(w.colStart - colStart) <= 1);
      if (overlaps) continue;

      const x1 = getColX(colStart, cfg.colCount) - 34;
      const x2 = getColX(colStart + 1, cfg.colCount) + 34;
      wave.push({
        rail,
        colStart,
        colEnd: colStart + 1,
        x: (x1 + x2) * 0.5,
        w: x2 - x1,
        y: getRailY(rail, cfg.railCount),
        group,
        state: group === 1 ? 'RELEASE' : 'TELEGRAPH',
        clampAmount: 0
      });
    }
    sim.dampeners = wave;
    sim.dampenerPhaseState = 'TELEGRAPH';
    sim.dampenerGroupState[0] = 'TELEGRAPH';
    sim.dampenerGroupState[1] = 'RELEASE';
    sim.dampenerLastBeat = -1;
  }

  // --------------------------------------------------------------------------
  // State Transitions & UI Management
  // --------------------------------------------------------------------------
  let lastFocusBeforeModal = null;

  function triggerStateCurtain() {
    if (isReducedMotionEffective() || !dom.stateCurtain) return;
    dom.stateCurtain.classList.add('active');
    sim.curtainTimer = 0.28 * Math.max(0.5, getAnimScale());
  }

  function startIntroSequence() {
    if (isReducedMotionEffective() || !dom.introSequence) {
      skipIntroSequence();
      return;
    }
    const animScale = getAnimScale();
    sim.introTimer = 1.85;
    sim.cameraZoom = 1 + 0.045 * animScale;
    dom.introSequence.classList.remove('hidden');
    setAriaAttr(dom.introSequence, 'aria-hidden', false);
  }

  function skipIntroSequence() {
    sim.introTimer = 0;
    if (sim.state === STATES.MENU || sim.state === STATES.PLAYING) {
      sim.cameraZoom = 1;
    }
    if (dom.introSequence) {
      dom.introSequence.classList.add('hidden');
      setAriaAttr(dom.introSequence, 'aria-hidden', true);
    }
  }

  function setGameState(nextState) {
    const allowed = VALID_TRANSITIONS[sim.state];
    if (!allowed || !allowed.has(nextState)) {
      return false;
    }
    if ((sim.state === STATES.WIN || sim.state === STATES.LOSE) &&
      nextState === STATES.PLAYING && sim.sessionEnded) {
      return false;
    }

    if (nextState !== STATES.PLAYING) {
      clearInputState();
    }
    if (nextState === STATES.MENU || nextState === STATES.WIN || nextState === STATES.LOSE) {
      sim.pausedByInstructions = false;
      sim.pausedBySettings = false;
      if (dom.instructionsPanel) {
        dom.instructionsPanel.classList.add('hidden');
        setAriaAttr(dom.instructionsPanel, 'aria-hidden', true);
      }
      if (dom.settingsPanel && nextState === STATES.MENU && sim.state !== STATES.MENU) {
        dom.settingsPanel.classList.add('hidden');
        setAriaAttr(dom.settingsPanel, 'aria-hidden', true);
      }
    }
    if (nextState === STATES.PLAYING && dom.achievementsPanel) {
      dom.achievementsPanel.classList.add('hidden');
      setAriaAttr(dom.achievementsPanel, 'aria-hidden', true);
    }
    if (nextState === STATES.PLAYING && dom.analyticsPanel) {
      dom.analyticsPanel.classList.add('hidden');
      setAriaAttr(dom.analyticsPanel, 'aria-hidden', true);
    }
    if (nextState === STATES.PLAYING && dom.settingsPanel) {
      dom.settingsPanel.classList.add('hidden');
      setAriaAttr(dom.settingsPanel, 'aria-hidden', true);
    }

    const prevState = sim.state;
    sim.state = nextState;
    if (prevState !== nextState) {
      triggerStateCurtain();
    }

    if (dom.container && dom.container.classList) {
      dom.container.classList.remove('state-menu', 'state-playing', 'state-paused', 'state-win', 'state-lose', 'view-home', 'view-select');
      dom.container.classList.add(`state-${nextState.toLowerCase()}`);
      syncContainerAccessibilityClasses();
    }
    if (nextState === STATES.MENU) {
      const targetScreen = prevState !== STATES.MENU ? 'select' : menuScreen;
      setMenuScreen(targetScreen, false);
    } else {
      setPlayerNameEditing(false, false);
      if (dom.homeScreen) {
        dom.homeScreen.classList.add('hidden');
        setAriaAttr(dom.homeScreen, 'aria-hidden', true);
      }
      if (dom.mainMenu) {
        dom.mainMenu.classList.add('hidden');
        setAriaAttr(dom.mainMenu, 'aria-hidden', true);
      }
    }
    if (dom.hud) {
      dom.hud.classList.toggle('hidden', nextState === STATES.MENU);
      setAriaAttr(dom.hud, 'aria-hidden', nextState === STATES.MENU);
    }
    if (dom.nodeStrip) dom.nodeStrip.classList.toggle('hidden', nextState !== STATES.PLAYING);
    if (dom.hudFooter) {
      dom.hudFooter.classList.toggle('hidden', nextState !== STATES.PLAYING || !settingsStore.showKeyHints);
    }
    if (nextState === STATES.PAUSED || nextState === STATES.MENU) {
      flushDirtyStores();
    }
    if (dom.pauseOverlay) {
      const pauseHidden = nextState !== STATES.PAUSED || sim.pausedByInstructions || sim.pausedBySettings;
      dom.pauseOverlay.classList.toggle('hidden', pauseHidden);
      setAriaAttr(dom.pauseOverlay, 'aria-hidden', pauseHidden);
      if (!pauseHidden && prevState === STATES.PLAYING) {
        safeFocus(dom.btnResume);
      }
    }

    if (dom.btnPause) {
      dom.btnPause.textContent = nextState === STATES.PAUSED ? 'Resume' : 'Pause';
      setAriaAttr(dom.btnPause, 'aria-label', nextState === STATES.PAUSED ? 'Resume simulation (P or Escape)' : 'Pause simulation (P or Escape)');
    }

    const isEnded = nextState === STATES.WIN || nextState === STATES.LOSE;
    if (dom.completionOverlay) {
      dom.completionOverlay.classList.toggle('hidden', !isEnded);
      setAriaAttr(dom.completionOverlay, 'aria-hidden', !isEnded);
    }
    if (!isEnded && dom.completionCard) {
      dom.completionCard.classList.remove('victory-theme');
      dom.completionCard.classList.remove('defeat-theme');
    }

    if (nextState === STATES.PAUSED && !sim.pausedByInstructions && !sim.pausedBySettings) {
      announce('Simulation paused');
    } else if (nextState === STATES.PLAYING && prevState === STATES.PAUSED) {
      announce('Simulation resumed');
    } else if (nextState === STATES.MENU && prevState !== STATES.MENU) {
      announce('Returned to main menu');
    }

    // Recompute viewport safe-area alignment when HUD visibility changes
    resizeCanvas();
    return true;
  }

  function startSelectedLevel(levelIdx = sim.selectedLevelIndex) {
    audio.unlock();
    if (dom.instructionsPanel) {
      dom.instructionsPanel.classList.add('hidden');
      setAriaAttr(dom.instructionsPanel, 'aria-hidden', true);
    }
    if (dom.achievementsPanel) {
      dom.achievementsPanel.classList.add('hidden');
      setAriaAttr(dom.achievementsPanel, 'aria-hidden', true);
    }
    if (dom.analyticsPanel) {
      dom.analyticsPanel.classList.add('hidden');
      setAriaAttr(dom.analyticsPanel, 'aria-hidden', true);
    }
    if (dom.settingsPanel) {
      dom.settingsPanel.classList.add('hidden');
      setAriaAttr(dom.settingsPanel, 'aria-hidden', true);
    }
    skipIntroSequence();
    loadLevel(levelIdx);
    const lvlKey = String(Number(sim.level.code));
    statsStore.gamesPlayed++;
    if (statsStore.levels[lvlKey]) {
      statsStore.levels[lvlKey].attempts++;
    }
    saveStatsStore();
    updateAnalyticsUI();
    setGameState(STATES.PLAYING);
    sim.levelBannerTimer = isReducedMotionEffective() ? 0 : ((sim.level.foundryTheme || sim.level.crucibleTheme) ? 2.2 : 1.6);
    if ((sim.level.foundryTheme || sim.level.crucibleTheme) && !isReducedMotionEffective()) {
      for (let i = 0; i < 8; i++) {
        spawnSpark(STAGE.left + 80 + i * 115, STAGE.top + (i % 2) * 260, i % 2 === 0 ? '#ffd166' : '#ff7b29');
      }
    }
    sim.cameraZoom = 1;
    announce(`Level ${sim.level.code} ${sim.level.name} started. Target ${sim.level.energyTarget} TH.`);
    audio.playMarimba(0, sim.level.railCount, 0.12, 0);
  }

  function openInstructions(fromGameplay) {
    if (sim.state === STATES.WIN || sim.state === STATES.LOSE) return;
    skipIntroSequence();
    lastFocusBeforeModal = typeof document !== 'undefined' ? document.activeElement : null;
    if (fromGameplay && sim.state === STATES.PLAYING) {
      sim.pausedByInstructions = true;
      setGameState(STATES.PAUSED);
    } else if (sim.state === STATES.MENU || sim.state === STATES.PAUSED) {
      sim.pausedByInstructions = false;
    } else {
      return;
    }
    if (dom.instructionsPanel) {
      dom.instructionsPanel.classList.remove('hidden');
      setAriaAttr(dom.instructionsPanel, 'aria-hidden', false);
      safeFocus(dom.btnCloseInstructions);
      announce('Instructions manual opened');
    }
  }

  function closeInstructions() {
    if (dom.instructionsPanel) {
      dom.instructionsPanel.classList.add('hidden');
      setAriaAttr(dom.instructionsPanel, 'aria-hidden', true);
    }
    if (sim.pausedByInstructions && sim.state === STATES.PAUSED) {
      sim.pausedByInstructions = false;
      setGameState(STATES.PLAYING);
    } else {
      sim.pausedByInstructions = false;
    }
    announce('Instructions closed');
    if (lastFocusBeforeModal) {
      safeFocus(lastFocusBeforeModal);
      lastFocusBeforeModal = null;
    }
  }

  function openSettingsModal(fromGameplay = false) {
    skipIntroSequence();
    lastFocusBeforeModal = typeof document !== 'undefined' ? document.activeElement : null;
    if (fromGameplay && sim.state === STATES.PLAYING) {
      sim.pausedBySettings = true;
      setGameState(STATES.PAUSED);
    } else {
      sim.pausedBySettings = false;
    }
    updateSettingsUI();
    if (dom.settingsPanel) {
      dom.settingsPanel.classList.remove('hidden');
      setAriaAttr(dom.settingsPanel, 'aria-hidden', false);
      safeFocus(dom.btnCloseSettings);
      announce('Settings and accessibility menu opened');
    }
  }

  function closeSettingsModal() {
    if (dom.settingsPanel) {
      dom.settingsPanel.classList.add('hidden');
      setAriaAttr(dom.settingsPanel, 'aria-hidden', true);
    }
    if (sim.pausedBySettings && sim.state === STATES.PAUSED) {
      sim.pausedBySettings = false;
      setGameState(STATES.PLAYING);
    } else {
      sim.pausedBySettings = false;
    }
    announce('Settings closed');
    if (lastFocusBeforeModal) {
      safeFocus(lastFocusBeforeModal);
      lastFocusBeforeModal = null;
    }
  }

  function finishLevel(won, reasonText) {
    if (sim.state !== STATES.PLAYING || sim.sessionEnded) {
      return;
    }
    sim.sessionEnded = true;
    const energyTarget = Math.max(1, sim.level.energyTarget);
    if (won) {
      sim.doorEnergy = energyTarget;
      sim.doorPulse = 1.0;
      const seamX = STAGE.doorX + STAGE.doorW * 0.5;
      for (let i = 0; i < 14; i++) {
        const sy = STAGE.doorY + 42 + ((STAGE.doorH - 84) * i) / 13;
        spawnSpark(seamX, sy, i % 2 === 0 ? '#ffe484' : '#ffaa44');
      }
    } else {
      sim.doorEnergy = Math.max(0, Math.min(energyTarget, Number.isFinite(sim.doorEnergy) ? sim.doorEnergy : 0));
    }
    sim.stability = Math.max(0, Math.min(100, Number.isFinite(sim.stability) ? sim.stability : 0));

    setGameState(won ? STATES.WIN : STATES.LOSE);

    const mins = Math.floor(sim.elapsedPlayTime / 60);
    const secs = Math.floor(sim.elapsedPlayTime % 60);
    const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const finalEnergyDisplay = won
      ? energyTarget
      : Math.min(energyTarget - 1, Math.round(sim.doorEnergy));
    const finalStabilityPct = Math.max(0, Math.min(100, sim.stability));
    const finalStabilityRounded = finalStabilityPct > 0 && finalStabilityPct < 1 ? 1 : Math.round(finalStabilityPct);

    if (dom.statEnergy) dom.statEnergy.textContent = `${finalEnergyDisplay} / ${energyTarget} TH`;
    if (dom.statStability) dom.statStability.textContent = `${finalStabilityRounded}%`;
    if (dom.statTime) dom.statTime.textContent = formattedTime;

    const lvlNum = Number(sim.level.code);
    if (dom.btnCompletionRestart) dom.btnCompletionRestart.textContent = `REPLAY LEVEL ${lvlNum}`;

    if (dom.completionCard) {
      dom.completionCard.classList.toggle('victory-theme', won);
      dom.completionCard.classList.toggle('defeat-theme', !won);
    }
    if (dom.completionSeal) {
      dom.completionSeal.textContent = won ? '★' : '✕';
    }
    const shakeFactor = settingsStore.screenShake ? getAnimScale() : 0;
    sim.cameraShake = (won ? 0.55 : 0.9) * shakeFactor;
    sim.doorCelebrationTimer = 0;
    sim.defeatAnimTimer = 0;

    if (won) {
      if (dom.completionEyebrow) {
        dom.completionEyebrow.textContent = sim.level.crucibleTheme ? 'FINAL CRUCIBLE MASTERED' : `LEVEL ${sim.level.code} COMPLETE`;
      }
      if (dom.completionTitle) {
        dom.completionTitle.textContent = `Level ${lvlNum} Completed`;
      }
      if (dom.completionMessage) {
        dom.completionMessage.textContent =
          lvlNum === 1
            ? 'Heat gradients mastered across the two-node thermopile! The Auxiliary Door is fully powered and unsealed.'
            : sim.level.crucibleTheme
              ? 'Grand Thermopile Crucible conquered! All 340 TH delivered across every chamber hazard and the Grand Vault Door stands unsealed.'
              : `Thermal equilibrium achieved in ${sim.level.name}. The bronze vault door has unsealed.`;
      }
      const nextIdx = sim.selectedLevelIndex + 1;
      const hasNext = nextIdx < LEVELS.length;
      if (dom.btnNextLevel) {
        dom.btnNextLevel.classList.toggle('hidden', !hasNext);
        dom.btnNextLevel.disabled = !hasNext;
      }
      if (hasNext && dom.btnNextLevelLabel) {
        dom.btnNextLevelLabel.textContent = `CONTINUE TO LEVEL ${lvlNum + 1}`;
      }
      safeFocus(hasNext ? dom.btnNextLevel : dom.btnCompletionRestart);
      audio.playDoorUnlock();
      audio.playVictoryChord();

      if (lvlNum === 1) achStore.progress.level1Wins++;
      if (lvlNum === 2) achStore.progress.level2Wins++;
      if (lvlNum === 3) achStore.progress.level3Wins++;
      if (lvlNum === 4) achStore.progress.level4Wins++;
      if (lvlNum === 5) achStore.progress.level5Wins++;
      syncAllLevelsAchievementProgress();
      if (finalStabilityRounded >= 95) {
        achStore.progress.pristineWins = Math.max(achStore.progress.pristineWins, 1);
      }
      achDirty = true;
      const unlockedTitles = evaluateAchievements(true);
      saveAchievementStore();
      const bonusNote = unlockedTitles.length > 0 ? ` Unlocked award: ${unlockedTitles.join(', ')}.` : '';
      announce(`Level ${lvlNum} completed. Final energy ${energyTarget} TH, stability ${finalStabilityRounded} percent.${bonusNote}`);
    } else {
      if (dom.completionEyebrow) dom.completionEyebrow.textContent = `LEVEL ${sim.level.code} FAILURE`;
      if (dom.completionTitle) dom.completionTitle.textContent = 'Thermopile Collapse';
      if (dom.completionMessage) dom.completionMessage.textContent = reasonText;
      if (dom.btnNextLevel) {
        dom.btnNextLevel.classList.add('hidden');
        dom.btnNextLevel.disabled = true;
      }
      announce(`Thermopile collapse. ${reasonText}`);
      safeFocus(dom.btnCompletionRestart);
      const burstLimit = isReducedMotionEffective() ? 4 : 10;
      let emitted = 0;
      for (let i = 0; i < sim.nodes.length && emitted < burstLimit; i++) {
        const n = sim.nodes[i];
        if (n.shorted || n.dampened || i === 0) {
          const count = n.shorted || n.dampened ? 3 : 2;
          for (let k = 0; k < count && emitted < burstLimit; k++) {
            spawnSpark(n.x, n.y, n.dampened ? '#c48cff' : '#ff6b57');
            emitted++;
          }
        }
      }
      audio.playDefeatTone();
    }

    // Record real run outcome, score & completion history
    const lvlKey = String(lvlNum);
    const runScore = won
      ? Math.round(energyTarget * 10 + finalStabilityPct * 6 + Math.max(0, 120 - sim.elapsedPlayTime) * 4)
      : Math.round(sim.doorEnergy * 5);
    const runGrade = won
      ? (finalStabilityPct >= 95 && sim.elapsedPlayTime <= 35 ? 'S' : (finalStabilityPct >= 80 ? 'A' : (finalStabilityPct >= 60 ? 'B' : 'C')))
      : 'F';
    if (won) statsStore.completedRuns++;
    else statsStore.failedRuns++;
    if (runScore > statsStore.bestScore) {
      statsStore.bestScore = runScore;
      statsStore.bestGrade = runGrade;
    } else if (!statsStore.bestGrade) {
      statsStore.bestGrade = runGrade;
    }
    const lvlEntry = statsStore.levels[lvlKey];
    if (lvlEntry) {
      if (won) {
        lvlEntry.wins++;
        if (lvlEntry.bestTimeSec === null || sim.elapsedPlayTime < lvlEntry.bestTimeSec) {
          lvlEntry.bestTimeSec = sim.elapsedPlayTime;
        }
      } else {
        lvlEntry.fails++;
      }
      if (finalStabilityRounded > lvlEntry.bestStability) lvlEntry.bestStability = finalStabilityRounded;
      if (runScore > lvlEntry.bestScore) lvlEntry.bestScore = runScore;
    }
    statsStore.history.unshift({
      level: lvlNum,
      won,
      energy: won ? energyTarget : sim.doorEnergy,
      target: energyTarget,
      stability: finalStabilityRounded,
      timeSec: sim.elapsedPlayTime,
      score: runScore,
      shorts: runMetrics.shorts
    });
    if (statsStore.history.length > 10) statsStore.history.length = 10;
    saveStatsStore();
    updateAnalyticsUI();
  }

  function updateHUD() {
    const target = Math.max(1, sim.level.energyTarget);
    const energyRaw = Number.isFinite(sim.doorEnergy) ? sim.doorEnergy : 0;
    const energyClamped = Math.max(0, Math.min(target, energyRaw));
    const energyPct = (energyClamped / target) * 100;
    const stabilityRaw = Number.isFinite(sim.stability) ? sim.stability : 0;
    const stabilityPct = Math.max(0, Math.min(100, stabilityRaw));
    const emberPct = Math.max(0, Math.min(100, sim.emberRemaining));

    const energyRounded = energyClamped >= target
      ? target
      : Math.min(target - 1, Math.round(energyClamped));
    const stabilityRounded = stabilityPct > 0 && stabilityPct < 1 ? 1 : Math.round(stabilityPct);
    const emberRounded = emberPct > 0 && emberPct < 1 ? 1 : Math.round(emberPct);

    const shortedLabels = [];
    let synergyCount = 0;
    for (let i = 0; i < sim.rails.length; i++) {
      const r = sim.rails[i];
      if (r.shorted) shortedLabels.push(`R${r.index + 1}`);
      if (r.synergy) synergyCount++;
    }
    const anyShort = shortedLabels.length > 0;

    let anyDampened = false;
    let anyVented = false;
    let harvestingCount = 0;
    let chipKey = '';
    for (let i = 0; i < sim.nodes.length; i++) {
      const n = sim.nodes[i];
      if (n.dampened) anyDampened = true;
      if (n.vented) anyVented = true;
      if (n.harvestRate > 0) harvestingCount++;
      chipKey += `${n.id}:${n.polarity}:${n.rail}:${n.col}:${n.energy.toFixed(1)}:${n.shorted ? 1 : 0}:${n.dampened ? 1 : 0}:${n.vented ? 1 : 0}|`;
    }

    const rateDisplay = Math.max(0, safeFinite(sim.networkHarvestRate, 0));
    const surgeKey = sim.level.hasThermalSurges ? sim.thermalSurge.phase : '';
    const hudKey = `${energyPct.toFixed(1)}|${stabilityPct.toFixed(1)}|${emberPct.toFixed(1)}|${rateDisplay.toFixed(1)}|${sim.selectedNodeId}|${anyShort ? shortedLabels.join(',') : ''}|${anyDampened}|${anyVented}|${surgeKey}|${synergyCount}|${harvestingCount}|${chipKey}`;
    if (hudKey === sim.lastHudKey) return;
    sim.lastHudKey = hudKey;

    if (dom.energyFill) {
      dom.energyFill.style.width = `${energyPct.toFixed(1)}%`;
      setAriaAttr(dom.energyFill, 'aria-valuemax', target);
      setAriaAttr(dom.energyFill, 'aria-valuenow', energyRounded);
      setAriaAttr(dom.energyFill, 'aria-valuetext', `${energyRounded} of ${target} TH`);
    }
    if (dom.energyValue) {
      dom.energyValue.textContent = `${energyRounded} / ${target} TH`;
      dom.energyValue.title = rateDisplay > 0.05
        ? `Transferring +${rateDisplay.toFixed(1)} TH/s toward ${target} TH door goal`
        : `${energyRounded} of ${target} TH delivered to Auxiliary Door`;
    }

    if (dom.stabilityFill) {
      dom.stabilityFill.style.width = `${stabilityPct.toFixed(1)}%`;
      dom.stabilityFill.classList.toggle('warning', stabilityPct < 38);
      setAriaAttr(dom.stabilityFill, 'aria-valuenow', stabilityRounded);
      setAriaAttr(dom.stabilityFill, 'aria-valuetext', `${stabilityRounded}%`);
    }
    if (dom.stabilityValue) dom.stabilityValue.textContent = `${stabilityRounded}%`;

    if (dom.emberFill) {
      dom.emberFill.style.width = `${emberPct.toFixed(1)}%`;
      setAriaAttr(dom.emberFill, 'aria-valuenow', emberRounded);
      setAriaAttr(dom.emberFill, 'aria-valuetext', `${emberRounded}%`);
    }
    if (dom.emberValue) {
      dom.emberValue.textContent = `${emberRounded}%`;
      dom.emberValue.title = `${Math.round(Math.max(0, safeFinite(sim.totalAvailableHeat, 0)))} TH thermal reserve remaining across hearths`;
    }

    if (dom.networkStatus) {
      dom.networkStatus.className = 'network-badge';
      if (anyShort) {
        dom.networkStatus.textContent = 'NETWORK: RAIL SHORT';
        dom.networkStatus.classList.add('danger');
        dom.networkStatus.title = `Thermal short on ${shortedLabels.join(', ')} — separate identical charges immediately`;
      } else if (anyDampened) {
        dom.networkStatus.textContent = 'NETWORK: DAMPENED';
        dom.networkStatus.classList.add('danger');
        dom.networkStatus.title = 'Acoustic dampener clamp muting node transfer — reposition node';
      } else if (anyVented && harvestingCount === 0) {
        dom.networkStatus.textContent = 'NETWORK: VENT SURGE';
        dom.networkStatus.classList.add('danger');
        dom.networkStatus.title = 'Thermal vent reducing harvest efficiency in affected columns — reposition nodes';
      } else if (synergyCount > 0) {
        dom.networkStatus.textContent = harvestingCount > 0
          ? (rateDisplay > 0.05
            ? `NETWORK: SYNERGY ×${synergyCount} · +${rateDisplay.toFixed(1)}/s`
            : `NETWORK: SYNERGY ×${synergyCount} · ACTIVE`)
          : `NETWORK: SYNERGY ×${synergyCount}`;
        dom.networkStatus.classList.add('synergy');
        dom.networkStatus.title = `${synergyCount} opposite-polarity thermocouple pair${synergyCount > 1 ? 's' : ''} active (+${rateDisplay.toFixed(1)} TH/s)`;
      } else if (harvestingCount > 0) {
        dom.networkStatus.textContent = rateDisplay > 0.05
          ? `NETWORK: HARVESTING +${rateDisplay.toFixed(1)}/s`
          : `NETWORK: HARVESTING (${harvestingCount})`;
        dom.networkStatus.classList.add('optimal');
        dom.networkStatus.title = `Harvesting on ${harvestingCount} node${harvestingCount > 1 ? 's' : ''} (+${rateDisplay.toFixed(1)} TH/s) — pair +/− for synergy`;
      } else {
        dom.networkStatus.textContent = 'NETWORK: STANDBY';
        dom.networkStatus.classList.add('optimal');
        dom.networkStatus.title = 'Position a node over an ember hearth to begin thermal transfer';
      }
    }

    const selectedNode = getNodeById(sim.selectedNodeId);
    if (dom.btnFlipPolarity && selectedNode) {
      const curSym = selectedNode.polarity === 1 ? '+' : '−';
      const nextSym = selectedNode.polarity === 1 ? '−' : '+';
      const label = `Invert Node #${selectedNode.label} charge (${curSym} → ${nextSym}) [Space]`;
      dom.btnFlipPolarity.title = label;
      setAriaAttr(dom.btnFlipPolarity, 'aria-label', label);
    }

    // Update Node Status Strip chips
    for (const node of sim.nodes) {
      if (!node._chipEl) continue;
      const isPos = node.polarity === 1;
      const isSel = sim.selectedNodeId === node.id;
      node._chipEl.classList.toggle('selected', isSel);
      node._chipEl.classList.toggle('shorted', node.shorted);
      node._chipEl.classList.toggle('dampened', node.dampened);
      setAriaAttr(node._chipEl, 'aria-pressed', isSel);
      node._chipPol.className = `chip-pol ${isPos ? 'pos' : 'neg'}`;
      node._chipPol.textContent = `#${node.label}${isPos ? '+' : '−'}`;
      const statusTag = node.shorted
        ? ' SHORT'
        : node.dampened
          ? ' MUTE'
          : node.vented
            ? ' VENT'
            : '';
      node._chipMeta.textContent = `R${node.rail + 1}·P${node.col + 1} ${node.energy.toFixed(1)}TH${statusTag}`;
      setAriaAttr(
        node._chipEl,
        'aria-label',
        `Node ${node.label}, ${isPos ? 'positive' : 'negative'} charge, Rail ${node.rail + 1} Slot ${node.col + 1}, ${node.energy.toFixed(1)} TH${statusTag ? ', ' + statusTag.trim() : ''}`
      );
    }

    if (dom.alertBanner) {
      const wasHidden = dom.alertBanner.classList.contains('hidden');
      if (anyShort) {
        const msg = sim.level.railCount === 1
          ? 'CHARGE-CONTACT SHORT — PRESS SPACE OR FLIP CHARGE SO NODES ARE (+) AND (−)'
          : `CHARGE-CONTACT SHORT ON ${shortedLabels.join(', ')} — SEPARATE IDENTICAL CHARGES`;
        dom.alertBanner.textContent = msg;
        dom.alertBanner.classList.remove('hidden');
        if (sim.state === STATES.PLAYING) announce(`Warning: ${msg}`);
      } else if (anyDampened) {
        const msg = 'ACOUSTIC DAMPENER CLAMP — REPOSITION NODE IMMEDIATELY';
        dom.alertBanner.textContent = msg;
        dom.alertBanner.classList.remove('hidden');
        if (sim.state === STATES.PLAYING) announce(`Warning: ${msg}`);
      } else {
        dom.alertBanner.classList.add('hidden');
      }
      const isHiddenNow = dom.alertBanner.classList.contains('hidden');
      if (wasHidden !== isHiddenNow && booted && sim.state === STATES.PLAYING) {
        resizeCanvas();
      }
    }
  }

  // --------------------------------------------------------------------------
  // Particle Spawners
  // --------------------------------------------------------------------------
  function spawnEmberParticle(randomHeight = false) {
    const limits = getParticleLimits();
    if (sim.embers.length >= limits.embers) return;

    let activeCount = 0;
    for (let i = 0; i < sim.hearths.length; i++) {
      const h = sim.hearths[i];
      if (sim.state === STATES.MENU || (h.availableHeat > 0.05 && !h.exhausted)) activeCount++;
    }
    if (activeCount === 0) return;

    let pick = Math.floor(Math.random() * activeCount);
    let chosen = null;
    for (let i = 0; i < sim.hearths.length; i++) {
      const h = sim.hearths[i];
      if (sim.state === STATES.MENU || (h.availableHeat > 0.05 && !h.exhausted)) {
        if (pick === 0) {
          chosen = h;
          break;
        }
        pick--;
      }
    }
    if (!chosen) return;

    const originX = chosen.x + (Math.random() - 0.5) * chosen.widthPx * 0.88;
    const heatBoost = sim.state === STATES.MENU ? 0.75 : chosen.intensity;

    const startY = randomHeight
      ? STAGE.top + Math.random() * (STAGE.hearthY - STAGE.top)
      : STAGE.hearthY - 6 + Math.random() * 14;

    const e = particlePools.embers.pop() || {};
    e.x = originX;
    e.y = startY;
    e.vx = (Math.random() - 0.5) * 16;
    e.vy = -(38 + Math.random() * 50) * (0.45 + 0.55 * heatBoost);
    e.size = 1.8 + Math.random() * 3.4;
    e.life = randomHeight ? Math.random() : 1.0;
    e.maxLife = 1.0;
    e.wobblePhase = Math.random() * Math.PI * 2;
    e.hueShift = Math.random();
    sim.embers.push(e);
  }

  function spawnEnergyParticle(node, railY) {
    const limits = getParticleLimits();
    if (sim.energyStreams.length >= limits.streams) return;

    const p = particlePools.streams.pop() || {};
    p.x = node.x;
    p.startX = node.x;
    p.y = railY;
    p.baseY = railY;
    p.targetX = STAGE.doorX + 18;
    p.vx = 390 + Math.random() * 130;
    p.size = 3.6 + Math.random() * 2.4;
    p.alpha = 1.0;
    p.phase = Math.random() * Math.PI * 2;
    p.synergy = Boolean(sim.rails[node.rail]?.synergy);
    sim.energyStreams.push(p);
  }

  function spawnSpark(x, y, color = '#ff5c47') {
    const limits = getParticleLimits();
    if (sim.sparks.length >= limits.sparks) return;

    const angle = Math.random() * Math.PI * 2;
    const speed = 55 + Math.random() * 140;
    const maxLife = 0.35 + Math.random() * 0.25;
    const s = particlePools.sparks.pop() || {};
    s.x = x;
    s.y = y;
    s.prevX = x;
    s.prevY = y;
    s.vx = Math.cos(angle) * speed;
    s.vy = Math.sin(angle) * speed;
    s.life = maxLife;
    s.maxLife = maxLife;
    s.color = color;
    sim.sparks.push(s);
  }

  // --------------------------------------------------------------------------
  // Node Positioning & Polarity Actions
  // --------------------------------------------------------------------------
  function evaluateRailNetwork(dt = 0, sparkChance = 0) {
    for (let i = 0; i < sim.nodes.length; i++) {
      sim.nodes[i].shorted = false;
    }

    let shortedRailCount = 0;

    for (let rIdx = 0; rIdx < sim.rails.length; rIdx++) {
      const rail = sim.rails[rIdx];
      if (dt > 0) {
        rail.resonanceFlash = Math.max(0, rail.resonanceFlash - dt * 2.4);
      }

      let posCount = 0;
      let negCount = 0;
      let firstNode = null;
      let secondNode = null;

      for (let i = 0; i < sim.nodes.length; i++) {
        const n = sim.nodes[i];
        n.polarity = normalizePolarity(n.polarity);
        if (n.rail !== rail.index || sim.draggingNodeId === n.id) continue;
        if (n.polarity === 1) posCount++;
        else negCount++;
        if (!firstNode) firstNode = n;
        else if (!secondNode) secondNode = n;
      }

      // Charge-contact restriction: two identically charged nodes on the same rail
      rail.shorted = posCount >= 2 || negCount >= 2;
      rail.synergy = !rail.shorted && posCount === 1 && negCount === 1;
      if (sim.state === STATES.PLAYING && rail.shorted && !rail.wasShorted) {
        statsStore.shortsTriggered++;
        runMetrics.shorts++;
        statsDirty = true;
      }
      rail.wasShorted = rail.shorted;

      if (rail.synergy && firstNode && secondNode) {
        rail.deltaT = Math.abs(firstNode.temperature - secondNode.temperature);
      } else if (!rail.shorted && posCount + negCount === 1 && firstNode) {
        rail.deltaT = Math.max(0, firstNode.temperature - AMBIENT_TEMP_C);
      } else {
        rail.deltaT = 0;
      }

      if (rail.shorted) {
        shortedRailCount++;
        if (dt > 0) rail.harmonicAmp = Math.min(1, rail.harmonicAmp + dt * 6);
        for (let i = 0; i < sim.nodes.length; i++) {
          const n = sim.nodes[i];
          if (n.rail !== rail.index || sim.draggingNodeId === n.id) continue;
          if ((n.polarity === 1 && posCount >= 2) || (n.polarity === -1 && negCount >= 2)) {
            n.shorted = true;
            if (sparkChance > 0 && Math.random() < sparkChance) {
              spawnSpark(n.x + (Math.random() - 0.5) * 26, rail.y + (Math.random() - 0.5) * 14, '#ff5940');
            }
          }
        }
      } else if (dt > 0) {
        rail.harmonicAmp = Math.max(0, rail.harmonicAmp - dt * 4);
      }
    }

    return shortedRailCount;
  }

  function emitShortConflictFeedback(railIndex) {
    audio.playShortWarning();
    if (settingsStore.screenShake && !isReducedMotionEffective()) {
      sim.cameraShake = Math.max(sim.cameraShake, 0.42 * getAnimScale());
    }
    const rail = sim.rails[railIndex];
    if (!rail) return;
    rail.resonanceFlash = 1.0;
    for (let i = 0; i < sim.nodes.length; i++) {
      const n = sim.nodes[i];
      if (n.rail === railIndex && n.shorted) {
        spawnSpark(n.x, rail.y, '#ff5940');
        spawnSpark(n.x + (Math.random() - 0.5) * 18, rail.y + (Math.random() - 0.5) * 12, '#ff9a52');
      }
    }
  }

  function moveNodeTo(node, targetRail, targetCol, playSound = true) {
    if (!node || !Number.isFinite(targetRail) || !Number.isFinite(targetCol)) return false;
    const cfg = sim.level;
    const clampedRail = Math.max(0, Math.min(cfg.railCount - 1, Math.round(targetRail)));
    const clampedCol = Math.max(0, Math.min(cfg.colCount - 1, Math.round(targetCol)));

    // Prevent two nodes from occupying the exact same rail slot
    let finalCol = clampedCol;
    const occupant = sim.nodes.find(
      (other) => other.id !== node.id && other.rail === clampedRail && other.col === finalCol
    );

    if (occupant) {
      let foundAlt = false;
      const dirs = (clampedRail === node.rail && clampedCol !== node.col)
        ? (clampedCol > node.col ? [1, -1] : [-1, 1])
        : [1, -1];
      for (let offset = 1; offset < cfg.colCount; offset++) {
        for (const dir of dirs) {
          const testCol = clampedCol + offset * dir;
          if (testCol >= 0 && testCol < cfg.colCount) {
            const busy = sim.nodes.some(
              (other) => other.id !== node.id && other.rail === clampedRail && other.col === testCol
            );
            if (!busy) {
              finalCol = testCol;
              foundAlt = true;
              break;
            }
          }
        }
        if (foundAlt) break;
      }
      if (!foundAlt) {
        // Rail is completely full; snap node back to its previous valid coordinates
        node.targetX = getColX(node.col, cfg.colCount);
        node.targetY = getRailY(node.rail, cfg.railCount);
        return false;
      }
    }

    const changed = node.rail !== clampedRail || node.col !== finalCol;
    node.rail = clampedRail;
    node.col = finalCol;
    node.targetX = getColX(finalCol, cfg.colCount);
    node.targetY = getRailY(clampedRail, cfg.railCount);

    if (changed) {
      evaluateRailNetwork(0, 0);
      if (node.shorted) {
        if (playSound) emitShortConflictFeedback(clampedRail);
      } else if (playSound) {
        audio.playMarimba(clampedRail, cfg.railCount, 0.13, finalCol);
        if (sim.rails[clampedRail]) {
          sim.rails[clampedRail].resonanceFlash = 1.0;
        }
      }
      updateHUD();
    }
    return true;
  }

  function flipSelectedNodePolarity() {
    if (sim.state !== STATES.PLAYING) return;
    const node = getNodeById(sim.selectedNodeId);
    if (!node) return;
    node.polarity = normalizePolarity(node.polarity) === 1 ? -1 : 1;

    if (sim.draggingNodeId !== node.id) {
      evaluateRailNetwork(0, 0);
    }

    if (node.shorted) {
      emitShortConflictFeedback(node.rail);
    } else {
      audio.playPolarityFlip();
      if (sim.rails[node.rail]) {
        sim.rails[node.rail].resonanceFlash = 0.8;
      }
      achStore.progress.safeFlips++;
      achDirty = true;
      evaluateAchievements();
      saveAchievementStore();
    }
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // Simulation Update (Delta-Time Driven)
  // --------------------------------------------------------------------------
  function update(dt) {
    if (sim.state === STATES.PAUSED || dt <= 0) {
      return;
    }

    sim.time += dt;
    sim.doorPulse = Math.max(0, sim.doorPulse - dt * 2.5);
    sim.cameraShake = Math.max(0, sim.cameraShake - dt * 4.5);

    // Ambient dust drifts gently outside pause stasis & rises slightly faster in active ember thermal currents
    const thermalDraftBoost = isReducedMotionEffective() ? 1.0 : 1.38;
    for (let i = 0; i < sim.ambientDust.length; i++) {
      const d = sim.ambientDust[i];
      let vyMult = 1.0;
      if (sim.state === STATES.PLAYING && d.y > STAGE.top - 40 && d.y < STAGE.hearthY + 20) {
        for (let hIdx = 0; hIdx < sim.hearths.length; hIdx++) {
          const h = sim.hearths[hIdx];
          if (h.intensity > 0.08 && Math.abs(d.x - h.x) < h.widthPx * 0.6) {
            vyMult = thermalDraftBoost;
            break;
          }
        }
      }
      d.y += d.vy * vyMult * dt;
      d.x += (d.vx + Math.sin(sim.time * 0.8 + d.phase) * 5) * dt;
      if (d.y < -10) {
        d.y = WORLD_H + 10;
        d.x = Math.random() * WORLD_W;
      }
    }

    updateParticles(dt);

    if (sim.state === STATES.MENU) {
      const animScale = getAnimScale();
      if (sim.introTimer > 0) {
        sim.introTimer = Math.max(0, sim.introTimer - dt);
        sim.cameraZoom = 1 + (sim.introTimer / 1.85) * 0.045 * animScale;
        if (sim.introTimer <= 0) {
          skipIntroSequence();
        }
      } else {
        sim.cameraZoom = 1;
      }
      if (sim.embers.length < Math.min(34, getParticleLimits().embers) && Math.random() < 0.35) {
        spawnEmberParticle(false);
      }
      if (sim.rails.length > 0 && sim.nodes.length > 0 && Math.random() < 0.045) {
        const sampleNode = sim.nodes[Math.floor(Math.random() * sim.nodes.length)];
        const sampleRail = sim.rails[sampleNode.rail];
        if (sampleRail) spawnEnergyParticle(sampleNode, sampleRail.y);
      }
      return;
    }

    if (sim.state === STATES.WIN) {
      sim.doorOpenProgress = Math.min(1, sim.doorOpenProgress + dt * 1.45);
      sim.doorCelebrationTimer += dt;
      if (!isReducedMotionEffective()) {
        const zoomTarget = 1 + (sim.level.crucibleTheme ? 0.038 : 0.028) * getAnimScale();
        sim.cameraZoom += (zoomTarget - sim.cameraZoom) * Math.min(1, dt * 3.5);
        const celebrateDur = sim.level.crucibleTheme ? 2.1 : 1.35;
        if (sim.doorCelebrationTimer < celebrateDur && Math.random() < (sim.level.crucibleTheme ? 0.65 : 0.42)) {
          spawnSpark(
            STAGE.doorX + STAGE.doorW * 0.5 + (Math.random() - 0.5) * 48,
            STAGE.doorY + 54 + Math.random() * (STAGE.doorH - 108),
            Math.random() < 0.5 ? '#ffe484' : '#ffaa3b'
          );
        }
      }
      return;
    }

    if (sim.state === STATES.LOSE) {
      sim.defeatAnimTimer = Math.min(1, sim.defeatAnimTimer + dt * 1.8);
      if (!isReducedMotionEffective()) {
        const zoomTarget = 1 - 0.015 * getAnimScale();
        sim.cameraZoom += (zoomTarget - sim.cameraZoom) * Math.min(1, dt * 3.2);
      }
      return;
    }

    if (sim.state !== STATES.PLAYING) {
      return;
    }

    sim.cameraZoom = 1;
    if (sim.levelBannerTimer > 0) {
      sim.levelBannerTimer = Math.max(0, sim.levelBannerTimer - dt);
    }

    sim.elapsedPlayTime += dt;
    if (settingsStore.musicEnabled) {
      sim.musicClock += dt;
      if (sim.musicClock >= 3.8) {
        sim.musicClock -= 3.8;
        audio.playAmbientPadNote(sim.musicStep);
        sim.musicStep = (sim.musicStep + 1) % 4;
      }
    }
    const cfg = sim.level;

    // 1. Update Cooling Ember Hearths (finite clamped availableHeat + optional drift)
    let totalHeat = 0;
    let totalMaxHeat = 0;

    for (const h of sim.hearths) {
      h.beingHarvested = false;

      if (h.driftAmp > 0) {
        const prevCol = h.currentCol;
        if (h.migrationMode === 'interval_reverse') {
          const period = Math.max(0.5, h.reversePeriod || 4.5);
          const offsetTime = sim.elapsedPlayTime + (h.phase / (Math.PI * 2)) * period;
          const phaseNorm = (offsetTime % (period * 2)) / period;
          const tri = phaseNorm <= 1 ? (phaseNorm * 2 - 1) : (3 - phaseNorm * 2);
          h.currentCol = h.baseCol + tri * h.driftAmp;
        } else if (h.migrationMode === 'counter_harmonic') {
          const tShift = sim.elapsedPlayTime * h.driftSpeed;
          const waveMix = Math.sin(tShift + h.phase) * 0.68 + Math.sin(tShift * 2.0 + h.phase * 1.3) * 0.32;
          h.currentCol = h.baseCol + waveMix * h.driftAmp;
        } else {
          h.currentCol = h.baseCol + Math.sin(sim.elapsedPlayTime * h.driftSpeed + h.phase) * h.driftAmp;
        }
        h.currentCol = Math.max(0.4, Math.min(cfg.colCount - 1.4, h.currentCol));
        const colDelta = h.currentCol - prevCol;
        if (colDelta > 0.0005) h.driftDir = 1;
        else if (colDelta < -0.0005) h.driftDir = -1;
        h.x = getColX(h.currentCol, cfg.colCount);
      }

      if (h.availableHeat > 0 && cfg.ambientCoolRate > 0) {
        h.availableHeat = Math.max(0, Math.min(h.maxHeat, h.availableHeat - cfg.ambientCoolRate * dt));
      } else {
        h.availableHeat = Math.max(0, Math.min(h.maxHeat, h.availableHeat));
      }

      if (h.availableHeat <= 0.0005) {
        h.availableHeat = 0;
        h.exhausted = true;
      } else {
        h.exhausted = false;
      }

      const maxHeat = Math.max(1, h.maxHeat);
      const heatRatio = h.availableHeat / maxHeat;
      h.intensity = heatRatio > 0 ? (0.22 + 0.78 * heatRatio) * (0.9 + 0.1 * Math.sin(sim.time * 2.5 + h.phase)) : 0;

      totalHeat += h.availableHeat;
      totalMaxHeat += maxHeat;
    }

    sim.emberRemaining = totalMaxHeat > 0 ? Math.max(0, Math.min(100, (totalHeat / totalMaxHeat) * 100)) : 0;

    if (totalHeat > 0.2 && sim.embers.length < getParticleLimits().embers && Math.random() < 0.7) {
      spawnEmberParticle(false);
    }

    // 1b. Update Thermal Vent Pulses (Level 04+) & Thermal Surge Cycles (Level 05)
    if (cfg.hasThermalVents) {
      updateThermalVents(dt);
    }
    if (cfg.hasThermalSurges) {
      updateThermalSurge(dt);
    }

    // 2. Update Off-Beat Acoustic Dampeners (Level 2 uniform, Level 3 staggered, Level 4 alternating, Level 5 overlapping)
    if (cfg.hasDampeners && cfg.dampenerBpm > 0) {
      const beatDuration = 60 / cfg.dampenerBpm;
      const cycleDuration = beatDuration * 4;
      sim.dampenerClock += dt;
      if (sim.dampenerClock >= cycleDuration) {
        sim.dampenerClock %= cycleDuration;
        createNextDampenerWave();
      }
      const norm = sim.dampenerClock / cycleDuration;
      sim.dampenerCycleNorm = norm;
      sim.dampenerBeatPhase = (sim.dampenerClock % beatDuration) / beatDuration;

      const isDualGroup = Boolean(cfg.dampenerStaggered || cfg.dampenerAlternatingLanes || cfg.dampenerOverlapping);
      const currentBeat = Math.min(3, Math.floor(norm * 4));
      if (currentBeat !== sim.dampenerLastBeat) {
        sim.dampenerLastBeat = currentBeat;
        const tickCutoff = isDualGroup ? 0.66 : 0.48;
        if (norm < tickCutoff) {
          audio.playDampenerTick(currentBeat);
        }
      }

      const jawCloseLerp = 1 - Math.exp(-16 * dt);
      const jawOpenLerp = 1 - Math.exp(-8 * dt);
      const burstPerNode = isReducedMotionEffective() ? 2 : (getVfxLevel() === 0 ? 2 : 6);

      if (isDualGroup) {
        const groupPhases = cfg.dampenerOverlapping
          ? [
            norm < 0.38 ? 'TELEGRAPH' : (norm < 0.68 ? 'CLAMPED' : 'RELEASE'),
            norm < 0.14 ? 'RELEASE' : (norm < 0.58 ? 'TELEGRAPH' : (norm < 0.88 ? 'CLAMPED' : 'RELEASE'))
          ]
          : cfg.dampenerAlternatingLanes
            ? [
              norm < 0.38 ? 'TELEGRAPH' : (norm < 0.68 ? 'CLAMPED' : 'RELEASE'),
              norm < 0.28 ? 'RELEASE' : (norm < 0.66 ? 'TELEGRAPH' : (norm < 0.94 ? 'CLAMPED' : 'RELEASE'))
            ]
            : [
              norm < 0.38 ? 'TELEGRAPH' : (norm < 0.70 ? 'CLAMPED' : 'RELEASE'),
              norm < 0.22 ? 'RELEASE' : (norm < 0.62 ? 'TELEGRAPH' : (norm < 0.94 ? 'CLAMPED' : 'RELEASE'))
            ];

        for (let g = 0; g < 2; g++) {
          const gPhase = groupPhases[g];
          if (gPhase === 'CLAMPED' && sim.dampenerGroupState[g] !== 'CLAMPED') {
            audio.playDampenerClamp();
            if (settingsStore.screenShake && !isReducedMotionEffective()) {
              sim.cameraShake = Math.max(sim.cameraShake, 0.42 * getAnimScale());
            }
            let hitAnyGroupClamp = false;
            for (const n of sim.nodes) {
              if (sim.draggingNodeId === n.id) continue;
              const hitDampener = sim.dampeners.some(
                (d) => (d.group || 0) === g && d.rail === n.rail && (n.col === d.colStart || n.col === d.colEnd)
              );
              if (hitDampener) {
                hitAnyGroupClamp = true;
                n.clampFlash = 1.0;
                for (let k = 0; k < burstPerNode; k++) {
                  spawnSpark(n.x, n.y, k % 2 === 0 ? '#c48cff' : '#ff8c7a');
                }
              }
            }
            if (hitAnyGroupClamp) {
              currentDampenerStreak = 0;
            } else {
              currentDampenerStreak++;
              if (currentDampenerStreak > achStore.progress.maxDampenerStreak) {
                achStore.progress.maxDampenerStreak = currentDampenerStreak;
                achDirty = true;
              }
            }
          }
          sim.dampenerGroupState[g] = gPhase;
        }

        let anyClamped = false;
        let anyTelegraph = false;
        for (const d of sim.dampeners) {
          const g = d.group === 1 ? 1 : 0;
          const phaseForD = groupPhases[g];
          d.state = phaseForD;
          if (phaseForD === 'CLAMPED') anyClamped = true;
          else if (phaseForD === 'TELEGRAPH') anyTelegraph = true;
          const targetClamp = phaseForD === 'CLAMPED' ? 1 : 0;
          const rate = phaseForD === 'CLAMPED' ? jawCloseLerp : jawOpenLerp;
          d.clampAmount += (targetClamp - d.clampAmount) * rate;
          if (d.clampAmount < 0.001) d.clampAmount = 0;
          if (d.clampAmount > 0.999) d.clampAmount = 1;
        }
        sim.dampenerPhaseState = anyClamped ? 'CLAMPED' : (anyTelegraph ? 'TELEGRAPH' : 'RELEASE');
      } else {
        const nextPhase = norm < 0.48 ? 'TELEGRAPH' : (norm < 0.84 ? 'CLAMPED' : 'RELEASE');
        if (nextPhase === 'CLAMPED' && sim.dampenerPhaseState !== 'CLAMPED') {
          audio.playDampenerClamp();
          if (settingsStore.screenShake && !isReducedMotionEffective()) {
            sim.cameraShake = Math.max(sim.cameraShake, 0.45 * getAnimScale());
          }
          let hitAnyThisClamp = false;
          for (const n of sim.nodes) {
            if (sim.draggingNodeId === n.id) continue;
            const hitDampener = sim.dampeners.some(
              (d) => d.rail === n.rail && (n.col === d.colStart || n.col === d.colEnd)
            );
            if (hitDampener) {
              hitAnyThisClamp = true;
              n.clampFlash = 1.0;
              for (let k = 0; k < burstPerNode; k++) {
                spawnSpark(n.x, n.y, k % 2 === 0 ? '#c48cff' : '#ff8c7a');
              }
            }
          }
          if (hitAnyThisClamp) {
            currentDampenerStreak = 0;
          } else {
            currentDampenerStreak++;
            if (currentDampenerStreak > achStore.progress.maxDampenerStreak) {
              achStore.progress.maxDampenerStreak = currentDampenerStreak;
              achDirty = true;
            }
          }
        }
        sim.dampenerPhaseState = nextPhase;

        const targetClamp = nextPhase === 'CLAMPED' ? 1 : 0;

        for (const d of sim.dampeners) {
          d.state = nextPhase;
          const rate = nextPhase === 'CLAMPED' ? jawCloseLerp : jawOpenLerp;
          d.clampAmount += (targetClamp - d.clampAmount) * rate;
          if (d.clampAmount < 0.001) d.clampAmount = 0;
          if (d.clampAmount > 0.999) d.clampAmount = 1;
        }
      }
    }

    // 3. Interpolate node positions & update node thermal states (frame-rate independent smoothing)
    const posLerp = 1 - Math.exp(-16 * dt);
    const heatLerp = 1 - Math.exp(-2.4 * dt);
    const coolLerp = 1 - Math.exp(-1.5 * dt);

    for (const node of sim.nodes) {
      node.pulsePhase += dt * 3.2;
      if (node.selectPulse > 0) {
        node.selectPulse = Math.max(0, node.selectPulse - dt * 2.8);
      }
      if (node.clampFlash > 0) {
        node.clampFlash = Math.max(0, node.clampFlash - dt * 3.2);
      }
      if (sim.draggingNodeId !== node.id) {
        node.x += (node.targetX - node.x) * posLerp;
        node.y += (node.targetY - node.y) * posLerp;
      }
      node.shorted = false;
      node.dampened = false;
      node.vented = false;
      node.ventFactor = 1.0;
      node.inPlume = false;
      node.activeHearth = null;
      node.harvestRate = 0;

      if (cfg.hasThermalVents && sim.draggingNodeId !== node.id) {
        for (let vi = 0; vi < sim.thermalVents.length; vi++) {
          const v = sim.thermalVents[vi];
          if (v.state === 'ACTIVE' &&
            node.col >= v.colStart && node.col <= v.colEnd &&
            v.rails.indexOf(node.rail) !== -1) {
            node.vented = true;
            node.ventFactor = 0.32;
            break;
          }
        }
      }

      // Detect heat interaction with nearest active cooling ember source
      let bestOverlap = 0;
      let bestHearth = null;
      for (const h of sim.hearths) {
        if (h.availableHeat <= 0) continue;
        const dist = Math.abs(node.x - h.x);
        const halfW = h.widthPx * 0.58;
        if (dist < halfW) {
          const heatRatio = Math.max(0.2, h.availableHeat / Math.max(1, h.maxHeat));
          const overlap = (1 - (dist / halfW) * 0.4) * heatRatio;
          if (overlap > bestOverlap) {
            bestOverlap = overlap;
            bestHearth = h;
          }
        }
      }

      const prevTemp = Math.max(AMBIENT_TEMP_C, Math.min(MAX_NODE_TEMP_C, safeFinite(node.temperature, AMBIENT_TEMP_C)));
      node.temperature = prevTemp;
      if (bestHearth && sim.draggingNodeId !== node.id) {
        node.inPlume = true;
        node.activeHearth = bestHearth;
        const targetTemp = AMBIENT_TEMP_C + (MAX_NODE_TEMP_C - AMBIENT_TEMP_C) * Math.min(1, bestOverlap * 1.15);
        node.temperature += (targetTemp - node.temperature) * heatLerp;
      } else {
        node.temperature += (AMBIENT_TEMP_C - node.temperature) * coolLerp;
      }
      node.temperature = Math.max(AMBIENT_TEMP_C, Math.min(MAX_NODE_TEMP_C, safeFinite(node.temperature, AMBIENT_TEMP_C)));
      const tempStep = node.temperature - prevTemp;
      node.tempTrend = tempStep > 0.05 ? 1 : (tempStep < -0.05 ? -1 : 0);
      node.tempState = getTemperatureLabel(node.temperature);
    }

    // 4. Evaluate Rail Polarity Rules & Heat Gradients (single pass per rail)
    const shortedRailCount = evaluateRailNetwork(dt, 0.28);
    const anyRailShorted = shortedRailCount > 0;

    // 5. Thermal Energy Harvesting (limited by ember's remaining availableHeat & door target)
    const energyTarget = Math.max(1, safeFinite(cfg.energyTarget, 100));
    sim.doorEnergy = Math.max(0, Math.min(energyTarget, safeFinite(sim.doorEnergy, 0)));
    let totalHarvestedThisFrame = 0;
    let synergyHarvestedThisFrame = 0;
    let dampenerHits = 0;

    for (const node of sim.nodes) {
      node.energy = Math.max(0, safeFinite(node.energy, 0));
      if (sim.draggingNodeId === node.id) continue;

      if (cfg.hasDampeners) {
        for (const d of sim.dampeners) {
          if (d.state === 'CLAMPED' && d.rail === node.rail &&
            (node.col === d.colStart || node.col === d.colEnd)) {
            node.dampened = true;
            dampenerHits++;
            if (Math.random() < 0.22) {
              spawnSpark(node.x, node.y, '#c48cff');
            }
            break;
          }
        }
      }

      const railObj = sim.rails[node.rail];
      if (!railObj || railObj.shorted || node.shorted || node.dampened) continue;

      if (node.inPlume && node.activeHearth && safeFinite(node.activeHearth.availableHeat, 0) > 0) {
        const remainingDoorCap = Math.max(0, energyTarget - (sim.doorEnergy + totalHarvestedThisFrame));
        if (remainingDoorCap <= 0) continue;

        // Heat-gradient factor: stronger ΔT between paired nodes drives faster transfer
        const safeDeltaT = Math.max(0, safeFinite(railObj.deltaT, 0));
        const gradientBoost = railObj.synergy
          ? 0.65 + 1.15 * Math.min(1, safeDeltaT / 180)
          : 0.75;
        const mult = railObj.synergy ? Math.max(1, safeFinite(cfg.synergyMultiplier, 1.45)) : 1.0;
        const tempFactor = Math.max(0.35, (node.temperature - AMBIENT_TEMP_C) / (MAX_NODE_TEMP_C - AMBIENT_TEMP_C));
        const ventMult = Number.isFinite(node.ventFactor) ? node.ventFactor : 1.0;
        const surgeMult = cfg.hasThermalSurges && Number.isFinite(sim.thermalSurge.multiplier) ? sim.thermalSurge.multiplier : 1.0;
        const desiredRate = Math.max(0, safeFinite(cfg.baseHarvestRate, 4) * gradientBoost * mult * (0.45 + 0.55 * tempFactor) * ventMult * surgeMult);

        const wanted = desiredRate * dt;
        const availHeat = Math.max(0, safeFinite(node.activeHearth.availableHeat, 0));
        const harvested = Math.max(0, Math.min(wanted, availHeat, remainingDoorCap));

        if (Number.isFinite(harvested) && harvested > 0) {
          node.activeHearth.availableHeat = Math.max(0, availHeat - harvested);
          node.activeHearth.beingHarvested = true;
          if (node.activeHearth.availableHeat <= 0.0005) {
            node.activeHearth.availableHeat = 0;
            node.activeHearth.exhausted = true;
          }
          node.energy = Math.max(0, node.energy + harvested);
          node.harvestRate = Math.max(0, safeFinite(harvested / Math.max(0.0001, dt), 0));
          totalHarvestedThisFrame += harvested;
          if (railObj.synergy) synergyHarvestedThisFrame += harvested;

          node.emitTimer = Math.min(2, node.emitTimer + dt * (railObj.synergy ? 8.5 : 5.5));
          if (node.emitTimer >= 1) {
            node.emitTimer -= 1;
            spawnEnergyParticle(node, railObj.y);
          }
        }
      }
    }

    // 6. Deliver Harvested Thermal Energy to Auxiliary Door & Update Stability
    sim.totalAvailableHeat = Math.max(0, safeFinite(totalHeat, 0));
    sim.networkHarvestRate = totalHarvestedThisFrame > 0
      ? Math.max(0, safeFinite(totalHarvestedThisFrame / Math.max(0.0001, dt), 0))
      : 0;
    statsStore.totalPlaySeconds += dt;
    statsDirty = true;
    if (totalHarvestedThisFrame > 0) {
      sim.doorEnergy = Math.min(energyTarget, sim.doorEnergy + totalHarvestedThisFrame);
      achStore.progress.cumulativeEnergy += totalHarvestedThisFrame;
      achDirty = true;
      statsStore.activeHarvestSeconds += dt;
      statsStore.totalEnergyHarvested += totalHarvestedThisFrame;
      statsStore.synergyEnergyHarvested += synergyHarvestedThisFrame;
    }

    // Track harmonic thermocouple, multi-rail synergy & achievement unlocks
    let activeSynergyCount = 0;
    for (let ri = 0; ri < sim.rails.length; ri++) {
      const r = sim.rails[ri];
      if (!r.synergy) continue;
      activeSynergyCount++;
      if (r.deltaT >= 40 && totalHarvestedThisFrame > 0 && achStore.progress.harmonicPairHit < 1) {
        achStore.progress.harmonicPairHit = 1;
        achDirty = true;
      }
    }
    if (activeSynergyCount > achStore.progress.maxSynergyRails) {
      achStore.progress.maxSynergyRails = activeSynergyCount;
      achDirty = true;
    }
    evaluateAchievements();
    if (achDirty) {
      achSaveTimer += dt;
      if (achSaveTimer >= 0.5) {
        saveAchievementStore();
      }
    }
    if (statsDirty) {
      statsSaveTimer += dt;
      if (statsSaveTimer >= 0.5) {
        saveStatsStore();
      }
    }
    if (energyTarget - sim.doorEnergy <= 1e-4) {
      sim.doorEnergy = energyTarget;
    }

    // Door preview aperture starts subtly unlatching above 75% charge
    const chargeRatio = sim.doorEnergy / energyTarget;
    if (chargeRatio >= 0.75) {
      sim.doorOpenProgress = Math.max(sim.doorOpenProgress, ((chargeRatio - 0.75) / 0.25) * 0.14);
    } else {
      sim.doorOpenProgress = 0;
    }

    const baseStability = Math.max(0, Math.min(100, Number.isFinite(sim.stability) ? sim.stability : 0));
    const shortDrain = anyRailShorted ? Math.max(0, cfg.stabilityDecayPerShort * shortedRailCount) : 0;
    const dampenerDrain = dampenerHits > 0 ? Math.min(24, 10 * dampenerHits) : 0;

    if (shortDrain > 0 || dampenerDrain > 0) {
      const combinedDrain = shortDrain > 0
        ? Math.min(32, shortDrain + Math.min(6, dampenerDrain * 0.4))
        : Math.min(24, dampenerDrain);
      sim.stability = Math.max(0, Math.min(100, baseStability - combinedDrain * dt));
      const stabLoss = Math.max(0, baseStability - sim.stability);
      if (stabLoss > 0) {
        statsStore.stabilityLostTotal += stabLoss;
        runMetrics.stabilityLost += stabLoss;
        statsDirty = true;
      }
      if (shortDrain > 0 && dampenerDrain > 0) {
        sim.lastStabilityPenaltyCause = 'both';
      } else if (shortDrain > 0) {
        sim.lastStabilityPenaltyCause = 'short';
      } else {
        sim.lastStabilityPenaltyCause = 'dampener';
      }
      if (anyRailShorted) {
        audio.playShortWarning();
      }
    } else {
      sim.stability = Math.max(0, Math.min(100, baseStability + cfg.stabilityRecovery * dt));
      if (sim.stability >= 100) {
        sim.lastStabilityPenaltyCause = '';
      }
    }

    // 7. Win / Lose Evaluation
    updateHUD();

    if (sim.doorEnergy >= cfg.energyTarget) {
      sim.doorEnergy = cfg.energyTarget;
      updateHUD();
      finishLevel(true, '');
      return;
    }

    if (sim.stability <= 0) {
      sim.stability = 0;
      updateHUD();
      const faultCause = (anyRailShorted && dampenerHits > 0)
        ? 'both'
        : (anyRailShorted ? 'short' : (dampenerHits > 0 ? 'dampener' : sim.lastStabilityPenaltyCause));
      let defeatReason = 'System stability collapsed under repeated acoustic dampener clamps. Reposition nodes before the off-beat strike!';
      if (faultCause === 'both') {
        defeatReason = 'System stability collapsed from a simultaneous charge-contact short and acoustic dampener clamp. Separate identical charges and reposition before the off-beat strike!';
      } else if (faultCause === 'short') {
        defeatReason = 'System stability collapsed from a charge-contact short. Never let identical charges (+/+ or −/−) share the same rail!';
      }
      finishLevel(false, defeatReason);
      return;
    }

    if (totalHeat <= 0.001 && sim.doorEnergy < cfg.energyTarget) {
      sim.emberRemaining = 0;
      updateHUD();
      finishLevel(
        false,
        `All cooling ember sources exhausted their heat before the Auxiliary Door reached ${cfg.energyTarget} TH.`
      );
    }
  }

  function updateParticles(dt) {
    const wobbleAmp = isReducedMotionEffective() ? 5 : 14 * getAnimScale();
    for (let i = sim.embers.length - 1; i >= 0; i--) {
      const e = sim.embers[i];
      e.y += e.vy * dt;
      e.x += (e.vx + Math.sin(sim.time * 3.5 + e.wobblePhase) * wobbleAmp) * dt;
      e.life -= dt * 0.22;
      if (e.life <= 0 || e.y < STAGE.top - 45) {
        sim.embers[i] = sim.embers[sim.embers.length - 1];
        sim.embers.pop();
        releaseToPool(particlePools.embers, e);
      }
    }

    for (let i = sim.energyStreams.length - 1; i >= 0; i--) {
      const p = sim.energyStreams[i];
      p.vx = Math.min(680, p.vx + 160 * dt);
      p.x += p.vx * dt;
      const span = Math.max(1, p.targetX - p.startX);
      const progress = Math.max(0, Math.min(1, (p.x - p.startX) / span));
      const amp = isReducedMotionEffective() ? 0 : (p.synergy ? 6.5 : 3.2) * getAnimScale();
      p.y = p.baseY + Math.sin(progress * Math.PI * 2 + p.phase) * amp * Math.sin(progress * Math.PI);
      if (p.x >= p.targetX) {
        sim.doorPulse = 1.0;
        if (sim.state === STATES.PLAYING) {
          audio.playHarvestPulse(p.synergy);
          spawnSpark(p.targetX, p.baseY, '#ffe285');
        }
        sim.energyStreams[i] = sim.energyStreams[sim.energyStreams.length - 1];
        sim.energyStreams.pop();
        releaseToPool(particlePools.streams, p);
      }
    }

    const drag = Math.exp(-3.2 * dt);
    for (let i = sim.sparks.length - 1; i >= 0; i--) {
      const s = sim.sparks[i];
      s.prevX = s.x;
      s.prevY = s.y;
      s.vx *= drag;
      s.vy = s.vy * drag + 175 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) {
        sim.sparks[i] = sim.sparks[sim.sparks.length - 1];
        sim.sparks.pop();
        releaseToPool(particlePools.sparks, s);
      }
    }
  }

  // --------------------------------------------------------------------------
  // Canvas Rendering Pipeline & Offscreen Caching
  // --------------------------------------------------------------------------
  function createOffscreenCanvas(pixelW, pixelH) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const c = document.createElement('canvas');
    if (!c || typeof c.getContext !== 'function') return null;
    c.width = Math.max(1, Math.round(pixelW));
    c.height = Math.max(1, Math.round(pixelH));
    const offCtx = c.getContext('2d');
    if (!offCtx || typeof offCtx.createLinearGradient !== 'function') return null;
    return { canvas: c, ctx: offCtx };
  }

  function ensureOrbSprites() {
    if (renderCache.orbNormal && renderCache.orbSynergy &&
      renderCache.emberGlowSprite && renderCache.goldGlowSprite) {
      return;
    }
    const buildOrb = (midColor) => {
      const size = 72;
      const off = createOffscreenCanvas(size, size);
      if (!off) return null;
      const oCtx = off.ctx;
      const half = size * 0.5;
      const grad = oCtx.createRadialGradient(half, half, 2, half, half, half);
      grad.addColorStop(0, '#fff7cf');
      grad.addColorStop(0.45, midColor);
      grad.addColorStop(1, 'rgba(255, 175, 45, 0)');
      oCtx.fillStyle = grad;
      oCtx.beginPath();
      oCtx.arc(half, half, half, 0, Math.PI * 2);
      oCtx.fill();
      return off.canvas;
    };
    const buildBloom = (innerRgba, midRgba, outerRgba) => {
      const size = 96;
      const off = createOffscreenCanvas(size, size);
      if (!off) return null;
      const oCtx = off.ctx;
      const half = size * 0.5;
      const grad = oCtx.createRadialGradient(half, half, 2, half, half, half);
      grad.addColorStop(0, innerRgba);
      grad.addColorStop(0.42, midRgba);
      grad.addColorStop(1, outerRgba);
      oCtx.fillStyle = grad;
      oCtx.beginPath();
      oCtx.arc(half, half, half, 0, Math.PI * 2);
      oCtx.fill();
      return off.canvas;
    };
    if (!renderCache.orbNormal) renderCache.orbNormal = buildOrb('#ffaa3b');
    if (!renderCache.orbSynergy) renderCache.orbSynergy = buildOrb('#ffd166');
    if (!renderCache.emberGlowSprite) {
      renderCache.emberGlowSprite = buildBloom(
        'rgba(255, 206, 108, 0.58)',
        'rgba(255, 110, 32, 0.24)',
        'rgba(255, 64, 12, 0)'
      );
    }
    if (!renderCache.goldGlowSprite) {
      renderCache.goldGlowSprite = buildBloom(
        'rgba(255, 244, 185, 0.55)',
        'rgba(255, 202, 86, 0.22)',
        'rgba(255, 175, 45, 0)'
      );
    }
    const buildNodeDisc = (stops) => {
      const size = 64;
      const off = createOffscreenCanvas(size, size);
      if (!off) return null;
      const oCtx = off.ctx;
      const half = size * 0.5;
      const grad = oCtx.createRadialGradient(half - 6, half - 6, 3, half, half, half - 1);
      for (const [offset, color] of stops) grad.addColorStop(offset, color);
      oCtx.fillStyle = grad;
      oCtx.beginPath();
      oCtx.arc(half, half, half - 1, 0, Math.PI * 2);
      oCtx.fill();
      return off.canvas;
    };
    if (!renderCache.nodeShellShort) {
      renderCache.nodeShellShort = buildNodeDisc([[0, '#ff8270'], [0.65, '#99221d'], [1, '#3d0e0d']]);
    }
    if (!renderCache.nodeShellPos) {
      renderCache.nodeShellPos = buildNodeDisc([[0, '#fff0b8'], [0.45, '#df7e2c'], [0.82, '#874118'], [1, '#4a210d']]);
    }
    if (!renderCache.nodeShellNeg) {
      renderCache.nodeShellNeg = buildNodeDisc([[0, '#ccf7ff'], [0.45, '#339bb3'], [0.82, '#1d5666'], [1, '#0e2c35']]);
    }
    if (!renderCache.nodeCoreSprite) {
      renderCache.nodeCoreSprite = buildNodeDisc([[0, 'rgba(30, 22, 26, 0.92)'], [1, 'rgba(10, 7, 10, 0.94)']]);
    }
  }

  function drawStaticArchitecture(targetCtx, railCount, themeKey = 'amphitheater') {
    targetCtx.save();
    const isGallery = themeKey === 'gallery';
    const isFoundry = themeKey === 'foundry';
    const isCrucible = themeKey === 'crucible';

    // Recessed acoustic vault coffer arches & perspective pilasters in background
    const pilasterXs = [58, 1228];
    for (const px of pilasterXs) {
      const pGrad = targetCtx.createLinearGradient(px - 22, 0, px + 22, 0);
      pGrad.addColorStop(0, isCrucible ? '#190a0c' : (isFoundry ? '#160b09' : (isGallery ? '#180e16' : '#140c0a')));
      pGrad.addColorStop(0.5, isCrucible ? '#542c19' : (isFoundry ? '#472517' : (isGallery ? '#3a2229' : '#2b1a13')));
      pGrad.addColorStop(1, isCrucible ? '#140709' : (isFoundry ? '#120807' : (isGallery ? '#140a12' : '#100908')));
      targetCtx.fillStyle = pGrad;
      targetCtx.fillRect(px - 20, 62, 40, STAGE.hearthY - 68);
      targetCtx.strokeStyle = isCrucible
        ? 'rgba(255, 209, 102, 0.42)'
        : isFoundry
          ? 'rgba(255, 168, 86, 0.32)'
          : (isGallery ? 'rgba(235, 168, 108, 0.28)' : 'rgba(205, 133, 63, 0.16)');
      targetCtx.lineWidth = 1;
      targetCtx.strokeRect(px - 20, 62, 40, STAGE.hearthY - 68);
    }

    // Grand Thermopile Crucible: monumental bronze sanctuary arch & central furnace hearth housing
    if (isCrucible) {
      const fcX = (STAGE.left + STAGE.right) * 0.5;
      const fcY = (STAGE.top + STAGE.bottom) * 0.5;
      targetCtx.strokeStyle = 'rgba(255, 206, 118, 0.22)';
      targetCtx.lineWidth = 3;
      targetCtx.beginPath();
      targetCtx.arc(fcX, fcY, 210, 0, Math.PI * 2);
      targetCtx.stroke();
      targetCtx.strokeStyle = 'rgba(255, 148, 54, 0.16)';
      targetCtx.lineWidth = 2;
      targetCtx.beginPath();
      targetCtx.arc(fcX, fcY, 164, 0, Math.PI * 2);
      targetCtx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        targetCtx.beginPath();
        targetCtx.moveTo(fcX + Math.cos(a) * 164, fcY + Math.sin(a) * 164);
        targetCtx.lineTo(fcX + Math.cos(a) * 210, fcY + Math.sin(a) * 210);
        targetCtx.stroke();
      }
      // Crown frieze arch spanning top crucible vault
      targetCtx.fillStyle = 'rgba(62, 28, 18, 0.45)';
      targetCtx.fillRect(72, 86, 1126, 16);
      targetCtx.strokeStyle = 'rgba(255, 209, 102, 0.36)';
      targetCtx.strokeRect(72, 86, 1126, 16);
    }

    // Resonance Storm Foundry: riveted storm-forge trusses, vertical vent flues & glowing crucible grates
    if (isFoundry) {
      targetCtx.strokeStyle = 'rgba(255, 152, 64, 0.18)';
      targetCtx.lineWidth = 2;
      for (const flueX of [240, 480, 720, 930]) {
        targetCtx.fillStyle = 'rgba(38, 18, 14, 0.42)';
        targetCtx.fillRect(flueX - 18, 56, 36, STAGE.hearthY - 62);
        targetCtx.strokeRect(flueX - 18, 56, 36, STAGE.hearthY - 62);
        // Cross-braced steel-bronze foundry lattice inside flue shaft
        targetCtx.beginPath();
        for (let ty = 90; ty < STAGE.hearthY - 80; ty += 76) {
          targetCtx.moveTo(flueX - 16, ty);
          targetCtx.lineTo(flueX + 16, ty + 48);
          targetCtx.moveTo(flueX + 16, ty);
          targetCtx.lineTo(flueX - 16, ty + 48);
        }
        targetCtx.stroke();
      }
      // Industrial storm girder framing upper vault
      targetCtx.fillStyle = 'rgba(52, 26, 16, 0.48)';
      targetCtx.fillRect(78, 92, 1110, 14);
      targetCtx.strokeStyle = 'rgba(255, 178, 86, 0.30)';
      targetCtx.strokeRect(78, 92, 1110, 14);
    }

    // Harmonic Ember Gallery: twin vaulted gallery colonnade arches & sculpted bronze harmonic finials
    if (isGallery) {
      for (const bayCenter of [350, 800]) {
        targetCtx.strokeStyle = 'rgba(224, 152, 92, 0.16)';
        targetCtx.lineWidth = 2.2;
        targetCtx.beginPath();
        targetCtx.ellipse(bayCenter, 420, 210, 260, 0, Math.PI, Math.PI * 2);
        targetCtx.stroke();

        targetCtx.strokeStyle = 'rgba(196, 132, 232, 0.09)';
        targetCtx.lineWidth = 1.4;
        targetCtx.beginPath();
        targetCtx.ellipse(bayCenter, 420, 178, 224, 0, Math.PI, Math.PI * 2);
        targetCtx.stroke();

        // Gallery cornice medallion at arch keystone
        targetCtx.fillStyle = 'rgba(224, 162, 94, 0.22)';
        targetCtx.beginPath();
        targetCtx.arc(bayCenter, 160, 8, 0, Math.PI * 2);
        targetCtx.fill();
      }
      // Upper acoustic gallery frieze beam
      targetCtx.fillStyle = 'rgba(42, 24, 28, 0.35)';
      targetCtx.fillRect(92, 118, 1088, 10);
      targetCtx.strokeStyle = 'rgba(232, 166, 98, 0.22)';
      targetCtx.lineWidth = 1;
      targetCtx.strokeRect(92, 118, 1088, 10);
    }

    // Subtle stepped acoustic amphitheater tiers behind stage
    for (let step = 0; step < 3; step++) {
      const sy = 445 + step * 44;
      targetCtx.fillStyle = `rgba(28, 17, 14, ${0.22 + step * 0.08})`;
      targetCtx.fillRect(88, sy, 1080, 18);
      targetCtx.strokeStyle = 'rgba(186, 118, 58, 0.08)';
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      targetCtx.moveTo(88, sy);
      targetCtx.lineTo(1168, sy);
      targetCtx.stroke();
    }

    // Arched acoustic hall tiers & radial ribs in deep background
    for (let tier = 0; tier < 4; tier++) {
      const rx = 560 - tier * 85;
      const ry = 270 - tier * 42;
      targetCtx.beginPath();
      targetCtx.ellipse(585, 440, rx, ry, 0, Math.PI, Math.PI * 2);
      targetCtx.strokeStyle = `rgba(196, 124, 62, ${0.11 + tier * 0.04})`;
      targetCtx.lineWidth = tier === 0 ? 3 : 2;
      targetCtx.stroke();
    }

    for (let rib = 0; rib <= 6; rib++) {
      const angle = Math.PI + (Math.PI * rib) / 6;
      targetCtx.beginPath();
      targetCtx.moveTo(585 + Math.cos(angle) * 305, 440 + Math.sin(angle) * 144);
      targetCtx.lineTo(585 + Math.cos(angle) * 560, 440 + Math.sin(angle) * 270);
      targetCtx.strokeStyle = 'rgba(196, 124, 62, 0.085)';
      targetCtx.lineWidth = 1.5;
      targetCtx.stroke();
    }

    // Volumetric warm amber acoustic hall spotlights
    const beamX = [280, 560, 840];
    for (let i = 0; i < beamX.length; i++) {
      const x = beamX[i];
      const beamGrad = targetCtx.createLinearGradient(x, 40, x, 640);
      beamGrad.addColorStop(0, 'rgba(255, 196, 102, 0.095)');
      beamGrad.addColorStop(0.55, 'rgba(255, 130, 52, 0.035)');
      beamGrad.addColorStop(1, 'rgba(255, 90, 20, 0)');
      targetCtx.fillStyle = beamGrad;
      targetCtx.beginPath();
      targetCtx.moveTo(x - 46, 0);
      targetCtx.lineTo(x + 46, 0);
      targetCtx.lineTo(x + 175, 650);
      targetCtx.lineTo(x - 175, 650);
      targetCtx.closePath();
      targetCtx.fill();
    }

    const topBound = railCount === 1 ? getRailY(0, 1) - 64 : STAGE.top - 30;
    const botBound = railCount === 1 ? getRailY(0, 1) + 64 : STAGE.bottom + 34;

    // Left Bronze Acoustic Pylon with specular bevel & shadow
    targetCtx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    roundRect(targetCtx, STAGE.left - 24, topBound + 5, 32, botBound - topBound, 8);
    targetCtx.fill();

    const pylonGrad = targetCtx.createLinearGradient(STAGE.left - 34, 0, STAGE.left + 8, 0);
    pylonGrad.addColorStop(0, '#2a1a12');
    pylonGrad.addColorStop(0.45, '#7c4b27');
    pylonGrad.addColorStop(0.7, '#58341b');
    pylonGrad.addColorStop(1, '#2a1810');
    targetCtx.fillStyle = pylonGrad;
    targetCtx.strokeStyle = 'rgba(224, 155, 84, 0.5)';
    targetCtx.lineWidth = 1.5;
    roundRect(targetCtx, STAGE.left - 28, topBound, 32, botBound - topBound, 8);
    targetCtx.fill();
    targetCtx.stroke();

    // Right Conduit Bus Frame feeding into the Auxiliary Door
    targetCtx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    roundRect(targetCtx, STAGE.right, topBound + 5, 32, botBound - topBound, 8);
    targetCtx.fill();

    const busGrad = targetCtx.createLinearGradient(STAGE.right - 6, 0, STAGE.right + 28, 0);
    busGrad.addColorStop(0, '#362116');
    busGrad.addColorStop(0.45, '#8a552e');
    busGrad.addColorStop(0.75, '#59341b');
    busGrad.addColorStop(1, '#26160f');
    targetCtx.fillStyle = busGrad;
    roundRect(targetCtx, STAGE.right - 4, topBound, 32, botBound - topBound, 8);
    targetCtx.fill();
    targetCtx.stroke();

    // Recessed copper bus stripe & 3D domed bronze rivets along left pylon & right bus frame
    targetCtx.fillStyle = 'rgba(235, 138, 62, 0.28)';
    targetCtx.fillRect(STAGE.left - 14, topBound + 10, 4, botBound - topBound - 20);
    targetCtx.fillRect(STAGE.right + 10, topBound + 10, 4, botBound - topBound - 20);

    for (let ry = topBound + 14; ry <= botBound - 14; ry += 32) {
      for (const rx of [STAGE.left - 12, STAGE.right + 12]) {
        targetCtx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        targetCtx.beginPath();
        targetCtx.arc(rx + 0.8, ry + 1.2, 2.6, 0, Math.PI * 2);
        targetCtx.fill();

        targetCtx.fillStyle = '#e0a25e';
        targetCtx.beginPath();
        targetCtx.arc(rx, ry, 2.4, 0, Math.PI * 2);
        targetCtx.fill();

        targetCtx.fillStyle = '#fff0c4';
        targetCtx.beginPath();
        targetCtx.arc(rx - 0.7, ry - 0.7, 0.8, 0, Math.PI * 2);
        targetCtx.fill();
      }
    }

    // Amphitheater stone-bronze floor deck with recessed plate seams & specular lip
    const floorGrad = targetCtx.createLinearGradient(0, STAGE.hearthY - 12, 0, WORLD_H);
    floorGrad.addColorStop(0, '#261918');
    floorGrad.addColorStop(0.28, '#160e10');
    floorGrad.addColorStop(1, '#080507');
    targetCtx.fillStyle = floorGrad;
    targetCtx.fillRect(0, STAGE.hearthY - 6, WORLD_W, WORLD_H - STAGE.hearthY + 6);

    targetCtx.strokeStyle = 'rgba(218, 148, 76, 0.36)';
    targetCtx.lineWidth = 1.6;
    targetCtx.beginPath();
    targetCtx.moveTo(40, STAGE.hearthY - 6);
    targetCtx.lineTo(WORLD_W - 40, STAGE.hearthY - 6);
    targetCtx.stroke();

    targetCtx.strokeStyle = 'rgba(255, 224, 165, 0.12)';
    targetCtx.lineWidth = 1;
    targetCtx.beginPath();
    targetCtx.moveTo(40, STAGE.hearthY - 4.5);
    targetCtx.lineTo(WORLD_W - 40, STAGE.hearthY - 4.5);
    targetCtx.stroke();

    targetCtx.strokeStyle = 'rgba(180, 112, 54, 0.12)';
    for (let sx = 120; sx < WORLD_W - 80; sx += 160) {
      targetCtx.beginPath();
      targetCtx.moveTo(sx, STAGE.hearthY - 5);
      targetCtx.lineTo(sx - 28, WORLD_H);
      targetCtx.stroke();
    }
    targetCtx.restore();
  }

  function ensureStaticLayer(dpr, railCount, themeKey = 'amphitheater') {
    if (!renderCache.staticDirty &&
      renderCache.staticCanvas &&
      renderCache.staticDpr === dpr &&
      renderCache.staticRailCount === railCount &&
      renderCache.staticTheme === themeKey) {
      return true;
    }
    const off = createOffscreenCanvas(WORLD_W * dpr, WORLD_H * dpr);
    if (!off) return false;
    off.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    off.ctx.clearRect(0, 0, WORLD_W, WORLD_H);
    drawStaticArchitecture(off.ctx, railCount, themeKey);
    renderCache.staticCanvas = off.canvas;
    renderCache.staticDpr = dpr;
    renderCache.staticRailCount = railCount;
    renderCache.staticTheme = themeKey;
    renderCache.staticDirty = false;
    return true;
  }

  function measureHudTopInset() {
    if (!dom.hud || dom.hud.classList.contains('hidden')) return 0;
    const h = Number(dom.hud.offsetHeight) || 0;
    const top = Number(dom.hud.offsetTop) || 0;
    if (h <= 0) return 0;
    return top + h + 6;
  }

  function resizeCanvas() {
    if (!dom.canvas) return;
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
    const rawW = (dom.container && dom.container.clientWidth) || window.innerWidth || WORLD_W;
    const rawH = (dom.container && dom.container.clientHeight) || window.innerHeight || WORLD_H;
    const cssW = Math.max(1, rawW);
    const cssH = Math.max(1, rawH);

    // Avoid unnecessary canvas backing buffer reallocations when dimensions are unchanged
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (dom.canvas.width !== targetW || dom.canvas.height !== targetH) {
      dom.canvas.width = targetW;
      dom.canvas.height = targetH;
      renderCache.bgGrad = null;
    }

    const hudTopInset = measureHudTopInset();
    if (dom.nodeStrip && dom.nodeStrip.style) {
      if (cssW > 1060 && cssH > 520 && hudTopInset > 0) {
        dom.nodeStrip.style.top = `${hudTopInset + 2}px`;
      } else {
        dom.nodeStrip.style.top = '';
      }
    }
    let scale = Math.max(0.01, Math.min(cssW / WORLD_W, cssH / WORLD_H));
    let offsetX = (cssW - WORLD_W * scale) * 0.5;
    let offsetY = (cssH - WORLD_H * scale) * 0.5;

    // On mobile/tablet or short viewports where stacked HUD overlaps world y=96,
    // uniformly fit the gameplay stage cleanly below the HUD without stretching or clipping.
    const worldSafeTop = 102;
    if (hudTopInset > 0 && offsetY + worldSafeTop * scale < hudTopInset) {
      const footerH = dom.hudFooter && !dom.hudFooter.classList.contains('hidden') ? (Number(dom.hudFooter.offsetHeight) || 0) : 0;
      const stripBottomH = dom.nodeStrip && !dom.nodeStrip.classList.contains('hidden') && (Number(dom.nodeStrip.offsetTop) || 0) > cssH * 0.5
        ? (Number(dom.nodeStrip.offsetHeight) || 0)
        : 0;
      const bottomBarH = Math.max(footerH, stripBottomH);
      const footerSafe = bottomBarH > 0 ? bottomBarH + 14 : 8;
      const availH = Math.max(140, cssH - hudTopInset - footerSafe);
      const visibleWorldH = WORLD_H - worldSafeTop;
      scale = Math.max(0.01, Math.min(cssW / WORLD_W, availH / visibleWorldH));
      offsetX = (cssW - WORLD_W * scale) * 0.5;
      offsetY = hudTopInset - worldSafeTop * scale + (availH - visibleWorldH * scale) * 0.5;
    }

    if (renderCache.bgW !== cssW || renderCache.bgH !== cssH) {
      renderCache.bgGrad = null;
      renderCache.bgW = cssW;
      renderCache.bgH = cssH;
    }
    if (sim.view.dpr !== dpr) {
      renderCache.staticDirty = true;
    }

    sim.view = {
      cssW,
      cssH,
      dpr,
      scale,
      offsetX,
      offsetY,
      hudTopInset,
      canvasRect: sim.view.canvasRect
    };
    refreshCanvasRect();
    refreshParticleLimits();
  }

  function render() {
    if (!ctx) return;
    const { cssW, cssH, dpr, scale, offsetX, offsetY } = sim.view;
    if (!(cssW > 0 && cssH > 0 && dpr > 0 && scale > 0)) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) {
      ctx.imageSmoothingQuality = (cssW <= 900 || getVfxLevel() === 0) ? 'medium' : 'high';
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Full-bleed dark cinematic void backdrop (cached gradient)
    if (!renderCache.bgGrad) {
      const bgGrad = ctx.createRadialGradient(
        cssW * 0.5,
        cssH * 0.55,
        40,
        cssW * 0.5,
        cssH * 0.5,
        Math.max(cssW, cssH) * 0.78
      );
      bgGrad.addColorStop(0, '#221517');
      bgGrad.addColorStop(0.55, '#110b0e');
      bgGrad.addColorStop(1, '#060407');
      renderCache.bgGrad = bgGrad;
    }
    ctx.fillStyle = renderCache.bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // 2. Transform into normalized 1280x720 world coordinates with optional cinematic zoom/shake
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const shakeMag = (settingsStore.screenShake && !isReducedMotionEffective())
      ? Math.min(4, sim.cameraShake * 3.8 * getAnimScale())
      : 0;
    if (shakeMag > 0.05) {
      ctx.translate(
        Math.sin(sim.time * 58) * shakeMag,
        Math.cos(sim.time * 73) * shakeMag * 0.7
      );
    }

    const camZoom = sim.state !== STATES.PLAYING && Number.isFinite(sim.cameraZoom) && sim.cameraZoom > 0.5
      ? sim.cameraZoom
      : 1;
    if (Math.abs(camZoom - 1) > 0.0005) {
      const pivotX = sim.state === STATES.WIN ? STAGE.doorX + STAGE.doorW * 0.35 : WORLD_W * 0.5;
      const pivotY = WORLD_H * 0.5;
      ctx.translate(pivotX, pivotY);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-pivotX, -pivotY);
    }

    renderAmphitheaterArchitecture();
    renderThermalVents();
    renderEmberHearthsAndPlumes();
    renderMarimbaResonatorPipes();
    renderMetallicRails();
    renderEmberParticles();
    renderEnergyStreams();
    renderDragPreview();
    renderThermopileNodes();
    renderDampeners();
    renderSparks();
    renderAuxiliaryDoor();
    renderBeatIndicator();
    renderCinematicOverlay();

    ctx.restore();
  }

  function renderAmphitheaterArchitecture() {
    ensureOrbSprites();
    const railCount = sim.level.railCount;
    const themeKey = sim.level.crucibleTheme
      ? 'crucible'
      : sim.level.foundryTheme
        ? 'foundry'
        : (sim.level.galleryTheme ? 'gallery' : 'amphitheater');
    if (ensureStaticLayer(sim.view.dpr, railCount, themeKey) && renderCache.staticCanvas) {
      ctx.drawImage(renderCache.staticCanvas, 0, 0, WORLD_W, WORLD_H);
    } else {
      drawStaticArchitecture(ctx, railCount, themeKey);
    }

    // Central Glowing Thermal Furnace behind rails in Grand Thermopile Crucible
    if (sim.level.crucibleTheme) {
      const fcX = (STAGE.left + STAGE.right) * 0.5;
      const fcY = (STAGE.top + STAGE.bottom) * 0.5;
      const surge = sim.thermalSurge;
      const energyFrac = sim.level.energyTarget > 0 ? Math.min(1, sim.doorEnergy / sim.level.energyTarget) : 0;
      const pulseScale = isReducedMotionEffective() ? 1 : (1 + 0.06 * Math.sin(sim.time * 4.5));
      const furnaceR = (108 + surge.intensity * 42 + energyFrac * 24) * pulseScale;

      if (renderCache.emberGlowSprite) {
        const prevAlpha = ctx.globalAlpha;
        ctx.globalAlpha = Math.min(0.68, 0.28 + surge.intensity * 0.36 + energyFrac * 0.18);
        ctx.drawImage(renderCache.emberGlowSprite, fcX - furnaceR * 1.4, fcY - furnaceR * 1.4, furnaceR * 2.8, furnaceR * 2.8);
        ctx.globalAlpha = prevAlpha;
      }

      ctx.strokeStyle = surge.phase === 'OVERDRIVE'
        ? 'rgba(255, 228, 128, 0.52)'
        : surge.phase === 'CHARGING'
          ? 'rgba(255, 168, 68, 0.42)'
          : 'rgba(218, 148, 76, 0.24)';
      ctx.lineWidth = surge.phase === 'OVERDRIVE' ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.arc(fcX, fcY, furnaceR * 0.85, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bronze storm dynamic ambient pulse inside Resonance Storm Foundry
    if (sim.level.foundryTheme && getVfxLevel() >= 1 && !isReducedMotionEffective()) {
      const stormFlicker = 0.05 + 0.045 * Math.sin(sim.time * 5.2) * Math.cos(sim.time * 2.1);
      ctx.fillStyle = `rgba(255, 128, 42, ${Math.max(0.01, stormFlicker * getAnimScale())})`;
      ctx.fillRect(STAGE.left - 16, STAGE.top - 26, STAGE.right - STAGE.left + 32, 10);
    }

    const topBound = railCount === 1 ? getRailY(0, 1) - 64 : STAGE.top - 30;
    const botBound = railCount === 1 ? getRailY(0, 1) + 64 : STAGE.bottom + 34;
    const busMidY = (topBound + botBound) * 0.5;
    const energyRatio = sim.level.energyTarget > 0 ? Math.min(1, Math.max(0, sim.doorEnergy / sim.level.energyTarget)) : 0;

    // Subtle event-responsive amphitheater illumination washes (cached texture blits)
    let totalIntensity = 0;
    for (let i = 0; i < sim.hearths.length; i++) {
      totalIntensity += sim.state === STATES.MENU ? 0.72 : sim.hearths[i].intensity;
    }
    const avgHeat = sim.hearths.length > 0 ? Math.min(1, totalIntensity / sim.hearths.length) : 0;
    const ambientPulse = isReducedMotionEffective() ? 1.0 : (0.9 + 0.1 * getAnimScale() * Math.sin(sim.time * 1.8));
    const vfx = getVfxLevel();
    let anyShort = false;
    let synergyCount = 0;
    for (let i = 0; i < sim.rails.length; i++) {
      if (sim.rails[i].shorted) anyShort = true;
      if (sim.rails[i].synergy) synergyCount++;
    }

    ctx.save();
    if (vfx >= 1 && renderCache.emberGlowSprite && avgHeat > 0.03) {
      ctx.globalAlpha = Math.min(0.42, avgHeat * (vfx === 2 ? 0.34 : 0.22) * ambientPulse);
      for (let i = 0; i < sim.hearths.length; i++) {
        const h = sim.hearths[i];
        const hi = sim.state === STATES.MENU ? 0.7 : h.intensity;
        if (hi <= 0.04) continue;
        const glowSize = h.widthPx * 2.2;
        ctx.drawImage(renderCache.emberGlowSprite, h.x - glowSize * 0.5, STAGE.hearthY - glowSize * 0.62, glowSize, glowSize);
      }
    }

    // Golden synergy & door-activation bounce lighting
    if (vfx >= 1 && renderCache.goldGlowSprite && (synergyCount > 0 || energyRatio > 0.15 || sim.doorPulse > 0.05)) {
      const synergyBoost = Math.min(0.32, synergyCount * 0.1 + energyRatio * 0.22 + sim.doorPulse * 0.15) * (vfx === 2 ? 1 : 0.65);
      ctx.globalAlpha = synergyBoost;
      ctx.drawImage(renderCache.goldGlowSprite, STAGE.doorX - 180, busMidY - 210, 340, 420);
    }

    // Gameplay-responsive perimeter warning glow during rail shorts or dampener clamp strikes
    if (sim.state === STATES.PLAYING && anyShort) {
      const warnAlpha = isReducedMotionEffective() ? 0.14 : (0.1 + 0.08 * Math.sin(sim.time * 12));
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(255, 58, 42, ${warnAlpha})`;
      ctx.fillRect(STAGE.left - 30, topBound, 24, botBound - topBound);
      ctx.fillRect(STAGE.right - 4, topBound, 24, botBound - topBound);
    } else if (sim.state === STATES.PLAYING && sim.dampenerPhaseState === 'CLAMPED') {
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(196, 132, 255, 0.09)';
      ctx.fillRect(STAGE.left - 28, topBound, 16, botBound - topBound);
    }

    // Warm thermal rim reflection on inner faces of cast-bronze pylons
    if (avgHeat > 0.05) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(255, 198, 112, ${0.14 * avgHeat * ambientPulse})`;
      ctx.fillRect(STAGE.left + 2, topBound + 10, 2.5, botBound - topBound - 20);
      ctx.fillRect(STAGE.right - 4.5, topBound + 10, 2.5, botBound - topBound - 20);
    }
    ctx.restore();

    // Dynamic conduit cable & armored sleeves connecting rail bus to Auxiliary Door
    ctx.fillStyle = '#382216';
    ctx.strokeStyle = 'rgba(218, 150, 82, 0.45)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, STAGE.right + 26, busMidY - 8, STAGE.doorX - (STAGE.right + 26), 16, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = energyRatio > 0 ? `rgba(255, 206, 102, ${0.45 + energyRatio * 0.5})` : 'rgba(184, 115, 51, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(STAGE.right + 26, busMidY);
    ctx.lineTo(STAGE.doorX, busMidY);
    ctx.stroke();

    if (energyRatio > 0) {
      const pulseX = STAGE.right + 28 + ((sim.time * 42) % Math.max(4, STAGE.doorX - STAGE.right - 32));
      ctx.fillStyle = '#fff0b8';
      ctx.beginPath();
      ctx.arc(pulseX, busMidY, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating ambient golden motes (scaled by visual quality setting & compact viewports)
    const vfxDustCap = vfx === 0 ? 10 : (vfx === 1 ? 22 : sim.ambientDust.length);
    const maxDust = (sim.view.cssW <= 900 || sim.view.cssH <= 540)
      ? Math.min(20, vfxDustCap)
      : Math.min(vfxDustCap, sim.ambientDust.length);
    for (let i = 0; i < maxDust; i++) {
      const d = sim.ambientDust[i];
      const twinkle = isReducedMotionEffective() ? 0.85 : (0.62 + 0.38 * Math.sin(sim.time * 2.4 + d.phase));
      const a = Math.max(0.05, Math.min(0.85, d.alpha * twinkle));
      ctx.fillStyle = `rgba(255, 214, 142, ${a})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      if (d.r > 2.3 && a > 0.32) {
        ctx.fillStyle = `rgba(255, 240, 198, ${a * 0.38})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function renderEmberHearthsAndPlumes() {
    ctx.save();
    const plumeTop = sim.level.railCount === 1 ? getRailY(0, 1) - 70 : STAGE.top - 36;
    const plumeH = Math.max(1, STAGE.hearthY - plumeTop);

    for (const h of sim.hearths) {
      const intensity = sim.state === STATES.MENU ? 0.72 : h.intensity;
      const heatRatio = sim.state === STATES.MENU ? 1 : (h.maxHeat > 0 ? h.availableHeat / h.maxHeat : 0);

      // Subtle bronze drift guide rail & migration direction indicator beneath moving hearths
      if (h.driftAmp > 0 && sim.state !== STATES.MENU) {
        ctx.strokeStyle = sim.level.galleryTheme ? 'rgba(235, 168, 92, 0.34)' : 'rgba(196, 126, 62, 0.25)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(h.driftMinX, STAGE.hearthY + 8);
        ctx.lineTo(h.driftMaxX, STAGE.hearthY + 8);
        ctx.stroke();

        if (sim.level.galleryTheme && h.driftDir !== 0 && h.availableHeat > 0) {
          const tipX = h.x + h.driftDir * (h.widthPx * 0.42 + 6);
          const arrowDir = h.driftDir;
          ctx.fillStyle = h.migrationMode === 'interval_reverse' ? '#ffd166' : '#e8a258';
          ctx.beginPath();
          ctx.moveTo(tipX + arrowDir * 6, STAGE.hearthY + 8);
          ctx.lineTo(tipX - arrowDir * 2, STAGE.hearthY + 4);
          ctx.lineTo(tipX - arrowDir * 2, STAGE.hearthY + 12);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Volumetric rising heat plume & staggered thermal distortion ribbons
      if (intensity > 0.02) {
        const plumeGrad = ctx.createLinearGradient(h.x, STAGE.hearthY, h.x, plumeTop);
        plumeGrad.addColorStop(0, `rgba(255, 98, 28, ${(h.beingHarvested ? 0.42 : 0.32) * intensity})`);
        plumeGrad.addColorStop(0.5, `rgba(255, 142, 48, ${(h.beingHarvested ? 0.24 : 0.17) * intensity})`);
        plumeGrad.addColorStop(1, 'rgba(255, 175, 65, 0)');

        ctx.fillStyle = plumeGrad;
        ctx.beginPath();
        ctx.moveTo(h.x - h.widthPx * 0.56, STAGE.hearthY);
        ctx.lineTo(h.x + h.widthPx * 0.56, STAGE.hearthY);
        ctx.lineTo(h.x + h.widthPx * 0.42, plumeTop);
        ctx.lineTo(h.x - h.widthPx * 0.42, plumeTop);
        ctx.closePath();
        ctx.fill();

        // Warm floor bounce reflection under active brazier (cached glow sprite avoids per-frame gradient allocation)
        if (renderCache.emberGlowSprite) {
          const bounceW = h.widthPx * 1.44;
          const prevAlpha = ctx.globalAlpha;
          ctx.globalAlpha = Math.min(0.45, 0.36 * intensity);
          ctx.drawImage(renderCache.emberGlowSprite, h.x - bounceW * 0.5, STAGE.hearthY, bounceW, 30);
          ctx.globalAlpha = prevAlpha;
        } else {
          ctx.fillStyle = `rgba(255, 120, 36, ${0.18 * intensity})`;
          ctx.beginPath();
          ctx.ellipse(h.x, STAGE.hearthY + 16, h.widthPx * 0.7, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Lightweight rising thermal distortion shimmer ribbons + convection haze arcs
        const isCompact = sim.view.cssW <= 900 || sim.view.cssH <= 540;
        const vfxLevel = getVfxLevel();
        const ribbonCount = vfxLevel === 0 ? 1 : (isReducedMotionEffective() ? 1 : (vfxLevel === 1 || isCompact ? 2 : 3));
        for (let r = 0; r < ribbonCount; r++) {
          const offsetX = (r - 1) * 0.22 * h.widthPx;
          ctx.strokeStyle = r === 1
            ? `rgba(255, 224, 152, ${0.15 * intensity})`
            : `rgba(255, 148, 62, ${0.11 * intensity})`;
          ctx.lineWidth = r === 1 ? 1.6 : 1.2;
          ctx.beginPath();
          for (let step = 0; step <= 6; step++) {
            const frac = step / 6;
            const sy = STAGE.hearthY - frac * plumeH * 0.92;
            const sway = Math.sin(sim.time * (3.6 + r * 0.35) + h.phase + frac * 5.2 + r * 2.1) * (4.5 + frac * 4.5);
            const sx = h.x + offsetX * (1 - frac * 0.28) + sway;
            if (step === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }

        if (vfxLevel >= 1 && !isReducedMotionEffective()) {
          const shimmerBands = (vfxLevel === 1 || isCompact) ? 1 : 2;
          ctx.lineWidth = 1.1;
          for (let b = 0; b < shimmerBands; b++) {
            const risePhase = (sim.time * 0.75 + h.phase + b * 0.5) % 1;
            const shimmerY = STAGE.hearthY - 12 - risePhase * 68;
            const shimmerAlpha = Math.sin(risePhase * Math.PI) * 0.22 * intensity;
            const shimmerW = h.widthPx * (0.42 - risePhase * 0.14);
            const driftX = Math.sin(sim.time * 4.5 + b * 2.2 + h.phase) * 6;
            ctx.strokeStyle = `rgba(255, 220, 145, ${shimmerAlpha})`;
            ctx.beginPath();
            ctx.moveTo(h.x - shimmerW + driftX, shimmerY);
            ctx.quadraticCurveTo(h.x + driftX, shimmerY - 4, h.x + shimmerW + driftX, shimmerY);
            ctx.stroke();
          }
        }
      }

      // Cast-bronze hearth brazier basin with beveled rim & inner shadow pit
      const basinW = h.widthPx * 0.92;
      const basinX = h.x - basinW * 0.5;
      const basinY = STAGE.hearthY - 4;

      const basinGrad = ctx.createLinearGradient(basinX, basinY, basinX, basinY + 24);
      basinGrad.addColorStop(0, heatRatio > 0 ? '#4d2b1c' : '#261f22');
      basinGrad.addColorStop(0.45, heatRatio > 0 ? '#2b1610' : '#181416');
      basinGrad.addColorStop(1, '#120b0a');
      ctx.fillStyle = basinGrad;
      ctx.strokeStyle = h.beingHarvested
        ? 'rgba(255, 209, 102, 0.88)'
        : heatRatio > 0
          ? 'rgba(218, 134, 64, 0.65)'
          : 'rgba(110, 95, 88, 0.35)';
      ctx.lineWidth = h.beingHarvested ? 2 : 1.5;
      roundRect(ctx, basinX, basinY, basinW, 24, 9);
      ctx.fill();
      ctx.stroke();

      // Recessed inner pit
      ctx.fillStyle = 'rgba(10, 6, 6, 0.72)';
      roundRect(ctx, basinX + 6, basinY + 4, basinW - 12, 16, 6);
      ctx.fill();

      // Coal bed nodules reflecting cooling progression -> cooled ash
      for (let c = -2; c <= 2; c++) {
        const cx = h.x + c * (basinW * 0.15);
        const cy = basinY + 12 + (Math.abs(c) % 2) * 2;
        const coalR = 5.5 - Math.abs(c) * 0.6;
        if (heatRatio > 0) {
          const g = Math.round(70 + heatRatio * 125);
          ctx.fillStyle = `rgba(255, ${g}, 28, ${0.42 + 0.58 * heatRatio})`;
        } else {
          ctx.fillStyle = '#363033';
        }
        ctx.beginPath();
        ctx.arc(cx, cy, coalR, 0, Math.PI * 2);
        ctx.fill();

        if (heatRatio > 0.25) {
          ctx.fillStyle = `rgba(255, 240, 175, ${0.45 * heatRatio})`;
          ctx.beginPath();
          ctx.arc(cx - 1.2, cy - 1.2, coalR * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Protective bronze brazier grate ribs across the ember pit
      ctx.strokeStyle = heatRatio > 0 ? 'rgba(92, 54, 34, 0.75)' : 'rgba(65, 56, 58, 0.6)';
      ctx.lineWidth = 1.6;
      for (let g = -1; g <= 1; g++) {
        const gx = h.x + g * (basinW * 0.22);
        ctx.beginPath();
        ctx.moveTo(gx, basinY + 4);
        ctx.lineTo(gx, basinY + 20);
        ctx.stroke();
      }

      if (intensity > 0.02) {
        if (renderCache.emberGlowSprite) {
          const prevAlpha = ctx.globalAlpha;
          ctx.globalAlpha = Math.min(0.95, intensity);
          ctx.drawImage(renderCache.emberGlowSprite, h.x - basinW * 0.52, basinY - 6, basinW * 1.04, 28);
          ctx.globalAlpha = prevAlpha;
        } else {
          ctx.fillStyle = `rgba(255, 130, 44, ${0.75 * intensity})`;
          ctx.beginPath();
          ctx.ellipse(h.x, basinY + 8, basinW * 0.48, 12, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Per-ember capture boundary brackets & remaining heat mini-meter
      if (sim.state !== STATES.MENU) {
        if (heatRatio > 0) {
          const capHalf = h.widthPx * 0.58;
          ctx.strokeStyle = h.beingHarvested ? 'rgba(255, 224, 130, 0.72)' : 'rgba(235, 148, 68, 0.36)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(h.x - capHalf, basinY - 8);
          ctx.lineTo(h.x - capHalf, basinY - 2);
          ctx.moveTo(h.x + capHalf, basinY - 8);
          ctx.lineTo(h.x + capHalf, basinY - 2);
          ctx.stroke();
        }

        const barW = basinW * 0.72;
        const barX = h.x - barW * 0.5;
        const barY = basinY + 30;
        ctx.fillStyle = 'rgba(12, 9, 10, 0.85)';
        ctx.strokeStyle = h.beingHarvested ? 'rgba(255, 209, 102, 0.7)' : 'rgba(120, 78, 48, 0.35)';
        ctx.lineWidth = 1;
        roundRect(ctx, barX, barY, barW, 6, 3);
        ctx.fill();
        ctx.stroke();

        if (heatRatio > 0) {
          ctx.fillStyle = h.beingHarvested ? '#ffd166' : (heatRatio > 0.3 ? '#ff7b29' : '#d64526');
          roundRect(ctx, barX, barY, barW * heatRatio, 6, 3);
          ctx.fill();
        }

        ctx.font = '700 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = h.beingHarvested ? '#ffe484' : (heatRatio > 0 ? '#f0be8d' : '#7b6b63');
        ctx.fillText(
          heatRatio > 0 ? `EMBER ${Math.ceil(h.availableHeat)} TH` : 'COOLED ASH',
          h.x,
          barY + 18
        );
      }
    }
    ctx.restore();
  }

  function renderMarimbaResonatorPipes() {
    const colCount = sim.level.colCount;
    const pipeTop = sim.level.railCount === 1 ? getRailY(0, 1) + 64 : STAGE.bottom + 24;
    const activeCols = renderCache.activeCols;
    if (activeCols.length !== colCount) activeCols.length = colCount;
    activeCols.fill(false);
    for (let i = 0; i < sim.nodes.length; i++) {
      const n = sim.nodes[i];
      if (n.inPlume && !n.shorted && n.harvestRate > 0 && n.col >= 0 && n.col < colCount) {
        activeCols[n.col] = true;
      }
    }
    ctx.save();

    for (let c = 0; c < colCount; c++) {
      const cx = getColX(c, colCount);
      const maxLen = Math.max(46, STAGE.hearthY - pipeTop - 16);
      const pipeLen = Math.min(maxLen, 118 - c * 7);
      const pipeW = 24;

      const harvestingHere = activeCols[c];

      // Ambient shadow behind cylindrical resonator tube
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      roundRect(ctx, cx - pipeW * 0.5 + 3, pipeTop + 4, pipeW, pipeLen, 6);
      ctx.fill();

      const pipeGrad = ctx.createLinearGradient(cx - pipeW * 0.5, 0, cx + pipeW * 0.5, 0);
      pipeGrad.addColorStop(0, '#3a2214');
      pipeGrad.addColorStop(0.28, harvestingHere ? '#eb9e4d' : '#b26d39');
      pipeGrad.addColorStop(0.5, harvestingHere ? '#ffd485' : '#cf8a4e');
      pipeGrad.addColorStop(0.75, '#64381b');
      pipeGrad.addColorStop(1, '#26150c');

      ctx.fillStyle = pipeGrad;
      ctx.strokeStyle = harvestingHere ? 'rgba(255, 209, 102, 0.78)' : 'rgba(184, 115, 51, 0.45)';
      ctx.lineWidth = 1.2;

      roundRect(ctx, cx - pipeW * 0.5, pipeTop, pipeW, pipeLen, 6);
      ctx.fill();
      ctx.stroke();

      // Dynamic cylindrical specular glint illuminated by nearest active hearth
      let tubeGlow = harvestingHere ? 0.38 : 0.1;
      for (let hi = 0; hi < sim.hearths.length; hi++) {
        const h = sim.hearths[hi];
        const distRatio = Math.max(0, 1 - Math.abs(cx - h.x) / (h.widthPx * 1.1));
        if (distRatio > 0) {
          tubeGlow = Math.max(tubeGlow, distRatio * h.intensity * 0.34);
        }
      }
      ctx.fillStyle = `rgba(255, 232, 175, ${tubeGlow})`;
      ctx.fillRect(cx - pipeW * 0.22, pipeTop + 14, 2.5, Math.max(6, pipeLen - 28));

      // Acoustic resonator top aperture & stepped brass collars
      ctx.fillStyle = 'rgba(12, 7, 5, 0.7)';
      ctx.beginPath();
      ctx.ellipse(cx, pipeTop + 4, pipeW * 0.36, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = harvestingHere ? '#f5be6b' : '#c88743';
      roundRect(ctx, cx - pipeW * 0.5 - 2, pipeTop + 8, pipeW + 4, 4, 2);
      ctx.fill();
      roundRect(ctx, cx - pipeW * 0.5 - 1, pipeTop + pipeLen - 12, pipeW + 2, 4, 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderMetallicRails() {
    const cfg = sim.level;
    ctx.save();

    for (const rail of sim.rails) {
      const y = rail.y;
      const w = STAGE.right - STAGE.left;

      if (rail.shorted) {
        const pulse = isReducedMotionEffective() ? 0.3 : (0.25 + 0.2 * Math.sin(sim.time * 16));
        ctx.fillStyle = `rgba(255, 58, 48, ${pulse})`;
        ctx.fillRect(STAGE.left, y - 18, w, 36);
      } else if (rail.synergy) {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.11)';
        ctx.fillRect(STAGE.left, y - 14, w, 28);
      }

      if (rail.resonanceFlash > 0.02 && !rail.shorted) {
        const auraH = 12 + (1 - rail.resonanceFlash) * 14;
        ctx.fillStyle = `rgba(255, 214, 112, ${rail.resonanceFlash * 0.28})`;
        ctx.fillRect(STAGE.left, y - auraH * 0.5, w, auraH);
      }

      // Cast shadow below metallic percussion bar
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(STAGE.left, y + 5, w, 4);

      let railGrad = rail.shorted ? rail._gradShort : rail._gradNormal;
      if (!railGrad) {
        railGrad = ctx.createLinearGradient(0, y - 6, 0, y + 6);
        if (rail.shorted) {
          railGrad.addColorStop(0, '#ff8f7a');
          railGrad.addColorStop(0.5, '#a82a24');
          railGrad.addColorStop(1, '#4f1212');
          rail._gradShort = railGrad;
        } else {
          railGrad.addColorStop(0, '#efe3cf');
          railGrad.addColorStop(0.3, '#a49583');
          railGrad.addColorStop(0.72, '#544a40');
          railGrad.addColorStop(1, '#26201c');
          rail._gradNormal = railGrad;
        }
      }

      ctx.fillStyle = railGrad;
      ctx.fillRect(STAGE.left, y - 5, w, 10);

      // Top brushed-metal highlight edge
      ctx.fillStyle = rail.shorted ? 'rgba(255, 195, 180, 0.35)' : 'rgba(255, 245, 224, 0.32)';
      ctx.fillRect(STAGE.left, y - 5, w, 1.5);

      // Warm underside metallic reflections directly above glowing ember hearths
      if (!rail.shorted) {
        for (let hi = 0; hi < sim.hearths.length; hi++) {
          const h = sim.hearths[hi];
          const hiInt = sim.state === STATES.MENU ? 0.65 : h.intensity;
          if (hiInt <= 0.05) continue;
          const span = h.widthPx * 0.9;
          const rx = Math.max(STAGE.left, h.x - span * 0.5);
          const rw = Math.min(STAGE.right, h.x + span * 0.5) - rx;
          if (rw > 4) {
            ctx.fillStyle = `rgba(255, 168, 72, ${0.26 * hiInt})`;
            ctx.fillRect(rx, y + 3.2, rw, 1.8);
          }
        }
      }

      // Specular resonance glint sweep on active synergy or fresh node drop
      if ((rail.synergy || rail.resonanceFlash > 0.04) && !rail.shorted && !isReducedMotionEffective()) {
        const sweepW = 90;
        const sweepX = STAGE.left + ((sim.time * 240 + rail.index * 130) % Math.max(100, w - sweepW));
        const sweepAlpha = rail.resonanceFlash > 0.04 ? Math.min(0.42, rail.resonanceFlash * 0.38) : 0.16;
        ctx.fillStyle = `rgba(255, 244, 196, ${sweepAlpha})`;
        ctx.fillRect(sweepX, y - 4, sweepW, 2.2);
      }

      ctx.strokeStyle = rail.synergy
        ? 'rgba(255, 224, 128, 0.85)'
        : rail.shorted
          ? 'rgba(255, 110, 90, 0.9)'
          : `rgba(255, 210, 145, ${0.24 + rail.resonanceFlash * 0.55})`;
      ctx.lineWidth = rail.synergy ? 2.2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(STAGE.left, y);
      ctx.lineTo(STAGE.right, y);
      ctx.stroke();

      // Permitted rail position stations with recessed bronze collets
      for (let c = 0; c < cfg.colCount; c++) {
        const cx = getColX(c, cfg.colCount);
        ctx.fillStyle = 'rgba(20, 13, 10, 0.72)';
        ctx.beginPath();
        ctx.arc(cx, y, 4.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 224, 172, 0.48)';
        ctx.beginPath();
        ctx.arc(cx, y, 2.6, 0, Math.PI * 2);
        ctx.fill();

        if (cfg.railCount === 1 && sim.state === STATES.PLAYING) {
          ctx.fillStyle = settingsStore.highContrast ? '#fff4d6' : 'rgba(183, 166, 149, 0.55)';
          ctx.font = settingsStore.highContrast ? '700 11px Consolas, monospace' : '600 10px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`P${c + 1}`, cx, y + 20);
        }
      }

      // Heat-gradient thermal bridge between opposite-charge nodes
      if (rail.synergy) {
        let x1 = Infinity;
        let x2 = -Infinity;
        let count = 0;
        for (let i = 0; i < sim.nodes.length; i++) {
          const n = sim.nodes[i];
          if (n.rail === rail.index && sim.draggingNodeId !== n.id) {
            if (n.x < x1) x1 = n.x;
            if (n.x > x2) x2 = n.x;
            count++;
          }
        }
        if (count === 2) {
          const gradIntensity = Math.min(1, rail.deltaT / 150);
          ctx.strokeStyle = `rgba(255, 225, 125, ${0.35 + 0.55 * gradIntensity})`;
          ctx.lineWidth = 2 + gradIntensity * 1.5;
          ctx.beginPath();
          for (let px = x1; px <= x2; px += 6) {
            const t = (px - x1) / Math.max(1, x2 - x1);
            const wave = Math.sin(t * Math.PI * 4 + sim.time * 10) * (3 + 5 * gradIntensity) * Math.sin(t * Math.PI);
            if (px === x1) ctx.moveTo(px, y + wave);
            else ctx.lineTo(px, y + wave);
          }
          ctx.stroke();

          if (sim.state === STATES.PLAYING && rail.deltaT >= 25) {
            const label = cfg.railCount === 1
              ? `GRADIENT ΔT ${Math.round(rail.deltaT)}°C`
              : `SYNERGY · ΔT ${Math.round(rail.deltaT)}°C`;
            const midX = (x1 + x2) * 0.5;
            const pillY = cfg.railCount === 1 ? y - 24 : y - 16;
            ctx.fillStyle = 'rgba(20, 14, 10, 0.82)';
            roundRect(ctx, midX - 66, pillY - 8, 132, 16, 4);
            ctx.fill();
            ctx.fillStyle = '#ffe08a';
            ctx.font = '700 10px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, midX, pillY);
          }
        }
      }

      // Short-circuit lightning arc & diagnostic tag between identical nodes
      if (rail.shorted) {
        let x1 = Infinity;
        let x2 = -Infinity;
        let count = 0;
        let conflictPol = 1;
        for (let i = 0; i < sim.nodes.length; i++) {
          const n = sim.nodes[i];
          if (n.rail === rail.index && n.shorted) {
            if (n.x < x1) x1 = n.x;
            if (n.x > x2) x2 = n.x;
            conflictPol = n.polarity;
            count++;
          }
        }
        if (count >= 2) {
          ctx.strokeStyle = '#ff6b57';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(x1, y);
          const steps = 8;
          for (let s = 1; s < steps; s++) {
            const sx = x1 + ((x2 - x1) * s) / steps;
            const sy = y + (Math.random() - 0.5) * 18;
            ctx.lineTo(sx, sy);
          }
          ctx.lineTo(x2, y);
          ctx.stroke();

          if (sim.state === STATES.PLAYING) {
            const midX = (x1 + x2) * 0.5;
            const sym = conflictPol === 1 ? '+' : '−';
            ctx.fillStyle = 'rgba(130, 20, 20, 0.92)';
            ctx.strokeStyle = 'rgba(255, 132, 118, 0.85)';
            ctx.lineWidth = 1;
            roundRect(ctx, midX - 66, y - 24, 132, 16, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffe0db';
            ctx.font = '700 9px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`SHORT (${sym}/${sym}) · HALTED`, midX, y - 16);
          }
        }
      }

      ctx.fillStyle = 'rgba(222, 186, 138, 0.72)';
      ctx.font = '600 11px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`R${rail.index + 1}`, STAGE.left - 34, y);
    }

    ctx.restore();
  }

  function renderEmberParticles() {
    if (sim.embers.length === 0) return;
    ctx.save();
    for (let i = 0; i < sim.embers.length; i++) {
      const e = sim.embers[i];
      const lifeRatio = Math.max(0, Math.min(1, e.life));
      const fadeIn = Math.min(1, (1 - lifeRatio) * 5 + 0.25);
      const alpha = lifeRatio * fadeIn * 0.88;
      const r = e.size * (0.55 + lifeRatio * 0.45);
      const paletteIdx = Math.min(15, Math.max(0, (e.hueShift * 15) | 0));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = EMBER_CORE_PALETTE[paletteIdx];
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill();

      if (lifeRatio > 0.35 && e.size > 2.4) {
        ctx.globalAlpha = alpha * 0.55;
        ctx.fillStyle = '#fff0b9';
        ctx.beginPath();
        ctx.arc(e.x, e.y, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function renderEnergyStreams() {
    if (sim.energyStreams.length === 0) return;
    ensureOrbSprites();
    ctx.save();
    for (let i = 0; i < sim.energyStreams.length; i++) {
      const p = sim.energyStreams[i];
      const tailLen = Math.min(34, 16 + (p.vx - 380) * 0.06);
      ctx.strokeStyle = p.synergy ? 'rgba(255, 224, 130, 0.78)' : 'rgba(255, 190, 95, 0.65)';
      ctx.lineWidth = p.synergy ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.moveTo(p.x - tailLen, p.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      const drawR = p.size * 2.8;
      const sprite = p.synergy ? renderCache.orbSynergy : renderCache.orbNormal;
      if (sprite) {
        ctx.drawImage(sprite, p.x - drawR, p.y - drawR, drawR * 2, drawR * 2);
      } else {
        ctx.fillStyle = p.synergy ? '#ffd166' : '#ffaa3b';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function renderThermopileNodes() {
    ctx.save();
    for (const node of sim.nodes) {
      const isSelected = sim.state === STATES.PLAYING && sim.selectedNodeId === node.id;
      const isHovered = sim.hoveredNodeId === node.id;
      const isDragging = sim.draggingNodeId === node.id;
      const isPos = node.polarity === 1;
      const tempNorm = Math.min(1, Math.max(0, (node.temperature - AMBIENT_TEMP_C) / (MAX_NODE_TEMP_C - AMBIENT_TEMP_C)));

      const scaleBoost = isDragging ? 1.12 : isHovered ? 1.05 : 1.0;
      const r = node.radius * scaleBoost;

      // Thermal glow halo proportional to node temperature & active harvest (cached sprite blit)
      if (tempNorm > 0.12 && !node.shorted && !node.dampened && getVfxLevel() >= 1) {
        const pulse = isReducedMotionEffective() ? 1 : (1 + 0.12 * getAnimScale() * Math.sin(node.pulsePhase * 2));
        const haloR = r * (1.55 + tempNorm * 0.65) * pulse;
        if (renderCache.goldGlowSprite) {
          const prevAlpha = ctx.globalAlpha;
          ctx.globalAlpha = Math.min(0.85, 0.38 + tempNorm * 0.45);
          ctx.drawImage(renderCache.goldGlowSprite, node.x - haloR, node.y - haloR, haloR * 2, haloR * 2);
          ctx.globalAlpha = prevAlpha;
        } else {
          ctx.fillStyle = `rgba(255, 196, 82, ${0.14 + tempNorm * 0.2})`;
          ctx.beginPath();
          ctx.arc(node.x, node.y, haloR * 0.78, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (node.selectPulse > 0.02 && !isReducedMotionEffective()) {
        const rippleR = r + 6 + (1 - node.selectPulse) * 20;
        ctx.strokeStyle = isPos
          ? `rgba(255, 224, 130, ${node.selectPulse * 0.85})`
          : `rgba(124, 229, 247, ${node.selectPulse * 0.85})`;
        ctx.lineWidth = 2.4 * node.selectPulse + 0.6;
        ctx.beginPath();
        ctx.arc(node.x, node.y, rippleR, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (node.clampFlash > 0.02) {
        const flashR = r + 8 + (1 - node.clampFlash) * 14;
        ctx.strokeStyle = `rgba(196, 140, 255, ${node.clampFlash * 0.85})`;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(node.x, node.y, flashR, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (isSelected) {
        const ringPulse = isReducedMotionEffective() ? 1 : (1 + 0.06 * getAnimScale() * Math.sin(sim.time * 5));
        ctx.strokeStyle = 'rgba(255, 232, 160, 0.95)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(node.x, node.y, (r + 9) * ringPulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Cardinal selection brackets for immediate distinction
        const br = r + 13;
        ctx.strokeStyle = '#fff1be';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(node.x - br, node.y - 4);
        ctx.lineTo(node.x - br, node.y + 4);
        ctx.moveTo(node.x + br, node.y - 4);
        ctx.lineTo(node.x + br, node.y + 4);
        ctx.stroke();
      }

      // Ambient drop shadow grounding the node onto the rail
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(node.x, node.y + r * 0.32, r * 0.95, r * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer bronze-copper metallic housing (pre-baked sprite cache)
      const shellSprite = node.shorted
        ? renderCache.nodeShellShort
        : isPos
          ? renderCache.nodeShellPos
          : renderCache.nodeShellNeg;
      if (shellSprite) {
        ctx.drawImage(shellSprite, node.x - r, node.y - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = node.shorted ? '#99221d' : isPos ? '#df7e2c' : '#339bb3';
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = node.shorted ? '#ff6b57' : isPos ? '#ffd166' : '#7ce5f7';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // Top-left brushed specular rim highlight & 4 corner bezel rivets
      ctx.strokeStyle = 'rgba(255, 250, 232, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(node.x, node.y, r - 2.5, -Math.PI * 0.88, -Math.PI * 0.22);
      ctx.stroke();

      ctx.fillStyle = node.shorted ? '#ffaca0' : isPos ? '#ffe29c' : '#a8efff';
      for (let lug = 0; lug < 4; lug++) {
        const la = (Math.PI / 4) + (lug * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(node.x + Math.cos(la) * (r * 0.77), node.y + Math.sin(la) * (r * 0.77), 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Temperature arc ring around outer rim (cool cyan -> warm gold -> hot ember)
      if (tempNorm > 0.02) {
        ctx.strokeStyle = tempNorm > 0.65 ? '#ff6b2b' : tempNorm > 0.25 ? '#ffd166' : '#5fd4e8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 3.5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * tempNorm);
        ctx.stroke();
      }

      // Recessed inner dark dielectric core plate with non-color polarity shape cue
      const coreR = r * 0.55;
      if (renderCache.nodeCoreSprite) {
        ctx.drawImage(renderCache.nodeCoreSprite, node.x - coreR, node.y - coreR, coreR * 2, coreR * 2);
      } else {
        ctx.fillStyle = 'rgba(18, 13, 16, 0.94)';
        ctx.beginPath();
        ctx.arc(node.x, node.y, coreR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = node.shorted ? 'rgba(255, 107, 87, 0.45)' : isPos ? 'rgba(255, 209, 102, 0.35)' : 'rgba(124, 229, 247, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(node.x, node.y, coreR, 0, Math.PI * 2);
      ctx.stroke();

      if (!isPos && !node.shorted) {
        // Double inner dashed ring distinguishes Cathode (−) by pattern as well as hue & symbol
        ctx.strokeStyle = 'rgba(124, 229, 247, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(node.x, node.y, r * 0.68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (node.shorted) {
        // Crossbar X hazard cue across outer rim so shorts never rely on red color alone
        ctx.strokeStyle = '#ffd2cc';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(node.x - r * 0.85, node.y - r * 0.85);
        ctx.lineTo(node.x - r * 0.55, node.y - r * 0.55);
        ctx.moveTo(node.x + r * 0.85, node.y + r * 0.85);
        ctx.lineTo(node.x + r * 0.55, node.y + r * 0.55);
        ctx.stroke();
      }

      ctx.fillStyle = node.shorted ? '#ffb4a8' : isPos ? '#ffd166' : '#85ebff';
      ctx.font = '800 22px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isPos ? '+' : '−', node.x, node.y + 1);

      if (sim.state === STATES.PLAYING) {
        // Node index badge
        ctx.fillStyle = '#1b1315';
        ctx.strokeStyle = 'rgba(205, 133, 63, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(node.x + r * 0.74, node.y - r * 0.74, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f4e6d2';
        ctx.font = '700 10px Consolas, monospace';
        ctx.fillText(node.label, node.x + r * 0.74, node.y - r * 0.74 + 0.5);

        // Node Telemetry Pill (Temperature State & Harvested Energy Value)
        // Flip below Rail 1 nodes if placing above would collide with the node-strip / top HUD
        if (sim.level.railCount === 1 || isSelected || isHovered || node.inPlume || node.shorted || node.dampened || node.vented) {
          const pillW = 124;
          const pillH = 28;
          const pillX = Math.max(STAGE.left - 14, Math.min(STAGE.right - pillW + 14, node.x - pillW * 0.5));
          const placeAbove = node.y - r - 40 >= 138 || sim.level.railCount === 1;
          const pillY = placeAbove ? node.y - r - 40 : node.y + r + 10;
          const pillCenterX = pillX + pillW * 0.5;

          ctx.fillStyle = settingsStore.highContrast ? 'rgba(6, 4, 8, 0.98)' : 'rgba(15, 11, 14, 0.92)';
          ctx.strokeStyle = node.shorted
            ? 'rgba(255, 92, 74, 0.95)'
            : node.dampened
              ? 'rgba(196, 140, 255, 0.95)'
              : node.vented
                ? 'rgba(255, 162, 68, 0.95)'
                : isSelected
                  ? 'rgba(255, 224, 130, 0.95)'
                  : settingsStore.highContrast
                    ? 'rgba(255, 209, 102, 0.72)'
                    : 'rgba(205, 133, 63, 0.42)';
          ctx.lineWidth = settingsStore.highContrast ? 1.6 : 1;
          roundRect(ctx, pillX, pillY, pillW, pillH, 6);
          ctx.fill();
          ctx.stroke();

          ctx.font = '700 10px Consolas, monospace';
          ctx.textAlign = 'center';
          if (node.shorted) {
            ctx.fillStyle = '#ff8a7a';
            ctx.fillText('SHORTED · MOVE!', pillCenterX, pillY + 9);
          } else if (node.dampened) {
            ctx.fillStyle = '#d7a8ff';
            ctx.fillText('DAMPENED · MUTED', pillCenterX, pillY + 9);
          } else if (node.vented) {
            ctx.fillStyle = '#ffb56b';
            ctx.fillText('VENT · 32% HARVEST', pillCenterX, pillY + 9);
          } else {
            const trendGlyph = node.tempTrend > 0 ? ' ▲' : node.tempTrend < 0 ? ' ▼' : '';
            ctx.fillStyle = tempNorm > 0.6 ? '#ff9654' : tempNorm > 0.2 ? '#ffd166' : '#8fd8e8';
            ctx.fillText(`${Math.round(node.temperature)}°C ${node.tempState}${trendGlyph}`, pillCenterX, pillY + 9);
          }

          ctx.fillStyle = node.harvestRate > 0.05 ? '#ffe484' : '#f4ece1';
          const pillDetail = node.harvestRate > 0.05
            ? `+${node.harvestRate.toFixed(1)}/s · ${node.energy.toFixed(1)} TH`
            : `${node.energy.toFixed(1)} TH · R${node.rail + 1}P${node.col + 1}`;
          ctx.fillText(pillDetail, pillCenterX, pillY + 21);
        }
      }
    }
    ctx.restore();
  }

  function renderDragPreview() {
    if (sim.state !== STATES.PLAYING || sim.draggingNodeId === null) return;
    const node = sim.nodes[sim.draggingNodeId];
    if (!node) return;

    const slot = snapToGrid(node.x, node.y, sim.level.railCount, sim.level.colCount);
    const sx = getColX(slot.col, sim.level.colCount);
    const sy = getRailY(slot.rail, sim.level.railCount);
    const conflictNode = getRailChargeConflict(slot.rail, node.polarity, node.id);

    ctx.save();
    if (conflictNode) {
      // Highlight target slot & existing conflicting node on that rail
      ctx.strokeStyle = '#ff5947';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(sx, sy, node.radius + 9, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(conflictNode.x, conflictNode.y, conflictNode.radius + 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(130, 18, 18, 0.92)';
      roundRect(ctx, sx - 74, sy + 30, 148, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#ffd2cc';
      ctx.font = '700 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`CONFLICT: SAME (${node.polarity === 1 ? '+' : '−'})`, sx, sy + 43);
    } else {
      ctx.strokeStyle = node.polarity === 1 ? 'rgba(255, 209, 102, 0.85)' : 'rgba(124, 229, 247, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(sx, sy, node.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function renderThermalVents() {
    if (!sim.level.hasThermalVents || sim.state === STATES.MENU || sim.thermalVents.length === 0) return;

    ctx.save();
    for (const v of sim.thermalVents) {
      if (v.state === 'RECOVER' && v.intensity < 0.03) continue;
      const vx = v.x - v.w * 0.5;
      const vh = v.yBottom - v.yTop;

      if (v.state === 'WARN') {
        const blink = isReducedMotionEffective() ? 0.5 : (0.4 + 0.4 * Math.sin(sim.time * 16));
        const warnRatio = 1 - Math.max(0, Math.min(1, v.timer / Math.max(0.1, v.duration)));
        ctx.fillStyle = `rgba(255, 148, 42, ${0.11 * blink})`;
        roundRect(ctx, vx, v.yTop, v.w, vh, 10);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 186, 82, ${0.42 + 0.38 * blink})`;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([7, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(20, 12, 10, 0.9)';
        roundRect(ctx, v.x - 52, v.yBottom - 18, 104, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#ffcf7a';
        ctx.font = '700 9px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`VENT WARN · ${Math.round(warnRatio * 100)}%`, v.x, v.yBottom - 7);
      } else {
        const alpha = v.state === 'ACTIVE' ? (0.24 + 0.08 * Math.sin(sim.time * 12 + v.id)) : (0.2 * v.intensity);
        const ventGrad = ctx.createLinearGradient(v.x, v.yBottom, v.x, v.yTop);
        ventGrad.addColorStop(0, `rgba(255, 110, 28, ${alpha * 1.15})`);
        ventGrad.addColorStop(0.55, `rgba(255, 162, 54, ${alpha * 0.78})`);
        ventGrad.addColorStop(1, 'rgba(255, 210, 120, 0.04)');
        ctx.fillStyle = ventGrad;
        roundRect(ctx, vx, v.yTop, v.w, vh, 10);
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 152, 52, ${v.state === 'ACTIVE' ? 0.78 : 0.35 * v.intensity})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Moving thermal distortion bands inside active vent column
        if (!isReducedMotionEffective() && v.state === 'ACTIVE') {
          ctx.strokeStyle = 'rgba(255, 224, 155, 0.28)';
          ctx.lineWidth = 1.2;
          for (let b = 0; b < 3; b++) {
            const p = ((sim.time * 0.9 + b / 3 + v.id * 0.2) % 1);
            const by = v.yBottom - p * vh;
            const waveX = Math.sin(sim.time * 6 + b * 2) * 5;
            ctx.beginPath();
            ctx.moveTo(vx + 10 + waveX, by);
            ctx.lineTo(vx + v.w - 10 + waveX, by);
            ctx.stroke();
          }
        }

        if (v.state === 'ACTIVE') {
          ctx.fillStyle = 'rgba(40, 18, 10, 0.92)';
          roundRect(ctx, v.x - 56, v.yTop + 4, 112, 16, 4);
          ctx.fill();
          ctx.fillStyle = '#ffe09c';
          ctx.font = '700 9px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('THERMAL VENT · -68%', v.x, v.yTop + 15);
        }
      }
    }
    ctx.restore();
  }

  function renderDampeners() {
    if (!sim.level.hasDampeners || sim.state === STATES.MENU) return;

    const norm = sim.dampenerCycleNorm;
    const isStaggered = Boolean(sim.level.dampenerStaggered);
    const isAlternating = Boolean(sim.level.dampenerAlternatingLanes);
    const isOverlapping = Boolean(sim.level.dampenerOverlapping);
    const isDual = isStaggered || isAlternating || isOverlapping;

    ctx.save();
    for (const d of sim.dampeners) {
      const halfW = d.w * 0.5;
      const x = d.x - halfW;
      const y = d.y;
      const grp = d.group === 1 ? 1 : 0;
      const telegraphProgress = !isDual
        ? Math.min(1, norm / 0.48)
        : isOverlapping
          ? (grp === 0 ? Math.min(1, norm / 0.38) : Math.max(0, Math.min(1, (norm - 0.14) / 0.44)))
          : isAlternating
            ? (grp === 0 ? Math.min(1, norm / 0.38) : Math.max(0, Math.min(1, (norm - 0.28) / 0.38)))
            : (grp === 0 ? Math.min(1, norm / 0.38) : Math.max(0, Math.min(1, (norm - 0.22) / 0.40)));

      if (d.state === 'TELEGRAPH') {
        const blink = isReducedMotionEffective() ? 0.45 : (0.35 + 0.35 * Math.sin(sim.time * 18));
        ctx.strokeStyle = grp === 1
          ? `rgba(196, 140, 255, ${blink + 0.28})`
          : `rgba(255, 136, 92, ${blink + 0.28})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        roundRect(ctx, x, y - 22, d.w, 44, 8);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = grp === 1
          ? `rgba(164, 96, 232, ${blink * 0.28})`
          : `rgba(255, 110, 64, ${blink * 0.32})`;
        ctx.fill();

        // Diagonal hazard hash marks (non-color cue for incoming dampener clamp zone)
        ctx.strokeStyle = grp === 1 ? 'rgba(218, 178, 255, 0.42)' : 'rgba(255, 188, 128, 0.42)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let hx = x + 14; hx < x + d.w - 14; hx += 18) {
          ctx.moveTo(hx - 6, y + 14);
          ctx.lineTo(hx + 6, y - 14);
        }
        ctx.stroke();

        // Telegraph countdown bar across top of zone
        ctx.fillStyle = 'rgba(18, 12, 14, 0.85)';
        roundRect(ctx, x + 8, y - 28, d.w - 16, 5, 2);
        ctx.fill();
        ctx.fillStyle = grp === 1 ? '#c48cff' : '#ff9852';
        roundRect(ctx, x + 8, y - 28, (d.w - 16) * telegraphProgress, 5, 2);
        ctx.fill();

        if (isDual) {
          ctx.fillStyle = grp === 1 ? '#e2c2ff' : '#ffd199';
          ctx.font = '700 9px Consolas, monospace';
          ctx.textAlign = 'left';
          const tag = isOverlapping
            ? (grp === 1 ? 'WAVE II' : 'WAVE I')
            : isAlternating
              ? (grp === 1 ? 'LANE ODD' : 'LANE EVEN')
              : (grp === 1 ? 'WARN B' : 'WARN A');
          ctx.fillText(tag, x + 10, y - 10);
        }

        // Highlight any node currently threatened by this incoming dampener
        for (const n of sim.nodes) {
          if (n.rail === d.rail && (n.col === d.colStart || n.col === d.colEnd) && sim.draggingNodeId !== n.id) {
            ctx.strokeStyle = '#ff9852';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.radius + 11, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else {
        const jawSpread = (1 - d.clampAmount) * 20;
        const jawGrad = ctx.createLinearGradient(x, y - 26, x, y + 26);
        jawGrad.addColorStop(0, '#462b3b');
        jawGrad.addColorStop(0.5, '#9e4747');
        jawGrad.addColorStop(1, '#331d29');

        // Vertical bronze guide pistons guiding upper and lower clamp jaws
        ctx.fillStyle = 'rgba(166, 114, 68, 0.55)';
        const pistonSpan = (20 + jawSpread) * 2;
        ctx.fillRect(x + 12, y - 20 - jawSpread, 4, pistonSpan);
        ctx.fillRect(x + d.w - 16, y - 20 - jawSpread, 4, pistonSpan);

        ctx.fillStyle = jawGrad;
        ctx.strokeStyle = '#ff9270';
        ctx.lineWidth = 1.6;

        roundRect(ctx, x, y - 22 - jawSpread, d.w, 16, 4);
        ctx.fill();
        ctx.stroke();

        roundRect(ctx, x, y + 6 + jawSpread, d.w, 16, 4);
        ctx.fill();
        ctx.stroke();

        // Acoustic felt damping pads lining the inner clamping faces
        ctx.fillStyle = '#1b1116';
        ctx.fillRect(x + 6, y - 8 - jawSpread, d.w - 12, 3);
        ctx.fillRect(x + 6, y + 5 + jawSpread, d.w - 12, 3);

        // Mechanical indicator light centered on upper jaw
        ctx.fillStyle = d.state === 'CLAMPED' ? '#ff5947' : '#ffaa52';
        ctx.beginPath();
        ctx.arc(d.x, y - 14 - jawSpread, 2.5, 0, Math.PI * 2);
        ctx.fill();

        if (d.state === 'CLAMPED') {
          ctx.fillStyle = 'rgba(255, 92, 92, 0.28)';
          ctx.fillRect(x, y - 10, d.w, 20);
          ctx.fillStyle = '#ffe6e2';
          ctx.font = '700 9px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('CLAMPED', d.x, y);
        }
      }
    }
    ctx.restore();
  }

  function renderSparks() {
    if (sim.sparks.length === 0) return;
    ctx.save();
    for (let i = 0; i < sim.sparks.length; i++) {
      const s = sim.sparks[i];
      const alpha = Math.max(0, Math.min(1, s.life / Math.max(0.01, s.maxLife)));
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.2 * alpha + 0.6;
      ctx.beginPath();
      ctx.moveTo(s.prevX, s.prevY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      ctx.fillStyle = '#fff5d6';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderAuxiliaryDoor() {
    const { doorX, doorY, doorW, doorH } = STAGE;
    const target = Math.max(1, sim.level.energyTarget);
    const rawEnergy = sim.state === STATES.MENU ? 35 : (Number.isFinite(sim.doorEnergy) ? sim.doorEnergy : 0);
    const currentEnergy = Math.max(0, Math.min(target, rawEnergy));
    const chargeRatio = Math.min(1, currentEnergy / target);
    const openProgress = Math.max(0, Math.min(1, sim.doorOpenProgress));
    const easedOpen = 1 - Math.pow(1 - openProgress, 3);
    const openOffset = easedOpen * (doorW * 0.43);
    const unlatchRatio = Math.max(0, Math.min(1, (chargeRatio - 0.75) / 0.25));

    ctx.save();

    // Activation aura around door when receiving energy or unsealed (cached sprite blit)
    if (sim.doorPulse > 0.05 || chargeRatio >= 1 || openProgress > 0) {
      const auraAlpha = chargeRatio >= 1 ? (0.48 + 0.1 * Math.sin(sim.time * 4.5)) : Math.min(0.45, sim.doorPulse * 0.38);
      if (renderCache.goldGlowSprite) {
        const prevAlpha = ctx.globalAlpha;
        ctx.globalAlpha = auraAlpha;
        ctx.drawImage(renderCache.goldGlowSprite, doorX - 42, doorY - 42, doorW + 84, doorH + 84);
        ctx.globalAlpha = prevAlpha;
      } else {
        ctx.fillStyle = `rgba(255, 224, 125, ${auraAlpha * 0.28})`;
        ctx.fillRect(doorX - 24, doorY - 24, doorW + 48, doorH + 48);
      }
    }

    // Door frame drop shadow & housing with bronze bevel trim
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    roundRect(ctx, doorX + 5, doorY + 6, doorW, doorH, 12);
    ctx.fill();

    if (!renderCache.doorFrameGrad) {
      const fg = ctx.createLinearGradient(doorX, doorY, doorX + doorW, doorY + doorH);
      fg.addColorStop(0, '#6a4226');
      fg.addColorStop(0.5, '#3b2417');
      fg.addColorStop(1, '#1e120c');
      renderCache.doorFrameGrad = fg;
    }
    ctx.fillStyle = renderCache.doorFrameGrad;
    ctx.strokeStyle = chargeRatio >= 1 ? '#ffe484' : 'rgba(224, 158, 88, 0.72)';
    ctx.lineWidth = 2;
    roundRect(ctx, doorX, doorY, doorW, doorH, 12);
    ctx.fill();
    ctx.stroke();

    // Domed bronze corner & side rivets on vault frame
    for (const [rx, ry] of [
      [doorX + 10, doorY + 12],
      [doorX + doorW - 10, doorY + 12],
      [doorX + 10, doorY + doorH - 12],
      [doorX + doorW - 10, doorY + doorH - 12]
    ]) {
      ctx.fillStyle = '#d99a56';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0c4';
      ctx.beginPath();
      ctx.arc(rx - 0.7, ry - 0.7, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Interior golden chamber light revealed as door opens
    const innerX = doorX + 18;
    const innerY = doorY + 26;
    const innerW = doorW - 36;
    const innerH = doorH - 52;
    const centerX = doorX + doorW * 0.5;
    const centerY = doorY + doorH * 0.5;

    const glowGrad = ctx.createRadialGradient(
      centerX,
      centerY,
      10,
      centerX,
      centerY,
      doorW * 0.9
    );
    glowGrad.addColorStop(0, `rgba(255, 248, 200, ${0.28 + chargeRatio * 0.72})`);
    glowGrad.addColorStop(0.58, `rgba(255, 174, 58, ${0.14 + chargeRatio * 0.58})`);
    glowGrad.addColorStop(1, 'rgba(30, 14, 8, 0.95)');
    ctx.fillStyle = glowGrad;
    roundRect(ctx, innerX, innerY, innerW, innerH, 8);
    ctx.fill();

    // Recessed horizontal bronze guide tracks visible behind parting leaves
    ctx.save();
    ctx.beginPath();
    roundRect(ctx, innerX, innerY, innerW, innerH, 8);
    ctx.clip();

    if (openOffset > 0.5) {
      ctx.strokeStyle = `rgba(255, 218, 130, ${0.2 + easedOpen * 0.45})`;
      ctx.lineWidth = 1.5;
      for (const ty of [innerY + 38, innerY + innerH - 38]) {
        ctx.beginPath();
        ctx.moveTo(innerX, ty);
        ctx.lineTo(innerX + innerW, ty);
        ctx.stroke();
      }
      // Volumetric golden light rays spilling outward from parting bronze leaves
      if (easedOpen > 0.05) {
        const raySpread = 22 + easedOpen * 180;
        const rayGrad = ctx.createLinearGradient(centerX, centerY, centerX - raySpread, centerY);
        rayGrad.addColorStop(0, `rgba(255, 245, 196, ${0.32 * easedOpen})`);
        rayGrad.addColorStop(0.6, `rgba(255, 198, 86, ${0.14 * easedOpen})`);
        rayGrad.addColorStop(1, 'rgba(255, 160, 40, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(centerX, innerY + 32);
        ctx.lineTo(centerX - raySpread, doorY - 12);
        ctx.lineTo(centerX - raySpread, doorY + doorH + 12);
        ctx.lineTo(centerX, innerY + innerH - 32);
        ctx.closePath();
        ctx.fill();
      }

      // Expanding golden portal shaft down the center aperture
      const seamGrad = ctx.createLinearGradient(centerX - openOffset, 0, centerX + openOffset, 0);
      seamGrad.addColorStop(0, 'rgba(255, 196, 86, 0.08)');
      seamGrad.addColorStop(0.5, `rgba(255, 248, 210, ${0.42 + easedOpen * 0.48})`);
      seamGrad.addColorStop(1, 'rgba(255, 196, 86, 0.08)');
      ctx.fillStyle = seamGrad;
      ctx.fillRect(centerX - openOffset, innerY, openOffset * 2, innerH);
    }

    // Left & Right sliding bronze door leaves
    const leafW = innerW * 0.5;
    if (!renderCache.doorLeafGrad) {
      const lg = ctx.createLinearGradient(innerX, 0, innerX + innerW, 0);
      lg.addColorStop(0, '#4b2d1a');
      lg.addColorStop(0.5, '#7e4d29');
      lg.addColorStop(1, '#422616');
      renderCache.doorLeafGrad = lg;
    }

    const leftLeafX = innerX - openOffset;
    const rightLeafX = innerX + leafW + openOffset;

    ctx.fillStyle = renderCache.doorLeafGrad;
    ctx.strokeStyle = 'rgba(240, 185, 110, 0.5)';
    ctx.lineWidth = 1.5;

    ctx.fillRect(leftLeafX, innerY, leafW, innerH);
    ctx.strokeRect(leftLeafX, innerY, leafW, innerH);

    ctx.fillRect(rightLeafX, innerY, leafW, innerH);
    ctx.strokeRect(rightLeafX, innerY, leafW, innerH);

    // Recessed mechanical ribbing on each leaf
    ctx.strokeStyle = 'rgba(218, 150, 82, 0.25)';
    ctx.lineWidth = 1;
    for (const lx of [leftLeafX + 10, rightLeafX + 10]) {
      ctx.strokeRect(lx, innerY + 14, leafW - 20, innerH - 28);
    }

    // Bronze locking deadbolts retracting cleanly from 75% unlatch through full opening
    const boltSlide = Math.max(unlatchRatio * 14, easedOpen * 28);
    for (const by of [innerY + 34, innerY + innerH - 42]) {
      ctx.fillStyle = unlatchRatio > 0 ? '#d89a56' : '#85532f';
      roundRect(ctx, leftLeafX + leafW - 18 - boltSlide, by, 18, 8, 2);
      ctx.fill();
      roundRect(ctx, rightLeafX + boltSlide, by, 18, 8, 2);
      ctx.fill();
    }

    // Concentric activation rings & progressive chevron lock bars while seam is near-closed
    if (openOffset < 18) {
      const dialAlpha = Math.max(0, 1 - openOffset / 18);
      ctx.save();
      ctx.globalAlpha = dialAlpha;

      // Rotating mechanical gear ring driven by charge + opening rotation
      const gearAngle = chargeRatio * Math.PI * 0.5 + easedOpen * Math.PI * 0.75;
      ctx.strokeStyle = `rgba(218, 150, 82, ${0.32 + chargeRatio * 0.45})`;
      ctx.lineWidth = 1.5;
      for (let t = 0; t < 8; t++) {
        const a = gearAngle + (t * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(centerX + Math.cos(a) * 38, centerY + Math.sin(a) * 38);
        ctx.lineTo(centerX + Math.cos(a) * 44, centerY + Math.sin(a) * 44);
        ctx.stroke();
      }

      ctx.strokeStyle = `rgba(255, 209, 102, ${0.25 + chargeRatio * 0.75})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 34, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * chargeRatio);
      ctx.stroke();

      // Progressive activation chevron bars (25%, 50%, 75%, 100%)
      for (let i = 0; i < 4; i++) {
        const threshold = (i + 1) * 0.25;
        const lit = chargeRatio >= threshold;
        const py = centerY - 96 + i * 56;
        ctx.fillStyle = lit ? '#ffd166' : 'rgba(92, 60, 38, 0.75)';
        roundRect(ctx, centerX - 18, py, 36, 7, 3);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();

    // Vertical Door Energy Conduit Gauge on left edge of door
    const gaugeX = doorX + 7;
    const gaugeY = doorY + 28;
    const gaugeH = doorH - 56;
    ctx.fillStyle = '#0d090b';
    roundRect(ctx, gaugeX, gaugeY, 6, gaugeH, 3);
    ctx.fill();

    // 75% unlatch threshold notch on conduit gauge
    const unlatchMarkerY = gaugeY + gaugeH * 0.25;
    ctx.fillStyle = chargeRatio >= 0.75 ? '#ffe484' : 'rgba(218, 150, 82, 0.55)';
    ctx.fillRect(gaugeX - 2, unlatchMarkerY - 1, 10, 2);

    const fillH = gaugeH * chargeRatio;
    if (fillH > 0) {
      const barGrad = ctx.createLinearGradient(0, gaugeY + gaugeH, 0, gaugeY);
      barGrad.addColorStop(0, '#e86a17');
      barGrad.addColorStop(1, '#ffe484');
      ctx.fillStyle = barGrad;
      roundRect(ctx, gaugeX, gaugeY + gaugeH - fillH, 6, fillH, 3);
      ctx.fill();
    }

    // Energy Requirement & Status Readout on Door (matches HUD display precision)
    const displayedEnergy = chargeRatio >= 1
      ? target
      : Math.min(target - 1, Math.round(currentEnergy));

    ctx.fillStyle = '#f2d3aa';
    ctx.font = '700 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AUXILIARY DOOR', centerX, doorY - 12);

    ctx.fillStyle = chargeRatio >= 1 ? '#ffe484' : '#e0a96d';
    ctx.font = '700 12px Consolas, monospace';
    ctx.fillText(
      chargeRatio >= 1 ? 'OPEN · UNSEALED' : `${displayedEnergy} / ${target} TH`,
      centerX,
      doorY + doorH + 20
    );

    ctx.restore();
  }

  function renderBeatIndicator() {
    if (!sim.level.hasDampeners || sim.state !== STATES.PLAYING) return;

    const norm = sim.dampenerCycleNorm;
    const activeClamp = sim.dampeners.some((d) => d.state === 'CLAMPED');
    const isStaggered = Boolean(sim.level.dampenerStaggered);
    const isAlternating = Boolean(sim.level.dampenerAlternatingLanes);
    const isOverlapping = Boolean(sim.level.dampenerOverlapping);

    const boxX = 758;
    const boxY = 104;
    const boxW = 272;
    const boxH = 34;

    ctx.save();
    ctx.fillStyle = 'rgba(18, 12, 16, 0.88)';
    ctx.strokeStyle = activeClamp ? 'rgba(255, 108, 90, 0.75)' : 'rgba(205, 133, 63, 0.42)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    // Status label
    ctx.font = '700 10px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = activeClamp ? '#ff9d87' : '#ffd166';
    const boxLabel = activeClamp
      ? 'DAMPENER: CLAMPED!'
      : isOverlapping
        ? 'OVERLAP 100 BPM:'
        : isAlternating
          ? 'ALT 92 BPM:'
          : (isStaggered ? 'STAGGER 84 BPM:' : 'OFF-BEAT TIMING:');
    ctx.fillText(boxLabel, boxX + 10, boxY + 17);

    // 4-beat measure track with off-beat / staggered / alternating / overlapping strike zone highlight
    const trackX = boxX + 132;
    const trackW = 126;
    const trackY = boxY + 17;

    if (isOverlapping) {
      // Overlapping Wave I (0.38..0.68) & Wave II (0.58..0.88)
      ctx.fillStyle = 'rgba(255, 124, 62, 0.32)';
      ctx.fillRect(trackX + trackW * 0.38, trackY - 6, trackW * 0.30, 6);
      ctx.fillStyle = 'rgba(196, 124, 255, 0.36)';
      ctx.fillRect(trackX + trackW * 0.58, trackY, trackW * 0.30, 6);
    } else if (isAlternating) {
      // Even lane strike (0.38..0.68) & Odd lane strike (0.66..0.94)
      ctx.fillStyle = 'rgba(255, 124, 62, 0.30)';
      ctx.fillRect(trackX + trackW * 0.38, trackY - 6, trackW * 0.30, 6);
      ctx.fillStyle = 'rgba(184, 112, 255, 0.34)';
      ctx.fillRect(trackX + trackW * 0.66, trackY, trackW * 0.28, 6);
    } else if (isStaggered) {
      // Group A strike window (0.38..0.70) & Staggered Group B window (0.62..0.94)
      ctx.fillStyle = 'rgba(255, 92, 74, 0.28)';
      ctx.fillRect(trackX + trackW * 0.38, trackY - 6, trackW * 0.32, 6);
      ctx.fillStyle = 'rgba(184, 112, 255, 0.32)';
      ctx.fillRect(trackX + trackW * 0.62, trackY, trackW * 0.32, 6);
    } else {
      // Off-beat clamp window highlight (0.48..0.84)
      ctx.fillStyle = 'rgba(255, 92, 74, 0.28)';
      ctx.fillRect(trackX + trackW * 0.48, trackY - 6, trackW * 0.36, 12);
    }

    ctx.strokeStyle = 'rgba(205, 133, 63, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(trackX, trackY);
    ctx.lineTo(trackX + trackW, trackY);
    ctx.stroke();

    for (let b = 0; b < 4; b++) {
      const beatNorm = b / 4;
      const bx = trackX + trackW * beatNorm;
      const passed = norm >= beatNorm;
      ctx.fillStyle = passed ? '#ffd166' : '#4a3629';
      ctx.beginPath();
      ctx.arc(bx, trackY, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clamp onset marker(s)
    const strikeX = trackX + trackW * ((isStaggered || isAlternating || isOverlapping) ? 0.38 : 0.48);
    ctx.fillStyle = activeClamp ? '#ff6b57' : '#ff9852';
    ctx.fillRect(strikeX - 1.5, trackY - 7, 3, 14);
    if (isStaggered || isAlternating || isOverlapping) {
      const strikeBX = trackX + trackW * (isOverlapping ? 0.58 : (isAlternating ? 0.66 : 0.62));
      ctx.fillStyle = activeClamp ? '#d7a8ff' : '#b876ff';
      ctx.fillRect(strikeBX - 1.5, trackY - 7, 3, 14);
    }

    // Playhead cursor
    const headX = trackX + trackW * Math.min(1, norm);
    ctx.fillStyle = activeClamp ? '#ff6b57' : '#fff0b8';
    ctx.beginPath();
    ctx.arc(headX, trackY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Crucible Thermal Surge Cycle HUD pill beside beat indicator (Level 05)
    if (sim.level.hasThermalSurges) {
      const s = sim.thermalSurge;
      const sx = 508;
      const sy = 104;
      const sw = 236;
      const sh = 34;
      const isOverdrive = s.phase === 'OVERDRIVE';
      const isCharging = s.phase === 'CHARGING';
      const isDip = s.phase === 'COOLDOWN';

      ctx.fillStyle = 'rgba(18, 12, 16, 0.88)';
      ctx.strokeStyle = isOverdrive
        ? 'rgba(255, 224, 102, 0.9)'
        : isCharging
          ? 'rgba(255, 162, 68, 0.72)'
          : isDip
            ? 'rgba(124, 212, 240, 0.65)'
            : 'rgba(205, 133, 63, 0.42)';
      ctx.lineWidth = 1.2;
      roundRect(ctx, sx, sy, sw, sh, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 10px Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = isOverdrive ? '#ffe88a' : (isCharging ? '#ffb464' : (isDip ? '#8de2ff' : '#e6cfb4'));
      const surgeTxt = isOverdrive
        ? `SURGE OVERDRIVE +50% (${s.timer.toFixed(1)}s)`
        : isCharging
          ? `SURGE CHARGING +15% (${s.timer.toFixed(1)}s)`
          : isDip
            ? `THERMAL DIP -30% (${s.timer.toFixed(1)}s)`
            : `CRUCIBLE STEADY (${s.timer.toFixed(1)}s)`;
      ctx.fillText(surgeTxt, sx + 10, sy + 17);
    }

    ctx.restore();
  }

  function renderCinematicOverlay() {
    // 1. Short, non-blocking Level-Start Transition Ribbon (Foundry Storm Ignition & Crucible Finale)
    if (sim.state === STATES.PLAYING && sim.levelBannerTimer > 0) {
      const totalDur = (sim.level.foundryTheme || sim.level.crucibleTheme) ? 2.2 : 1.6;
      const fadeIn = Math.min(1, (totalDur - sim.levelBannerTimer) / 0.25);
      const fadeOut = Math.min(1, sim.levelBannerTimer / 0.4);
      const alpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));
      if (alpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = alpha;
        const isSpecial = Boolean(sim.level.foundryTheme || sim.level.crucibleTheme);
        const isCrucible = Boolean(sim.level.crucibleTheme);
        const bw = isSpecial ? 616 : 540;
        const bh = isSpecial ? 52 : 38;
        const bx = (WORLD_W - bw) * 0.5;
        const by = isSpecial ? WORLD_H - 106 : WORLD_H - 94;
        ctx.fillStyle = isCrucible ? 'rgba(28, 10, 12, 0.95)' : (isSpecial ? 'rgba(26, 12, 10, 0.94)' : 'rgba(18, 12, 14, 0.9)');
        ctx.strokeStyle = isCrucible ? 'rgba(255, 224, 118, 0.92)' : (isSpecial ? 'rgba(255, 168, 72, 0.88)' : 'rgba(255, 209, 102, 0.72)');
        ctx.lineWidth = isSpecial ? 2 : 1.5;
        roundRect(ctx, bx, by, bw, bh, 10);
        ctx.fill();
        ctx.stroke();

        if (isSpecial) {
          const sweepProg = Math.min(1, (totalDur - sim.levelBannerTimer) / totalDur);
          ctx.fillStyle = isCrucible ? 'rgba(255, 218, 96, 0.78)' : 'rgba(255, 152, 54, 0.65)';
          ctx.fillRect(bx + 12, by + bh - 5, (bw - 24) * sweepProg, 2.5);
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isSpecial ? '#ffe28c' : '#ffd166';
        ctx.font = '700 12px Consolas, monospace';
        ctx.fillText(
          `CHAMBER ${sim.level.code} · ${sim.level.name.toUpperCase()} — GOAL ${sim.level.energyTarget} TH`,
          WORLD_W * 0.5,
          isSpecial ? by + 18 : by + bh * 0.5
        );
        if (isCrucible) {
          ctx.fillStyle = '#ffe8a4';
          ctx.font = '700 10px Consolas, monospace';
          ctx.fillText('FINAL CRUCIBLE · 100 BPM OVERLAPPING WAVES · THERMAL SURGES', WORLD_W * 0.5, by + 35);
        } else if (sim.level.foundryTheme) {
          ctx.fillStyle = '#ffb470';
          ctx.font = '700 10px Consolas, monospace';
          ctx.fillText('STORM IGNITION · 92 BPM ALTERNATING LANES · THERMAL VENTS ACTIVE', WORLD_W * 0.5, by + 35);
        }
        ctx.restore();
      }
    }

    // 2. Defeat Atmospheric Dusk Vignette (never obscures stage completely)
    if (sim.state === STATES.LOSE && sim.defeatAnimTimer > 0.01) {
      const alpha = Math.min(0.32, sim.defeatAnimTimer * 0.32);
      ctx.save();
      ctx.fillStyle = `rgba(38, 8, 10, ${alpha})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.restore();
    }
  }

  function roundRect(context, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    context.beginPath();
    context.moveTo(x + rad, y);
    context.lineTo(x + w - rad, y);
    context.quadraticCurveTo(x + w, y, x + w, y + rad);
    context.lineTo(x + w, y + h - rad);
    context.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    context.lineTo(x + rad, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - rad);
    context.lineTo(x, y + rad);
    context.quadraticCurveTo(x, y, x + rad, y);
    context.closePath();
  }

  // --------------------------------------------------------------------------
  // Input Handling (Mouse Drag/Click + Full Keyboard Control)
  // --------------------------------------------------------------------------
  function findNodeAt(wx, wy, isTouch = false) {
    const scale = sim.view.scale > 0 ? sim.view.scale : 1;
    const assist = Boolean(settingsStore.touchAssist);
    const minTouchWorldR = isTouch ? Math.min(assist ? 68 : 52, (assist ? 34 : 22) / scale) : 0;
    const basePad = assist ? 18 : 10;
    let bestNode = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < sim.nodes.length; i++) {
      const n = sim.nodes[i];
      const hitR = Math.max(n.radius + basePad, minTouchWorldR);
      const dx = wx - n.x;
      const dy = wy - n.y;
      const dSq = dx * dx + dy * dy;
      if (dSq <= hitR * hitR) {
        if (dSq < bestDistSq || (Math.abs(dSq - bestDistSq) < 1 && n.id === sim.selectedNodeId)) {
          bestDistSq = dSq;
          bestNode = n;
        }
      }
    }
    return bestNode;
  }

  function clampDragPosition(node, rawX, rawY) {
    const minX = getColX(0, sim.level.colCount) - 18;
    const maxX = getColX(sim.level.colCount - 1, sim.level.colCount) + 18;
    node.x = Math.max(minX, Math.min(maxX, rawX));
    if (sim.level.railCount === 1) {
      node.y = getRailY(0, 1);
    } else {
      node.y = Math.max(STAGE.top - 12, Math.min(STAGE.bottom + 12, rawY));
    }
  }

  function isEditableTarget(el) {
    if (!el || typeof el !== 'object') return false;
    const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') {
      return true;
    }
    if (el.isContentEditable === true) return true;
    if (typeof el.closest === 'function' && el.closest('[contenteditable="true"], [contenteditable=""]')) {
      return true;
    }
    return false;
  }

  function isInteractiveUiControl(el) {
    if (!el || typeof el !== 'object') return false;
    if (el === dom.canvas || el === dom.container) return false;
    if (el.classList && typeof el.classList.contains === 'function' && el.classList.contains('node-chip')) {
      return false;
    }
    const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
    if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return true;
    if (typeof el.getAttribute === 'function') {
      const role = el.getAttribute('role');
      if (role === 'button' || role === 'link' || role === 'menuitem') return true;
    }
    return false;
  }

  const heldKeys = new Set();

  function clearInputState() {
    heldKeys.clear();
    sim.hoveredNodeId = null;
    if (dom.canvas && dom.canvas.style) {
      dom.canvas.style.cursor = 'default';
    }
    releaseDraggedNode();
  }

  function onPointerDown(e) {
    audio.unlock();
    if (sim.state !== STATES.PLAYING) return;
    if (e.isPrimary === false) return;
    if (e.pointerType === 'mouse' && e.button !== undefined && e.button !== 0) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    if (sim.draggingNodeId !== null) return;

    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    const pt = screenToWorld(e.clientX, e.clientY, true);
    sim.pointerWorld = pt;

    const hit = findNodeAt(pt.x, pt.y, isTouch);
    if (hit) {
      selectNodeById(hit.id);
      sim.draggingNodeId = hit.id;
      sim.activePointerId = e.pointerId !== undefined ? e.pointerId : null;
      sim.hoveredNodeId = null;
      sim.dragOffset.x = hit.x - pt.x;
      sim.dragOffset.y = hit.y - pt.y;
      if (dom.canvas) {
        dom.canvas.style.cursor = isTouch ? 'default' : 'grabbing';
        if (sim.activePointerId !== null && typeof dom.canvas.setPointerCapture === 'function') {
          try { dom.canvas.setPointerCapture(sim.activePointerId); } catch (_) { }
        }
      }
      return;
    }

    const railY0 = getRailY(0, sim.level.railCount);
    const assist = Boolean(settingsStore.touchAssist);
    const bandPadSingle = isTouch ? (assist ? 92 : 64) : (assist ? 74 : 56);
    const bandPadMulti = isTouch ? (assist ? 72 : 52) : (assist ? 48 : 36);
    const inRailYBand = sim.level.railCount === 1
      ? Math.abs(pt.y - railY0) <= bandPadSingle
      : pt.y >= STAGE.top - bandPadMulti && pt.y <= STAGE.bottom + bandPadMulti;

    if (pt.x >= STAGE.left - 14 && pt.x <= STAGE.right + 14 && inRailYBand) {
      const selected = getNodeById(sim.selectedNodeId);
      if (selected) {
        const slot = snapToGrid(pt.x, pt.y, sim.level.railCount, sim.level.colCount);
        moveNodeTo(selected, slot.rail, slot.col, true);
      }
    }
  }

  function onPointerMove(e) {
    if (sim.state !== STATES.PLAYING) {
      if (dom.canvas) dom.canvas.style.cursor = 'default';
      return;
    }

    if (sim.draggingNodeId !== null) {
      if (sim.activePointerId !== null && e.pointerId !== undefined && e.pointerId !== sim.activePointerId) {
        return;
      }
      if (e.pointerType === 'touch' && typeof e.preventDefault === 'function') {
        e.preventDefault();
      }
      const pt = screenToWorld(e.clientX, e.clientY);
      sim.pointerWorld = pt;
      const node = getNodeById(sim.draggingNodeId);
      if (node) {
        clampDragPosition(node, pt.x + sim.dragOffset.x, pt.y + sim.dragOffset.y);
      }
      if (dom.canvas) dom.canvas.style.cursor = e.pointerType === 'touch' ? 'default' : 'grabbing';
      return;
    }

    if (e.pointerType === 'touch') {
      sim.hoveredNodeId = null;
      return;
    }

    const pt = screenToWorld(e.clientX, e.clientY);
    sim.pointerWorld = pt;
    const hit = findNodeAt(pt.x, pt.y, false);
    sim.hoveredNodeId = hit ? hit.id : null;
    if (dom.canvas) dom.canvas.style.cursor = hit ? 'grab' : 'default';
  }

  function onPointerUp(e) {
    if (sim.draggingNodeId === null) return;
    if (e && sim.activePointerId !== null && e.pointerId !== undefined && e.pointerId !== sim.activePointerId) {
      return;
    }
    releaseDraggedNode();
  }

  function onKeyUp(e) {
    const keyId = e && (e.code || e.key);
    if (keyId) heldKeys.delete(keyId);
  }

  function onKeyDown(e) {
    if (!e) return;

    // Never hijack browser/OS shortcuts (Ctrl+R, Ctrl+H, Ctrl+W, Alt+Arrow, Cmd+...)
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    // Never trigger game controls while user is typing in any input/editable field
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (isEditableTarget(e.target) || isEditableTarget(activeEl)) return;

    audio.unlock();

    const keyId = e.code || e.key;
    if (keyId) heldKeys.add(keyId);

    const achievementsOpen = dom.achievementsPanel && !dom.achievementsPanel.classList.contains('hidden');
    if (achievementsOpen) {
      if (!e.repeat && e.key === 'Escape') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        closeAchievementsModal();
      }
      return;
    }

    const analyticsOpen = dom.analyticsPanel && !dom.analyticsPanel.classList.contains('hidden');
    if (analyticsOpen) {
      if (!e.repeat && e.key === 'Escape') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        closeAnalyticsModal();
      }
      return;
    }

    const instructionsOpen = dom.instructionsPanel && !dom.instructionsPanel.classList.contains('hidden');
    if (instructionsOpen) {
      if (!e.repeat && (e.key === 'Escape' || e.key === 'h' || e.key === 'H')) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        closeInstructions();
      }
      return;
    }

    const settingsOpen = dom.settingsPanel && !dom.settingsPanel.classList.contains('hidden');
    if (settingsOpen) {
      if (!e.repeat && (e.key === 'Escape' || e.key === 'o' || e.key === 'O')) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        closeSettingsModal();
      }
      return;
    }

    const introOpen = dom.introSequence && !dom.introSequence.classList.contains('hidden');
    if (introOpen && !e.repeat && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      skipIntroSequence();
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      if (!e.repeat) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        audio.toggle();
      }
      return;
    }

    if (e.key === 'h' || e.key === 'H') {
      if (!e.repeat && (sim.state === STATES.PLAYING || sim.state === STATES.MENU)) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        openInstructions(sim.state === STATES.PLAYING);
      }
      return;
    }

    if (e.key === 'o' || e.key === 'O') {
      if (!e.repeat) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        openSettingsModal(sim.state === STATES.PLAYING);
      }
      return;
    }

    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      if (!e.repeat) {
        if (sim.state === STATES.PLAYING) {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          setGameState(STATES.PAUSED);
        } else if (sim.state === STATES.PAUSED) {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          setGameState(STATES.PLAYING);
        }
      }
      return;
    }

    if (e.key === 'r' || e.key === 'R') {
      if (!e.repeat && (sim.state === STATES.PLAYING || sim.state === STATES.PAUSED ||
        sim.state === STATES.WIN || sim.state === STATES.LOSE)) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        startSelectedLevel(sim.selectedLevelIndex);
      }
      return;
    }

    if (sim.state !== STATES.PLAYING) return;

    // Prevent page scrolling keys during active canvas gameplay
    if (e.key === 'PageUp' || e.key === 'PageDown' || e.key === 'Home' || e.key === 'End') {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      return;
    }

    // Do not steal Space from focused HUD buttons (e.g. Pause/Mute/Restart keyboard activation)
    if (e.key === ' ') {
      if (isInteractiveUiControl(e.target) || isInteractiveUiControl(activeEl)) {
        return;
      }
      if (typeof e.preventDefault === 'function') e.preventDefault();
      if (!e.repeat) {
        flipSelectedNodePolarity();
      }
      return;
    }

    if (e.key === 'Tab') {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      if (sim.nodes.length > 0 && sim.draggingNodeId === null) {
        const curIdx = Math.max(0, sim.nodes.findIndex((n) => n.id === sim.selectedNodeId));
        const step = e.shiftKey ? -1 : 1;
        const nextIdx = (curIdx + step + sim.nodes.length) % sim.nodes.length;
        selectNodeById(sim.nodes[nextIdx].id);
      }
      return;
    }

    if (typeof e.key === 'string' && /^[1-9]$/.test(e.key)) {
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= sim.nodes.length && sim.draggingNodeId === null) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (!e.repeat) {
          selectNodeById(sim.nodes[num - 1].id);
        }
      }
      return;
    }

    if (sim.draggingNodeId !== null) return;
    const node = getNodeById(sim.selectedNodeId);
    if (!node) return;

    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (sim.level.railCount > 1) {
          moveNodeTo(node, node.rail - 1, node.col, true);
        }
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (sim.level.railCount > 1) {
          moveNodeTo(node, node.rail + 1, node.col, true);
        }
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        if (typeof e.preventDefault === 'function') e.preventDefault();
        moveNodeTo(node, node.rail, node.col - 1, true);
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        if (typeof e.preventDefault === 'function') e.preventDefault();
        moveNodeTo(node, node.rail, node.col + 1, true);
        break;
    }
  }

  // --------------------------------------------------------------------------
  // UI Event Bindings & Lifecycle Cleanup
  // --------------------------------------------------------------------------
  let eventsBound = false;
  let resizeObserver = null;
  let resizeRafId = null;
  const boundListeners = [];

  function addTrackedListener(target, eventName, handler, options) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(eventName, handler, options);
    boundListeners.push({ target, eventName, handler, options });
  }

  function scheduleResize() {
    invalidateCanvasRect();
    if (typeof requestAnimationFrame !== 'function') {
      resizeCanvas();
      return;
    }
    if (resizeRafId !== null) return;
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = null;
      resizeCanvas();
    });
  }

  function flushDirtyStores() {
    if (achDirty) saveAchievementStore();
    if (statsDirty) saveStatsStore();
  }

  function handleBackgroundSuspend() {
    clearInputState();
    lastFrameTime = 0;
    audio.suspend();
    flushDirtyStores();
    if (sim.state === STATES.PLAYING) {
      setGameState(STATES.PAUSED);
      announce('Simulation paused while page was hidden');
    }
  }

  function handleVisibilityChange() {
    if (typeof document !== 'undefined' && document.hidden) {
      handleBackgroundSuspend();
    } else {
      lastFrameTime = 0;
      scheduleMainLoop();
    }
  }

  function handlePageShow() {
    lastFrameTime = 0;
    scheduleResize();
    if (typeof document === 'undefined' || !document.hidden) {
      scheduleMainLoop();
    }
  }

  function cleanupRuntime() {
    clearInputState();
    flushDirtyStores();
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
    if (resizeRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(resizeRafId);
    }
    resizeRafId = null;
    if (resizeObserver && typeof resizeObserver.disconnect === 'function') {
      try { resizeObserver.disconnect(); } catch (_) { }
    }
    resizeObserver = null;
    while (boundListeners.length > 0) {
      const entry = boundListeners.pop();
      if (entry.target && typeof entry.target.removeEventListener === 'function') {
        try {
          entry.target.removeEventListener(entry.eventName, entry.handler, entry.options);
        } catch (_) { }
      }
    }
    if (motionMediaQuery && onMotionChangeHandler) {
      try {
        if (typeof motionMediaQuery.removeEventListener === 'function') {
          motionMediaQuery.removeEventListener('change', onMotionChangeHandler);
        } else if (typeof motionMediaQuery.removeListener === 'function') {
          motionMediaQuery.removeListener(onMotionChangeHandler);
        }
      } catch (_) { }
    }
    audio.suspend();
    eventsBound = false;
  }

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;
    addTrackedListener(window, 'resize', resizeCanvas);
    addTrackedListener(window, 'orientationchange', scheduleResize);
    addTrackedListener(window, 'scroll', invalidateCanvasRect, { passive: true });
    if (window.screen && window.screen.orientation && typeof window.screen.orientation.addEventListener === 'function') {
      addTrackedListener(window.screen.orientation, 'change', scheduleResize);
    }
    if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
      addTrackedListener(window.visualViewport, 'resize', scheduleResize);
    }
    if (typeof ResizeObserver === 'function' && dom.container && !resizeObserver) {
      resizeObserver = new ResizeObserver(() => scheduleResize());
      resizeObserver.observe(dom.container);
    }
    addTrackedListener(window, 'keydown', onKeyDown);
    addTrackedListener(window, 'keyup', onKeyUp);

    if (dom.canvas) {
      addTrackedListener(dom.canvas, 'pointerdown', onPointerDown);
      addTrackedListener(dom.canvas, 'lostpointercapture', onPointerUp);
      addTrackedListener(dom.canvas, 'contextmenu', (e) => {
        if (sim.state === STATES.PLAYING && typeof e.preventDefault === 'function') {
          e.preventDefault();
        }
      });
    }
    addTrackedListener(window, 'pointermove', onPointerMove);
    addTrackedListener(window, 'pointerup', onPointerUp);
    addTrackedListener(window, 'pointercancel', onPointerUp);
    addTrackedListener(window, 'blur', clearInputState);
    addTrackedListener(window, 'pagehide', handleBackgroundSuspend);
    addTrackedListener(window, 'pageshow', handlePageShow);
    addTrackedListener(window, 'unload', cleanupRuntime);
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      addTrackedListener(document, 'visibilitychange', handleVisibilityChange);
    }

    onClick(dom.levelCardsContainer, (ev) => {
      if (sim.state !== STATES.MENU) return;
      let node = ev && ev.target ? ev.target : null;
      let card = node && typeof node.closest === 'function' ? node.closest('.level-card') : null;
      while (!card && node) {
        if (node.classList && node.classList.contains('level-card')) card = node;
        node = node.parentNode || null;
      }
      if (!card || !card.dataset) return;
      const idx = Number(card.dataset.level);
      if (!Number.isInteger(idx) || idx < 0 || idx >= LEVELS.length) return;
      audio.unlock();
      audio.playUiClick();
      selectMenuLevel(idx, true);
    });

    // Compatibility fallback for non-bubbling external level-card mocks outside container
    getLevelCardElements().forEach((card) => {
      if (card && card.parentNode !== dom.levelCardsContainer) {
        onClick(card, () => {
          if (sim.state !== STATES.MENU) return;
          const idx = Number(card.dataset ? card.dataset.level : -1);
          if (!Number.isInteger(idx) || idx < 0 || idx >= LEVELS.length) return;
          audio.unlock();
          audio.playUiClick();
          selectMenuLevel(idx, true);
        });
      }
    });

    onClick(dom.btnHomePlay, () => {
      if (sim.state !== STATES.MENU) return;
      audio.unlock();
      audio.playUiClick();
      setMenuScreen('select', true);
      safeFocus(dom.btnPlay);
      announce('Amphitheater chamber selection opened');
    });
    onClick(dom.btnBackHome, () => {
      if (sim.state !== STATES.MENU) return;
      audio.unlock();
      audio.playUiClick();
      setMenuScreen('home', true);
      safeFocus(dom.btnHomePlay);
      announce('Returned to gaming home page');
    });
    onClick(dom.btnEditPlayerName, () => {
      if (sim.state !== STATES.MENU || menuScreen !== 'home') return;
      audio.unlock();
      audio.playUiClick();
      setPlayerNameEditing(true, false);
    });
    onClick(dom.homePlayerName, () => {
      if (sim.state !== STATES.MENU || menuScreen !== 'home') return;
      audio.unlock();
      audio.playUiClick();
      setPlayerNameEditing(true, false);
    });
    if (dom.homePlayerNameInput) {
      addTrackedListener(dom.homePlayerNameInput, 'keydown', (e) => {
        if (e.key === 'Enter') {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          audio.playUiClick();
          setPlayerNameEditing(false, true);
          safeFocus(dom.btnEditPlayerName);
        } else if (e.key === 'Escape') {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          setPlayerNameEditing(false, false);
          safeFocus(dom.btnEditPlayerName);
        }
      });
      addTrackedListener(dom.homePlayerNameInput, 'blur', () => {
        if (dom.homePlayerNameInput && dom.homePlayerNameInput.classList &&
            !dom.homePlayerNameInput.classList.contains('hidden')) {
          setPlayerNameEditing(false, true);
        }
      });
    }

    onClick(dom.btnPlay, () => {
      if (sim.state !== STATES.MENU) return;
      audio.unlock();
      audio.playUiClick();
      startSelectedLevel(sim.selectedLevelIndex);
    });
    onClick(dom.btnHowToPlay, () => {
      if (sim.state !== STATES.MENU) return;
      audio.unlock();
      audio.playUiClick();
      openInstructions(false);
    });
    onClick(dom.btnAchievements, () => {
      if (sim.state !== STATES.MENU) return;
      audio.unlock();
      audio.playUiClick();
      openAchievementsModal();
    });
    onClick(dom.btnCloseAchievements, () => {
      audio.playUiClick();
      closeAchievementsModal();
    });
    onClick(dom.btnAchievementsDone, () => {
      audio.playUiClick();
      closeAchievementsModal();
    });
    for (const [filterKey, btnEl] of [
      ['all', dom.achFilterAll],
      ['unlocked', dom.achFilterUnlocked],
      ['locked', dom.achFilterLocked]
    ]) {
      onClick(btnEl, () => {
        audio.playUiClick();
        achFilter = filterKey;
        updateAchievementUI();
      });
    }
    onClick(dom.btnCompletionAwards, () => {
      if (sim.state !== STATES.WIN && sim.state !== STATES.LOSE) return;
      audio.playUiClick();
      openAchievementsModal();
    });
    onClick(dom.btnAnalytics, () => {
      if (sim.state !== STATES.MENU) return;
      audio.unlock();
      audio.playUiClick();
      openAnalyticsModal();
    });
    onClick(dom.btnCloseAnalytics, () => {
      audio.playUiClick();
      closeAnalyticsModal();
    });
    onClick(dom.btnAnalyticsDone, () => {
      audio.playUiClick();
      closeAnalyticsModal();
    });
    onClick(dom.btnCompletionAnalytics, () => {
      if (sim.state !== STATES.WIN && sim.state !== STATES.LOSE) return;
      audio.playUiClick();
      openAnalyticsModal();
    });
    onClick(dom.btnResetStats, () => {
      audio.playUiClick();
      if (dom.statsResetConfirm) {
        dom.statsResetConfirm.classList.remove('hidden');
        safeFocus(dom.btnCancelResetStats);
      }
    });
    onClick(dom.btnCancelResetStats, () => {
      audio.playUiClick();
      if (dom.statsResetConfirm) dom.statsResetConfirm.classList.add('hidden');
      safeFocus(dom.btnResetStats);
    });
    onClick(dom.btnConfirmResetStats, () => {
      audio.playUiClick();
      resetPlayerStats();
      safeFocus(dom.btnResetStats);
    });
    onClick(dom.btnSkipIntro, () => {
      audio.unlock();
      audio.playUiClick();
      skipIntroSequence();
    });
    onClick(dom.btnReplayIntro, () => {
      if (sim.state !== STATES.MENU) return;
      audio.unlock();
      audio.playUiClick();
      startIntroSequence();
    });

    onClick(dom.btnCloseInstructions, () => {
      audio.playUiClick();
      closeInstructions();
    });
    onClick(dom.btnInstructionsStart, () => {
      audio.playUiClick();
      closeInstructions();
    });
    onClick(dom.btnHudHelp, (e) => {
      if (sim.state !== STATES.PLAYING) return;
      audio.playUiClick();
      blurIfPointerActivated(e, dom.btnHudHelp);
      openInstructions(true);
    });

    onClick(dom.btnFlipPolarity, (e) => {
      if (sim.state !== STATES.PLAYING) return;
      audio.unlock();
      blurIfPointerActivated(e, dom.btnFlipPolarity);
      flipSelectedNodePolarity();
    });
    onClick(dom.btnMute, (e) => {
      blurIfPointerActivated(e, dom.btnMute);
      audio.toggle();
    });
    onClick(dom.btnMenuMute, () => audio.toggle());
    onClick(dom.btnSettings, () => {
      if (sim.state !== STATES.MENU) return;
      audio.unlock();
      audio.playUiClick();
      openSettingsModal(false);
    });
    onClick(dom.btnPauseSettings, () => {
      if (sim.state !== STATES.PAUSED) return;
      audio.unlock();
      audio.playUiClick();
      openSettingsModal(false);
    });
    onClick(dom.btnCompletionSettings, () => {
      if (sim.state !== STATES.WIN && sim.state !== STATES.LOSE) return;
      audio.unlock();
      audio.playUiClick();
      openSettingsModal(false);
    });
    onClick(dom.btnCloseSettings, () => {
      audio.playUiClick();
      closeSettingsModal();
    });
    onClick(dom.btnSettingsDone, () => {
      audio.playUiClick();
      closeSettingsModal();
    });
    onClick(dom.btnResetSettings, () => {
      audio.playUiClick();
      resetSettingsToDefault();
    });

    const onSettingChange = (el, eventName, handler) => {
      if (el) {
        el.addEventListener(eventName, (ev) => {
          audio.unlock();
          handler(ev);
          applySettings(true);
        });
      }
    };
    onSettingChange(dom.settingSoundEnabled, 'change', (ev) => {
      settingsStore.soundEnabled = Boolean(ev && ev.target ? ev.target.checked : dom.settingSoundEnabled.checked);
    });
    onSettingChange(dom.settingMusicEnabled, 'change', (ev) => {
      settingsStore.musicEnabled = Boolean(ev && ev.target ? ev.target.checked : dom.settingMusicEnabled.checked);
      if (settingsStore.musicEnabled) {
        audio.setMusicEnabled(true);
        audio.playAmbientPadNote(sim.musicStep);
      }
    });
    onSettingChange(dom.settingMasterVolume, 'input', (ev) => {
      const val = ev && ev.target ? ev.target.value : dom.settingMasterVolume.value;
      settingsStore.masterVolume = normalizeVolumePct(val, 100);
    });
    onSettingChange(dom.settingSfxVolume, 'input', (ev) => {
      const val = ev && ev.target ? ev.target.value : dom.settingSfxVolume.value;
      settingsStore.sfxVolume = normalizeVolumePct(val, 100);
    });
    onSettingChange(dom.settingVfxQuality, 'change', (ev) => {
      const val = ev && ev.target ? ev.target.value : dom.settingVfxQuality.value;
      if (val === 'high' || val === 'balanced' || val === 'low') settingsStore.vfxQuality = val;
    });
    onSettingChange(dom.settingScreenShake, 'change', (ev) => {
      settingsStore.screenShake = Boolean(ev && ev.target ? ev.target.checked : dom.settingScreenShake.checked);
    });
    onSettingChange(dom.settingAnimIntensity, 'change', (ev) => {
      const val = ev && ev.target ? ev.target.value : dom.settingAnimIntensity.value;
      if (val === 'full' || val === 'subtle' || val === 'minimal') settingsStore.animIntensity = val;
    });
    onSettingChange(dom.settingHighContrast, 'change', (ev) => {
      settingsStore.highContrast = Boolean(ev && ev.target ? ev.target.checked : dom.settingHighContrast.checked);
    });
    onSettingChange(dom.settingLargeText, 'change', (ev) => {
      settingsStore.largeText = Boolean(ev && ev.target ? ev.target.checked : dom.settingLargeText.checked);
    });
    onSettingChange(dom.settingTouchAssist, 'change', (ev) => {
      settingsStore.touchAssist = Boolean(ev && ev.target ? ev.target.checked : dom.settingTouchAssist.checked);
    });
    onSettingChange(dom.settingKeyHints, 'change', (ev) => {
      settingsStore.showKeyHints = Boolean(ev && ev.target ? ev.target.checked : dom.settingKeyHints.checked);
    });
    onClick(dom.btnPause, (e) => {
      if (sim.state !== STATES.PLAYING && sim.state !== STATES.PAUSED) return;
      audio.playUiClick();
      blurIfPointerActivated(e, dom.btnPause);
      if (sim.state === STATES.PLAYING) setGameState(STATES.PAUSED);
      else if (sim.state === STATES.PAUSED) setGameState(STATES.PLAYING);
    });
    onClick(dom.btnRestart, (e) => {
      if (sim.state === STATES.MENU) return;
      audio.playUiClick();
      blurIfPointerActivated(e, dom.btnRestart);
      startSelectedLevel(sim.selectedLevelIndex);
    });

    onClick(dom.btnResume, () => {
      if (sim.state !== STATES.PAUSED) return;
      audio.playUiClick();
      setGameState(STATES.PLAYING);
    });
    onClick(dom.btnPauseRestart, () => {
      if (sim.state !== STATES.PAUSED) return;
      audio.playUiClick();
      startSelectedLevel(sim.selectedLevelIndex);
    });
    onClick(dom.btnPauseMenu, () => {
      if (sim.state !== STATES.PAUSED) return;
      audio.playUiClick();
      loadLevel(sim.selectedLevelIndex);
      setGameState(STATES.MENU);
    });

    onClick(dom.btnNextLevel, () => {
      if (sim.state !== STATES.WIN) return;
      const nextIdx = sim.selectedLevelIndex + 1;
      if (nextIdx >= LEVELS.length) return;
      audio.playUiClick();
      selectMenuLevel(nextIdx, false);
      startSelectedLevel(nextIdx);
    });
    onClick(dom.btnCompletionRestart, () => {
      if (sim.state !== STATES.WIN && sim.state !== STATES.LOSE) return;
      audio.playUiClick();
      startSelectedLevel(sim.selectedLevelIndex);
    });
    onClick(dom.btnCompletionMenu, () => {
      if (sim.state !== STATES.WIN && sim.state !== STATES.LOSE) return;
      audio.playUiClick();
      loadLevel(sim.selectedLevelIndex);
      setGameState(STATES.MENU);
    });
  }

  // --------------------------------------------------------------------------
  // Main requestAnimationFrame Loop
  // --------------------------------------------------------------------------
  let lastFrameTime = 0;
  let rafId = null;
  let booted = false;

  function scheduleMainLoop() {
    if (rafId !== null || typeof requestAnimationFrame !== 'function') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    rafId = requestAnimationFrame(mainLoop);
  }

  function mainLoop(timestamp) {
    rafId = null;
    if (typeof document !== 'undefined' && document.hidden) {
      lastFrameTime = 0;
      return;
    }
    const safeTs = Number.isFinite(timestamp) ? timestamp : 0;
    if (!lastFrameTime) lastFrameTime = safeTs;
    const rawDt = (safeTs - lastFrameTime) / 1000;
    lastFrameTime = safeTs;
    // Clamp unusually large frames (e.g. background-tab throttling/sleep) so simulation cannot skip or lose
    const dt = Number.isFinite(rawDt) && rawDt <= 0.25 ? Math.min(0.05, Math.max(0, rawDt)) : 0;

    const toastDt = Number.isFinite(rawDt) && rawDt > 0 ? Math.min(0.05, rawDt) : 0.016;
    updateAchievementToasts(toastDt);

    if (sim.curtainTimer > 0) {
      sim.curtainTimer = Math.max(0, sim.curtainTimer - toastDt);
      if (sim.curtainTimer <= 0 && dom.stateCurtain) {
        dom.stateCurtain.classList.remove('active');
      }
    }

    update(dt);
    render();

    scheduleMainLoop();
  }

  // --------------------------------------------------------------------------
  // Bootstrap
  // --------------------------------------------------------------------------
  function boot() {
    if (booted || !dom.canvas || !ctx) return;
    booted = true;
    if (dom.achievementsPanel) {
      dom.achievementsPanel.classList.add('hidden');
      setAriaAttr(dom.achievementsPanel, 'aria-hidden', true);
    }
    if (dom.analyticsPanel) {
      dom.analyticsPanel.classList.add('hidden');
      setAriaAttr(dom.analyticsPanel, 'aria-hidden', true);
    }
    if (dom.settingsPanel) {
      dom.settingsPanel.classList.add('hidden');
      setAriaAttr(dom.settingsPanel, 'aria-hidden', true);
    }
    buildLevelSelectionCards();
    buildAnalyticsLevelRows();
    loadSettingsStore();
    applySettings(false);
    loadProfileStore();
    loadAchievementStore();
    loadStatsStore();
    updateAchievementUI();
    updateAnalyticsUI();
    updateHomeProfileUI();
    resizeCanvas();
    initAmbientBackdrop();
    selectMenuLevel(0, true);
    menuScreen = 'home';
    setGameState(STATES.MENU);
    bindEvents();
    startIntroSequence();
    scheduleMainLoop();
  }

  boot();
})();
