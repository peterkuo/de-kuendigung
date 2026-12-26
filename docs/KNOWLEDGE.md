# de-kuendigung 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `de-kuendigung` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 為德國居住、租屋與日常生活合約（租屋、健身房、電信網路、保險）提供**零上傳、本機計算德國法定解約期限並輸出符合 DIN 5008 Form B 視窗信封格式**的正式解約信工具，省去手動查日曆與排版對齊苦工。

### 🏛️ 不可動憲法原則
- **地區定位 (A) 類硬地區限定 (`DE`)**：公開清單標記 `data-region="DE"`；介面 UI 採「`de` 德文＋`en` 英文，其餘語系回退 `en`」之 Beta 豁免，公開清單名稱 (`tools/directory-names.json`) 維持全 18 語系。
- **隱私零上傳與防個資分享**：所有姓名、地址、合約編號僅留本機 `localStorage`；「分享期限」僅帶入非個資的合約類型、收件日與期限摘要。
- **法規免責**：結果區與說明頁固定標示「僅供本機試算參考，非正式法律意見」，明列依據條文與聯邦國定假日前提。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-26`：「Calculates German statutory notice deadlines (BGB 3-month lease, gym, telecom, insurance) and outputs a print-ready DIN 5008 formal letter aligned for German window envelopes (Fensterbriefumschlag).」
- `2026-12-26`：「介面語系：依 webapp-kit/languages.md『(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款』，產品內文 UI 只做目標國母語（de）＋英文（en），其餘語系安全回退至 en 或 de。」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-26`｜德國租屋第 3 個工作日算法（BGH VIII ZR 206/04）｜德國週六計入 Werktag，且第 3 個工作日落於週六時**不**依 § 193 BGB 順延到週一；只排除週日與國定假日｜目前計入全國統一聯邦假日（含復活節浮動假日計算），未單獨區分各邦（Bundesland）地方假日，已在免責提示告知用戶自行留意州假日。
- `2026-12-26`｜歷史封存相容限制（`history.mjs`）｜`fixedHTML()` 會對 `offline.html` 掃描 `localStorage` 與 `href=`/`src=`：所有儲存呼叫只能使用 `localStorage.getItem/setItem/removeItem(...)`，不得出現裸 `localStorage` 或 `localStorage.clear()`，且唯一允許的外部連結僅 `#feedback`。
- `2026-12-26`｜DIN 5008 Form B 螢幕縮放與列印一致｜螢幕上 `.din-sheet` 固定 `210mm × 297mm` 並由 `ResizeObserver` 依容器寬度計算 `transform: scale(...)`，避免手機 390px 水平溢位；列印時 `@media print` 解除縮放與視窗框線，直接輸出 1:1 A4。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-26`｜將純日期與法規計算抽離為 `calc.js`｜使用純 UTC 整數年月日時算避免跨時區／日光節約時間差一天，且便於 `verify.mjs` 單元測試並自動內嵌進 `offline.html`。

### 踩坑與解法（防重踩）
- （暫無）

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-26`｜不整合即時線上郵寄或電子簽章 API｜維持 100% 純靜態零上傳與德國租屋 § 568 BGB 紙本親筆簽名規定。

## 📥 第四層：近期討論收件區（待壓縮）

- `2026-12-26`｜完成 `v001 · Beta` 初版建置、單元測試、`stability-lint`、`stability-smoke` 與公開投遞準備。
