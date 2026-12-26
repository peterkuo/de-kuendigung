# de-kuendigung 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes de-kuendigung`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護，不在多個專案重複改寫。
- App 交付內容修改後先核對 origin/main，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs de-kuendigung` 與 `node ../webapp-kit/tools/stability-smoke.mjs de-kuendigung`，確認離線檔與來源同步。
- 明確同意 Git 與 GH 後才依共用流程存檔並發布。使用 `node ../webapp-kit/tools/publish-app.mjs de-kuendigung --publish --queue` 發布並投遞公開目錄更新佇列。

## 本專案特有需求與已確認例外

- **地區類別與代碼**：**(A) 類硬法規／硬格式地區限定 App**，地區代碼（ISO 3166-1 alpha-2）為 **`DE`**，公開清單須標記 `data-region="DE"`。
- **介面語系豁免（Beta 期／(A) 類限定）**：依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品內文與說明 UI 只實作目標國母語（`de`）與英文（`en`），其餘瀏覽器語系安全回退至 `en`；信件正文依德國實務統一輸出正式德文 DIN 5008 Form B。公開清單用 `tools/directory-names.json` 仍維持完整 18 語系名稱（並註明適用德國）。
- **目前標記**：`v001 · Beta`（未經轉正前於頁首版號旁顯示 `v001 · Beta by TaiOne`，轉正移除 Beta 前須通過 5 角色黑盒假人驗貨並評估是否補齊 18 語系 UI）。
- **法規免責聲明**：涉及德國法定解約期限試算（§ 573c BGB、§ 309 Nr. 9 BGB、§ 56 Abs. 3 TKG、§ 11 VVG），於結果區與「？」說明頁清楚標示「僅供本機試算參考，非正式法律意見」及所依據法規與聯邦國定假日規則。
