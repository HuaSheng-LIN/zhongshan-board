# 看板原始檔與建置

- `src.html`：看板原始檔（值班台、電視、手機版共用同一份）。
- `xlsx.full.min.js`：SheetJS（讀取 Excel），建置時嵌入 `<!--XLSX-->` 位置。
- `build.py`：建置程式。
  - `python3 src/build.py staging`：產生測試版 `staging/index.html`、`staging/m/`。
  - `python3 src/build.py prod`：產生正式版 `index.html`、`m/`。
- `emblem.svg`：標題列消防徽（白底圓形＋金邊），已以 data URI 嵌入 src.html；更換時需重新嵌入。
- `tests/`：瀏覽器自動測試（Playwright）。先在專案根目錄執行 `python3 -m http.server 8765`，再執行 `node src/tests/<檔名>.js`。

修改流程：改 `src.html` → 更新 `APP_VER` → `build.py staging` 測試 → 驗收後 `build.py prod`。
2026/12/9 由已部署檔案還原（原暫存環境遺失），還原結果除版本雜湊外與 v1.57 完全一致。

天氣：看板向「天氣中繼站」（獨立 Apps Script，程式在 `apps-script/Weather.gs`）讀取，網址寫在 src.html 的 `WX_URL`。
