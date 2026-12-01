// Hào quang cảnh giới (data/status.json → auras) và danh hiệu trên đầu người chơi. Dùng chung cho mình và người khác
// (src/render/draw-nguoi.js): không đọc bản lưu, chỉ vẽ theo thứ được đưa vào.
import { textQ } from './draw-focus.js';
import { goc } from '../core/build.js';

let titleBadges;
let titleFrames;
const titleBadgeWaiters = new Set(), titleFrameWaiters = new Set();
function titleBadgeImage() {
  if (typeof Image === 'undefined') return null;
  if (!titleBadges) {
    titleBadges = new Image();
    titleBadges.onload = () => { for (const fn of titleBadgeWaiters) fn(); titleBadgeWaiters.clear(); };
    titleBadges.src = goc('assets/art/ui-danh-hieu-bac.png');
  }
  return titleBadges.complete && titleBadges.naturalWidth ? titleBadges : null;
}
function titleFrameImage() {
  if (typeof Image === 'undefined') return null;
  if (!titleFrames) {
    titleFrames = new Image();
    titleFrames.onload = () => { for (const fn of titleFrameWaiters) fn(); titleFrameWaiters.clear(); };
    titleFrames.src = goc('assets/art/ui-danh-hieu-khung.svg');
  }
  return titleFrames.complete && titleFrames.naturalWidth ? titleFrames : null;
}

// Chọn huy hiệu có tông gần màu danh hiệu; atlas gồm 7 bậc xếp từ trái sang phải.
function titleBadgeTier(color) {
  const tiers = ['#c8d0e8', '#64cf83', '#61aee8', '#b48aff', '#ff923f', '#ffd24a', '#ff4a4a'];
  const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const c = rgb(/^#[\da-f]{6}$/i.test(color || '') ? color : '#c8d0e8');
  let best = 0, dist = Infinity;
  tiers.forEach((v, i) => { const q = rgb(v), d = q.reduce((n, x, k) => n + (x - c[k]) ** 2, 0); if (d < dist) { dist = d; best = i; } });
  return best;
}

export function onTitleBadgesReady(fn) {
  if (titleBadgeImage()) fn(); else titleBadgeWaiters.add(fn);
}

export function onTitleFramesReady(fn) {
  if (titleFrameImage()) fn(); else titleFrameWaiters.add(fn);
}

export function drawTitleBadge(ctx, color, x, y, w, h) {
  if (!ctx) return false;
  const sheet = titleBadgeImage();
  if (!sheet) return false;
  const i = titleBadgeTier(color), sw = sheet.naturalWidth / 7, sy = sheet.naturalHeight * 0.22, sh = sheet.naturalHeight * 0.55;
  ctx.drawImage(sheet, i * sw, sy, sw, sh, x, y, w, h);
  return true;
}

export function drawTitleFrame(ctx, color, x, y, w, h) {
  if (!ctx) return false;
  const sheet = titleFrameImage();
  if (!sheet) return false;
  const i = titleBadgeTier(color), sw = sheet.naturalWidth / 7, sy = sheet.naturalHeight * 0.36, sh = sheet.naturalHeight * 0.22;
  ctx.drawImage(sheet, i * sw, sy, sw, sh, x, y, w, h);
  return true;
}

// ri: cảnh giới của người được vẽ; A: độ đậm nền của họ (người khác đang gục thì mờ). Xong trả độ đậm về A.
export function drawAura(ctx, game, p, t, ri, A = 1) {
  const a = game.data.status.auras[ri];
  if (!a) return;
  const y = p.y - 6, pulse = 1 + Math.sin(t * 2.2) * 0.08;
  const g = ctx.createRadialGradient(p.x, y, 2, p.x, y, a.r * pulse);
  g.addColorStop(0, a.color + '00'); g.addColorStop(0.55, a.color + '55'); g.addColorStop(1, a.color + '00');
  ctx.globalAlpha = A * a.alpha * 2; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p.x, y, a.r * pulse, 0, Math.PI * 2); ctx.fill();
  if (a.ring) {
    ctx.globalAlpha = A * a.alpha; ctx.strokeStyle = a.color; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, a.r * 0.9, a.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // hạt sáng bay quanh
  ctx.fillStyle = a.color;
  for (let i = 0; i < (a.motes || 0); i++) {
    const k = (t * 0.5 + i / a.motes) % 1, ang = i * 2.4 + t * 0.8;
    ctx.globalAlpha = A * a.alpha * 2 * (1 - k);
    ctx.fillRect(p.x + Math.cos(ang) * a.r * 0.7 - 0.5, y + 6 - k * 22 + Math.sin(ang) * 2, 1, 1);
  }
  ctx.globalAlpha = A;
}

// ti: danh hiệu (data/status.json → titles.*), y: dòng chữ. Chữ không nhỏ quá khi máy quay xa (textQ).
export function drawTitle(ctx, game, p, ti, y) {
  if (!ti) return;
  const q = textQ(game, 6);
  ctx.font = `${6 * q}px "Unifont VN", system-ui`; ctx.textAlign = 'center';
  const titleWidth = ctx.measureText(ti.name).width, frameW = titleWidth + 24 * q, frameH = 20 * q;
  drawTitleFrame(ctx, ti.color, p.x - frameW / 2, y - frameH * 0.65, frameW, frameH);
  ctx.lineWidth = 2 * q; ctx.strokeStyle = '#1b1830'; ctx.strokeText(ti.name, p.x, y);
  ctx.fillStyle = ti.color; ctx.fillText(ti.name, p.x, y);
}
