import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tnItemCfg } from './ky-cfg.mjs';

const read = f => JSON.parse(readFileSync(`data/${f}`, 'utf8'));
const cfg = tnItemCfg(read);
const sql = readFileSync('supabase/migrations/20261202040000_p2d_ruong_tien_ngoc.sql', 'utf8');
const fn = sql.slice(sql.indexOf('create or replace function public.p2d_doi_ruong_tn'), sql.indexOf('revoke all on function public.p2d_doi_ruong_tn'));
const embedded = sql.match(/values\s*\('tn_item', '(\{[^']*\})'::jsonb\)/);
const gradeSql = readFileSync('supabase/migrations/20261202050000_p2d_ruong_thuong_co_dong.sql', 'utf8');
const lineTiers = read('items.json').line_tiers.list;

assert.ok(embedded, 'migration must embed the generated server equipment allowlist');
assert.deepEqual(JSON.parse(embedded[1]), cfg, 'server chest config must match game data');
assert.equal(cfg.realms * cfg.layers - 1, 80, 'the current valid equipment level ceiling is 80');
assert.ok(cfg.rarities.indexOf('thuong-co') > cfg.rarities.indexOf('tien'), 'rarity order must include both equipment chests');
assert.equal(cfg.line_pham_k, read('items.json').line_tiers.pham_k, 'rarity weighting must use the canonical line tier factor');
assert.equal(lineTiers.at(-1).name, 'Thượng Cổ', 'the highest line tier must remain Thượng Cổ');

assert.match(fn, /v_nv\.canh_gioi\s*\*\s*\(v_item_cfg ->> 'layers'\)::integer\s*\+\s*v_nv\.tang\s*-\s*1/,
  'item level must come from the authoritative server columns');
assert.doesNotMatch(fn, /v_nv\.data\s*->\s*'(?:realm|layer)'/,
  'client JSON must not override the server-side cultivation level');
assert.match(fn, /v_nv\.canh_gioi\s*>=\s*\(v_item_cfg ->> 'realms'\)::integer/);
assert.match(fn, /v_nv\.tang\s*>\s*\(v_item_cfg ->> 'layers'\)::integer/);
assert.match(fn, /v_level\s*>\s*\(\(v_item_cfg ->> 'realms'\)::integer \* \(v_item_cfg ->> 'layers'\)::integer\) - 1/,
  'the RPC must reject a level above the valid maximum');
assert.match(fn, /v_rarity_idx\s*\*\s*\(n - 1\)/,
  'rarity must bias line-tier weights by the zero-based rarity and tier indexes');
const gradeAnchor = gradeSql.match(/anchor text := \$anchor\$([\s\S]*?)\$anchor\$;/);
const gradeReplacement = gradeSql.match(/replacement text := \$replacement\$([\s\S]*?)\$replacement\$;/);
assert.ok(gradeAnchor && gradeReplacement, 'the tier migration must declare its guarded patch');
assert.equal(fn.split(gradeAnchor[1]).length - 1, 1,
  'the tier migration must patch exactly the expected existing selection block');
const patchedFn = fn.replace(gradeAnchor[1], gradeReplacement[1]);
assert.notEqual(patchedFn, fn, 'the tier migration patch must apply to the current chest RPC');
assert.match(patchedFn, /if v_rarity = 'thuong-co' then[\s\S]*?v_tier := jsonb_array_length\(v_cfg -> 'mau'\) - 1;[\s\S]*?else[\s\S]*?v_tier := public\.p2d_ky_boc\(array\(/,
  'the Thượng Cổ chest must force the first stat line to the highest configured tier');
assert.match(fn, /v_lines := jsonb_build_array\(v_line\)/,
  'a chest item must start with exactly one stat line');
assert.match(fn, /v_slot := public\.p2d_ky_boc\(array\(select x::numeric from jsonb_array_elements_text\(v_cfg -> 'cap_w'\)/,
  'the item must keep its existing random line cap so extra lines still require Tẩy Luyện');
assert.equal(patchedFn.match(/v_lines := jsonb_build_array\(v_line\)/g)?.length, 1,
  'the tier patch must preserve exactly one initial stat line');
assert.match(patchedFn, /v_slot := public\.p2d_ky_boc\(array\(select x::numeric from jsonb_array_elements_text\(v_cfg -> 'cap_w'\)/,
  'the tier patch must preserve the independent random line-cap roll');
assert.match(fn, /v_result := public\.p2d_ky_dong\(/, 'the server must sign the generated item');
assert.match(fn, /jsonb_set\(v_nv\.data, '\{bag\}', v_bag \|\| jsonb_build_array\(v_result\)\)/,
  'the signed item must be stored in the server save as part of the purchase');
assert.ok(fn.indexOf("raise exception 'tui_qua_day'") < fn.indexOf('v_tn := v_nv.tien_ngoc - v_price'),
  'a full equipment bag must reject the purchase before charging Tiên Ngọc');
assert.match(sql, /p_ma in \(''ruong-dia'', ''ruong-thuong-co''\)[\s\S]*dung_ham_rieng/,
  'legacy client-generated chest purchases must be blocked');
assert.match(sql, /grant execute on function public\.p2d_doi_ruong_tn\(text, text\) to authenticated/);

const topup = readFileSync('src/game/topup.js', 'utf8');
assert.match(topup, /k\.buyGear\(id, khoa\)/, 'the client must use the server-generated purchase RPC');
assert.doesNotMatch(topup, /p2d_luu|allowance|han_muc/,
  'the chest purchase path must not alter ordinary new-item allowance rules');

console.log('ruong-tien-ngoc: ok');
