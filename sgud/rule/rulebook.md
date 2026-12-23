# 規則帳本

本檔為套件設計與開發階段之規則帳本(藍圖),為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.當前已做到哪些記於`sgud/state/state.md`.過長時依類型拆為`rulebook_<類型>.md`,本檔只留索引.

## R01 `genOpt` 已包裝或整理過之 `opt` 鍵,不得被呼叫端之 `opt` 複寫回去

- **規則**:`src/components/WTableEdit.vue` 之 `genOpt` 先組 `useOpt`,再以 `//modify by opt` 迴圈把呼叫端 `opt` 之其餘鍵複寫上去.下列鍵須列入該迴圈之排除清單:`rows`(已複製並依 `sortColIds` 排序)、`keys` 與 `kpHead`(已補預設)、`rowChecked` 與 `filterChange`(已換成包裝函數)、`editable`(由本元件之同名 prop 控制).日後再包裝其他回呼時,包裝與排除清單兩處同時改,且包裝函數更新內部狀態後仍須呼叫呼叫端之同名回呼.
- **why**:`rowChecked` 之包裝更新 `rowsSelect`(編輯模式之刪除鈕依此顯示),`filterChange` 之包裝更新 `isFilter`(下載過濾後數據鈕依此顯示);若被呼叫端之回呼蓋掉,兩個按鈕不會出現(2026-10-06 審查所得,同日修正).
- **刻意不套**:`language`、`defCellEditable`(取自 `editable`)、`kpHeadHide`(取自 `hideIds`)、`kpHeadFixLeft`(取自 `fixIds`)、`kpHeadCheckBox`(取自 `checkId`)由 prop 給值,而 JSDoc 各該 prop 載明可被 `opt` 之對應鍵複寫,不得加入排除清單.
- **站點全集**:`genOpt` 之 `//modify by opt` 迴圈 1 處 ⇒ 已套.盤點:`git grep -n "k !== 'rowChecked'" -- src`(應 1 筆,且該列同時含上列 6 鍵).
- **對應測試**:無(`test/` 只有占位檔),改動此處須以真瀏覽器探針驗證(作法見 `sgud/proc/process.md` 2).

## R02 換表之重建判定須比對 `opt.keys`;只有 `opt.kpHead` 改變時只更新表頭,不重建

- **規則**:`src/components/WTableEdit.vue` 之 `changeParamsForTable` 以深度比較決定是否呼叫 `genOpt` 重建,比對項須含 `opt.rows`、`opt.keys`、`hideIds`、`fixIds`、`checkId`、`editable`.`opt.kpHead` 另行比對:只有它改變時僅更新 `useOpt.kpHead`,不得併入重建之比對項.
- **why**:①由空表換成另一張空表時 `rows` 深度相等,不比對 `keys` 就不會重建,欄位與表頭沿用前一張表(2026-10-06 審查所得,同日修正).②重建會以 `opt.rows` 覆蓋表格數據,只改表頭名稱也重建時,編輯中尚未儲存之增刪會遺失.
- **站點全集**:`changeParamsForTable` 1 處 ⇒ 已套.盤點:`git grep -n "rows, hideIds, fixIds, checkId, editable, optKeys" -- src`(應 1 筆)、`git grep -nE "isEqual\(vo\.(paramsTemp|kpHeadTemp)" -- src`(應 2 筆).
- **對應測試**:無(`test/` 只有占位檔),改動此處須以真瀏覽器探針驗證(作法見 `sgud/proc/process.md` 2).
