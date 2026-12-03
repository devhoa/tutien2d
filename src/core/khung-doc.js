// PC mặc định dùng toàn bộ cửa sổ. ?khung=phone bật chế độ xem trước khung điện thoại 390 × 844.
const W = 390, H = 844;
const KEY_XEM_TRUOC = 'p2d.giao-dien.xem-truoc-phone';
const q = new URLSearchParams(location.search);
const mayTinh = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
let tren = false;
try { tren = window.top !== window; } catch { tren = true; }
let xemTruoc = q.get('khung') === 'phone';
if (!q.has('khung')) {
  try { xemTruoc = localStorage.getItem(KEY_XEM_TRUOC) === '1'; } catch { /* không có bộ nhớ: mặc định toàn cửa sổ */ }
}
export const laKhungNgoai = mayTinh && !tren && xemTruoc;

export function phonePreviewEnabled() {
  try {
    const topUrl = new URL(window.top.location.href);
    if (topUrl.searchParams.has('khung')) return topUrl.searchParams.get('khung') === 'phone';
  } catch { /* trong iframe khác nguồn: dùng thiết lập lưu tại máy */ }
  try { return localStorage.getItem(KEY_XEM_TRUOC) === '1'; } catch { return false; }
}

export function setPhonePreview(on) {
  localStorage.setItem(KEY_XEM_TRUOC, on ? '1' : '0');
  const topUrl = new URL(window.top.location.href);
  topUrl.searchParams.delete('khung');
  window.top.location.assign(topUrl.href);
}

if (laKhungNgoai) {
  const dung = () => {
    q.set('khung', 'trong');
    const f = document.createElement('iframe');
    f.src = location.pathname + '?' + q.toString() + location.hash;
    f.title = document.title || 'Pixel 2D Tu Tiên';
    f.allow = 'autoplay; fullscreen; clipboard-read; clipboard-write';
    f.setAttribute('allowfullscreen', '');
    const S = document.createElement('style');
    S.textContent = 'html,body{margin:0;height:100%;background:#000;overflow:hidden}'
      + `iframe.khung-doc{position:fixed;top:0;left:0;width:${W}px;height:${H}px;transform-origin:0 0;border:0;display:block;background:#000}`;
    f.className = 'khung-doc';
    document.head.append(S);
    document.body.replaceChildren(f);
    document.body.className = '';
    // hệ số phóng: khung 390 × 844 vừa khít chiều cao (hay chiều ngang nếu màn hẹp), đặt giữa; trong khung đọc hệ số này qua window.__khungTl
    const dat = () => {
      const k = Math.min(innerWidth / W, innerHeight / H);
      window.__khungTl = k;
      f.style.transform = `translate(${Math.round((innerWidth - W * k) / 2)}px, ${Math.round((innerHeight - H * k) / 2)}px) scale(${k})`;
      try { f.contentWindow?.dispatchEvent(new Event('resize')); } catch { /* khung chưa tải */ }   // trong khung vẽ lại theo độ phân giải mới
    };
    dat();
    addEventListener('resize', dat);
    const giu = () => { try { f.focus(); } catch { /* khung chưa tải */ } };   // bấm ra viền đen: bàn phím vẫn điều khiển game
    f.addEventListener('load', giu);
    addEventListener('mousedown', e => { if (e.target !== f) { e.preventDefault(); giu(); } });
    addEventListener('keydown', giu);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dung); else dung();
}

// Trong khung: độ phân giải vẽ = độ phân giải màn thật × hệ số phóng của khung (trang ngoài đặt __khungTl), nên khung vẽ 390 × 844 điểm
// phóng lên vẫn đúng một điểm khung vẽ một điểm màn hình (không nhoè, không vỡ hạt); mọi chỗ đọc devicePixelRatio (src/core/perf.js) theo luôn.
if (tren && q.get('khung') === 'trong') {
  try {
    const d0 = window.devicePixelRatio || 1, goc = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')?.get, that = () => (goc ? goc.call(window) : d0) || 1;
    const tl = () => { try { const k = +window.parent.__khungTl; return k > 0.2 && k < 8 ? k : 1; } catch { return 1; } };
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => that() * tl() });
  } catch { /* trình duyệt không cho đổi: vẽ theo độ phân giải thật */ }
}
