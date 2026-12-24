// HUD for Saffron Vale: quest tracker, vitals, minimap, full map, quest log,
// help and pause panels — all ink-and-saffron panels per DESIGN.md.
'use strict';
function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(29,20,48,${alpha})`;
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,64,0.75)'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
}
function hudText(ctx, text, x, y, size, color = '#fff6e3', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(text, x, y);
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `${size}px "Trebuchet MS", sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = 'left';
  const words = text.split(' ');
  let line = ''; let ly = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, ly); ly += lineHeight; line = word;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, ly);
  return ly + lineHeight;
}

function questStageText() {
  if (G.questIndex >= QUESTS.length) return { title: 'Festival Complete!', body: 'Free-roam the vale, hunt firefly shards, ride anywhere.' };
  const q = QUESTS[G.questIndex];
  if (G.questPhase === 'pickup') {
    return { title: q.title, body: `Collect the ${q.item} from ${q.giver} at ${landmarkById(q.from).name}.` };
  }
  return { title: q.title, body: `Deliver the ${q.item} to ${landmarkById(q.to).name}.` };
}

function drawQuestTracker(ctx) {
  const stage = questStageText();
  panel(ctx, 18, 16, 372, 118);
  ctx.fillStyle = '#ffb340';
  ctx.save(); ctx.translate(46, 44); ctx.rotate(Math.PI / 4);
  rr(ctx, -11, -11, 22, 22, 5); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#1d1430'; hudText(ctx, '!', 46, 52, 17, '#1d1430', 'center');
  hudText(ctx, `TASK ${Math.min(G.questIndex + 1, QUESTS.length)}/${QUESTS.length}`, 72, 40, 13, '#ffb340');
  hudText(ctx, stage.title, 72, 64, 21);
  wrapText(ctx, stage.body, 34, 90, 340, 19, 15, '#e8ddc8');
  // Progress pips for the six festival tasks.
  for (let i = 0; i < QUESTS.length; i++) {
    ctx.fillStyle = i < G.questIndex ? '#57a773' : i === G.questIndex ? '#ffb340' : 'rgba(255,246,227,0.3)';
    ctx.beginPath(); ctx.arc(330 + i * 0, 0, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(292 + i * 15, 122, 5, 0, TAU); ctx.fill();
  }
}

function drawVitals(ctx) {
  const p = G.player;
  panel(ctx, 18, G.view.h - 142, 330, 126);
  // Portrait medallion.
  ctx.fillStyle = '#147d8a';
  ctx.beginPath(); ctx.arc(58, G.view.h - 72, 30, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#f4c99b';
  ctx.beginPath(); ctx.arc(58, G.view.h - 78, 16, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffb340';
  ctx.beginPath(); ctx.arc(58, G.view.h - 83, 16.5, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d1430';
  ctx.beginPath(); ctx.arc(52, G.view.h - 77, 2.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(64, G.view.h - 77, 2.2, 0, TAU); ctx.fill();
  hudText(ctx, `Courier · Lv ${G.level}`, 98, G.view.h - 104, 16);
  const bar = (y, ratio, color, label) => {
    ctx.fillStyle = 'rgba(255,246,227,0.18)'; rr(ctx, 98, y, 222, 15, 7); ctx.fill();
    ctx.fillStyle = color; rr(ctx, 98, y, Math.max(14, 222 * clamp(ratio, 0, 1)), 15, 7); ctx.fill();
    hudText(ctx, label, 104, y + 12, 11, '#1d1430');
  };
  bar(G.view.h - 96, p.hp / 100, '#ef476f', `HP ${Math.round(p.hp)}`);
  bar(G.view.h - 76, p.stamina / 100, '#2ec4b6', 'Stamina');
  bar(G.view.h - 56, (G.xp % 100) / 100, '#ffb340', `XP ${G.xp}`);
  hudText(ctx, `🪙 ${G.coins}   ✦ ${G.shardsFound}/30 shards   🧺 ${G.snacks} snacks (Q)`,
    34, G.view.h - 24, 14, '#ffd166');
}

function clockLabel() {
  const hh = Math.floor(G.hour); const mm = Math.floor((G.hour - hh) * 60);
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

function drawMinimap(ctx) {
  const cx = G.view.w - 118; const cy = 118; const r = 96;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  const scale = (r * 2) / 1500; // show ~1500 world units across
  const ox = cx - G.player.x * scale; const oy = cy - G.player.y * scale;
  ctx.fillStyle = '#6fae56'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = '#5d9c63'; ctx.fillRect(cx - r, oy, r * 2, 900 * scale);
  ctx.strokeStyle = '#45b8d4'; ctx.lineWidth = 190 * scale; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y <= SV.H; y += 80) {
    const x = ox + riverX(y) * scale; const yy = oy + y * scale;
    if (y === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  ctx.fillStyle = '#45b8d4';
  ctx.beginPath(); ctx.ellipse(ox + 2920 * scale, oy + 2050 * scale, 330 * scale, 215 * scale, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#dcbd82'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => (i ? ctx.lineTo(ox + x * scale, oy + y * scale)
      : ctx.moveTo(ox + x * scale, oy + y * scale)));
    ctx.stroke();
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = '#fff6e3';
    ctx.beginPath(); ctx.arc(ox + l.x * scale, oy + l.y * scale, 4.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  const target = currentTarget();
  if (target) {
    ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 3; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(ox + target.x * scale, oy + target.y * scale); ctx.stroke();
    ctx.setLineDash([]);
    ctx.save();
    ctx.translate(clamp(ox + target.x * scale, cx - r + 14, cx + r - 14),
      clamp(oy + target.y * scale, cy - r + 14, cy + r - 14));
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffb340'; rr(ctx, -8, -8, 16, 16, 4); ctx.fill();
    ctx.restore();
  }
  // Player arrow.
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(G.player.heading);
  ctx.fillStyle = '#ef476f';
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-8, -8); ctx.lineTo(-4, 0); ctx.lineTo(-8, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(29,20,48,0.8)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, TAU); ctx.stroke();
  hudText(ctx, 'N', cx, cy - r - 12, 16, '#ffb340', 'center');
  panel(ctx, G.view.w - 232, 228, 214, 44);
  const weatherIcon = G.weather === 'rain' ? '🌧 Rain' : isDark() ? '🌙 Night' : '☀ Day';
  hudText(ctx, `${clockLabel()} · ${weatherIcon}`, G.view.w - 125, 256, 17, '#fff6e3', 'center');
  hudText(ctx, nearestDistrict(), G.view.w - 125, 292, 15, '#ffd166', 'center');
}

function nearestDistrict() {
  let best = LANDMARKS[0]; let bestD = Infinity;
  for (const l of LANDMARKS) {
    const d = dist(G.player.x, G.player.y, l.x, l.y);
    if (d < bestD) { bestD = d; best = l; }
  }
  return bestD < 520 ? best.name : 'Saffron Vale Wilds';
}

function drawBottomHints(ctx) {
  const hints = G.player.riding
    ? 'W A S D drive · Shift boost · E hop off · M map · J tasks · P pause'
    : 'W A S D walk · Shift sprint · E interact / ride · Click set waypoint · M map · J tasks · H help';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(hints).width + 36;
  panel(ctx, (G.view.w - w) / 2, G.view.h - 46, w, 34, 0.72);
  hudText(ctx, hints, G.view.w / 2, G.view.h - 24, 14, '#e8ddc8', 'center');
}

function drawToastAndPrompt(ctx) {
  if (G.toast && G.t < G.toastUntil) {
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(G.toast).width + 48;
    panel(ctx, (G.view.w - w) / 2, 84, w, 46, 0.92);
    hudText(ctx, G.toast, G.view.w / 2, 114, 20, '#ffd166', 'center');
  }
  if (G.prompt) {
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(G.prompt).width + 44;
    panel(ctx, (G.view.w - w) / 2, G.view.h - 108, w, 42, 0.92);
    hudText(ctx, G.prompt, G.view.w / 2, G.view.h - 81, 18, '#fff6e3', 'center');
  }
  if (G.dialogue && G.t < G.dialogueUntil) {
    panel(ctx, G.view.w / 2 - 300, G.view.h - 196, 600, 76, 0.94);
    hudText(ctx, G.dialogue.name, G.view.w / 2 - 272, G.view.h - 166, 17, '#ffb340');
    wrapText(ctx, G.dialogue.line, G.view.w / 2 - 272, G.view.h - 142, 545, 20, 16, '#fff6e3');
  }
}

// Full-screen parchment map: districts, roads, river, route, fast-travel shrines.
function drawFullMap(ctx) {
  ctx.fillStyle = 'rgba(18,11,34,0.72)';
  ctx.fillRect(0, 0, G.view.w, G.view.h);
  const mx = 90; const my = 56; const mw = G.view.w - 180; const mh = G.view.h - 112;
  panel(ctx, mx, my, mw, mh, 0.97);
  hudText(ctx, '🗺  MAP OF SAFFRON VALE', mx + 30, my + 44, 27, '#ffb340');
  hudText(ctx, 'Click a shrine or landmark to fast-travel · M / Esc to close',
    mx + mw - 30, my + 44, 15, '#e8ddc8', 'right');
  const sx = (mw - 60) / SV.W; const sy = (mh - 130) / SV.H;
  const s = Math.min(sx, sy);
  const ox = mx + (mw - SV.W * s) / 2; const oy = my + 66;
  G.mapTransform = { ox, oy, s };
  ctx.save();
  rr(ctx, ox, oy, SV.W * s, SV.H * s, 14); ctx.clip();
  ctx.fillStyle = '#79b657'; ctx.fillRect(ox, oy, SV.W * s, SV.H * s);
  ctx.fillStyle = 'rgba(93,156,99,0.8)'; ctx.fillRect(ox, oy, SV.W * s, 900 * s);
  ctx.fillStyle = 'rgba(194,161,94,0.65)';
  ctx.beginPath(); ctx.ellipse(ox + 2825 * s, oy + 400 * s, 575 * s, 400 * s, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(168,185,92,0.65)';
  ctx.beginPath(); ctx.ellipse(ox + 2725 * s, oy + 1875 * s, 675 * s, 625 * s, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#45b8d4'; ctx.lineWidth = 190 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y <= SV.H; y += 70) {
    const x = ox + riverX(y) * s; const yy = oy + y * s;
    if (y === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  ctx.fillStyle = '#45b8d4';
  ctx.beginPath(); ctx.ellipse(ox + 2920 * s, oy + 2050 * s, 330 * s, 215 * s, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#dcbd82'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => (i ? ctx.lineTo(ox + x * s, oy + y * s) : ctx.moveTo(ox + x * s, oy + y * s)));
    ctx.stroke();
  }
  // Trees as dots.
  ctx.fillStyle = 'rgba(31,111,74,0.75)';
  for (const t of TREES) { ctx.beginPath(); ctx.arc(ox + t.x * s, oy + t.y * s, 3.4, 0, TAU); ctx.fill(); }
  for (const t of PINES) { ctx.beginPath(); ctx.arc(ox + t.x * s, oy + t.y * s, 3.4, 0, TAU); ctx.fill(); }
  // Route to objective.
  const target = currentTarget();
  if (target) {
    ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 4.5; ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -G.t * 40;
    ctx.beginPath();
    ctx.moveTo(ox + G.player.x * s, oy + G.player.y * s);
    ctx.lineTo(ox + target.x * s, oy + target.y * s);
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const l of LANDMARKS) {
    const lx = ox + l.x * s; const ly = oy + l.y * s;
    ctx.fillStyle = l.kind === 'shrine' ? '#ffd166' : '#fff6e3';
    ctx.beginPath(); ctx.arc(lx, ly, 9, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#1d1430'; hudText(ctx, '✦', lx, ly + 5, 12, '#1d1430', 'center');
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(l.name).width + 18;
    const labelDx = l.id === 'shrine' ? -52 : l.id === 'harbor' ? 58 : 0;
    ctx.fillStyle = 'rgba(29,20,48,0.85)'; rr(ctx, lx + labelDx - w / 2, ly - 38, w, 25, 12); ctx.fill();
    hudText(ctx, l.name, lx + labelDx, ly - 20, 16, '#fff6e3', 'center');
  }
  if (target) {
    ctx.save();
    ctx.translate(ox + target.x * s, oy + target.y * s - 52 + Math.sin(G.t * 3.2) * 4);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffb340'; rr(ctx, -12, -12, 24, 24, 5); ctx.fill();
    ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 3; rr(ctx, -12, -12, 24, 24, 5); ctx.stroke();
    ctx.restore();
  }
  // Scooter + boat markers.
  for (const v of G.vehicles) {
    hudText(ctx, v.kind === 'scooter' ? '🛵' : '⛵', ox + v.x * s, oy + v.y * s + 7, 20, '#fff', 'center');
  }
  ctx.save();
  ctx.translate(ox + G.player.x * s, oy + G.player.y * s);
  ctx.rotate(G.player.heading);
  ctx.fillStyle = '#ef476f';
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -10); ctx.lineTo(-5, 0); ctx.lineTo(-10, 10);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  ctx.restore();
  const stage = questStageText();
  hudText(ctx, `Current task: ${stage.title} — ${stage.body}`, mx + 30, my + mh - 22, 16, '#ffd166');
}

function drawQuestLog(ctx) {
  ctx.fillStyle = 'rgba(18,11,34,0.72)';
  ctx.fillRect(0, 0, G.view.w, G.view.h);
  const x = G.view.w / 2 - 380; const y = 64; const w = 760; const h = G.view.h - 128;
  panel(ctx, x, y, w, h, 0.97);
  hudText(ctx, '📜  FESTIVAL TASK LOG', x + 34, y + 48, 27, '#ffb340');
  hudText(ctx, 'J / Esc to close', x + w - 34, y + 48, 15, '#e8ddc8', 'right');
  let ly = y + 92;
  QUESTS.forEach((q, i) => {
    const done = i < G.questIndex;
    const active = i === G.questIndex;
    ctx.fillStyle = active ? 'rgba(255,179,64,0.16)' : 'rgba(255,246,227,0.05)';
    rr(ctx, x + 26, ly - 26, w - 52, 62, 12); ctx.fill();
    hudText(ctx, done ? '✔' : active ? '◆' : '○', x + 48, ly + 4, 22,
      done ? '#57a773' : active ? '#ffb340' : '#9a8fb5', 'center');
    hudText(ctx, `${i + 1}. ${q.title}`, x + 78, ly, 19, done ? '#9a8fb5' : '#fff6e3');
    hudText(ctx, `${landmarkById(q.from).name} → ${landmarkById(q.to).name} · ${q.item} · 🪙${q.coins} · ${q.xp} XP`,
      x + 78, ly + 24, 14.5, '#cbbf9f', 'left', 'normal');
    ly += 72;
  });
  hudText(ctx, `Firefly shards ${G.shardsFound}/30 · Coins ${G.coins} · Level ${G.level} · Snacks ${G.snacks} (Q to eat, +35 HP)`,
    x + 34, y + h - 28, 16, '#ffd166');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(18,11,34,0.72)';
  ctx.fillRect(0, 0, G.view.w, G.view.h);
  const x = G.view.w / 2 - 360; const y = 70; const w = 720; const h = G.view.h - 140;
  panel(ctx, x, y, w, h, 0.97);
  hudText(ctx, '🏮  HOW TO PLAY — SAFFRON VALE', x + 34, y + 50, 26, '#ffb340');
  const lines = [
    ['W A S D / Arrows', 'Walk the vale (Shift = sprint, drains stamina)'],
    ['E', 'Talk, collect, deliver, mount scooter / boat, rest at shrine'],
    ['W A S D (riding)', 'Drive the scooter on land, sail the boat on water'],
    ['Mouse click', 'Set a golden waypoint · wheel zooms the camera'],
    ['M', 'Full map — click a landmark to fast-travel'],
    ['J / Tab', 'Festival task log with every delivery'],
    ['Q', 'Eat a snack (+35 HP) · snacks drop from finished tasks'],
    ['P / Esc', 'Pause · H help · N mute · R reset save'],
    ['', ''],
    ['Goal', 'Finish all 6 courier tasks to light the festival lantern,'],
    ['', 'collect 30 firefly shards, and explore every landmark.'],
    ['', 'Day turns to dusk and night; rain rolls over the pines.'],
    ['', 'Your progress saves automatically in this browser.'],
  ];
  let ly = y + 96;
  for (const [key, text] of lines) {
    if (key) hudText(ctx, key, x + 36, ly, 16, '#ffd166');
    hudText(ctx, text, x + 230, ly, 16, '#fff6e3', 'left', 'normal');
    ly += 34;
  }
}

function drawPauseAndWin(ctx) {
  if (G.won && !G.winDismissed) {
    ctx.fillStyle = 'rgba(18,11,34,0.55)';
    ctx.fillRect(0, 0, G.view.w, G.view.h);
    const x = G.view.w / 2 - 330; const y = G.view.h / 2 - 190;
    panel(ctx, x, y, 660, 380, 0.97);
    hudText(ctx, '🏮 FESTIVAL LIT! 🏮', G.view.w / 2, y + 76, 40, '#ffb340', 'center');
    wrapText(ctx, 'The crystal lantern glows over Lantern Market and the whole vale ' +
      'celebrates its courier. Every road, river and rooftop is yours to roam.',
      x + 60, y + 122, 540, 26, 18, '#fff6e3');
    hudText(ctx, `Tasks 6/6 · Shards ${G.shardsFound}/30 · Coins ${G.coins} · Level ${G.level}`,
      G.view.w / 2, y + 226, 19, '#ffd166', 'center');
    hudText(ctx, 'Press Enter to keep exploring', G.view.w / 2, y + 286, 18, '#2ec4b6', 'center');
    // Confetti lanterns.
    for (let i = 0; i < 26; i++) {
      const cx = x + 40 + (i * 53) % 580;
      const cy = y + 320 - ((G.t * 46 + i * 37) % 300);
      ctx.fillStyle = ['#ffb340', '#ef476f', '#2ec4b6', '#ffd166'][i % 4];
      rr(ctx, cx, cy, 13, 17, 5); ctx.fill();
    }
    return;
  }
  if (G.paused) {
    ctx.fillStyle = 'rgba(18,11,34,0.55)';
    ctx.fillRect(0, 0, G.view.w, G.view.h);
    panel(ctx, G.view.w / 2 - 220, G.view.h / 2 - 110, 440, 220, 0.97);
    hudText(ctx, '⏸  PAUSED', G.view.w / 2, G.view.h / 2 - 34, 34, '#ffb340', 'center');
    hudText(ctx, 'P / Esc to resume · H for help', G.view.w / 2, G.view.h / 2 + 16, 17, '#fff6e3', 'center');
    hudText(ctx, 'Progress is saved automatically.', G.view.w / 2, G.view.h / 2 + 52, 15, '#cbbf9f', 'center');
  }
}

function drawTitleBadge(ctx) {
  // Small always-on title so every screenshot names the game.
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  const text = '🏮 SAFFRON VALE · Lantern Courier';
  const w = ctx.measureText(text).width + 34;
  panel(ctx, (G.view.w - w) / 2, 14, w, 38, 0.8);
  hudText(ctx, text, G.view.w / 2, 39, 17, '#ffd166', 'center');
}
