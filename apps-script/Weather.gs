/**
 * 中山分隊勤務看板 ─ 天氣中繼站（獨立的 Google Apps Script 專案，與同步用的中繼站分開）
 *
 * 功能：向中央氣象署開放資料取得「新竹市北區」一週天氣預報與新竹市天氣特報，
 *       整理成看板用的小份資料，快取 30 分鐘（不論多少台看板來讀，每 30 分鐘最多向氣象署查一次）。
 *
 * 安裝：
 *   1. 到 script.google.com 新增專案，命名「中山看板天氣」，把本檔內容整份貼上（取代原本的 Code.gs 內容）。
 *   2. 左側齒輪「專案設定」→ 最下方「指令碼屬性」→ 新增屬性：名稱 CWA_KEY，值＝氣象署授權碼（CWA-…）。
 *      ※ 授權碼只放在這裡，不要寫進程式碼、不要貼到 GitHub 或對話中。
 *   3. 上方選 test 函式 →「執行」→ 依提示授權 → 下方「執行記錄」應看到 7 天的天氣。
 *   4. 右上「部署」→「新增部署作業」→ 類型「網頁應用程式」→ 執行身分「我」、存取權「所有人」→ 部署，複製網址。
 *   日後修改程式：「部署」→「管理部署作業」→ 編輯 → 版本選「新版本」→ 部署（網址不變）。
 *
 * 讀取：網址?action=wx   → {at, town, days:[{d:'2026-12-24', wx:'多雲', hi:21, lo:16, pop:20}], warn:['低溫特報']}
 *       網址?action=raw  → 氣象署原始資料的前一小段（檢查格式用，不含授權碼）
 */
const COUNTY = '新竹市';
const TOWN = '北區';
const DS_WEEK = 'F-D0047-055';   // 鄉鎮天氣預報－新竹市未來 1 週
const DS_WARN = 'W-C0033-001';   // 天氣特報－各縣市目前的警特報
const API = 'https://opendata.cwa.gov.tw/api/v1/rest/datastore/';
const CACHE_SEC = 1800;

function doGet(e) {
  const a = (e && e.parameter && e.parameter.action) || 'wx';
  if (a === 'raw') return out_(rawSample_());
  return out_(getWx_());
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function key_() {
  const k = PropertiesService.getScriptProperties().getProperty('CWA_KEY');
  if (!k) throw new Error('尚未設定指令碼屬性 CWA_KEY');
  return k.trim();
}

function cwa_(ds, extra) {
  const url = API + ds + '?Authorization=' + encodeURIComponent(key_()) + '&format=JSON' + (extra || '');
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error(ds + ' HTTP ' + r.getResponseCode());
  return JSON.parse(r.getContentText());
}

function getWx_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('wx');
  if (hit) return JSON.parse(hit);
  const props = PropertiesService.getScriptProperties();
  let o;
  try {
    o = { at: new Date().toISOString(), town: COUNTY + TOWN, days: parseWeek_(cwa_(DS_WEEK), TOWN), warn: [] };
    if (!o.days.length) throw new Error('找不到' + TOWN + '的預報資料');
    try { o.warn = parseWarn_(cwa_(DS_WARN), COUNTY); } catch (err) { o.warnErr = String(err.message || err); }
    props.setProperty('LAST', JSON.stringify(o));
  } catch (err) {
    // 氣象署暫時連不上：回傳上一次成功的資料（看板會顯示「天氣更新於…」）
    const last = props.getProperty('LAST');
    o = last ? JSON.parse(last) : { days: [], warn: [] };
    o.err = String(err.message || err);
  }
  cache.put('wx', JSON.stringify(o), o.err ? 300 : CACHE_SEC);
  return o;
}

// ---- 解析（同時支援氣象署新、舊兩種欄位格式）----
function pick_(o, keys) { for (const k of keys) if (o && o[k] != null) return o[k]; return undefined; }
function num_(v) { const n = parseFloat(v); return isNaN(n) ? null : n; }

function firstVal_(t, keys) {
  const vs = pick_(t, ['ElementValue', 'elementValue', 'parameter']) || [];
  const arr = Array.isArray(vs) ? vs : [vs];
  for (const v of arr) {
    if (v == null) continue;
    if (typeof v !== 'object') return v;
    const x = pick_(v, keys.concat(['value', 'parameterName']));
    if (x != null && x !== '') return x;
  }
  return undefined;
}

function parseWeek_(j, town) {
  const recs = j.records || {};
  const L = [];
  (pick_(recs, ['Locations', 'locations']) || []).forEach(g => (pick_(g, ['Location', 'location']) || []).forEach(x => L.push(x)));
  const loc = L.find(x => pick_(x, ['LocationName', 'locationName']) === town);
  if (!loc) return [];
  const els = pick_(loc, ['WeatherElement', 'weatherElement']) || [];
  const EL = {
    hi: { names: ['最高溫度', 'MaxT'], keys: ['MaxTemperature'] },
    lo: { names: ['最低溫度', 'MinT'], keys: ['MinTemperature'] },
    pop: { names: ['12小時降雨機率', 'PoP12h'], keys: ['ProbabilityOfPrecipitation'] },
    wx: { names: ['天氣現象', 'Wx'], keys: ['Weather'] },
  };
  const day = {};
  const D = d => (day[d] = day[d] || { d, hi: null, lo: null, pop: null, wx: '', wxDay: false });
  Object.keys(EL).forEach(f => {
    const el = els.find(e => EL[f].names.indexOf(pick_(e, ['ElementName', 'elementName'])) >= 0);
    if (!el) return;
    (pick_(el, ['Time', 'time']) || []).forEach(t => {
      const st = String(pick_(t, ['StartTime', 'startTime', 'DataTime', 'dataTime']) || '');
      if (st.length < 13) return;
      const d = st.slice(0, 10), h = parseInt(st.slice(11, 13), 10), isDay = h >= 6 && h < 18;
      const v = firstVal_(t, EL[f].keys), o = D(d);
      if (f === 'wx') { if (v && (!o.wx || (isDay && !o.wxDay))) { o.wx = String(v); o.wxDay = isDay; } return; }
      const n = num_(v);
      if (n == null) return;
      if (f === 'hi') o.hi = o.hi == null ? n : Math.max(o.hi, n);
      if (f === 'lo') o.lo = o.lo == null ? n : Math.min(o.lo, n);
      if (f === 'pop') o.pop = o.pop == null ? n : Math.max(o.pop, n);
    });
  });
  return Object.keys(day).sort().map(k => { const o = day[k]; delete o.wxDay; return o; });
}

function parseWarn_(j, county) {
  const out = [];
  const walk = (x, inCounty) => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { x.forEach(y => walk(y, inCounty)); return; }
    const nm = pick_(x, ['locationName', 'LocationName']);
    const here = nm != null ? nm === county : inCounty;
    const ph = pick_(x, ['phenomena', 'Phenomena']), sg = pick_(x, ['significance', 'Significance']);
    if (here && ph) { const w = String(ph) + String(sg || ''); if (out.indexOf(w) < 0) out.push(w); }
    Object.keys(x).forEach(k => walk(x[k], here));
  };
  walk(j.records || j, false);
  return out;
}

function rawSample_() {
  try {
    const j = cwa_(DS_WEEK);
    return { ok: true, sample: JSON.stringify(j).slice(0, 3000) };
  } catch (err) { return { ok: false, err: String(err.message || err) }; }
}

// 在編輯器手動執行：確認授權碼與解析結果
function test() {
  CacheService.getScriptCache().remove('wx');
  Logger.log(JSON.stringify(getWx_(), null, 1));
}
