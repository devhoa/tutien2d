// Bảng Quầy Tiên Ngọc (data/topup.json): số dư, thẻ tháng, gói nạp (chưa mở), đổi Tiên Ngọc lấy đồ.
import { tn, starterGift, cardLeft, cardClaimed, claimCard, buyTn, shopOwned, tnLeft, shopWrongLook, shopFull } from '../game/topup.js?admin-local-tn-20261202';
import { giveOdds } from '../game/odds.js?shop-grid-20261202';
import { goc } from '../core/build.js';

const $ = id => document.getElementById(id);

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function createTopupPanel(game) {
  const T = game.data.topup;
  let note = '';

  function row(title, sub, btn, icon) {
    const r = el('div', 'mk-row'), info = el('div');
    r.classList.add('tp-row');
    if (icon && game.data.art.sprites[icon]) {
      const img = el('img', 'tp-item-icon');
      img.src = goc(game.data.art.sprites[icon].file); img.alt = ''; img.loading = 'lazy';
      r.append(img);
    }
    info.append(el('b', null, title), el('small', null, sub));
    r.append(info); if (btn) r.append(btn);
    return r;
  }
  function shopIcon(x) {
    const g = x.give || {}, S = game.data.art.sprites;
    const id = g.thu_lenh ? 'ui.ic-thu-lenh'
      : x.outfit ? (game.data.fashion.list[x.outfit]?.look?.sprite || 'ui.ic-tui')
      : Object.keys(g.pills || {}).length ? `ui.vk-${Object.keys(g.pills)[0]}`
      : Object.keys(g.mats || {}).length ? `ui.vk-${Object.keys(g.mats)[0]}`
      : g.phap_bao_grade ? 'ui.ic-phap-bao'
      : g.item ? 'ui.vk-ruong-chim'
      : g.gem || g.gem_level ? 'ui.ic-ngoc'
      : 'ui.ic-linh-thach';
    return S[id] ? id : (S['ui.ic-tui'] ? 'ui.ic-tui' : null);
  }
  function shopCard(x) {
    const g = x.give || {}, c = el('article', 'tp-shop-card'), icon = shopIcon(x), spr = icon && game.data.art.sprites[icon];
    if (spr) { const img = el('img', 'tp-shop-icon'); img.src = goc(spr.file); img.alt = ''; img.loading = 'lazy'; c.append(img); }
    c.append(el('b', 'tp-shop-name', x.label));
    const have = shopOwned(game, x), left = tnLeft(game, x);
    c.append(el('strong', 'tp-shop-price', `${x.tn} ${T.name}`));
    if (x.per_day) c.append(el('small', 'tp-shop-limit', T.left.replace('{n}', Math.min(left, x.per_day)).replace('{max}', x.per_day)));
    const action = have ? el('small', 'tp-shop-status', T.owned)
      : shopWrongLook(game, x) ? el('small', 'tp-shop-status', T.wrong_look)
      : shopFull(game, x) ? el('small', 'tp-shop-status', g.phap_bao_grade ? T.phap_bao_full : T.bag_full)
      : left <= 0 ? el('small', 'tp-shop-status', T.limit)
      : btn(T.buy, async () => {
        const got = await buyTn(game, x.id);
        note = got ? T.got.replace('{got}', got.join(', ')) : T.poor;
        game.sfx(got ? 'pickup' : 'hurt');
      }, tn(game) < x.tn);
    action.classList.add('tp-shop-action'); c.append(action);
    const odds = x.give ? giveOdds(game.data, x.give) : '';
    if (odds) c.append(el('small', 'tp-shop-odds', odds));
    return c;
  }
  // Lệnh có thể chờ máy chủ (Tiên Ngọc do máy chủ giữ khi đã đăng nhập): khoá nút trong lúc chờ, lỗi thì báo
  function btn(text, fn, off) {
    const b = el('button', 'mini', text); b.disabled = !!off;
    b.onclick = async () => { b.disabled = true; try { await fn(); } catch { note = T.busy; game.sfx('hurt'); } render(); };
    return b;
  }

  function render() {
    const box = $('topup-list'); box.innerHTML = '';
    $('topup-title').textContent = T.title;
    $('topup-sub').textContent = note || `${tn(game)} ${T.name}`;
    const c = T.card, left = cardLeft(game);
    box.append(el('b', 'tp-head', c.name));
    const cdesc = c.desc.replace('{now}', c.now).replace('{tn}', c.daily.tn).replace('{coins}', c.daily.give.coins).replace('{days}', c.days);
    if (left) box.append(row(c.left.replace('{d}', left), cdesc, cardClaimed(game) ? el('small', null, c.claimed) : btn(c.claim, async () => { const got = await claimCard(game); if (got) { note = T.got.replace('{got}', got.join(', ')); game.sfx('pickup'); } })));
    else box.append(row(`${c.vnd.toLocaleString('vi-VN')}đ`, cdesc, btn(T.soon, () => {}, !T.open)));
    box.append(el('b', 'tp-head', T.packs_head));
    for (const p of T.packs) box.append(row(`${p.tn}${p.bonus ? ' + ' + p.bonus : ''} ${T.name}`, `${p.vnd.toLocaleString('vi-VN')}đ`, btn(T.soon, () => {}, !T.open)));
    if (!T.open) box.append(el('small', 'tp-note', T.closed));
    box.append(el('b', 'tp-head', T.shop_head));
    if (T.rate) box.append(el('small', 'tp-note', T.rate));   // tỉ lệ đổi điểm QTV → Tiên Ngọc (chủ dự án 04/11)
    const shop = el('div', 'tp-shop-grid');
    for (const x of T.shop) {
      if (x.noi) continue;   // món bán ở quầy khác (noi: thoi-trang = tiệm thời trang, chủ dự án 24/11/2026)
      shop.append(shopCard(x));
    }
    box.append(shop);
  }

  function open() {
    game.uiOpen = true; $('topup').hidden = false;
    note = '';
    render();
    starterGift(game).then(n => { if (n) { note = T.starter_text.replace('{n}', n); render(); } }).catch(() => {});
  }
  function close() { game.uiOpen = false; $('topup').hidden = true; }
  $('topup-close').onclick = close;
  game.openTopup = open;
  return { open, close };
}
