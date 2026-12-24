// Canvas renderer for Saffron Vale: painterly top-down world with soft shadows,
// tall landmarks, a big readable courier hero and drivable scooter + boat.
'use strict';
const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function shadowEllipse(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.fillStyle = `rgba(29,20,48,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}
function onScreen(x, y, pad = 160) {
  return x > G.cam.x - pad && x < G.cam.x + G.view.w / G.cam.zoom + pad &&
         y > G.cam.y - pad && y < G.cam.y + G.view.h / G.cam.zoom + pad;
}

// Biome ground: meadow base, pine north, golden fields east, sandy shore.
function drawGround(ctx) {
  ctx.fillStyle = '#79b657';
  ctx.fillRect(G.cam.x - 40, G.cam.y - 40, G.view.w / G.cam.zoom + 80, G.view.h / G.cam.zoom + 80);
  const patches = [
    [0, 0, SV.W, 900, '#5d9c63'],            // pine north
    [2050, 1250, 1350, 1250, '#a8b95c'],     // golden east fields
    [0, 1750, 1700, 750, '#8fbf62'],         // south meadow
    [2250, 0, 1150, 800, '#c2a15e'],         // ember highlands
    [350, 950, 950, 700, '#8ac16a'],         // market green
  ];
  for (const [x, y, w, h, color] of patches) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Mown stripes around the market green.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(820, 1280, 470, 340, 0, 0, TAU); ctx.clip();
  for (let i = -8; i < 8; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(29,20,48,0.04)';
    ctx.fillRect(820 + i * 64, 900, 64, 760);
  }
  ctx.restore();
  for (const g of GRASS) {
    if (!onScreen(g.x, g.y, 30)) continue;
    ctx.strokeStyle = 'rgba(46,110,52,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - 4, g.y - 9 * g.s);
    ctx.moveTo(g.x + 4, g.y); ctx.lineTo(g.x + 7, g.y - 8 * g.s);
    ctx.stroke();
  }
  const petal = ['#ef476f', '#ffd166', '#ffffff', '#c77dff'];
  for (const f of FLOWERS) {
    if (!onScreen(f.x, f.y, 30)) continue;
    ctx.fillStyle = petal[Math.floor(f.v * 4)];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * TAU + f.v * 3;
      ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 4, f.y + Math.sin(a) * 4, 3.2, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffb340';
    ctx.beginPath(); ctx.arc(f.x, f.y, 2.6, 0, TAU); ctx.fill();
  }
}

function drawRiverAndLake(ctx) {
  // Sandy banks, then layered water with drifting sparkle strokes.
  for (const [width, color] of [[228, '#e8d29a'], [196, '#3aa7c9'], [150, '#4fc3dc']]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let y = -60; y <= SV.H + 60; y += 60) {
      const x = riverX(y);
      if (y === -60) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#e8d29a';
  ctx.beginPath(); ctx.ellipse(2920, 2050, 356, 240, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#45b8d4';
  ctx.beginPath(); ctx.ellipse(2920, 2050, 330, 215, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const y = ((i * 173 + G.t * 26) % (SV.H + 120)) - 60;
    const x = riverX(y) + Math.sin(i * 7.3) * 52;
    if (!onScreen(x, y, 60)) continue;
    ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.quadraticCurveTo(x, y - 6, x + 16, y); ctx.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU + G.t * 0.05;
    const x = 2920 + Math.cos(a) * 210; const y = 2050 + Math.sin(a) * 130;
    ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.quadraticCurveTo(x, y - 5, x + 14, y); ctx.stroke();
  }
}

function drawRoads(ctx) {
  for (const [width, color] of [[46, '#c9a86a'], [36, '#dcbd82']]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(255,246,227,0.65)'; ctx.lineWidth = 3; ctx.setLineDash([16, 20]);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawBridge(ctx) {
  const bx = riverX(1240); const by = 1240;
  shadowEllipse(ctx, bx, by + 26, 190, 34, 0.25);
  ctx.fillStyle = '#9a6b45'; rr(ctx, bx - 200, by - 34, 400, 68, 10); ctx.fill();
  ctx.fillStyle = '#b07d52';
  for (let i = 0; i < 13; i++) ctx.fillRect(bx - 192 + i * 31, by - 30, 24, 60);
  ctx.fillStyle = '#7c5334';
  ctx.fillRect(bx - 204, by - 44, 408, 10); ctx.fillRect(bx - 204, by + 34, 408, 10);
  for (const sx of [-196, -70, 60, 188]) {
    ctx.fillRect(bx + sx, by - 52, 9, 104);
  }
  drawLampPost(ctx, bx - 180, by - 58); drawLampPost(ctx, bx + 180, by - 58);
  drawLampPost(ctx, bx - 180, by + 58); drawLampPost(ctx, bx + 180, by + 58);
}

function drawLampPost(ctx, x, y) {
  shadowEllipse(ctx, x, y + 4, 12, 5, 0.2);
  ctx.strokeStyle = '#4a3566'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - 44); ctx.stroke();
  const glow = isDark() ? 0.85 : 0.35;
  const grad = ctx.createRadialGradient(x, y - 52, 2, x, y - 52, 62);
  grad.addColorStop(0, `rgba(255,179,64,${glow})`);
  grad.addColorStop(1, 'rgba(255,179,64,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y - 52, 62, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffd166'; rr(ctx, x - 9, y - 64, 18, 24, 6); ctx.fill();
  ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 2.5; rr(ctx, x - 9, y - 64, 18, 24, 6); ctx.stroke();
  ctx.fillStyle = '#c75146';
  ctx.beginPath(); ctx.moveTo(x - 13, y - 64); ctx.lineTo(x, y - 78); ctx.lineTo(x + 13, y - 64); ctx.closePath(); ctx.fill();
}

function drawHouse(ctx, h) {
  if (!onScreen(h.x, h.y, 220)) return;
  shadowEllipse(ctx, h.x + 10, h.y + h.h / 2 + 12, h.w * 0.62, 20, 0.22);
  ctx.fillStyle = '#fff1d6'; rr(ctx, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.35)'; ctx.lineWidth = 2;
  rr(ctx, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 8); ctx.stroke();
  // Pitched roof with ridge and chimney.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 10, h.y - h.h / 2 + 8);
  ctx.lineTo(h.x, h.y - h.h / 2 - 40);
  ctx.lineTo(h.x + h.w / 2 + 10, h.y - h.h / 2 + 8);
  ctx.lineTo(h.x + h.w / 2 - 6, h.y - h.h / 2 + 26);
  ctx.lineTo(h.x - h.w / 2 + 6, h.y - h.h / 2 + 26);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#8d6e63'; ctx.fillRect(h.x + h.w * 0.22, h.y - h.h / 2 - 34, 13, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const puff = (G.t * 0.35 + h.v * 3) % 1;
  ctx.beginPath(); ctx.arc(h.x + h.w * 0.22 + 6 + puff * 12, h.y - h.h / 2 - 44 - puff * 26, 5 + puff * 7, 0, TAU); ctx.fill();
  // Door and glowing windows.
  ctx.fillStyle = '#7c5334'; rr(ctx, h.x - 10, h.y + h.h / 2 - 34, 20, 34, 8); ctx.fill();
  ctx.fillStyle = isDark() ? '#ffd166' : '#bfe8f2';
  rr(ctx, h.x - h.w / 2 + 12, h.y - 4, 18, 18, 4); ctx.fill();
  rr(ctx, h.x + h.w / 2 - 30, h.y - 4, 18, 18, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.45)'; ctx.lineWidth = 2;
  rr(ctx, h.x - h.w / 2 + 12, h.y - 4, 18, 18, 4); ctx.stroke();
  rr(ctx, h.x + h.w / 2 - 30, h.y - 4, 18, 18, 4); ctx.stroke();
}

function drawTree(ctx, t, pine) {
  if (!onScreen(t.x, t.y, 140)) return;
  shadowEllipse(ctx, t.x + 8, t.y + 8, 30 * t.s, 12 * t.s, 0.2);
  ctx.fillStyle = '#7c5334';
  ctx.fillRect(t.x - 5 * t.s, t.y - 16 * t.s, 10 * t.s, 20 * t.s);
  if (pine) {
    const greens = ['#1f6f4a', '#27855a', '#2f9e63'];
    for (let i = 0; i < 3; i++) {
      const w = (52 - i * 13) * t.s; const y = t.y - 14 * t.s - i * 30 * t.s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(t.x - w / 2, y); ctx.lineTo(t.x, y - 44 * t.s); ctx.lineTo(t.x + w / 2, y);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const sway = Math.sin(G.t * 1.3 + t.v * 9) * 2;
    const blobs = [[0, -52, 36], [-26, -36, 26], [26, -36, 27], [0, -30, 30]];
    const greens = ['#3e8e4f', '#4da65c', '#5cb85f', '#67c46a'];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = greens[i];
      ctx.beginPath(); ctx.arc(t.x + dx * t.s + sway, t.y + dy * t.s, r * t.s, 0, TAU); ctx.fill();
    });
    ctx.fillStyle = '#ff8fab';
    for (let i = 0; i < 5; i++) {
      const a = t.v * 20 + i * 1.7;
      ctx.beginPath();
      ctx.arc(t.x + Math.cos(a) * 30 * t.s + sway, t.y - 42 * t.s + Math.sin(a) * 20 * t.s, 3.4, 0, TAU);
      ctx.fill();
    }
  }
}

function drawRock(ctx, r) {
  if (!onScreen(r.x, r.y, 100)) return;
  shadowEllipse(ctx, r.x + 5, r.y + 8, 26 * r.s, 10 * r.s, 0.2);
  ctx.fillStyle = '#9b93a8';
  ctx.beginPath();
  ctx.moveTo(r.x - 26 * r.s, r.y + 8 * r.s);
  ctx.lineTo(r.x - 12 * r.s, r.y - 20 * r.s);
  ctx.lineTo(r.x + 10 * r.s, r.y - 26 * r.s);
  ctx.lineTo(r.x + 27 * r.s, r.y + 6 * r.s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8b0c6';
  ctx.beginPath();
  ctx.moveTo(r.x - 12 * r.s, r.y - 20 * r.s);
  ctx.lineTo(r.x + 10 * r.s, r.y - 26 * r.s);
  ctx.lineTo(r.x + 8 * r.s, r.y - 2 * r.s);
  ctx.lineTo(r.x - 8 * r.s, r.y);
  ctx.closePath(); ctx.fill();
}

// Landmark set-pieces: each named place gets its own silhouette.
function drawLandmark(ctx, l) {
  if (!onScreen(l.x, l.y, 420)) return;
  const { x, y } = l;
  if (l.kind === 'town') {
    // Market stalls with striped awnings + bunting between poles.
    const stallColors = ['#ef476f', '#2ec4b6', '#ffb340', '#7b6fd6', '#ff6b4a', '#57a773'];
    for (let i = 0; i < 6; i++) {
      const sx = x - 190 + i * 76; const sy = y + 108 + (i % 2) * 26;
      shadowEllipse(ctx, sx, sy + 30, 38, 12, 0.2);
      ctx.fillStyle = '#fff1d6'; rr(ctx, sx - 32, sy - 6, 64, 38, 6); ctx.fill();
      for (let s = 0; s < 6; s++) {
        ctx.fillStyle = s % 2 ? '#fff6e3' : stallColors[i];
        ctx.beginPath();
        ctx.moveTo(sx - 38 + s * 13, sy - 8);
        ctx.lineTo(sx - 32 + s * 13, sy - 34);
        ctx.lineTo(sx - 19 + s * 13, sy - 34);
        ctx.lineTo(sx - 25 + s * 13, sy - 8);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = stallColors[(i + 2) % 6];
      for (let c = 0; c < 4; c++) {
        ctx.beginPath(); ctx.arc(sx - 20 + c * 13, sy + 12, 6, 0, TAU); ctx.fill();
      }
    }
    // Courier depot: big hall with a lantern sign.
    shadowEllipse(ctx, x + 8, y + 52, 120, 26, 0.25);
    ctx.fillStyle = '#fff1d6'; rr(ctx, x - 105, y - 66, 210, 112, 12); ctx.fill();
    ctx.fillStyle = '#c75146';
    ctx.beginPath();
    ctx.moveTo(x - 122, y - 52); ctx.lineTo(x, y - 128); ctx.lineTo(x + 122, y - 52);
    ctx.lineTo(x + 100, y - 30); ctx.lineTo(x - 100, y - 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(29,20,48,0.4)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#7c5334'; rr(ctx, x - 24, y - 8, 48, 54, 10); ctx.fill();
    ctx.fillStyle = isDark() ? '#ffd166' : '#bfe8f2';
    rr(ctx, x - 86, y - 22, 34, 30, 6); ctx.fill();
    rr(ctx, x + 52, y - 22, 34, 30, 6); ctx.fill();
    drawLampPost(ctx, x - 130, y + 40); drawLampPost(ctx, x + 130, y + 40);
    // Bunting strings.
    for (const [x1, y1, x2, y2] of [[x - 130, y - 36, x, y - 118], [x, y - 118, x + 130, y - 36]]) {
      ctx.strokeStyle = 'rgba(29,20,48,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 34, x2, y2); ctx.stroke();
      for (let i = 1; i < 8; i++) {
        const t = i / 8;
        const px = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
        const py = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + 34) + t * t * y2;
        ctx.fillStyle = stallColors[i % 6];
        ctx.beginPath(); ctx.moveTo(px - 7, py); ctx.lineTo(px + 7, py); ctx.lineTo(px, py + 15);
        ctx.closePath(); ctx.fill();
      }
    }
  } else if (l.kind === 'windmill') {
    shadowEllipse(ctx, x + 10, y + 78, 86, 24, 0.25);
    ctx.fillStyle = '#f3e5c8';
    ctx.beginPath();
    ctx.moveTo(x - 52, y + 78); ctx.lineTo(x - 34, y - 92); ctx.lineTo(x + 34, y - 92); ctx.lineTo(x + 52, y + 78);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(29,20,48,0.35)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#c75146';
    ctx.beginPath(); ctx.moveTo(x - 44, y - 88); ctx.lineTo(x, y - 138); ctx.lineTo(x + 44, y - 88); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c5334'; rr(ctx, x - 16, y + 34, 32, 44, 12); ctx.fill();
    ctx.fillStyle = isDark() ? '#ffd166' : '#bfe8f2';
    rr(ctx, x - 13, y - 52, 26, 26, 6); ctx.fill();
    // Turning sails.
    ctx.save(); ctx.translate(x, y - 96); ctx.rotate(G.t * 0.45);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fff6e3';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(14, -118); ctx.lineTo(44, -108); ctx.lineTo(12, -8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7c5334'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#7c5334';
    ctx.beginPath(); ctx.arc(x, y - 96, 11, 0, TAU); ctx.fill();
    // Saffron sacks.
    for (const [dx, dy] of [[-78, 62], [-58, 74], [66, 68]]) {
      ctx.fillStyle = '#e9c46a';
      ctx.beginPath(); ctx.ellipse(x + dx, y + dy, 19, 15, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(29,20,48,0.3)'; ctx.lineWidth = 2; ctx.stroke();
    }
  } else if (l.kind === 'observatory') {
    shadowEllipse(ctx, x + 10, y + 84, 96, 26, 0.25);
    ctx.fillStyle = '#8d8577';
    ctx.beginPath(); ctx.ellipse(x, y + 86, 150, 40, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#cfc4ae'; rr(ctx, x - 62, y - 30, 124, 112, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(29,20,48,0.35)'; ctx.lineWidth = 3;
    rr(ctx, x - 62, y - 30, 124, 112, 14); ctx.stroke();
    // Copper dome + telescope.
    ctx.fillStyle = '#3a9d8f';
    ctx.beginPath(); ctx.arc(x, y - 28, 68, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(29,20,48,0.4)'; ctx.stroke();
    ctx.save(); ctx.translate(x + 18, y - 78); ctx.rotate(-0.6);
    ctx.fillStyle = '#5b4a8a'; rr(ctx, -10, -78, 20, 84, 8); ctx.fill();
    ctx.fillStyle = '#ffb340'; rr(ctx, -13, -88, 26, 18, 6); ctx.fill();
    ctx.restore();
    ctx.fillStyle = isDark() ? '#ffd166' : '#bfe8f2';
    rr(ctx, x - 42, y + 6, 26, 30, 8); ctx.fill();
    rr(ctx, x + 18, y + 6, 26, 30, 8); ctx.fill();
    ctx.fillStyle = '#4a3566'; rr(ctx, x - 15, y + 34, 30, 48, 12); ctx.fill();
    // Orbit rings sculpture.
    ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x - 128, y + 30, 44, 16, -0.5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ef476f';
    ctx.beginPath(); ctx.arc(x - 128, y + 30, 13, 0, TAU); ctx.fill();
  } else if (l.kind === 'camp') {
    for (let i = 0; i < 4; i++) {
      const tx = x - 130 + i * 86; const ty = y + 56 + (i % 2) * 44;
      shadowEllipse(ctx, tx, ty + 26, 46, 14, 0.2);
      ctx.fillStyle = ['#2a9d8f', '#e07a5f', '#e9c46a', '#7b6fd6'][i];
      ctx.beginPath();
      ctx.moveTo(tx - 44, ty + 28); ctx.lineTo(tx, ty - 48); ctx.lineTo(tx + 44, ty + 28);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1d1430';
      ctx.beginPath();
      ctx.moveTo(tx - 14, ty + 28); ctx.lineTo(tx, ty - 8); ctx.lineTo(tx + 14, ty + 28);
      ctx.closePath(); ctx.fill();
    }
    // Campfire.
    const fy = y - 6;
    shadowEllipse(ctx, x, fy + 16, 40, 14, 0.2);
    ctx.fillStyle = '#9b93a8';
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 30, fy + 8 + Math.sin(a) * 10, 8, 0, TAU); ctx.fill();
    }
    const flick = 1 + Math.sin(G.t * 11) * 0.16;
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.moveTo(x - 16, fy + 10); ctx.quadraticCurveTo(x, fy - 44 * flick, x + 16, fy + 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(x - 8, fy + 10); ctx.quadraticCurveTo(x, fy - 24 * flick, x + 8, fy + 10);
    ctx.closePath(); ctx.fill();
    drawLampPost(ctx, x - 170, y - 30); drawLampPost(ctx, x + 170, y - 30);
  } else if (l.kind === 'farm') {
    // Pumpkin rows + scarecrow + red barn roof.
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const px = x - 210 + col * 62 + (row % 2) * 24;
        const py = y + 96 + row * 46;
        ctx.fillStyle = '#57a773';
        ctx.beginPath(); ctx.ellipse(px, py + 8, 26, 10, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f4842c';
        ctx.beginPath(); ctx.ellipse(px, py, 17, 14, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(160,80,20,0.6)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(px, py, 8, 13, 0, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#2f7d46'; ctx.fillRect(px - 2, py - 19, 5, 8);
      }
    }
    const sx = x + 150; const sy = y + 60;
    ctx.strokeStyle = '#7c5334'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(sx, sy + 46); ctx.lineTo(sx, sy - 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - 42, sy - 22); ctx.lineTo(sx + 42, sy - 30); ctx.stroke();
    ctx.fillStyle = '#e9c46a'; rr(ctx, sx - 20, sy - 30, 40, 52, 8); ctx.fill();
    ctx.fillStyle = '#f4d8a0';
    ctx.beginPath(); ctx.arc(sx, sy - 52, 17, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c75146';
    ctx.beginPath(); ctx.ellipse(sx, sy - 64, 26, 8, 0, 0, TAU); ctx.fill();
    ctx.fillRect(sx - 13, sy - 82, 26, 18);
    shadowEllipse(ctx, x - 6, y + 40, 110, 24, 0.22);
    ctx.fillStyle = '#b23a2e'; rr(ctx, x - 96, y - 66, 192, 104, 10); ctx.fill();
    ctx.fillStyle = '#7c2d24';
    ctx.beginPath();
    ctx.moveTo(x - 112, y - 52); ctx.lineTo(x, y - 122); ctx.lineTo(x + 112, y - 52);
    ctx.lineTo(x + 90, y - 30); ctx.lineTo(x - 90, y - 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 5;
    rr(ctx, x - 34, y - 20, 68, 58, 6); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 34, y - 20); ctx.lineTo(x + 34, y + 38);
    ctx.moveTo(x + 34, y - 20); ctx.lineTo(x - 34, y + 38);
    ctx.stroke();
  } else if (l.kind === 'falls') {
    // Cliff + waterfall into the lake.
    ctx.fillStyle = '#8d93a8';
    ctx.beginPath();
    ctx.moveTo(x - 170, y - 40); ctx.lineTo(x - 90, y - 190); ctx.lineTo(x + 60, y - 210);
    ctx.lineTo(x + 160, y - 90); ctx.lineTo(x + 130, y + 10); ctx.lineTo(x - 130, y + 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a9b0c2';
    ctx.beginPath();
    ctx.moveTo(x - 90, y - 190); ctx.lineTo(x + 60, y - 210); ctx.lineTo(x + 40, y - 60);
    ctx.lineTo(x - 50, y - 40);
    ctx.closePath(); ctx.fill();
    const grad = ctx.createLinearGradient(x, y - 200, x, y + 60);
    grad.addColorStop(0, 'rgba(190,240,255,0.95)');
    grad.addColorStop(1, 'rgba(90,190,230,0.75)');
    ctx.fillStyle = grad;
    rr(ctx, x - 34, y - 196, 68, 252, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const fx = x - 22 + i * 15;
      const off = (G.t * 130 + i * 47) % 60;
      ctx.beginPath(); ctx.moveTo(fx, y - 180 + off); ctx.lineTo(fx, y - 130 + off); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx, y - 60 + off); ctx.lineTo(fx, y - 10 + off); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 7; i++) {
      const a = G.t * 2 + i * 1.9;
      ctx.beginPath();
      ctx.arc(x + Math.sin(a) * 44, y + 58 + Math.cos(a * 1.3) * 8, 9 + Math.sin(a * 2) * 3, 0, TAU);
      ctx.fill();
    }
    // Rainbow mist arc.
    const rainbow = ['#ef476f', '#ffb340', '#ffd166', '#57a773', '#4cc9f0'];
    rainbow.forEach((c, i) => {
      ctx.strokeStyle = c; ctx.globalAlpha = 0.4; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(x, y + 60, 120 - i * 9, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
      ctx.globalAlpha = 1;
    });
  } else if (l.kind === 'shrine') {
    shadowEllipse(ctx, x, y + 52, 96, 24, 0.22);
    ctx.fillStyle = '#cfc4ae';
    ctx.beginPath(); ctx.ellipse(x, y + 44, 104, 34, 0, 0, TAU); ctx.fill();
    for (const dx of [-62, 62]) {
      ctx.fillStyle = '#c75146'; rr(ctx, x + dx - 10, y - 66, 20, 118, 6); ctx.fill();
    }
    ctx.fillStyle = '#a63d31'; rr(ctx, x - 96, y - 96, 192, 22, 9); ctx.fill();
    ctx.fillStyle = '#c75146'; rr(ctx, x - 78, y - 70, 156, 15, 7); ctx.fill();
    // Glowing shrine lantern.
    const pulse = 1 + Math.sin(G.t * 2.4) * 0.1;
    const grad = ctx.createRadialGradient(x, y - 6, 4, x, y - 6, 92 * pulse);
    grad.addColorStop(0, 'rgba(255,209,102,0.9)');
    grad.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y - 6, 92 * pulse, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd166'; rr(ctx, x - 20, y - 34, 40, 56, 14); ctx.fill();
    ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 3; rr(ctx, x - 20, y - 34, 40, 56, 14); ctx.stroke();
    ctx.fillStyle = '#1d1430';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('✦', x, y + 4);
  } else if (l.kind === 'harbor') {
    // Wooden dock reaching into the river + crates and barrels.
    ctx.fillStyle = '#9a6b45'; rr(ctx, x - 30, y - 24, 250, 48, 8); ctx.fill();
    ctx.fillStyle = '#b07d52';
    for (let i = 0; i < 8; i++) ctx.fillRect(x - 22 + i * 31, y - 20, 24, 40);
    for (const [dx, dy] of [[-70, 52], [-38, 62], [-86, 8]]) {
      ctx.fillStyle = '#c98f4e'; rr(ctx, x + dx, y + dy, 34, 34, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(29,20,48,0.4)'; ctx.lineWidth = 2.5;
      rr(ctx, x + dx, y + dy, 34, 34, 5); ctx.stroke();
    }
    for (const [dx, dy] of [[30, 58], [66, 64]]) {
      ctx.fillStyle = '#8d5a33';
      ctx.beginPath(); ctx.ellipse(x + dx, y + dy, 17, 20, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#5e3b1f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + dx, y + dy - 6, 17, 6, 0, 0, TAU); ctx.stroke();
    }
    drawLampPost(ctx, x - 110, y - 40);
  }
  // Name sign above every landmark.
  drawSign(ctx, x, y - (l.kind === 'windmill' ? 168 : l.kind === 'observatory' ? 150 : 132), l.name);
}

function drawSign(ctx, x, y, text) {
  ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(text).width + 34;
  shadowEllipse(ctx, x, y + 20, w / 2, 9, 0.18);
  ctx.fillStyle = 'rgba(29,20,48,0.88)'; rr(ctx, x - w / 2, y - 20, w, 40, 20); ctx.fill();
  ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 2.5; rr(ctx, x - w / 2, y - 20, w, 40, 20); ctx.stroke();
  ctx.fillStyle = '#ffb340';
  ctx.beginPath(); ctx.arc(x - w / 2 + 17, y, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff6e3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 7, y + 1);
  ctx.textBaseline = 'alphabetic';
}

// Dashed golden route from the courier to the objective, with chevrons.
function drawRoute(ctx) {
  const target = currentTarget();
  if (!target) return;
  const p = G.player;
  const mx = (p.x + target.x) / 2 + Math.sin(G.t * 0.8) * 10;
  const my = (p.y + target.y) / 2 - 60;
  ctx.save();
  ctx.strokeStyle = 'rgba(29,20,48,0.55)'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.setLineDash([4, 26]); ctx.lineDashOffset = -G.t * 60;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 10);
  ctx.quadraticCurveTo(mx, my, target.x, target.y - 10); ctx.stroke();
  ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 10);
  ctx.quadraticCurveTo(mx, my, target.x, target.y - 10); ctx.stroke();
  ctx.setLineDash([]);
  // Bouncing objective diamond + distance.
  const bob = Math.sin(G.t * 3.2) * 9;
  ctx.translate(target.x, target.y - 118 + bob);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffb340'; rr(ctx, -17, -17, 34, 34, 7); ctx.fill();
  ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 3.5; rr(ctx, -17, -17, 34, 34, 7); ctx.stroke();
  ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = '#1d1430'; ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('!', 0, 8);
  ctx.restore();
  const metres = Math.round(dist(p.x, p.y, target.x, target.y) / 10);
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  const label = `${target.label} · ${metres} m`;
  const w = ctx.measureText(label).width + 28;
  ctx.fillStyle = 'rgba(29,20,48,0.88)';
  rr(ctx, target.x - w / 2, target.y - 168 + bob, w, 34, 17); ctx.fill();
  ctx.fillStyle = '#fff6e3'; ctx.textAlign = 'center';
  ctx.fillText(label, target.x, target.y - 145 + bob);
}

function drawShard(ctx, s) {
  if (s.taken || !onScreen(s.x, s.y, 80)) return;
  const bob = Math.sin(G.t * 2.6 + s.id) * 6;
  const grad = ctx.createRadialGradient(s.x, s.y - 18 + bob, 2, s.x, s.y - 18 + bob, 44);
  grad.addColorStop(0, 'rgba(255,209,102,0.85)');
  grad.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(s.x, s.y - 18 + bob, 44, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(s.x, s.y - 18 + bob); ctx.rotate(G.t * 1.8 + s.id);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(6, -5); ctx.lineTo(17, 0); ctx.lineTo(6, 5);
  ctx.lineTo(0, 17); ctx.lineTo(-6, 5); ctx.lineTo(-17, 0); ctx.lineTo(-6, -5);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#b97a12'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

// A villager with a name tag and, when near, a speech bubble.
function drawPerson(ctx, x, y, color, name, walkPhase, facing, hatColor) {
  shadowEllipse(ctx, x, y + 4, 20, 8, 0.25);
  const step = Math.sin(walkPhase) * 9;
  ctx.strokeStyle = '#3b2d52'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 6, y - 18); ctx.lineTo(x - 6 + step * facing, y + 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, y - 18); ctx.lineTo(x + 6 - step * facing, y + 2); ctx.stroke();
  ctx.fillStyle = color; rr(ctx, x - 16, y - 50, 32, 36, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.4)'; ctx.lineWidth = 2.5;
  rr(ctx, x - 16, y - 50, 32, 36, 12); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x - 15, y - 42); ctx.lineTo(x - 22, y - 20 - step * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 15, y - 42); ctx.lineTo(x + 22, y - 20 + step * 0.5); ctx.stroke();
  ctx.fillStyle = '#f4c99b';
  ctx.beginPath(); ctx.arc(x, y - 64, 15, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = hatColor || '#c75146';
  ctx.beginPath(); ctx.arc(x, y - 68, 15.5, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 19, y - 70, 38, 5);
  ctx.fillStyle = '#1d1430';
  ctx.beginPath(); ctx.arc(x - 5 + facing * 3, y - 63, 2.1, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 5 + facing * 3, y - 63, 2.1, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + facing * 3, y - 57, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  if (name) {
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(name).width + 18;
    ctx.fillStyle = 'rgba(29,20,48,0.75)'; rr(ctx, x - w / 2, y - 106, w, 24, 12); ctx.fill();
    ctx.fillStyle = '#fff6e3'; ctx.textAlign = 'center'; ctx.fillText(name, x, y - 89);
  }
}

function drawScooter(ctx, v) {
  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
  shadowEllipse(ctx, 4, 16, 52, 16, 0.28);
  // Wheels.
  for (const wx of [-34, 36]) {
    ctx.fillStyle = '#241a3d';
    ctx.beginPath(); ctx.arc(wx, 10, 15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#cfc4ae';
    ctx.beginPath(); ctx.arc(wx, 10, 6.5, 0, TAU); ctx.fill();
  }
  // Body: ember-red step-through scooter with cream panels.
  ctx.fillStyle = '#ff6b4a';
  ctx.beginPath();
  ctx.moveTo(-44, 6); ctx.quadraticCurveTo(-48, -22, -18, -24);
  ctx.lineTo(14, -20); ctx.quadraticCurveTo(40, -16, 44, 2);
  ctx.lineTo(30, 10); ctx.lineTo(-30, 10);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.45)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff1d6';
  ctx.beginPath(); ctx.ellipse(24, -12, 17, 11, -0.35, 0, TAU); ctx.fill();
  // Seat, floorboard, front shield and handlebar.
  ctx.fillStyle = '#3b2d52'; rr(ctx, -40, -34, 46, 15, 7); ctx.fill();
  ctx.fillStyle = '#4a3566'; rr(ctx, -8, 2, 34, 9, 4); ctx.fill();
  ctx.fillStyle = '#e5533a';
  ctx.beginPath();
  ctx.moveTo(30, 8); ctx.quadraticCurveTo(52, -14, 46, -44);
  ctx.lineTo(32, -46); ctx.quadraticCurveTo(30, -18, 18, 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#241a3d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(40, -44); ctx.lineTo(30, -58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, -60); ctx.lineTo(44, -56); ctx.stroke();
  // Headlamp + delivery crate with a lantern.
  const lampGlow = ctx.createRadialGradient(52, -38, 2, 52, -38, 66);
  lampGlow.addColorStop(0, `rgba(255,224,150,${isDark() ? 0.8 : 0.35})`);
  lampGlow.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(52, -38, 66, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(50, -38, 8, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#2ec4b6'; rr(ctx, -66, -52, 30, 30, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.45)'; ctx.lineWidth = 2.5;
  rr(ctx, -66, -52, 30, 30, 6); ctx.stroke();
  ctx.fillStyle = '#ffd166'; rr(ctx, -58, -68, 15, 19, 5); ctx.fill();
  ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 2; rr(ctx, -58, -68, 15, 19, 5); ctx.stroke();
  ctx.restore();
  if (!v.ridden) drawSign(ctx, v.x, v.y - 96, 'Scooter · press E');
}

function drawBoat(ctx, v) {
  ctx.save(); ctx.translate(v.x, v.y + Math.sin(G.t * 2 + 1) * 3); ctx.rotate(v.angle);
  shadowEllipse(ctx, 0, 20, 62, 18, 0.2);
  ctx.fillStyle = '#8d5a33';
  ctx.beginPath();
  ctx.moveTo(-62, -14); ctx.quadraticCurveTo(0, 30, 62, -14);
  ctx.lineTo(48, -24); ctx.quadraticCurveTo(0, 8, -48, -24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.45)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#c98f4e'; rr(ctx, -46, -26, 92, 12, 6); ctx.fill();
  ctx.fillStyle = '#a9743f'; rr(ctx, -16, -18, 32, 10, 4); ctx.fill();
  // Mast, striped sail and bow lantern.
  ctx.strokeStyle = '#5e3b1f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(4, -20); ctx.lineTo(4, -104); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#fff6e3' : '#ef476f';
    ctx.beginPath();
    ctx.moveTo(8, -102 + i * 19);
    ctx.quadraticCurveTo(48, -92 + i * 19, 8, -84 + i * 19);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd166'; rr(ctx, 52, -46, 15, 19, 5); ctx.fill();
  ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 2; rr(ctx, 52, -46, 15, 19, 5); ctx.stroke();
  ctx.restore();
  if (!v.ridden) drawSign(ctx, v.x, v.y - 128, 'Reed Boat · press E');
}

// The courier hero: saffron scarf, teal jacket, parcel backpack, lantern staff.
function drawHero(ctx) {
  const p = G.player;
  if (p.riding) {
    const v = p.riding;
    ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
    // Seated rider leaning into the turn.
    ctx.strokeStyle = '#3b2d52'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, -30); ctx.lineTo(6, -6); ctx.stroke();
    ctx.fillStyle = '#147d8a'; rr(ctx, -30, -78, 34, 48, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(29,20,48,0.4)'; ctx.lineWidth = 2.5;
    rr(ctx, -30, -78, 34, 48, 14); ctx.stroke();
    ctx.strokeStyle = '#147d8a'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-6, -66); ctx.lineTo(28, -56); ctx.stroke();
    ctx.fillStyle = '#c98f4e'; rr(ctx, -52, -84, 26, 34, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(29,20,48,0.45)'; ctx.lineWidth = 2.5;
    rr(ctx, -52, -84, 26, 34, 6); ctx.stroke();
    ctx.fillStyle = '#ffb340'; ctx.fillRect(-52, -72, 26, 7);
    ctx.fillStyle = '#f4c99b';
    ctx.beginPath(); ctx.arc(-12, -92, 17, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(29,20,48,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffb340';
    ctx.beginPath(); ctx.arc(-12, -97, 17.5, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillRect(-32, -99, 40, 6);
    const scarfWave = Math.sin(G.t * 9) * 6;
    ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-26, -80);
    ctx.quadraticCurveTo(-52, -74 + scarfWave, -72, -64 + scarfWave * 1.6);
    ctx.stroke();
    ctx.fillStyle = '#1d1430';
    ctx.beginPath(); ctx.arc(-4, -91, 2.4, 0, TAU); ctx.fill();
    ctx.restore();
    return;
  }
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 4 : Math.sin(G.t * 2) * 1.5;
  const x = p.x; const y = p.y - bob;
  // Golden ring so the hero pops in every screenshot.
  ctx.strokeStyle = 'rgba(255,179,64,0.9)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 6, 30, 12, 0, 0, TAU); ctx.stroke();
  shadowEllipse(ctx, p.x, p.y + 6, 24, 9, 0.28);
  const step = p.moving ? Math.sin(p.walkPhase) * 13 : 0;
  ctx.strokeStyle = '#3b2d52'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 8, y - 24); ctx.lineTo(x - 8 + step * p.facing, y + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, y - 24); ctx.lineTo(x + 8 - step * p.facing, y + 4); ctx.stroke();
  ctx.fillStyle = '#5e3b1f';
  ctx.beginPath(); ctx.ellipse(x - 8 + step * p.facing + 4, y + 6, 9, 5, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 8 - step * p.facing + 4, y + 6, 9, 5, 0, 0, TAU); ctx.fill();
  // Parcel backpack behind the jacket.
  ctx.fillStyle = '#c98f4e'; rr(ctx, x - 34, y - 72, 24, 38, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.45)'; ctx.lineWidth = 2.5;
  rr(ctx, x - 34, y - 72, 24, 38, 6); ctx.stroke();
  ctx.fillStyle = '#ffb340'; ctx.fillRect(x - 34, y - 58, 24, 7);
  // Teal jacket with saffron trim.
  ctx.fillStyle = '#147d8a'; rr(ctx, x - 20, y - 66, 40, 46, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.45)'; ctx.lineWidth = 3;
  rr(ctx, x - 20, y - 66, 40, 46, 14); ctx.stroke();
  ctx.fillStyle = '#ffb340'; ctx.fillRect(x - 3, y - 66, 6, 46);
  ctx.strokeStyle = '#147d8a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x - 18, y - 56); ctx.lineTo(x - 28, y - 28 + step * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 18, y - 56); ctx.lineTo(x + 30, y - 34 - step * 0.6); ctx.stroke();
  // Lantern staff in the right hand.
  const lx = x + 38; const ly = y - 58 + Math.sin(G.t * 2.6) * 3;
  ctx.strokeStyle = '#7c5334'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 30, y - 34); ctx.lineTo(lx, ly - 16); ctx.stroke();
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, isDark() ? 120 : 58);
  glow.addColorStop(0, `rgba(255,209,102,${isDark() ? 0.75 : 0.4})`);
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx, ly, isDark() ? 120 : 58, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffd166'; rr(ctx, lx - 11, ly - 14, 22, 28, 7); ctx.fill();
  ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 2.5; rr(ctx, lx - 11, ly - 14, 22, 28, 7); ctx.stroke();
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath(); ctx.ellipse(lx, ly + 2, 5, 8, 0, 0, TAU); ctx.fill();
  // Head, cap, scarf, face.
  ctx.fillStyle = '#f4c99b';
  ctx.beginPath(); ctx.arc(x, y - 84, 19, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(29,20,48,0.35)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath(); ctx.arc(x, y - 90, 19, Math.PI * 0.95, Math.PI * 2.05); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb340';
  ctx.beginPath(); ctx.arc(x, y - 92, 19.5, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 6 + p.facing * 8, y - 94, 30, 6);
  const scarfWave = Math.sin(G.t * 6 + 1) * 5;
  ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 68);
  ctx.quadraticCurveTo(x - 34, y - 60 + scarfWave, x - 44, y - 44 + scarfWave * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#1d1430';
  ctx.beginPath(); ctx.arc(x - 6 + p.facing * 4, y - 83, 2.6, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 7 + p.facing * 4, y - 83, 2.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1d1430'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x + 1 + p.facing * 4, y - 76, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(239,71,111,0.45)';
  ctx.beginPath(); ctx.arc(x - 12, y - 76, 4.5, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 14, y - 76, 4.5, 0, TAU); ctx.fill();
}

function isDark() { return G.hour < 6.2 || G.hour > 18.4; }

// Day-cycle tint, stars, rain and fireflies over the world.
function drawAtmosphere(ctx) {
  const h = G.hour;
  let tint = null;
  if (h < 5 || h > 20) tint = 'rgba(24,18,64,0.42)';
  else if (h > 18.9) tint = 'rgba(38,24,84,0.34)';
  else if (h < 7) tint = 'rgba(255,140,90,0.20)';
  else if (h > 17.5) tint = 'rgba(255,110,80,0.24)';
  else if (h > 16) tint = 'rgba(255,180,90,0.10)';
  if (tint) {
    ctx.fillStyle = tint;
    ctx.fillRect(G.cam.x - 40, G.cam.y - 40, G.view.w / G.cam.zoom + 80, G.view.h / G.cam.zoom + 80);
  }
  if (isDark()) {
    ctx.fillStyle = 'rgba(255,246,227,0.9)';
    for (let i = 0; i < 70; i++) {
      const sx = G.cam.x + ((i * 197.3) % (G.view.w / G.cam.zoom));
      const sy = G.cam.y + ((i * 131.7) % (G.view.h / G.cam.zoom * 0.5));
      const tw = 0.5 + 0.5 * Math.sin(G.t * 2 + i);
      ctx.globalAlpha = tw * 0.8;
      ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Fireflies drifting over the grass.
    for (let i = 0; i < 36; i++) {
      const fx = G.cam.x + ((i * 331.7 + Math.sin(G.t * 0.7 + i) * 60) % (G.view.w / G.cam.zoom));
      const fy = G.cam.y + ((i * 211.3 + Math.cos(G.t * 0.9 + i * 2) * 40) % (G.view.h / G.cam.zoom));
      const a = 0.35 + 0.65 * Math.abs(Math.sin(G.t * 1.7 + i * 1.3));
      ctx.fillStyle = `rgba(255,224,130,${a})`;
      ctx.beginPath(); ctx.arc(fx, fy, 3, 0, TAU); ctx.fill();
    }
  }
  if (G.weather === 'rain') {
    ctx.fillStyle = 'rgba(40,60,110,0.16)';
    ctx.fillRect(G.cam.x - 40, G.cam.y - 40, G.view.w / G.cam.zoom + 80, G.view.h / G.cam.zoom + 80);
    ctx.strokeStyle = 'rgba(190,225,255,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = G.cam.x + ((i * 149.3 + G.t * 420) % (G.view.w / G.cam.zoom + 80)) - 40;
      const ry = G.cam.y + ((i * 97.7 + G.t * 760) % (G.view.h / G.cam.zoom + 60)) - 30;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20);
    }
    ctx.stroke();
  }
}

// World border: a ring of snowy peaks keeps the vale enclosed.
function drawBorderPeaks(ctx) {
  const peak = (x, y, s) => {
    if (!onScreen(x, y, 260)) return;
    ctx.fillStyle = '#6f7ba6';
    ctx.beginPath();
    ctx.moveTo(x - 120 * s, y + 60 * s); ctx.lineTo(x, y - 130 * s); ctx.lineTo(x + 120 * s, y + 60 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - 34 * s, y - 78 * s); ctx.lineTo(x, y - 130 * s); ctx.lineTo(x + 34 * s, y - 78 * s);
    ctx.lineTo(x + 14 * s, y - 66 * s); ctx.lineTo(x, y - 80 * s); ctx.lineTo(x - 16 * s, y - 64 * s);
    ctx.closePath(); ctx.fill();
  };
  for (let x = -100; x <= SV.W + 100; x += 230) { peak(x, -30, 1.15); peak(x + 110, SV.H + 40, 1.15); }
  for (let y = 120; y <= SV.H; y += 230) { peak(-40, y, 1.05); peak(SV.W + 40, y + 100, 1.05); }
}
