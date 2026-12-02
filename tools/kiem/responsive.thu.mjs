import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
import { mockSupabase } from '../cloud/supabase-mock.mjs';

let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }

const PORT = 8798;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  const file = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '') || 'index.html';
  try { const body = await readFile(join(process.cwd(), file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(PORT);

let hong = 0;
const thu = (dk, ten) => { console.log(`${dk ? 'ĐẠT' : 'HỎNG'}  ${ten}`); if (!dk) hong++; };
const save = { step: 52, stepDone: true, mua: 2, map: 'thien-kiem-phong', spawn: 'vao', element: 'moc', weapon: 'kiem', realm: 2, layer: 4, qi: 0, gioi: 'nu', visited: { 'thien-kiem-phong': true } };
const browser = await chromium.launch();
const errs = [];

async function openGame({ width, height, dpr = 1, mobile = false, name }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    isMobile: mobile,
    hasTouch: mobile,
    locale: 'vi-VN',
  });
  await ctx.route(/supabase-js/, mockSupabase);
  await ctx.route(/posthog/, r => r.abort());
  await ctx.addInitScript(s => { try { localStorage.setItem('p2d.save.v1:guest', s); } catch { /* không có bộ nhớ */ } }, JSON.stringify(save));
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(`${name}: ${e.message}`));
  await page.goto(`http://localhost:${PORT}/?thu=1`);
  await page.waitForSelector('#btn-guest:not([disabled])', { timeout: 30000 });
  thu(!(await page.locator('iframe.khung-doc').count()), `${name}: mở trực tiếp, không bị bọc trong khung điện thoại`);
  thu(!(await page.locator('#xoay-doc').count()), `${name}: không có lớp chặn xoay`);
  await page.locator('#btn-guest').click();
  const entered = await page.waitForFunction(() => window.__game?.save && window.__game.map && window.__game.player, null, { timeout: 30000 }).then(() => true, () => false);
  thu(entered, `${name}: vào được game`);
  if (!entered) { await ctx.close(); return null; }

  await page.evaluate(() => {
    const g = window.__game, dl = g.dialog;
    for (const x of Object.keys(dl)) if (typeof dl[x] === 'function' && x !== 'close') dl[x] = async () => null;
    const close = () => {
      dl.open = false;
      const dialog = document.getElementById('dialog');
      if (dialog) dialog.hidden = true;
      g.closeAll?.();
      g.uiOpen = false;
      for (const e of document.querySelectorAll('.ht-back')) e.hidden = true;
    };
    close();
    window.__responsiveDialogTimer = setInterval(close, 250);
  });
  await page.waitForFunction(() => !window.__game.cheMan, null, { timeout: 20000 }).catch(() => {});
  await page.waitForSelector('#bang-tren:not([hidden])', { timeout: 15000 }).catch(() => {});
  const collapsed = await page.locator('body').evaluate(el => el.classList.contains('hud-gon'));
  if (collapsed) await page.locator('#uk-gon').click();
  await page.waitForTimeout(500);
  const returnGame = page.locator('#hen-mai .m-ok');
  if (await returnGame.count() && await returnGame.isVisible()) await returnGame.click();
  await page.evaluate(() => {
    clearInterval(window.__responsiveDialogTimer);
    delete window.__responsiveDialogTimer;
  });
  return { ctx, page, name };
}

async function checkViewport(run, width, height, expectedScale) {
  const { page, name } = run;
  await page.waitForTimeout(1000);
  const state = await page.evaluate(() => {
    const canvas = document.getElementById('game');
    const rect = el => {
      const r = el?.getBoundingClientRect();
      return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
    };
    return {
      w: innerWidth, h: innerHeight,
      dpr: devicePixelRatio,
      canvas: { ...rect(canvas), pixelW: canvas?.width, pixelH: canvas?.height },
      scale: getComputedStyle(document.body).getPropertyValue('--nk').trim(),
      top: rect(document.getElementById('bang-tren')),
      bottom: rect(document.getElementById('bang-duoi')),
      attack: rect(document.querySelector('#buttons #btn-atk')),
      bag: rect(document.getElementById('btn-bag')),
      blocked: !!document.getElementById('xoay-doc'),
    };
  });
  thu(state.w === width && state.h === height, `${name}: viewport game ${state.w} × ${state.h}`);
  thu(state.canvas && Math.abs(state.canvas.w - width) < 1 && Math.abs(state.canvas.h - height) < 1,
    `${name}: canvas khớp toàn viewport`);
  thu(state.canvas?.pixelW >= width && state.canvas?.pixelH >= height,
    `${name}: canvas giữ độ phân giải ít nhất bằng kích thước CSS`);
  thu(!state.blocked, `${name}: không bị phủ khi xoay`);
  if (expectedScale) thu(Math.abs(parseFloat(state.scale) - expectedScale) < 0.01,
    `${name}: cỡ HUD ngang ${state.scale} (mong đợi ${expectedScale})`);
  for (const [label, r] of [['bảng trên', state.top], ['bảng dưới', state.bottom], ['nút đánh', state.attack], ['Túi đồ', state.bag]]) {
    thu(!!r && r.w > 0 && r.h > 0 && r.x >= -2 && r.y >= -2 && r.x + r.w <= width + 2 && r.y + r.h <= height + 2,
      `${name}: ${label} nằm gọn trong màn hình`);
  }
}

async function checkDesktopPreviewSetting(run) {
  const { page, name } = run;
  await page.locator('#btn-menu').click();
  await page.locator('[data-nav="screen-layout"]').click();
  const previewButton = page.getByRole('button', { name: 'Xem khung điện thoại' });
  const canEnable = await previewButton.count() === 1;
  thu(canEnable, `${name}: có thiết lập xem trước khung điện thoại`);
  if (!canEnable) return;
  await previewButton.click();
  const enabled = await page.waitForFunction(() => !!document.querySelector('iframe.khung-doc'), null, { timeout: 15000 }).then(() => true, () => false);
  thu(enabled, `${name}: bật thiết lập tạo khung xem trước`);
  if (!enabled) return;

  const frame = page.frameLocator('iframe.khung-doc');
  const guest = frame.locator('#btn-guest');
  await guest.waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
  if (await guest.isVisible().catch(() => false)) await guest.click();
  await page.waitForTimeout(500);
  const continueButton = frame.locator('#hen-mai .m-ok');
  if (await continueButton.count() && await continueButton.isVisible()) await continueButton.click();
  await frame.locator('#btn-menu').waitFor({ state: 'visible', timeout: 30000 });
  await frame.locator('#btn-menu').click();
  await frame.locator('[data-nav="screen-layout"]').click();
  const fullButton = frame.getByRole('button', { name: 'Dùng toàn bộ cửa sổ' });
  const canDisable = await fullButton.count() === 1;
  thu(canDisable, `${name}: thiết lập trong khung cho phép trở lại toàn cửa sổ`);
  if (!canDisable) return;
  await fullButton.click();
  const disabled = await page.waitForFunction(() => !document.querySelector('iframe.khung-doc'), null, { timeout: 15000 }).then(() => true, () => false);
  thu(disabled, `${name}: tắt thiết lập trở lại toàn cửa sổ`);
  const preference = await page.evaluate(() => localStorage.getItem('p2d.giao-dien.xem-truoc-phone'));
  thu(preference === '0', `${name}: lưu thiết lập tắt xem trước`);
}

const laptop = await openGame({ width: 1366, height: 768, dpr: 1, name: 'PC laptop 1366×768' });
if (laptop) {
  await checkViewport(laptop, 1366, 768, 0.9);
  await laptop.page.setViewportSize({ width: 1280, height: 720 });
  await checkViewport(laptop, 1280, 720, 0.9);
  await checkDesktopPreviewSetting(laptop);
  await laptop.ctx.close();
}

const desktop = await openGame({ width: 1920, height: 1080, dpr: 1, name: 'PC 1920×1080' });
if (desktop) {
  await checkViewport(desktop, 1920, 1080, 1);
  await desktop.ctx.close();
}

const phone = await openGame({ width: 390, height: 844, dpr: 3, mobile: true, name: 'Điện thoại dọc' });
if (phone) {
  await checkViewport(phone, 390, 844);
  await phone.page.setViewportSize({ width: 844, height: 390 });
  await checkViewport(phone, 844, 390, 0.72);
  await phone.page.setViewportSize({ width: 390, height: 844 });
  await checkViewport(phone, 390, 844);
  await phone.ctx.close();
}

thu(!errs.length, `không lỗi JavaScript${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
await browser.close();
server.close();
console.log(hong ? `\n${hong} mục HỎNG` : '\nĐạt hết');
process.exit(hong ? 1 : 0);
