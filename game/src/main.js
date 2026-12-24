// Saffron Vale — Lantern Courier: game state, input, quests, vehicles, weather,
// day cycle, saving and the render loop. Open world, on foot + scooter + boat.
'use strict';
const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const SAVE_KEY = 'saffron-vale-save-v1';
const shotMode = new URLSearchParams(location.search).get('shot');

const G = {
  view: { w: 1280, h: 720 },
  cam: { x: 0, y: 0, zoom: 1 },
  t: 0, hour: 10.2, weather: 'clear', weatherTimer: 70,
  player: { x: 700, y: 1440, vx: 0, vy: 0, hp: 100, stamina: 100,
    facing: 1, heading: -0.5, walkPhase: 0, moving: false, riding: null },
  vehicles: [
    { kind: 'scooter', x: 952, y: 1518, angle: -0.35, speed: 0, ridden: false },
    { kind: 'boat', x: riverX(1960) + 10, y: 1960, angle: -Math.PI / 2, speed: 0, ridden: false },
  ],
  npcs: NPC_DEFS.map((d, i) => {
    const home = landmarkById(d.home);
    return { ...d, x: home.x + Math.cos(i * 2.4) * 120, y: home.y + 90 + Math.sin(i * 2.4) * 50,
      tx: home.x, ty: home.y + 90, walkPhase: i, facing: 1, moving: false, wait: i * 1.3 };
  }),
  questIndex: 0, questPhase: 'pickup', carrying: null,
  coins: 25, xp: 0, level: 1, snacks: 2, shardsFound: 0,
  waypoint: null, particles: [],
  toast: '', toastUntil: 0, prompt: '', dialogue: null, dialogueUntil: 0,
  showMap: false, showLog: false, showHelp: false, paused: false,
  won: false, winDismissed: false, mapTransform: null, started: false,
};
const keys = new Set();
let mouse = { x: 0, y: 0 };

function toast(message, seconds = 3.4) {
  G.toast = message; G.toastUntil = G.t + seconds;
}
function say(name, line, seconds = 4.5) {
  G.dialogue = { name, line }; G.dialogueUntil = G.t + seconds;
}
function burst(x, y, color, count = 22, speed = 150) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU; const v = speed * (0.35 + Math.random() * 0.85);
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.9 + Math.random() * 0.7, age: 0, color, size: 3 + Math.random() * 5 });
  }
}

function currentTarget() {
  if (G.waypoint) return { x: G.waypoint.x, y: G.waypoint.y, label: 'Waypoint' };
  if (G.questIndex >= QUESTS.length) return null;
  const q = QUESTS[G.questIndex];
  const place = landmarkById(G.questPhase === 'pickup' ? q.from : q.to);
  return { x: place.x, y: place.y + 60, label: place.name };
}

function gainXp(amount) {
  G.xp += amount;
  const newLevel = 1 + Math.floor(G.xp / 100);
  if (newLevel > G.level) {
    G.level = newLevel;
    toast(`⭐ Level ${G.level}! The vale knows your name, courier.`, 4);
    burst(G.player.x, G.player.y - 60, '#ffd166', 36, 190);
  }
}

function advanceQuest() {
  const q = QUESTS[G.questIndex];
  if (G.questPhase === 'pickup') {
    G.questPhase = 'deliver';
    G.carrying = q.item;
    say(q.giver, q.text);
    toast(`📦 Picked up: ${q.item} → ${landmarkById(q.to).name}`);
    AudioBox.pickup();
  } else {
    G.coins += q.coins; G.snacks += 1; G.carrying = null;
    gainXp(q.xp);
    burst(G.player.x, G.player.y - 70, '#ffb340', 42, 220);
    burst(G.player.x, G.player.y - 70, '#ef476f', 26, 170);
    AudioBox.questDone();
    G.questIndex += 1; G.questPhase = 'pickup';
    if (G.questIndex >= QUESTS.length) {
      G.won = true;
      toast('🏮 The crystal lantern lights the whole vale!', 6);
      AudioBox.fanfare();
    } else {
      const next = QUESTS[G.questIndex];
      toast(`✔ Task complete! +🪙${q.coins} · Next: ${next.title} at ${landmarkById(next.from).name}`, 5);
    }
  }
  saveGame();
}

// What E would do right now — also drives the on-screen prompt.
function nearestAction() {
  const p = G.player;
  if (p.riding) return { kind: 'dismount', label: `E — hop off the ${p.riding.kind}` };
  if (G.questIndex < QUESTS.length) {
    const q = QUESTS[G.questIndex];
    const place = landmarkById(G.questPhase === 'pickup' ? q.from : q.to);
    if (dist(p.x, p.y, place.x, place.y + 60) < 150) {
      return G.questPhase === 'pickup'
        ? { kind: 'quest', label: `E — collect the ${q.item} from ${q.giver}` }
        : { kind: 'quest', label: `E — deliver the ${q.item} at ${place.name}` };
    }
  }
  for (const v of G.vehicles) {
    if (dist(p.x, p.y, v.x, v.y) < 105) {
      return { kind: 'mount', vehicle: v,
        label: v.kind === 'scooter' ? 'E — ride the scooter 🛵' : 'E — sail the reed boat ⛵' };
    }
  }
  const shrine = landmarkById('shrine');
  if (dist(p.x, p.y, shrine.x, shrine.y) < 130) {
    return { kind: 'rest', label: 'E — rest at the shrine (heal + save)' };
  }
  for (const npc of G.npcs) {
    if (dist(p.x, p.y, npc.x, npc.y) < 92) {
      return { kind: 'talk', npc, label: `E — talk to ${npc.name}` };
    }
  }
  return null;
}

function doAction(action) {
  if (!action) return;
  const p = G.player;
  AudioBox.ensure();
  if (action.kind === 'quest') advanceQuest();
  else if (action.kind === 'mount') {
    p.riding = action.vehicle; action.vehicle.ridden = true;
    p.x = action.vehicle.x; p.y = action.vehicle.y;
    toast(action.vehicle.kind === 'scooter'
      ? '🛵 Scooter! W A S D to drive, Shift to boost, E to hop off.'
      : '⛵ Reed boat! Sail the river and lake, E to step ashore.');
    AudioBox.talk();
  } else if (action.kind === 'dismount') {
    const v = p.riding;
    v.ridden = false; v.speed = 0; p.riding = null;
    p.x = v.x + Math.cos(v.angle + Math.PI / 2) * 56;
    p.y = v.y + Math.sin(v.angle + Math.PI / 2) * 56 + 18;
    if (inWater(p.x, p.y) && v.kind === 'boat') { p.x = v.x - 70; p.y = v.y; }
    AudioBox.setEngine(false);
    saveGame();
  } else if (action.kind === 'rest') {
    p.hp = 100; p.stamina = 100; G.hour = 7.2; G.weather = 'clear';
    toast('✦ Rested at the Wayfarer Shrine. HP restored, morning comes.');
    burst(p.x, p.y - 60, '#ffd166', 30, 160);
    AudioBox.questDone();
    saveGame();
  } else if (action.kind === 'talk') {
    say(action.npc.name, action.npc.line);
    AudioBox.talk();
  }
}

function blockedAt(x, y, mode) {
  if (x < 70 || x > SV.W - 70 || y < 90 || y > SV.H - 60) return true;
  const onBridge = Math.abs(y - 1240) < 52 && Math.abs(x - riverX(1240)) < 235;
  if (mode === 'boat') return !inWater(x, y);
  if (inWater(x, y) && !onBridge) return true;
  for (const h of HOUSES) {
    if (Math.abs(x - h.x) < h.w / 2 + 12 && y > h.y - h.h / 2 - 6 && y < h.y + h.h / 2 + 14) return true;
  }
  return false;
}

function updatePlayer(dt) {
  const p = G.player;
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  const up = keys.has('w') || keys.has('arrowup');
  const down = keys.has('s') || keys.has('arrowdown');
  const boost = keys.has('shift');
  if (p.riding) {
    const v = p.riding;
    const maxSpeed = v.kind === 'scooter' ? (boost ? 560 : 380) : 300;
    if (up) v.speed = Math.min(maxSpeed, v.speed + 420 * dt);
    else if (down) v.speed = Math.max(-140, v.speed - 460 * dt);
    else v.speed *= Math.pow(0.35, dt);
    const steer = (left ? -1 : 0) + (right ? 1 : 0);
    if (Math.abs(v.speed) > 12) v.angle += steer * 2.15 * dt * Math.sign(v.speed);
    const nx = v.x + Math.cos(v.angle) * v.speed * dt;
    const ny = v.y + Math.sin(v.angle) * v.speed * dt;
    if (!blockedAt(nx, ny, v.kind)) { v.x = nx; v.y = ny; }
    else if (Math.abs(v.speed) > 160) { AudioBox.bump(); burst(v.x, v.y - 20, '#cfc4ae', 10, 110); v.speed *= 0.25; }
    else v.speed = 0;
    p.x = v.x; p.y = v.y; p.heading = v.angle;
    p.facing = Math.cos(v.angle) >= 0 ? 1 : -1;
    p.moving = Math.abs(v.speed) > 20;
    AudioBox.setEngine(v.kind === 'scooter', Math.abs(v.speed) / 560);
    if (v.kind === 'scooter' && Math.abs(v.speed) > 90 && Math.random() < 0.5) {
      G.particles.push({ x: v.x - Math.cos(v.angle) * 52, y: v.y - Math.sin(v.angle) * 52 + 8,
        vx: -Math.cos(v.angle) * 40, vy: -24, life: 0.7, age: 0, color: 'rgba(230,225,240,0.8)', size: 6 });
    }
    if (v.kind === 'boat' && Math.abs(v.speed) > 60 && Math.random() < 0.7) {
      G.particles.push({ x: v.x - Math.cos(v.angle) * 56, y: v.y - Math.sin(v.angle) * 56 + 12,
        vx: (Math.random() - 0.5) * 50, vy: 20, life: 0.8, age: 0, color: 'rgba(255,255,255,0.9)', size: 5 });
    }
    return;
  }
  AudioBox.setEngine(false);
  let dx = (right ? 1 : 0) - (left ? 1 : 0);
  let dy = (down ? 1 : 0) - (up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (len > 0) {
    dx /= len; dy /= len;
    const sprinting = boost && p.stamina > 1;
    const speed = sprinting ? 335 : 218;
    p.stamina = clamp(p.stamina + (sprinting ? -26 : 15) * dt, 0, 100);
    const nx = p.x + dx * speed * dt;
    const ny = p.y + dy * speed * dt;
    if (!blockedAt(nx, p.y, 'foot')) p.x = nx;
    if (!blockedAt(p.x, ny, 'foot')) p.y = ny;
    p.facing = dx !== 0 ? Math.sign(dx) : p.facing;
    p.heading = Math.atan2(dy, dx);
    p.walkPhase += dt * (sprinting ? 13 : 10);
    if (Math.random() < 0.24) {
      G.particles.push({ x: p.x + (Math.random() - 0.5) * 22, y: p.y + 6,
        vx: -dx * 26, vy: -14, life: 0.55, age: 0, color: 'rgba(240,230,200,0.75)', size: 4.5 });
    }
  } else {
    p.stamina = clamp(p.stamina + 20 * dt, 0, 100);
  }
  // Gentle hazards: thorn scrub in the highlands nips the unwary.
  if (p.x > 2400 && p.y < 760 && Math.random() < dt * 0.25) {
    p.hp = clamp(p.hp - 2, 20, 100);
    toast('🌵 Thorn scrub! Watch your step in the Ember Highlands.', 2.2);
  }
}

function updateNpcs(dt) {
  for (const npc of G.npcs) {
    const home = landmarkById(npc.home);
    npc.wait -= dt;
    const d = dist(npc.x, npc.y, npc.tx, npc.ty);
    if (d < 14) {
      npc.moving = false;
      if (npc.wait <= 0) {
        npc.tx = home.x + (Math.random() - 0.5) * 330;
        npc.ty = home.y + 60 + (Math.random() - 0.5) * 190;
        if (inWater(npc.tx, npc.ty)) { npc.tx = home.x; npc.ty = home.y + 90; }
        npc.wait = 2 + Math.random() * 4;
      }
    } else {
      npc.moving = true;
      const a = Math.atan2(npc.ty - npc.y, npc.tx - npc.x);
      npc.x += Math.cos(a) * 62 * dt;
      npc.y += Math.sin(a) * 62 * dt;
      npc.facing = Math.cos(a) >= 0 ? 1 : -1;
      npc.walkPhase += dt * 8;
    }
  }
}

function updateWorld(dt) {
  G.t += dt;
  G.hour = (G.hour + dt * (24 / 420)) % 24; // a full day in seven minutes
  G.weatherTimer -= dt;
  if (G.weatherTimer <= 0) {
    G.weather = G.weather === 'rain' ? 'clear' : (Math.random() < 0.42 ? 'rain' : 'clear');
    G.weatherTimer = 55 + Math.random() * 70;
    if (G.weather === 'rain') toast('🌧 Rain rolls over Saffron Vale…', 3);
  }
  updatePlayer(dt);
  updateNpcs(dt);
  // Firefly shards.
  for (const s of SHARDS) {
    if (!s.taken && dist(G.player.x, G.player.y, s.x, s.y) < 58) {
      s.taken = true; G.shardsFound += 1; G.coins += 8;
      toast(`✦ Firefly shard ${G.shardsFound}/30 · +🪙8`);
      burst(s.x, s.y - 20, '#ffd166', 24, 150);
      AudioBox.pickup();
      if (G.shardsFound === 30) { gainXp(150); toast('✦✦ All 30 firefly shards found! +150 XP', 5); }
      saveGame();
    }
  }
  if (G.waypoint && dist(G.player.x, G.player.y, G.waypoint.x, G.waypoint.y) < 60) {
    G.waypoint = null;
    toast('📍 Waypoint reached.');
  }
  for (const part of G.particles) {
    part.age += dt;
    part.x += part.vx * dt; part.y += part.vy * dt;
    part.vy -= 40 * dt;
  }
  G.particles = G.particles.filter((part) => part.age < part.life);
  const action = nearestAction();
  G.prompt = action ? action.label : '';
  // Camera follows with a soft lead toward travel direction.
  const lead = G.player.riding ? 90 : 34;
  const tx = G.player.x + Math.cos(G.player.heading) * lead - G.view.w / G.cam.zoom / 2;
  const ty = G.player.y + Math.sin(G.player.heading) * lead - G.view.h / G.cam.zoom / 2;
  G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 4.2);
  G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 4.2);
  G.cam.x = clamp(G.cam.x, -60, SV.W - G.view.w / G.cam.zoom + 60);
  G.cam.y = clamp(G.cam.y, -60, SV.H - G.view.h / G.cam.zoom + 60);
}

function drawParticles(ctx2) {
  for (const part of G.particles) {
    const a = 1 - part.age / part.life;
    ctx2.globalAlpha = a;
    ctx2.fillStyle = part.color;
    ctx2.beginPath(); ctx2.arc(part.x, part.y, part.size * (0.5 + a * 0.5), 0, TAU); ctx2.fill();
  }
  ctx2.globalAlpha = 1;
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, G.view.w, G.view.h);
  ctx.save();
  ctx.scale(G.cam.zoom, G.cam.zoom);
  ctx.translate(-G.cam.x, -G.cam.y);
  drawGround(ctx);
  drawRiverAndLake(ctx);
  drawRoads(ctx);
  drawBridge(ctx);
  for (const lamp of LAMPS) if (onScreen(lamp.x, lamp.y, 120)) drawLampPost(ctx, lamp.x, lamp.y);
  for (const s of SHARDS) drawShard(ctx, s);
  // Depth-sorted entities so roofs, trees and people overlap believably.
  const entities = [];
  for (const h of HOUSES) entities.push({ y: h.y + h.h / 2, draw: () => drawHouse(ctx, h) });
  for (const t of TREES) entities.push({ y: t.y, draw: () => drawTree(ctx, t, false) });
  for (const t of PINES) entities.push({ y: t.y, draw: () => drawTree(ctx, t, true) });
  for (const r of ROCKS) entities.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const l of LANDMARKS) if (l.kind !== 'bridge') entities.push({ y: l.y + 40, draw: () => drawLandmark(ctx, l) });
  for (const npc of G.npcs) {
    entities.push({ y: npc.y, draw: () => drawPerson(ctx, npc.x, npc.y, npc.color, npc.name,
      npc.moving ? npc.walkPhase : 0, npc.facing, '#4a3566') });
  }
  for (const v of G.vehicles) {
    entities.push({ y: v.y + 6, draw: () => (v.kind === 'scooter' ? drawScooter(ctx, v) : drawBoat(ctx, v)) });
  }
  entities.push({ y: G.player.y + 8, draw: () => drawHero(ctx) });
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();
  drawRoute(ctx);
  drawParticles(ctx);
  drawBorderPeaks(ctx);
  drawAtmosphere(ctx);
  ctx.restore();
  // Screen-space HUD.
  drawTitleBadge(ctx);
  drawQuestTracker(ctx);
  drawVitals(ctx);
  drawMinimap(ctx);
  drawBottomHints(ctx);
  drawToastAndPrompt(ctx);
  if (G.showMap) drawFullMap(ctx);
  if (G.showLog) drawQuestLog(ctx);
  if (G.showHelp) drawHelp(ctx);
  drawPauseAndWin(ctx);
}

function saveGame() {
  if (shotMode) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      x: G.player.x, y: G.player.y, hp: G.player.hp,
      questIndex: G.questIndex, questPhase: G.questPhase, carrying: G.carrying,
      coins: G.coins, xp: G.xp, level: G.level, snacks: G.snacks,
      shards: SHARDS.filter((s) => s.taken).map((s) => s.id),
      shardsFound: G.shardsFound, hour: G.hour, won: G.won,
      scooter: { x: G.vehicles[0].x, y: G.vehicles[0].y, angle: G.vehicles[0].angle },
      boat: { x: G.vehicles[1].x, y: G.vehicles[1].y, angle: G.vehicles[1].angle },
    }));
  } catch (err) { /* private mode: play on without saving */ }
}
function loadGame() {
  if (shotMode) return false;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    G.player.x = s.x; G.player.y = s.y; G.player.hp = s.hp ?? 100;
    G.questIndex = s.questIndex; G.questPhase = s.questPhase; G.carrying = s.carrying;
    G.coins = s.coins; G.xp = s.xp; G.level = s.level; G.snacks = s.snacks;
    G.shardsFound = s.shardsFound; G.hour = s.hour ?? 10.2; G.won = !!s.won;
    G.winDismissed = G.won;
    for (const id of s.shards || []) if (SHARDS[id]) SHARDS[id].taken = true;
    Object.assign(G.vehicles[0], s.scooter || {});
    Object.assign(G.vehicles[1], s.boat || {});
    return true;
  } catch (err) { return false; }
}

// Staged real states for the dossier screenshots (?shot=cover|drive|map|dusk).
function applyShotMode() {
  const p = G.player;
  if (shotMode === 'cover') {
    G.hour = 17.6; G.weather = 'clear';
    p.x = 688; p.y = 1524; p.heading = -0.6; p.facing = 1;
    G.vehicles[0].x = 858; G.vehicles[0].y = 1552; G.vehicles[0].angle = -0.3;
    G.questIndex = 0; G.questPhase = 'deliver'; G.carrying = QUESTS[0].item;
    G.coins = 85; G.xp = 30; G.shardsFound = 4;
    toast('📦 Deliver the Saffron flour sack to the Old Windmill', 99);
  } else if (shotMode === 'drive') {
    G.hour = 16.4; G.weather = 'clear';
    const scooter = G.vehicles[0];
    scooter.x = riverX(1240) - 40; scooter.y = 1246; scooter.angle = 0.06; scooter.speed = 430;
    p.riding = scooter; scooter.ridden = true;
    p.x = scooter.x; p.y = scooter.y; p.heading = scooter.angle;
    G.questIndex = 2; G.questPhase = 'deliver'; G.carrying = QUESTS[2].item;
    G.coins = 210; G.xp = 130; G.level = 2; G.shardsFound = 11; G.snacks = 3;
    toast('🛵 Crossing Riverbend Bridge → Ember Observatory', 99);
  } else if (shotMode === 'map') {
    G.hour = 11.1;
    p.x = 1420; p.y = 560; p.heading = 0.8;
    G.questIndex = 2; G.questPhase = 'pickup';
    G.coins = 165; G.xp = 110; G.level = 2; G.shardsFound = 9;
    G.showMap = true;
  } else if (shotMode === 'dusk') {
    G.hour = 19.35; G.weather = 'clear';
    p.x = 2620; p.y = 1908; p.heading = 0.5; p.facing = 1;
    G.vehicles[0].x = 2506; G.vehicles[0].y = 1968; G.vehicles[0].angle = 0.5;
    G.questIndex = 4; G.questPhase = 'deliver'; G.carrying = QUESTS[4].item;
    G.coins = 340; G.xp = 265; G.level = 3; G.shardsFound = 19; G.snacks = 4;
    toast('✦ Crystal Falls at dusk — fill the crystal flask', 99);
    say('The Falls Keeper', 'The lake glitters tonight, courier. Nearly festival time!', 99);
  }
  G.cam.x = clamp(p.x - G.view.w / 2, -60, SV.W - G.view.w + 60);
  G.cam.y = clamp(p.y - G.view.h / 2, -60, SV.H - G.view.h + 60);
  G.t = 12.5;
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(key)) event.preventDefault();
  AudioBox.ensure();
  if (AudioBox.ctx && AudioBox.ctx.state === 'suspended') AudioBox.ctx.resume();
  if (key === 'enter' && G.won && !G.winDismissed) { G.winDismissed = true; return; }
  if (key === 'm') { G.showMap = !G.showMap; G.showLog = false; G.showHelp = false; return; }
  if (key === 'j' || key === 'tab') { G.showLog = !G.showLog; G.showMap = false; G.showHelp = false; return; }
  if (key === 'h') { G.showHelp = !G.showHelp; G.showMap = false; G.showLog = false; return; }
  if (key === 'p') { G.paused = !G.paused; return; }
  if (key === 'escape') {
    if (G.showMap || G.showLog || G.showHelp) { G.showMap = G.showLog = G.showHelp = false; }
    else G.paused = !G.paused;
    return;
  }
  if (key === 'n') { AudioBox.muted = !AudioBox.muted; toast(AudioBox.muted ? '🔇 Sound off' : '🔊 Sound on', 2); return; }
  if (key === 'r' && event.shiftKey) {
    try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* ignore */ }
    location.reload();
    return;
  }
  if (key === 'q') {
    if (G.snacks > 0 && G.player.hp < 100) {
      G.snacks -= 1; G.player.hp = clamp(G.player.hp + 35, 0, 100);
      toast('🧺 Snack eaten · +35 HP'); AudioBox.pickup();
    } else toast(G.snacks > 0 ? 'HP already full.' : 'No snacks left — finish a task!', 2.2);
    return;
  }
  if (key === 'e' && !keys.has('e')) doAction(nearestAction());
  keys.add(key === ' ' ? 'space' : key);
  if (event.shiftKey) keys.add('shift');
});
window.addEventListener('keyup', (event) => {
  keys.delete(event.key.toLowerCase());
  if (!event.shiftKey) keys.delete('shift');
});
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse = { x: (event.clientX - rect.left) / rect.width * G.view.w,
    y: (event.clientY - rect.top) / rect.height * G.view.h };
});
canvas.addEventListener('click', () => {
  AudioBox.ensure();
  if (G.showMap && G.mapTransform) {
    const { ox, oy, s } = G.mapTransform;
    const wx = (mouse.x - ox) / s; const wy = (mouse.y - oy) / s;
    let best = null; let bestD = 260;
    for (const l of LANDMARKS) {
      const d = dist(wx, wy, l.x, l.y);
      if (d < bestD) { bestD = d; best = l; }
    }
    if (best) {
      G.player.riding = null;
      for (const v of G.vehicles) v.ridden = false;
      G.player.x = best.x; G.player.y = best.y + 120;
      G.showMap = false;
      toast(`✦ Fast-travelled to ${best.name}`);
      burst(G.player.x, G.player.y - 50, '#2ec4b6', 30, 170);
      AudioBox.questDone();
      saveGame();
    }
    return;
  }
  if (G.showLog || G.showHelp || G.paused) return;
  const wx = G.cam.x + mouse.x / G.cam.zoom;
  const wy = G.cam.y + mouse.y / G.cam.zoom;
  if (!inWater(wx, wy)) {
    G.waypoint = { x: clamp(wx, 80, SV.W - 80), y: clamp(wy, 100, SV.H - 80) };
    toast('📍 Waypoint set — follow the golden route.', 2.4);
    AudioBox.talk();
  }
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  G.cam.zoom = clamp(G.cam.zoom * (event.deltaY < 0 ? 1.09 : 0.92), 0.72, 1.45);
}, { passive: false });

const hadSave = loadGame();
if (shotMode) applyShotMode();
else if (hadSave) toast('🏮 Welcome back to Saffron Vale, courier!', 4);
else toast('🏮 Saffron Vale: collect the flour at Lantern Market!', 5);
G.cam.x = clamp(G.player.x - G.view.w / G.cam.zoom / 2, -60, SV.W);
G.cam.y = clamp(G.player.y - G.view.h / G.cam.zoom / 2, -60, SV.H);
window.__saffronVale = G; // handy for automated play-tests

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const overlayOpen = G.showMap || G.showLog || G.showHelp || G.paused || (G.won && !G.winDismissed);
  if (!overlayOpen && !shotMode) updateWorld(dt);
  else if (shotMode) { G.t += dt; G.prompt = nearestAction()?.label || ''; }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setInterval(saveGame, 15000);
