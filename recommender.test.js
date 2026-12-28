'use strict';

const assert = require('assert');
const {
  SJTU_CANTEEN_WINDOWS,
  buildCommunityLinks,
  buildGlobalCommunityLinks
} = require('./data.js');
const { SJTU_3D_BUILDINGS } = require('./sjtu-buildings.js');
const {
  parseNaturalQuery,
  recommendWindows,
  pickBlindBox
} = require('./recommender.js');
const {
  MAP_WIDTH,
  MAP_HEIGHT,
  CAMPUS_LOCATIONS,
  CAMPUS_LANDMARKS,
  estimateRoute,
  renderCampusMapSvg
} = require('./campus-map.js');
const {
  CAMPUS_BOUNDS_WGS84,
  CAMPUS_POLYGON_WGS84,
  CAMPUS_ROTATION_DEG,
  REAL_CAMPUS_LOCATIONS,
  REAL_CAMPUS_LANDMARKS,
  wgs84ToGcj02,
  isInsideCampus,
  estimateRealRoute,
  formatRouteSteps,
  computeRotatedFitZoom,
  computeRouteBounds
} = require('./online-map.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('PASS:', name);
}

test('Dataset integrity: >=30 windows, 9 canteens, 3 dramaTag items, valid numbers', () => {
  assert(SJTU_CANTEEN_WINDOWS.length >= 30, 'Expected >= 30 windows');
  const canteens = new Set(SJTU_CANTEEN_WINDOWS.map(w => w.canteenShort));
  for (const required of ['一餐', '二餐', '三餐', '四餐', '五餐', '六餐', '七餐', '玉兰苑', '哈乐']) {
    assert(canteens.has(required), `Missing canteen: ${required}`);
  }
  const dramaItems = SJTU_CANTEEN_WINDOWS.filter(w => Boolean(w.dramaTag));
  assert.strictEqual(dramaItems.length, 3, 'Expected exactly 3 short-drama featured dishes');
  for (const w of SJTU_CANTEEN_WINDOWS) {
    assert(typeof w.priceMin === 'number' && typeof w.priceMax === 'number' && typeof w.priceAvg === 'number');
    assert(w.priceMin <= w.priceAvg && w.priceAvg <= w.priceMax, `Invalid price range on ${w.id}`);
    assert(Number.isInteger(w.spicyLevel) && w.spicyLevel >= 0 && w.spicyLevel <= 3, `Invalid spicyLevel on ${w.id}`);
  }
});

test('Natural language parser handles negation, budget, landmarks, period, payment, frog Easter egg', () => {
  const q1 = parseNaturalQuery('不要辣 不吃面 15块以内');
  assert.strictEqual(q1.negatedSpicy, true);
  assert.strictEqual(q1.maxSpicy, 0);
  assert(q1.excludedCategories.includes('面粉'));
  assert.strictEqual(q1.maxBudget, 15);

  const q2 = parseNaturalQuery('包图写完代码想吃夜宵');
  assert(q2.canteens.includes('一餐'));
  assert.strictEqual(q2.mealPeriod, '夜宵');

  const q3 = parseNaturalQuery('电院早八 微信支付 流动奶蛙');
  assert(q3.canteens.includes('五餐'));
  assert.strictEqual(q3.mealPeriod, '早餐');
  assert.strictEqual(q3.requiresExternalPay, true);
  assert.strictEqual(q3.easterEggFrog, true);
});

test('Browse mode (empty query) returns null matchPercent and puts 3 drama dishes first', () => {
  const res = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '' });
  assert.strictEqual(res.hasActiveQuery, false);
  assert.strictEqual(res.results.length, SJTU_CANTEEN_WINDOWS.length);
  assert.strictEqual(res.results[0].matchPercent, null);
  assert(res.results.slice(0, 3).every(r => Boolean(r.item.dramaTag)));
});

test('Scenario 1: 包图写完代码想吃麻辣烤鱼 -> Top 1 is 一餐烤鱼 (>=85%)', () => {
  const res = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '包图写完代码想吃麻辣烤鱼' });
  assert.strictEqual(res.topMatches[0].item.id, 'c1-grilled-fish');
  assert(res.topMatches[0].matchPercent >= 85, `Got ${res.topMatches[0].matchPercent}`);
});

test('Scenario 2: 早八在二餐想吃蛋堡 10块以内 -> Top 1 is 二餐蛋堡 (>=85%)', () => {
  const res = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '早八在二餐想吃蛋堡 10块以内' });
  assert.strictEqual(res.topMatches[0].item.id, 'c2-egg-burger');
  assert(res.topMatches[0].matchPercent >= 85, `Got ${res.topMatches[0].matchPercent}`);
});

test('Scenario 3: 午饭想吃二餐咖喱蛋包饭 -> Top 1 is 二餐咖喱蛋包饭 (>=85%)', () => {
  const res = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '午饭想吃二餐咖喱蛋包饭' });
  assert.strictEqual(res.topMatches[0].item.id, 'c2-curry-omurice');
  assert(res.topMatches[0].matchPercent >= 85, `Got ${res.topMatches[0].matchPercent}`);
});

test('Scenario 4: 不想吃辣 清淡 减脂 -> Top 3 all spicyLevel 0', () => {
  const res = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '不想吃辣 清淡 减脂' });
  const top3 = res.topMatches.slice(0, 3);
  assert.strictEqual(top3.length, 3);
  assert(top3.every(r => r.item.spicyLevel === 0), 'Top 3 should all be non-spicy');
  const maxNonSpicy = Math.max(...res.results.filter(r => r.item.spicyLevel === 0).map(r => r.matchPercent));
  const minSpicy2Plus = Math.max(...res.results.filter(r => r.item.spicyLevel >= 2).map(r => r.matchPercent));
  assert(maxNonSpicy > minSpicy2Plus, 'Non-spicy should clearly outrank spicy >= 2');
});

test('Scenario 5: 冬天和室友聚餐 寿喜锅 -> Top 1 is 七餐寿喜锅', () => {
  const res = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '冬天和室友聚餐 寿喜锅' });
  assert.strictEqual(res.topMatches[0].item.id, 'c7-sukiyaki');
});

test('Scenario 6: 校外朋友来玩 微信支付 鸡蛋灌饼 -> Top 1 is 玉兰饼家', () => {
  const res = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '校外朋友来玩 微信支付 鸡蛋灌饼' });
  assert.strictEqual(res.topMatches[0].item.id, 'yl-egg-pancake');
});

test('Scenario 7: Impossible/gibberish query -> no NaN, safe fallback', () => {
  const res = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: 'zxqvbnm 5块以内吃烤鱼' });
  assert(res.results.every(r => Number.isFinite(r.matchPercent)));
  assert(res.topMatches.length > 0 && res.topMatches.length <= SJTU_CANTEEN_WINDOWS.length);
});

test('Determinism: identical inputs produce identical rankings & percentages', () => {
  const a = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '二餐 麻辣香锅', maxBudget: 30 });
  const b = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '二餐 麻辣香锅', maxBudget: 30 });
  assert.deepStrictEqual(
    a.results.map(r => [r.item.id, r.matchPercent]),
    b.results.map(r => [r.item.id, r.matchPercent])
  );
});

test('Blind box handles empty array safely and returns valid item', () => {
  assert.strictEqual(pickBlindBox([]), null);
  const res = recommendWindows(SJTU_CANTEEN_WINDOWS, { text: '二餐 午饭' });
  const picked = pickBlindBox(res.topMatches, () => 0.15);
  assert(picked && res.topMatches.some(r => r.item.id === picked.item.id));
});

test('SVG map locations cover every canteen inside valid SJTU map bounds', () => {
  const canteens = new Set(SJTU_CANTEEN_WINDOWS.map(w => w.canteenShort));
  for (const c of canteens) {
    const loc = CAMPUS_LOCATIONS[c];
    assert(loc, `Missing map coordinates for ${c}`);
    assert(loc.x >= 0 && loc.x <= MAP_WIDTH, `Out-of-bounds x for ${c}`);
    assert(loc.y >= 0 && loc.y <= MAP_HEIGHT, `Out-of-bounds y for ${c}`);
  }
});

test('SVG route sanity: 包图 -> 一餐 is much closer than 包图 -> 七餐', () => {
  const near = estimateRoute('baotu', '一餐');
  const far = estimateRoute('baotu', '七餐');
  assert(near && far);
  assert(near.meters < far.meters, `Expected ${near.meters} < ${far.meters}`);
  assert.strictEqual(near.crossesRiver, false);
  assert.strictEqual(far.crossesRiver, true);
});

test('All SVG (landmark, canteen) route pairs return finite positive metrics', () => {
  for (const lm of CAMPUS_LANDMARKS) {
    for (const c of Object.keys(CAMPUS_LOCATIONS)) {
      const route = estimateRoute(lm.key, c);
      assert(route && Number.isFinite(route.meters) && route.meters > 0);
      assert(Number.isFinite(route.walkMins) && route.walkMins >= 1);
      assert(Number.isFinite(route.bikeMins) && route.bikeMins >= 1);
      assert(Array.isArray(route.points) && route.points.length >= 2);
      assert(typeof route.tip === 'string' && route.tip.length > 0);
    }
  }
});

test('renderCampusMapSvg outputs valid SVG with escaped target details', () => {
  const svg = renderCampusMapSvg({
    selectedCanteen: '一餐',
    selectedWindow: SJTU_CANTEEN_WINDOWS.find(w => w.id === 'c1-grilled-fish'),
    startKey: 'baotu',
    highlightedCanteens: ['一餐', '二餐'],
    zoomed: false
  });
  assert(svg.startsWith('<svg') && svg.endsWith('</svg>'));
  assert(svg.includes('特色烤鱼档口'));
  assert(svg.includes('一餐'));
});

test('Online real WGS-84 locations all lie inside SJTU Minhang campus bounds', () => {
  const canteens = new Set(SJTU_CANTEEN_WINDOWS.map(w => w.canteenShort));
  for (const c of canteens) {
    const loc = REAL_CAMPUS_LOCATIONS[c];
    assert(loc, `Missing real coordinates for ${c}`);
    assert(loc.lat >= CAMPUS_BOUNDS_WGS84.south && loc.lat <= CAMPUS_BOUNDS_WGS84.north, `Bad lat for ${c}`);
    assert(loc.lon >= CAMPUS_BOUNDS_WGS84.west && loc.lon <= CAMPUS_BOUNDS_WGS84.east, `Bad lon for ${c}`);
  }
});

test('wgs84ToGcj02 produces expected Shanghai GCJ-02 shift', () => {
  const wgs = { lat: 31.024741, lon: 121.426338 };
  const gcj = wgs84ToGcj02(wgs.lat, wgs.lon);
  const dLat = gcj.lat - wgs.lat;
  const dLon = gcj.lon - wgs.lon;
  assert(dLon > 0.001 && dLon < 0.008, `Unexpected dLon: ${dLon}`);
  assert(dLat > -0.004 && dLat < 0.002, `Unexpected dLat: ${dLat}`);
});

test('Real route sanity: 包图 -> 一餐 < 250m and 包图 -> 六餐 > 1200m', () => {
  const baotu = REAL_CAMPUS_LANDMARKS.find(l => l.key === 'baotu');
  const near = estimateRealRoute(baotu, '一餐');
  const far = estimateRealRoute(baotu, '六餐');
  assert(near && far);
  assert(near.meters < 250, `Expected near < 250m, got ${near.meters}`);
  assert(far.meters > 1200, `Expected far > 1200m, got ${far.meters}`);
});

test('isInsideCampus accepts 包图 and rejects Tiananmen Square', () => {
  assert.strictEqual(isInsideCampus(31.024741, 121.426338), true);
  assert.strictEqual(isInsideCampus(39.9087, 116.3975), false);
});

test('CAMPUS_POLYGON_WGS84 is a closed polygon matching CAMPUS_BOUNDS_WGS84', () => {
  assert(Array.isArray(CAMPUS_POLYGON_WGS84) && CAMPUS_POLYGON_WGS84.length >= 20);
  const first = CAMPUS_POLYGON_WGS84[0];
  const last = CAMPUS_POLYGON_WGS84[CAMPUS_POLYGON_WGS84.length - 1];
  assert.deepStrictEqual(first, last, 'Polygon must be closed');
  const lats = CAMPUS_POLYGON_WGS84.map(p => p[0]);
  const lons = CAMPUS_POLYGON_WGS84.map(p => p[1]);
  assert(Math.abs(Math.min(...lats) - CAMPUS_BOUNDS_WGS84.south) < 0.0005);
  assert(Math.abs(Math.max(...lats) - CAMPUS_BOUNDS_WGS84.north) < 0.0005);
  assert(Math.abs(Math.min(...lons) - CAMPUS_BOUNDS_WGS84.west) < 0.0005);
  assert(Math.abs(Math.max(...lons) - CAMPUS_BOUNDS_WGS84.east) < 0.0005);
});

test('CAMPUS_ROTATION_DEG and computeRotatedFitZoom align SJTU campus cleanly', () => {
  assert(CAMPUS_ROTATION_DEG > 18 && CAMPUS_ROTATION_DEG < 21, `Unexpected angle: ${CAMPUS_ROTATION_DEG}`);
  const z = computeRotatedFitZoom(920, 520);
  assert(Number.isFinite(z) && z >= 14.5 && z <= 17.5, `Unexpected zoom: ${z}`);
});

test('All 34 windows include Shuiyuan and Xiaohongshu review summaries', () => {
  for (const w of SJTU_CANTEEN_WINDOWS) {
    assert(typeof w.shuiyuanTip === 'string' && w.shuiyuanTip.length > 4, `Missing shuiyuanTip on ${w.id}`);
    assert(typeof w.xhsTip === 'string' && w.xhsTip.length > 4, `Missing xhsTip on ${w.id}`);
  }
});

test('Community search link builders produce valid encoded URLs', () => {
  const fish = SJTU_CANTEEN_WINDOWS.find(w => w.id === 'c1-grilled-fish');
  const links = buildCommunityLinks(fish);
  assert(links.shuiyuan.startsWith('https://shuiyuan.sjtu.edu.cn/search?q='));
  assert(links.xiaohongshu.startsWith('https://www.xiaohongshu.com/search_result?keyword='));
  assert(links.xiaohongshuApp.startsWith('xhsdiscover://search/result?keyword='));
  assert(links.xiaohongshuWebFallback.startsWith('https://www.baidu.com/s?wd='));
  assert(typeof links.xhsQuery === 'string' && links.xhsQuery.length > 0);
  assert(links.dianping.startsWith('https://www.dianping.com/search/keyword/'));
  assert(links.amapNav.startsWith('https://uri.amap.com/search?keyword='));
  const gLinks = buildGlobalCommunityLinks('烤鱼');
  assert(gLinks.shuiyuan.includes(encodeURIComponent('烤鱼')));
  assert(gLinks.xiaohongshu.includes(encodeURIComponent('烤鱼')));
  assert(gLinks.xiaohongshuApp.startsWith('xhsdiscover://search/result?keyword='));
  assert(gLinks.xiaohongshuWebFallback.startsWith('https://www.baidu.com/s?wd='));
  assert(typeof gLinks.xhsQuery === 'string' && gLinks.xhsQuery.includes('烤鱼'));
});

test('SJTU_3D_BUILDINGS GeoJSON includes 3D building footprints for all 9 canteens', () => {
  assert.strictEqual(SJTU_3D_BUILDINGS.type, 'FeatureCollection');
  assert(SJTU_3D_BUILDINGS.features.length >= 20);
  const foundCanteens = new Set(
    SJTU_3D_BUILDINGS.features
      .filter(f => f.properties && f.properties.kind === 'canteen')
      .map(f => f.properties.canteenShort)
  );
  for (const c of ['一餐', '二餐', '三餐', '四餐', '五餐', '六餐', '七餐', '玉兰苑', '哈乐']) {
    assert(foundCanteens.has(c), `Missing 3D building footprint for ${c}`);
  }
});

test('formatRouteSteps builds concise road-by-road guidance', () => {
  const s = formatRouteSteps([
    { name: '光宪路' },
    { name: '光宪路' },
    { name: '', maneuver: { type: 'turn' } },
    { name: '南洋南路' },
    { name: '', maneuver: { type: 'roundabout' } },
    { name: '文俊路' }
  ]);
  assert.strictEqual(s, '沿 光宪路 → 南洋南路 → 大转盘 → 文俊路 抵达');
  assert.strictEqual(formatRouteSteps([]), '沿校内步行道直达');
});

test('computeRouteBounds encompasses start, dest, and intermediate route points', () => {
  const baotu = REAL_CAMPUS_LANDMARKS.find(l => l.key === 'baotu');
  const yican = REAL_CAMPUS_LOCATIONS['一餐'];
  const curve = [
    [121.4255, 31.0249],
    [121.4278, 31.0238]
  ];
  const bbox = computeRouteBounds(baotu, yican, curve);
  assert(bbox && bbox.length === 2);
  const [[minLon, minLat], [maxLon, maxLat]] = bbox;
  assert(minLon <= 121.4255 && maxLon >= 121.4278);
  assert(minLat <= 31.0238 && maxLat >= 31.0249);
  assert(minLon <= baotu.lon && maxLon >= yican.lon);
});

test('computeRouteBounds pads identical or very close points to a valid non-zero box', () => {
  const baotu = REAL_CAMPUS_LANDMARKS.find(l => l.key === 'baotu');
  const bbox = computeRouteBounds(baotu, baotu);
  assert(bbox && bbox.length === 2);
  const [[minLon, minLat], [maxLon, maxLat]] = bbox;
  assert(maxLon > minLon && (maxLon - minLon) >= 0.0005 - 1e-9);
  assert(maxLat > minLat && (maxLat - minLat) >= 0.0005 - 1e-9);
});

console.log(`\nALL ${passed} TESTS PASSED`);
