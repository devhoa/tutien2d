// Cờ mở sự kiện đọc từ public.p2d_event. Không lưu tiền, tiến độ, quà hay bảng xếp hạng Noel ở máy người chơi.
import { BUILD } from '../core/build.js';
import { managedEventActive } from '../net/events.js';

const DEV = BUILD === 'dev';
const cfg = g => g.data.events?.noel;
const testOn = () => DEV && new URLSearchParams(location.search).get('noel-test') === '1';
const today = () => new Date().toLocaleDateString('sv-SE');

// Dọn tiến độ thử Noel từng lưu trên trình duyệt trước đây (mọi tài khoản local và BXH local).
function clearLegacyNoelData() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith('p2d.noel.')) localStorage.removeItem(k);
    }
  } catch {}
}
clearLegacyNoelData();

export function noelEnabled(g, now = new Date()) {
  if (!cfg(g)) return false;
  if (testOn()) return true; // chỉ mở để kiểm tra hình ảnh/boss ở localhost; không có quà hay tiến độ
  const managed = managedEventActive('noel', now);
  if (managed !== undefined) return managed;
  if (!DEV) return false;
  const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return d >= cfg(g).from && d <= cfg(g).to;
}

// Tương thích các điểm móc cũ; tiến độ không được ghi trên máy khách.
export function noelProgress() {}
export function noelHit() {}
export const noelTest = testOn;

export function noelBossDown(g, m) {
  if (!m?.noelBoss) return false;
  g.toast('Boss Noel đã bị đánh bại. Phần thưởng sự kiện chưa được mở.', 3);
  return true;
}

// Chỉ tạo boss hình ảnh trên phiên chơi hiện tại; không lưu trạng thái, điểm hay phần thưởng.
export function spawnNoelBoss(g, force = false) {
  const C = cfg(g);
  if (!noelEnabled(g) || !C || !g.save || !g.player || g.map.def.indoor || g.dungeon || g.story?.busy) return false;
  const d = today(), min = new Date().getHours() * 60 + new Date().getMinutes();
  const inWindow = min >= C.boss_from_min && min < C.boss_to_min;
  if ((!inWindow && !force) || g.noelBossSpawnDay === d || g.mobs.some(m => m.noelBoss && !m.dead)) return false;
  const T = g.map.T, p = g.player, pos = g.map.freeNear(Math.floor(p.x / T) + 4, Math.floor(p.y / T) - 2, 3, 8);
  const m = g.spawn(C.boss_id, pos.x, pos.y, { noQi: true });
  if (!m) return false;
  m.noelBoss = true; m.noQi = true; m.maxHp = m.hp = C.boss_hp; m.def = { ...m.def, hp: C.boss_hp, atk: C.boss_atk };
  g.noelBossSpawnDay = d;
  g.toast(`${C.boss_name} xuất hiện!`, 3);
  return true;
}

let tickT = 0;
export function updateNoelBoss(g, dt) { tickT += dt; if (tickT < 2) return; tickT = 0; spawnNoelBoss(g); }
