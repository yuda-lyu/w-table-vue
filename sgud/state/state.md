# w-table-vue 現況

本套件為可增刪列、編輯與Excel上傳下載之Vue2表格元件(`w-table-edit`).本檔只記現況,過程與教訓見 `sgud/exp/experience.md`.

## 功能與狀態

測試檔代號:U = `test/unit-tableEdit.test.mjs`,D = `test/e2e-tableData.test.mjs`,H = `test/e2e-tableCallbackHeight.test.mjs`.

| 功能 | 狀態 | 規則 | 測試 |
|---|---|---|---|
| 載入數據與欄位(`opt.keys`、`opt.kpHead`、`hideIds`) | 完成 | R01、R02、R09 | U CP1、D ED2、ED25 |
| `opt` 與同名屬性之取捨(未給與無效值採屬性) | 完成 | R01 | U OP1～OP4、D ED21 |
| 未給 `opt.keys` 時取全部列之欄位聯集 | 完成 | R05 | U UK1～UK4、D ED1 |
| 與物件內建成員同名、含「.」之欄名 | 完成 | R08 | U OW1～OW5、D ED24 |
| 儲存格文字原樣顯示(不解析為 HTML) | 完成 | R06 | D ED18 |
| 名稱與說明之顯示與編輯 | 完成 | — | D ED2～ED4 |
| 編輯模式與顯示模式(`editable`、`opt.defCellEditable`) | 完成 | R07 | U EM1～EM4、D ED3、ED19、ED20、H EH1、EH2 |
| 新增列(`opt.beforeAddRow`) | 完成 | R03、R09 | U AR1～AR5、D ED6、ED28、H EC2 |
| 刪除勾選列(`checkId`) | 完成 | R01、R09 | U RM1、D ED7、ED10、ED13 |
| 初始排序(`sortColIds`)、點表頭排序 | 完成 | R01、R08 | U OW2、OW3、D ED7、ED8、ED24 |
| 過濾與下載過濾後數據鈕之顯示 | 完成 | R01、R02 | D ED9、ED13、ED23、ED27 |
| 存檔 `save`(修改前後之值、必填名稱、無數據之檢核、`opt.modifyDataWhenSave`) | 完成 | R03 | U SV1～SV6、D ED4～ED6、ED10、H EC1 |
| 換表重建(`opt` 換新)與勾選、過濾狀態之清除;只換設定時保留未存之數據 | 完成 | R02 | U ST1～ST6、TB1～TB5、D ED11、ED12、ED15、ED22、ED23、ED29～ED31 |
| 表格高度隨面板(含執行期改變高度、內距、框線)、選單與資訊區計算 | 完成 | R04 | U HT1～HT8、H EH1～EH12 |
| Excel 上傳(含 `uploadData(mode)` 之模式優先序) | 完成 | R02、R03、R08～R10 | U UP1～UP10、CP2、OW1、D ED14～ED16、ED24 |
| Excel 下載(全部、過濾後、只有表頭)、檔名與各欄之 Excel 格式(`kpColumnFormatWhenDownload`) | 完成;分頁名與兩個掛鉤之轉交無自動測試 | R03〈不套〉、R10 | U DL1、DL2、D ED17、ED26 |
| JSDoc 所載各字串屬性之預設值與程式相符 | 完成 | — | U DC1 |
| 列拖曳(`opt.kpRowDrag`,只在可編輯時) | 完成;拖曳動作本身無自動測試 | R07 | U EM1 |
| slot 轉發(`infor`、`btns-left`、`btns-right`、`head-render`、`head-tooltip`、`cell-render`、`cell-tooltip`)與樣式、文字類 prop | 完成,無自動測試 | — | 無(範例頁) |

## 已知缺口與待辦

- `opt.beforeAddRow`、`opt.modifyDataWhenSave` 不支援非同步函數:依不合約定處理;其 Promise 若為拒絕,瀏覽器另記一次未處理之拒絕.
- `opt.kpCellFormat`、`opt.kpRowStyle` 等原樣交給 w-aggrid-vue 之回呼拋錯時整張表不顯示,屬 w-aggrid-vue 之行為(`sgud/feedback/feedback.md` 2).
- 只換 `opt` 內之函數而其他設定不變時,交給 w-aggrid-vue 之函數不更新(R02).
- 面板高度以極慢之過場改變時,表格高度與面板內容區之差至多 1px(R04).
- 下載之分頁名與兩個掛鉤之轉交、列拖曳、slot 轉發未有自動測試.

## 最近一次驗證(tv2056,2027-01-01)

- 對象:版本晚於 1.0.118 之工作樹,相依 w-aggrid-vue 2.1.109、w-component-vue 2.5.129、wsemi 1.9.135.
- `npm test`:116 通過、0 失敗(U 66、D 31、H 19);`eslint` 0 錯誤.
- 改前之元件配新測試(U 全檔、D 之 ED12、ED22、ED29～ED31):ST6、TB5、ED29、ED30 轉紅,其餘照綠;逐項改回舊寫法皆轉紅.
- 改動列之機械變異:40 項皆於首輪即被驗出.
- 前次(tb1877,2026-12-30,版本晚於 1.0.117):範例頁 33 頁 281 步與改前版逐步比對無差異;單元層 188 組輸入之差異只在刻意修正者.
