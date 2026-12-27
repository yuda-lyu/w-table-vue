# 回饋

任務結束時對自有套件、全域技能、全域設定之調整與抽提提案;一條一列,只增不改,處置結果另記一列並寫明承接哪一列.

| # | 日期 | 類別 | 對象 | 內容 | 依據 |
|---|---|---|---|---|---|
| 1 | 2026-12-27 | 自有套件 | wsemi `domDetect`(w-component-vue `v-domresize`) | 元素之寬或高為 0 時不發出任何事件(含 `resizeWithWindow` 之視窗縮放),使用端無法得知「由有高度變為 0」與「一直為 0 而視窗已縮放」.以某區塊之高度推算另一區塊尺寸者,該區塊內容全部關閉時即不再重算,且沒有任何訊息.建議增選項(預設不變)使寬大於 0 而高為 0 者亦發出,或於 JSDoc 之已知限制提醒.本套件現以 1px 墊高加負外距避開 | `node_modules/wsemi/src/domDetect.mjs:155`(`isShown`)、`:326`、`:506`;wsemi 1.9.127;`test/e2e-tableCallbackHeight.test.mjs` EH1～EH5 於墊高改為 0 時全紅 |
| 2 | 2026-12-27 | 自有套件 | w-aggrid-vue | 使用端回呼拋錯之處置不一致:`kpCellFormat`、`kpRowStyle` 拋錯時整張表不顯示(停在透明度 0),`genRowsPinnTop` 回傳非陣列時主控台記 `allData.forEach is not a function` 而表格照常,`kpHeadSortMethod` 忘記回傳時靜默不排序.建議比照上傳、下載之回呼檢查回傳型別,並以固定文字提示是哪個選項 | w-aggrid-vue 2.1.104,以本套件掛載實測(正常、忘記回傳、回傳字串、拋錯、非同步各一次) |
| 3 | 2026-12-27 | 自有套件 | w-package-tools-e2e 或 w-package-tools | 「於 node 直接載入 `.vue`(`vue/compiler-sfc` 加 `module.registerHooks`)供單元測試與變異檢查」已於本套件、w-plot-vue、w-geo-vue 各有一份 `test/tools/loadVue.mjs`;「自 `src` 臨時打包供 e2e(限制堆積之子行程)」亦有兩個套件各一份 `srcDist.mjs`.建議抽提為共用函數 | 三套件之 `test/tools/loadVue.mjs`;`test/tools/srcDist.mjs`、`test/tools/buildSrc.mjs` |
