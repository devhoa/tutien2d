// Bảng Noel chỉ hiện trạng thái công tắc máy chủ; không có phần thưởng/tiến độ lưu trên trình duyệt.
import { goc } from '../core/build.js';
import { noelEnabled, spawnNoelBoss, noelBossDown, noelTest } from '../game/noel.js';
import { every } from '../core/ticker.js';
import { refreshManagedEvents, managedEvent } from '../net/events.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function createNoelPanel(game) {
  const C = game.data.events?.noel;
  if (!C) return;
  refreshManagedEvents();
  every(refreshManagedEvents, 60000);

  const oldKill = game.onKill;
  game.onKill = m => { if (m.noelBoss) { noelBossDown(game, m); return; } oldKill?.(m); };
  every(() => { if (game.save) spawnNoelBoss(game); }, 2000);

  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = goc('src/ui/noel.css'); document.head.append(css);
  const root = el('div', 'panel noel-panel'); root.id = 'noel-panel'; root.hidden = true;
  const head = el('div', 'bag-head'), title = el('b', null, C.title), close = el('button', 'mini', '✕'); close.id = 'noel-close';
  head.append(title, close);
  const body = el('div', 'noel-body'), msg = el('div', 'noel-msg'); root.append(head, body, msg); document.body.append(root);
  addEventListener('p2d-events-updated', () => { if (!root.hidden) render(); });

  function render() {
    body.replaceChildren();
    const remote = managedEvent('noel'), active = noelEnabled(game);
    let status = active ? 'Đang mở' : 'Đang tắt';
    if (remote) status = active ? 'Đang mở theo công tắc Supabase' : remote.enabled ? 'Đã bật nhưng chưa đến/đã qua lịch' : 'Đang tắt trong Supabase';
    if (noelTest()) status = 'Đang ở chế độ thử hình ảnh localhost';

    const hero = el('div', 'noel-hero'), img = el('img');
    img.src = goc('assets/art/event-noel-ma-vuong-tuan-loc-sprite.png'); img.alt = C.boss_name;
    const copy = el('div'); copy.append(el('b', null, C.title), el('small', null, status), el('p', null, active ? 'Có thể xem boss theo khung giờ 20:30–21:00.' : 'Bật sự kiện bằng cột enabled trong hàng noel của bảng p2d_event.'));
    hero.append(img, copy); body.append(hero);

    const notice = el('section', 'noel-card');
    notice.append(el('b', null, 'Phần thưởng Noel đang tạm khóa'));
    notice.append(el('small', null, 'Game đã xóa Chuông Tuyết, quà, nhiệm vụ tích lũy và bảng xếp hạng lưu cục bộ. Các phần này sẽ chỉ mở lại sau khi chuyển xử lý sang máy chủ.'));
    body.append(notice);

    if (active && noelTest()) {
      const button = el('button', 'mini primary', 'Gọi boss thử');
      button.onclick = () => { msg.textContent = spawnNoelBoss(game, true) ? 'Boss đã xuất hiện gần nhân vật.' : 'Không gọi được boss ở bản đồ này.'; };
      body.append(button);
    }
  }

  function open() { if (!game.save || game.dialog.open || game.trip) return; root.hidden = false; game.uiOpen = true; render(); }
  function closePanel() { root.hidden = true; game.uiOpen = false; }
  close.onclick = closePanel; root.addEventListener('pointerdown', e => e.stopPropagation());
  game.openNoel = open;
}
