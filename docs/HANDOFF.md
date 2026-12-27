# de-kuendigung 接手紀錄

## 施工前查核與適用條件

- 查核日期：2026-12-26（依 `AGENTS.md`、`webapp-kit/AGENTS.md`、`languages.md`、`publishing.md`、`docs/TASTE.md`）。
- 地區類別：**`(A)` 類硬法規／硬格式地區限定 App**，地區代碼 **`DE`**（Germany），公開清單標記 `data-region="DE"`。
- 介面語系豁免：依使用者授權與 `languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品 UI 與說明僅提供 `de`（德文）與 `en`（英文），其餘語系回退至 `en`。`tools/directory-names.json` 已填齊全部 18 語系公開名稱（註明德國 / Germany）。
- 目標裝置：全裝置（桌面端左右雙欄即時預覽＋列印，手機 `390×844` 單欄直覺操作、所有按鈕 ≥ `44×44px`）。
- 捷徑與多份安裝：支援 `#type=&date=&notice=&end=` 非個資期限參數分享；多份安裝各自保存本機草稿，不提供 Siri 捷徑。

## 預覽編號

- 本輪預覽／發布版本：`v001`（頁首顯示 `v001 · Beta by TaiOne`）。
- 已執行 `node tools/prepare-preview.mjs` 並同步產生 `offline.html`。

## 歷史版本

- 首版 `v001`，`history/index.json` 為 `[]`，`tools/blocked-versions.json` 為 `[]`。

## 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定 `https://peterkuo.github.io/de-kuendigung/` 及其 `index.html`，不含 URL 參數與任何使用者資料。

## 共用測試清單

- 已依 `webapp-kit` `publishing.md` 登記本機 `catalog.local` 並刷新。

## GitHub 公開目錄與頂端驗收

- `tools/directory-names.json` 已填妥全 18 語系名稱。
- 公開清單標記需求：**(A) 類硬地區限定 `data-region="DE"`**（已透過 `publish-app.mjs de-kuendigung --publish --queue` 投遞佇列）。

## 本機預覽、測試、建置及發布指令

```powershell
Set-Location C:\projects\webApp\de-kuendigung
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs de-kuendigung
node ../webapp-kit/tools/stability-smoke.mjs de-kuendigung
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址

- 儲存庫：`peterkuo/de-kuendigung`（public，`main` 根目錄部署 GitHub Pages）
- 正式網址：`https://peterkuo.github.io/de-kuendigung/`

## 已測項目與結果、實機待測項目

- 自動化驗證（全部 PASS）：
  - `node --test tools/verify.mjs`：20/20 tests PASS（含 18 語系 `directory-names.json` 驗證、`de`/`en` 介面與回退、§ 573c BGB／§ 309 Nr. 9 BGB／§ 56 Abs. 3 TKG／§ 11 VVG 假日與期限單元測試、SW 雙快取、GoatCounter 隱私隔離、離線單檔同步）。
  - `node ../webapp-kit/tools/stability-lint.mjs de-kuendigung --strict`：PASS（0 error, 0 warn）。
  - `node ../webapp-kit/tools/stability-smoke.mjs de-kuendigung`：PASS（5/5 gates：clean-load、corrupt-storage、viewports-overflow、offline-mode、rapid-clicks）。
  - 無頭 Edge CDP 端對端檢查：`1280×800` 與 `390×844` 零水平溢位、零遮擋、所有手機按鈕 ≥ 44px、分類切換／載入範例／重置＋4.5 秒 Undo／`localStorage` 重載還原／`file://offline.html` 皆 0 console/page error。
- 實機待測：實際列印 A4 紙本放入德國 DIN Lang / C6/5 視窗信封實體對位、iOS Safari / Android Chrome 主畫面安裝。

## 已知限制與下一步

- 目前僅計算德國全國聯邦國定假日（Neujahr、Karfreitag、Ostermontag、Tag der Arbeit、Christi Himmelfahrt、Pfingstmontag、Tag der Deutschen Einheit、1./2. Weihnachtstag），未含個別州（Bundesland）地方假日。
- 若未來欲移除 `Beta` 標記轉正式版，須通過 5 角色黑盒假人驗貨（`PERSONA-QA.md`）並確認是否補齊 18 語系介面翻譯。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
