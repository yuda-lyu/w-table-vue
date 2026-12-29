# w-table-vue 現況

本套件為可增刪列、編輯與Excel上傳下載之Vue2表格元件(`w-table-edit`).本檔只記現況,過程與教訓見 `sgud/exp/experience.md`.

## 功能與狀態

測試檔代號:U = `test/unit-tableEdit.test.mjs`,D = `test/e2e-tableData.test.mjs`,H = `test/e2e-tableCallbackHeight.test.mjs`.

| 功能 | 狀態 | 規則 | 測試 |
|---|---|---|---|
| 載入數據與欄位(`opt.keys`、`opt.kpHead`、`hideIds`) | 完成 | R01、R02 | D ED2 |
| 未給 `opt.keys` 時取全部列之欄位聯集 | 完成 | R05 | U UK1～UK4、D ED1 |
| 儲存格文字原樣顯示(不解析為 HTML) | 完成 | R06 | D ED18 |
| 名稱與說明之顯示與編輯 | 完成 | — | D ED2～ED4 |
| 新增列(`opt.beforeAddRow`) | 完成 | R03 | U AR1～AR4、D ED6、H EC2 |
| 刪除勾選列(`checkId`) | 完成 | R01 | D ED7、ED10、ED13 |
| 初始排序(`sortColIds`)、點表頭排序 | 完成 | R01 | D ED7、ED8 |
| 過濾與下載過濾後數據鈕之顯示 | 完成 | R01 | D ED9、ED13 |
| 存檔 `save`(修改前後之值、必填名稱、無數據之檢核、`opt.modifyDataWhenSave`) | 完成 | R03 | U SV1～SV6、D ED4～ED6、ED10、H EC1 |
| 換表重建(`opt` 換新);只換設定時保留未存之數據 | 完成 | R02 | U ST1～ST5、D ED11、ED12、ED15 |
| 表格高度隨面板(含執行期改變高度)、選單與資訊區計算 | 完成 | R04 | U HT1～HT7、H EH1～EH11 |
| 顯示模式(`editable` 為 false) | 完成 | — | D ED3、H EH1、EH2 |
| Excel 上傳 | 完成 | R02、R03 | U UP1～UP7、D ED14～ED16 |
| Excel 下載(全部、過濾後、只有表頭)與各欄之 Excel 格式(`kpColumnFormatWhenDownload`) | 完成;檔名、分頁名與兩個掛鉤之轉交無自動測試 | R03〈不套〉 | U DL1、D ED17 |
| slot 轉發(`infor`、`btns-left`、`btns-right`、`head-render`、`head-tooltip`、`cell-render`、`cell-tooltip`)與樣式、文字類 prop | 完成,無自動測試 | — | 無(範例頁) |

## 已知缺口與待辦

- `opt.beforeAddRow`、`opt.modifyDataWhenSave` 不支援非同步函數:依不合約定處理;其 Promise 若為拒絕,瀏覽器另記一次未處理之拒絕.
- `opt.kpCellFormat`、`opt.kpRowStyle` 等原樣交給 w-aggrid-vue 之回呼拋錯時整張表不顯示,屬 w-aggrid-vue 之行為(`sgud/feedback/feedback.md` 2).
- 只換 `opt` 內之函數而其他設定不變時,交給 w-aggrid-vue 之函數不更新(R02).
- 下載之檔名、分頁名與兩個掛鉤之轉交、slot 轉發未有自動測試.

## 最近一次驗證(2026-12-29,執行期改變面板高度)

- 對象:工作樹(1.0.116 之後、發布前;w-component-vue 2.5.126、w-aggrid-vue 2.1.108).
- `npm test`:71 passing、0 failing(新增 HT6、HT7、EH9 兩案、EH10、EH11).改前之元件 EH9 兩案與 EH10 轉紅;以捨入為整數之 `offsetHeight` 計算者 EH11 轉紅.

## 前次驗證(2026-12-29,儲存格顯示為文字)

- 對象:工作樹(1.0.115 之後、發布前;w-aggrid-vue 2.1.108,儲存格一律顯示為文字).
- `npm test`:65 passing、0 failing(新增 ED18;對 w-aggrid-vue 2.1.107 轉紅).

## 更早之驗證(2026-12-28)

- 對象:工作樹(1.0.114 發布前;w-aggrid-vue 2.1.106);`dist` 由發布流程重建.
- `npm test`:64 passing、0 failing(`unit-` 35、`e2e-tableData` 17、`e2e-tableCallbackHeight` 12;ED17 須 w-aggrid-vue 2.1.106 以上;DL1、ED17 對 1.0.113 之元件皆紅).
- 改前之元件:標[紅]者全部轉紅,標[對照]者全部通過;各處改動逐一改回,各至少一案轉紅.
- 變異檢查(U,外審前之程式):36 個全數被殺.
- 範例頁(`test-html/`,新打包之 umd、不連網)7 頁操作無主控台錯誤(外審前之程式).
- 外審 2 份:14 項,採納 10 項,列為說明或已知限制 4 項.
