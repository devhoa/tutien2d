// Tỉ lệ của món may rủi trong quầy Tiên Ngọc (data/topup.json → odds), tính thẳng từ data/items.json
// theo đúng cách game bốc đồ (items.js: rollItem, rollGem) để con số công bố luôn khớp với thật.
const pct = x => (x * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%';

export function giveOdds(data, give) {
  const O = data.topup.odds, items = data.items, out = [];
  if (give.item) {
    const rars = items.rarities.slice(Math.max(0, items.rarities.findIndex(r => r.id === give.item)));
    const sum = rars.reduce((a, r) => a + r.weight, 0);
    const exactRare = sum === 0 ? items.rarities.find(r => r.id === give.item) : null;
    out.push(O.rarity.replace('{list}', exactRare ? `${exactRare.name} 100%` : rars.map(r => `${r.name} ${pct(r.weight / sum)}`).join(', ')));
    const n = Object.values(items.bases).filter(b => !b.set && !b.dv && !b.chi_roi).length;   // đồ Đạo Vận không rơi ngẫu nhiên; chi_roi: món chỉ rơi khi đánh quái, máy chủ không bốc cho rương / triệu hồi (p2d_ht_cfg.bases)
    const T = give.tier != null && items.line_tiers?.list?.[give.tier];   // rương định sẵn màu dòng (rương Tiên phẩm)
    out.push(O.base.replace('{n}', n).replace('{p}', pct(1 / n)), T && O.tier ? O.tier.replace('{name}', T.name) : O.lines);
  }
  if (give.gem) {
    const types = Object.values(items.gems.types);
    out.push(O.gem.replace('{list}', types.map(t => `${t.name} ${pct(1 / types.length)}`).join(', ')));
  }
  if (give.gem_level) {
    const types = Object.values(items.gems.types);
    out.push(O.gem_level.replace('{lv}', give.gem_level).replace('{list}', types.map(t => `${t.name} ${pct(1 / types.length)}`).join(', ')));
  }
  if (give.phap_bao_grade) {
    const types = Object.values(data['phap-bao'].types);
    out.push(O.phap_bao.replace('{grade}', data['phap-bao'].grades.find(g => g.id === give.phap_bao_grade)?.name || give.phap_bao_grade).replace('{p}', pct(1 / types.length)));
  }
  return out.length ? `${O.head} ${out.join('; ')}.` : '';
}
