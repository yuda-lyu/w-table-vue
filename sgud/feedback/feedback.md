# 回饋

任務結束時對自有套件、全域技能、全域設定之調整與抽提提案;一條一列,只增不改,處置結果另記一列並寫明承接哪一列.

| # | 日期 | 類別 | 對象 | 內容 | 依據 |
|---|---|---|---|---|---|
| 1 | 2026-12-27 | 自有套件 | wsemi `domDetect`(w-component-vue `v-domresize`) | 元素之寬或高為 0 時不發出任何事件(含 `resizeWithWindow` 之視窗縮放),使用端無法得知「由有高度變為 0」與「一直為 0 而視窗已縮放」.以某區塊之高度推算另一區塊尺寸者,該區塊內容全部關閉時即不再重算,且沒有任何訊息.建議增選項(預設不變)使寬大於 0 而高為 0 者亦發出,或於 JSDoc 之已知限制提醒.本套件現以 1px 墊高加負外距避開 | `node_modules/wsemi/src/domDetect.mjs:155`(`isShown`)、`:326`、`:506`;wsemi 1.9.127;`test/e2e-tableCallbackHeight.test.mjs` EH1～EH5 於墊高改為 0 時全紅 |
| 2 | 2026-12-27 | 自有套件 | w-aggrid-vue | 使用端回呼拋錯之處置不一致:`kpCellFormat`、`kpRowStyle` 拋錯時整張表不顯示(停在透明度 0),`genRowsPinnTop` 回傳非陣列時主控台記 `allData.forEach is not a function` 而表格照常,`kpHeadSortMethod` 忘記回傳時靜默不排序.建議比照上傳、下載之回呼檢查回傳型別,並以固定文字提示是哪個選項 | w-aggrid-vue 2.1.104,以本套件掛載實測(正常、忘記回傳、回傳字串、拋錯、非同步各一次) |
| 3 | 2026-12-27 | 自有套件 | w-package-tools-e2e 或 w-package-tools | 「於 node 直接載入 `.vue`(`vue/compiler-sfc` 加 `module.registerHooks`)供單元測試與變異檢查」已於本套件、w-plot-vue、w-geo-vue 各有一份 `test/tools/loadVue.mjs`;「自 `src` 臨時打包供 e2e(限制堆積之子行程)」亦有兩個套件各一份 `srcDist.mjs`.建議抽提為共用函數 | 三套件之 `test/tools/loadVue.mjs`;`test/tools/srcDist.mjs`、`test/tools/buildSrc.mjs` |
| 4 | 2026-12-30 | 自有套件 | w-aggrid-vue `downloadData`、`downloadDisplayData` | 檔名只在完全不含「.」時補 `.xlsx`,`'a.b'` 存出之檔沒有 Excel 之副檔名,無法直接開啟.建議改為未以 `.xlsx` 結尾(不分大小寫)即補上;本套件現於交出前自行補上 | w-aggrid-vue 2.1.109 `src/components/WAggridVue.vue` 之 `fileName.indexOf('.') < 0`;`test/e2e-tableData.test.mjs` ED26 |
| 5 | 2026-12-30 | 自有套件 | w-aggrid-vue `opt.rowChecked` | 換數據、欄位、隱藏欄或固定欄時勾選立即清空,而 `rowChecked([])` 之通知晚一個 macrotask;使用端以 `rowChecked` 之內容作刪除對象者,其間之操作會用到前一張表之列.建議於換數據時同步通知,或於 JSDoc 寫明通知較晚、使用端換表時應自行清空 | w-aggrid-vue 2.1.109,真瀏覽器實測;`test/unit-tableEdit.test.mjs` TB1 |
| 6 | 2026-12-30 | 自有套件 | w-package-tools-e2e | 「以兩份 umd 開啟 `test-html/` 全部頁面,逐頁執行同一組操作(編輯、勾選、刪除、新增、排序、過濾、下載、存檔),逐步比對畫面文字、版面與下載內容」為各元件套件升版、重構時之共同需要,本輪以臨時程式完成.建議抽提為共用函數:給頁面夾、兩份 umd 與操作函數,回傳逐頁逐步之差異 | 本輪比對 33 頁;各元件套件皆以 `w-package-tools` 產生同一結構之 `test-html/` |
| 7 | 2026-12-31 | 處置 | 承接 #1～#6 | #1 收,由 wsemi 評估加選項;#2、#4、#5 收,由 w-aggrid-vue 下次改版處理;#3、#6 收,併入測試工具之共用函數評估(與其他 Vue 套件同批).本套件不需再動作,相依升版後可移除自行補 `.xlsx` 之一處 | 主控裁定 |
| 8 | 2027-01-02 | 處置 | 承接 #2 | 已修:w-aggrid-vue 2.1.110 起 `kpCellFormat`、`kpRowStyle`、`genRowsPinnTop` 等回呼拋錯或回傳不合約定者,表格照常顯示並以固定文字提示選項名一次;`genRowsPinnBottom` 晚於 2.1.110 起同此.`kpHeadSortMethod` 忘記回傳時仍靜默不排序,未處理 | w-aggrid-vue 之 README〈Breaking changes〉;以本套件掛載其晚於 2.1.110 之原始碼實測 |
| 9 | 2027-01-02 | 處置 | 承接 #4 | 已修:w-aggrid-vue 2.1.110 起檔名未以 `.xlsx` 結尾(不分大小寫)即補上;本套件自行補上之處已移除 | `test/e2e-tableData.test.mjs` ED26 於移除後照綠 |
| 10 | 2027-01-02 | 處置 | 承接 #5 | 結案,以文件處理:w-aggrid-vue 之 JSDoc 與 README 已寫明只在列陣列換新或 `filterall` 改變時清空勾選,且 `rowChecked([])` 之呼叫晚於該次更新,使用端須自行清空.本套件重建時自行清空 `rowsSelect`(R02),照舊保留 | w-aggrid-vue 2.1.110 之 README〈用法〉;`sgud/exp/experience.md` 第二節首條 |
