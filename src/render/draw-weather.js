// Hạt thời tiết vẽ trên màn hình: cánh hoa, tuyết, lá, tro, bụi, mưa, đom đóm ban đêm. Vị trí hạt tính từ thời gian, không lưu trạng thái.
import { weatherOf, season } from '../game/weather.js';
import { hourNow, outdoor } from '../game/daynight.js';
import { drawMotes } from './draw-motes.js';
import { noelEnabled } from '../game/noel.js';

const SEED = Array.from({ length: 80 }, (_, i) => ({ x: Math.abs(Math.sin(i * 91.7) * 1e4) % 1, y: Math.abs(Math.sin(i * 47.3) * 1e4) % 1, k: 0.6 + (i % 5) * 0.12 }));

export function drawWeather(ctx, game, screen, t) {
  drawMist(ctx, game, screen, t);
  drawMotes(ctx, game, screen, t);   // đốm linh khí li ti (mọi bản đồ, cả trong hầm)
  // Tuyết Noel/mùa đông là lớp riêng, không phụ thuộc đảo có cấu hình thời tiết hay không.
  drawNoelMapDecor(ctx, game, screen, t);
  const w = weatherOf(game);
  if (!w) return;
  const cfg = game.data.weather, k = cfg.kinds[w.kind], W = screen.w, H = screen.h, z = screen.zoom;
  const cam = screen.camX * z * 0.3;
  if (k) for (let i = 0; i < k.n; i++) {
    const s = SEED[i], fy = ((s.y * H + t * k.fall * s.k * z) % (H + 20) + H + 20) % (H + 20) - 10;
    const fx = ((s.x * W + Math.sin(t * 0.8 + i) * k.drift * z - cam) % W + W) % W;
    ctx.globalAlpha = 0.75; ctx.fillStyle = k.color;
    const r = k.size * z * s.k;
    if (k.shape === 'petal' || k.shape === 'leaf') {
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(t * 1.5 + i);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.4, r * 0.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (k.shape === 'ember') { ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 3 + i); ctx.fillRect(fx, fy, r, r); }
    else { ctx.beginPath(); ctx.arc(fx, fy, r, 0, Math.PI * 2); ctx.fill(); }
  }
  if (game.isNight && !game.raining && cfg.fireflies.maps.includes(game.map.id)) drawFireflies(ctx, cfg.fireflies, screen, t);
  if (game.raining) {
    const R = cfg.rain;
    ctx.globalAlpha = 1; ctx.fillStyle = `rgba(20,30,50,${R.dark})`; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = R.color; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < R.n; i++) {
      const s = SEED[i % SEED.length], y = (s.y * H + t * R.speed * s.k + i * 37) % (H + 30) - 15, x = (s.x * W + i * 13 - y * 0.15) % W;
      ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 8);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawNoelMapDecor(ctx, game, screen, t) {
  if ((!noelEnabled(game) && season(game)?.id !== 'dong') || game.map.def.indoor) return;
  const W = screen.w, H = screen.h, z = screen.zoom;
  for (let i = 0; i < 110; i++) {
    const s = SEED[i % SEED.length], speed = 20 + (i % 7) * 4;
    const y = ((s.y * H + t * speed * s.k) % (H + 20) + H + 20) % (H + 20) - 10;
    const x = ((s.x * W + Math.sin(t * 0.55 + i) * 15 * z - screen.camX * 0.04 * z) % W + W) % W;
    const r = Math.max(1.5, Math.min(3.2, (1.2 + (i % 5) * 0.42) * Math.min(1.25, z)));
    ctx.globalAlpha = 0.52 + 0.42 * s.k; ctx.fillStyle = '#f2fbff';
    if (i % 4 === 0) {
      ctx.fillRect(x - r, y, r * 2, Math.max(1, r * 0.45));
      ctx.fillRect(x, y - r, Math.max(1, r * 0.45), r * 2);
    } else ctx.fillRect(x, y, r, r * 1.25);
  }
  ctx.save();
  ctx.globalAlpha = 0.78;
  const gy = 18, sag = Math.min(14, W * 0.025);
  ctx.strokeStyle = 'rgba(24,75,54,.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, gy); ctx.quadraticCurveTo(W * 0.5, gy + sag, W, gy); ctx.stroke();
  const colors = ['#f45c68', '#ffe27a', '#79e5b0', '#8bdcff'];
  const n = Math.max(8, Math.floor(W / 34));
  for (let i = 0; i <= n; i++) {
    const x = W * i / n, y = gy + sag * 4 * (i / n) * (1 - i / n) + 3;
    ctx.fillStyle = colors[i % colors.length]; ctx.globalAlpha = 0.65 + 0.3 * Math.sin(t * 3 + i);
    ctx.fillRect(Math.round(x) - 2, Math.round(y), 4, 5);
    ctx.fillStyle = '#fff2bc'; ctx.fillRect(Math.round(x) - 1, Math.round(y) + 1, 2, 2);
  }
  for (const side of [0, 1]) {
    ctx.save(); ctx.translate(side ? W - 8 : 8, 47); ctx.scale(side ? -1 : 1, 1);
    ctx.fillStyle = '#205b42'; ctx.fillRect(0, 0, 18, 4); ctx.fillRect(3, -4, 12, 4); ctx.fillRect(6, -7, 7, 3);
    ctx.fillStyle = '#e84a54'; ctx.fillRect(7, -1, 4, 4); ctx.fillRect(13, 1, 3, 3);
    ctx.fillStyle = '#ffe27a'; ctx.fillRect(4, 5, 3, 3); ctx.fillRect(15, 5, 3, 3);
    ctx.restore();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}

// Đom đóm: lượn chậm theo đường cong, chớp sáng tắt từng con; trôi theo cảnh khi máy quay di chuyển
function drawFireflies(ctx, f, screen, t) {
  const W = screen.w, H = screen.h, z = screen.zoom, ox = screen.camX * z * 0.6, oy = screen.camY * z * 0.6;
  for (let i = 0; i < f.n; i++) {
    const s = SEED[(i * 7) % SEED.length], a = t * 0.25 + i;
    const x = ((s.x * W * 1.2 + Math.sin(a * 1.3) * 30 * z - ox) % W + W) % W;
    const y = ((s.y * H * 1.2 + Math.cos(a * 0.9) * 18 * z - oy) % H + H) % H;
    const on = Math.max(0, Math.sin(t * (1.1 + s.k) + i * 2.3));
    if (on < 0.05) continue;
    ctx.globalAlpha = on; ctx.fillStyle = f.glow;
    ctx.beginPath(); ctx.arc(x, y, 4.5 * z, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = f.color; ctx.fillRect(x - z * 0.8, y - z * 0.8, z * 1.6, z * 1.6);
  }
  ctx.globalAlpha = 1;
}

// Sương sớm: vài dải sương mờ trôi chậm ngang màn hình, hiện dần từ 5 giờ, đậm nhất lúc 6 giờ, tan hết lúc 8 giờ
function drawMist(ctx, game, screen, t) {
  const m = game.data.weather.mist, h = hourNow(game);
  if (!m || h < m.from || h >= m.to || game.raining || !outdoor(game)) return;
  const k = h < m.peak ? (h - m.from) / (m.peak - m.from) : 1 - (h - m.peak) / (m.to - m.peak);
  const W = screen.w, H = screen.h, z = screen.zoom, cam = screen.camX * z * 0.2;
  for (let i = 0; i < m.bands; i++) {
    const s = SEED[i * 11], bw = W * (0.6 + s.k * 0.5), bh = H * (0.08 + s.y * 0.06);
    const x = ((s.x * W + t * (6 + i * 2) * z - cam) % (W + bw) + W + bw) % (W + bw) - bw / 2;
    const y = H * (0.25 + i / m.bands * 0.65) + Math.sin(t * 0.2 + i) * 6 * z;
    const g = ctx.createRadialGradient(x, y, 0, x, y, bw / 2);
    g.addColorStop(0, `rgba(${m.color},${m.alpha * k})`); g.addColorStop(1, `rgba(${m.color},0)`);
    ctx.save(); ctx.translate(x, y); ctx.scale(1, bh / bw); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.fillRect(x - bw / 2, y - bw / 2, bw, bw); ctx.restore();
  }
}
