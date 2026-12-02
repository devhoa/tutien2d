// Nút Thư gộp (chủ dự án 04/11/2026 09:31: "4 mục Zalo, đề xuất, báo lỗi, thư… dồn hết vào trong thư"): một nút Thư trên màn hình
// (data/menu.json → hud.list, open: hopThu), chạm mở hộp nhỏ ngay dưới nút với bốn dòng Hòm thư, Zalo, Đề xuất, Báo lỗi. Mỗi dòng
// bấm hộ nút cũ (các nút cũ vẫn còn, cất trong #hud-menu): Hòm thư nghe pointerdown, Zalo và hai nút góp ý nghe click.
// Đề xuất, Báo lỗi đã vào Hệ Thống, mục Góp ý (chủ dự án 11/11/2026 23:12, src/ui/he-thong-gop.js). Dòng TikTok đã ra màn hình thành nút riêng cạnh Thư (chủ dự án 11/11/2026 11:36, data/menu.json → hud). Chấm đỏ trên nút Thư khi có thư chưa đọc hoặc quà Zalo chưa nhận. Kiểu ở style-ui-kit3.css.
import { every } from '../core/ticker.js';   // trang ẩn thì bỏ lượt

const ROWS = [
  { id: 'btn-inbox', label: 'Hòm thư', ev: 'pointerdown' },
  { id: 'btn-zalo', label: 'Zalo', ev: 'click' },
];

export function createHopThu(game) {
  const box = document.createElement('div'); box.id = 'hop-thu'; box.hidden = true;
  document.body.append(box);
  box.addEventListener('pointerdown', e => e.stopPropagation());
  const hot = id => {   // dòng có tin: thư chưa đọc (số), quà Zalo
    const b = document.getElementById(id);
    if (id === 'btn-inbox') { const i = b?.querySelector('.ib-badge'); return i && !i.hidden ? i.textContent : ''; }
    return id === 'btn-zalo' && b?.classList.contains('gift') ? '!' : '';
  };
  function paint() {
    box.replaceChildren();
    const rows = [...ROWS];
    const discord = game.data.community?.discord;
    if (discord?.on && discord.url) rows.push({ id: 'discord', label: discord.label || 'Discord', href: discord.url });
    for (const r of rows) {
      const src = r.href ? null : document.getElementById(r.id);
      if (!r.href && !src) continue;
      const row = document.createElement(r.href ? 'a' : 'button'); row.className = 'ht-row'; row.dataset.k = r.id; row.textContent = r.label;
      if (r.href) { row.href = r.href; row.target = '_blank'; row.rel = 'noopener noreferrer'; }
      const n = hot(r.id); if (n) { const i = document.createElement('i'); i.textContent = n; row.append(i); }
      if (src) row.onclick = () => { box.hidden = true; src.dispatchEvent(r.ev === 'click' ? new MouseEvent('click', { bubbles: true }) : new PointerEvent('pointerdown', { bubbles: true })); };
      else row.onclick = () => { box.hidden = true; };
      box.append(row);
    }
  }
  function place() {
    const b = document.getElementById('hud-thu')?.getBoundingClientRect();
    if (!b) return;
    box.style.top = Math.round(b.bottom + 4) + 'px';
    box.style.right = Math.max(6, Math.round(innerWidth - b.right - 30)) + 'px';
  }
  game.openHopThu = () => {
    if (!box.hidden) { box.hidden = true; return; }
    paint(); place(); box.hidden = false;
  };
  // chạm ra ngoài thì đóng
  addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && e.target.id !== 'hud-thu') box.hidden = true; }, true);
  every(() => {
    const t = document.getElementById('hud-thu');
    if (t) {
      const co = !!(hot('btn-inbox') || hot('btn-zalo'));
      t.classList.toggle('co', co);
      let dot = t.querySelector(':scope > i');   // chấm báo cùng kiểu chấm của ô Menu (19/11/2026: hai chấm phải giống nhau; src/ui/hud-khung.css)
      if (co && !dot) { dot = document.createElement('i'); t.append(dot); }
      if (dot) dot.hidden = !co;
    }
    if (!box.hidden && (game.trip || game.dialog.open)) box.hidden = true;
  }, 1000);
}
