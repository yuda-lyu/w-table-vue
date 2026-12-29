# 規則帳本

本檔為套件設計與開發階段之規則帳本(藍圖),為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.當前已做到哪些記於`sgud/state/state.md`.過長時依類型拆為`rulebook_<類型>.md`,本檔只留索引.

## R01 `genOpt` 已包裝或整理過之 `opt` 鍵,不得被呼叫端之 `opt` 複寫回去

- **規則**:`src/components/WTableEdit.vue` 之 `genOpt` 先組 `useOpt`,再以 `//modify by opt` 迴圈把呼叫端 `opt` 之其餘鍵複寫上去.下列鍵須列入該迴圈之排除清單:`rows`(已複製並依 `sortColIds` 排序)、`keys` 與 `kpHead`(已補預設)、`rowChecked` 與 `filterChange`(已換成包裝函數)、`editable`(由本元件之同名 prop 控制).日後再包裝其他回呼時,包裝與排除清單兩處同時改,且包裝函數更新內部狀態後仍須呼叫呼叫端之同名回呼.
- **why**:`rowChecked` 之包裝更新 `rowsSelect`(編輯模式之刪除鈕依此顯示),`filterChange` 之包裝更新 `isFilter`(下載過濾後數據鈕依此顯示);若被呼叫端之回呼蓋掉,兩個按鈕不會出現(2026-10-06 審查所得,同日修正).
- **刻意不套**:`language`、`defCellEditable`(取自 `editable`)、`kpHeadHide`(取自 `hideIds`)、`kpHeadFixLeft`(取自 `fixIds`)、`kpHeadCheckBox`(取自 `checkId`)由 prop 給值,而 JSDoc 各該 prop 載明可被 `opt` 之對應鍵複寫,不得加入排除清單.
- **站點全集**:`genOpt` 之 `//modify by opt` 迴圈 1 處 ⇒ 已套.盤點:`git grep -n "k !== 'rowChecked'" -- src`(應 1 筆,且該列同時含上列 6 鍵).
- **對應測試**:`test/e2e-tableData.test.mjs` ED13(`rowChecked`、`filterChange` 照常被呼叫,且刪除鈕與下載過濾後數據鈕仍出現)、ED8(`rows` 之初始排序不被蓋回)、ED2(`keys`、`kpHead`)、ED3(`editable` 由 prop 控制).

## R02 換表之重建判定須比對 `opt.keys`;其餘設定改變時只更新設定,不重建

- **規則**:`src/components/WTableEdit.vue` 之 `changeParamsForTable` 以深度比較分兩層判定:
  1. `opt.rows`、`opt.keys`、`hideIds`、`fixIds`、`checkId`、`editable` 任一改變時,呼叫 `genOpt` 重建,表格數據與修改前之值(`rowsTemp`)換為新的 `opt.rows`,未存之修改不保留.
  2. 只有其餘設定(`opt` 之其他鍵含 `kpHead`、`language`,以及未給 `opt.keys` 時之欄序)改變時,以 `genUseOpt` 就目前之數據列重組設定,保留未存之編輯、增刪與勾選.
- 比較設定時函數一律視為相同:使用端於模板內寫函數者,每次重繪皆為新函數.故**只換函數**而其他設定不變者不更新;`beforeAddRow`、`modifyDataWhenSave`、`rowChecked`、`filterChange`、`optForUploadData` 於執行時才由當下之 `opt` 取用,不受此限.
- **換表之識別**:重建與清空時 `rowsTemp` 恆為新參照,只更新設定時不變;非同步之操作(`uploadData`)以此判定期間是否已換表,已換表或元件已銷毀者不得寫入.
- **why**:①由空表換成另一張空表時 `rows` 深度相等,不比對 `keys` 就不會重建(2026-10-06 修正).②重建會覆蓋編輯中之數據,只改設定時不得重建.③原只更新 `kpHead`,其餘設定改變時沿用舊值,例如上傳之表頭對照改了仍寫入舊欄位;上傳處理期間換表,前一張表之上傳寫入新表(2026-12-27 修正).
- **名稱與說明**:`name`、`description` 任一改變時,資訊區兩者一併重設(`changeParamsForInfor`).不分開重設:換成名稱相同而說明不同之另一張表時,前一張表未存之名稱會留到新表.
- **站點全集**:`changeParamsForTable` 1 處、非同步寫入 1 處(`uploadData`) ⇒ 已套.盤點:`git grep -n "rows, hideIds, fixIds, checkId, editable, optKeys" -- src`(應 1 筆)、`git grep -nE "vo\.(paramsTemp|settingsTemp) =" -- src`(應 3 筆)、`git grep -nE "async|\.then\(" -- src/components`(應 2 筆,皆於 `uploadData`).
- **對應測試**:`test/unit-tableEdit.test.mjs` ST1～ST5、UP2～UP4;`test/e2e-tableData.test.mjs` ED11(空表換成另一張空表時欄位重建)、ED12(只改 `kpHead`;換 `rows` 時重建)、ED15(只改其他設定)、ED16(上傳期間換表).

## R03 使用端回呼之回傳值,於本元件使用前先檢查;不合約定者不變動數據,並以約定之出口回報

- **規則**:本元件自己使用其回傳值之回呼(`opt.beforeAddRow`、`opt.modifyDataWhenSave`),呼叫後立即檢查回傳型別,呼叫本身在 `try` 內:
  - `opt.beforeAddRow` 須同步回傳有內容之物件(`iseobj`),否則不插入新列,觸發 `error` 事件 `'invalid opt.beforeAddRow: must return an object'`;拋錯時不插入,原因以 `console.log` 記錄,觸發 `error` 事件 `errorMsgFromAddRow`.
  - `opt.modifyDataWhenSave` 須同步回傳陣列(`isarr`,空陣列合法),否則 `save` 只回傳 `{ err: 'invalid opt.modifyDataWhenSave: must return an array' }`;拋錯時 `save` 回傳 `{ err }`,`err` 為該錯誤.
  - 訊息為固定文字,格式 `invalid <參數名>: must return …`,不含收到之值.回傳 Promise(非同步函數)依不合約定處理.
- **脫勾**:交給回呼之數據與回呼交回之數據,皆不得與表格或使用端共用記憶體:`modifyDataWhenSave` 收到複本;`rowChecked` 之引數與內部之 `rowsSelect` 為不同物件;`beforeAddRow`、`beforeUpload` 之回傳值複製後才寫入.否則回呼失敗仍改動表格、改動引數使刪除鈕刪錯列、編輯新列改動使用端之數據(2026-12-27 修正).
- **錯誤之來源**:`beforeUpload` 所拋之物件可能亦有 `msg`,不得與 w-aggrid-vue 之代碼(`no file`、`no data`、`no matching keys`)混同,一律為 `errorMsgFromUploadData`.
- **why**:忘記回傳是最常見之誤用;不檢查時 `beforeAddRow` 會插入空白列並回報成功,`modifyDataWhenSave` 會存出不是陣列之 `rows`(2026-12-27 修正).
- **不套**(回傳值由 w-aggrid-vue 使用與檢查,本元件只轉交,並將其失敗轉為 `error` 事件):`opt.optForUploadData.beforeUpload`、`funGetLtdtHookWhenDownload`、`funGetMatHookWhenDownload`.不使用回傳值:`opt.rowChecked`、`opt.filterChange`(包裝見 R01).其餘 `opt` 之函數(`kpCellFormat`、`kpRowStyle`、`genRowsPinnTop`、`kpHeadSortMethod` 等)原樣交給 w-aggrid-vue.
- **站點全集**:2 處 ⇒ 已套.盤點:`git grep -nE "= vo\.opt\.[A-Za-z]+\(" -- src/components`(使用回傳值者,應 2 筆;每筆之後須有型別檢查與固定文字)、`git grep -n "must return" -- src/components`(應含上列 2 個固定文字之程式列).日後新增使用回傳值之回呼者同此.
- **對應測試**:`test/unit-tableEdit.test.mjs` SV2～SV4、AR1～AR4、CB1～CB3、UP1、UP5～UP7;`test/e2e-tableCallbackHeight.test.mjs` EC1、EC2.

## R04 表格高度為面板高度扣除選單區高度;選單區之高度恆須能被偵測

- **規則**:`src/components/WTableEdit.vue` 之 `domresize` 計算 `tableHeight = max(面板內容區高度 - 選單區高度, 200)`.兩者皆由 `getContentHeight` 取計算後樣式之小數高度,不含上下框線與內距(使用端可直接於元件給之;`box-sizing` 兩種皆同),相減後取至 0.1px.選單區(選單列加資訊區)皆不顯示時選單區高度為 0,不得以選單區高度大於 0 為計算之前提.選單區之 `padding-bottom` 墊高 `menuDetectHeight`(1px),以同值之負 `margin-bottom` 抵銷,為內距故不計入.
- **監看兩處**:選單區(`v-domresize` 預設,含視窗縮放)與根元素(`{event:'resize'}`,只取元素本身之尺寸改變).
- **why**:`v-domresize` 對高度為 0 之元素不發出事件,視窗縮放亦然;選單與資訊區皆不顯示時若不墊高,掛載、執行期關閉、視窗縮放、由隱藏轉為顯示皆不會重算,表格停在約 2px 或前一次之高度(2026-12-27 修正).
- **why(框線與內距)**:未扣除者,表格超出面板內緣;面板未給高度時,表格撐高面板,每次重算(切換選單、視窗縮放)再增高同一量(1.0.111 顯示選單時即如此,2026-12-27 修正).
- **why(監看根元素)**:使用端於執行期改變面板高度而視窗與選單區不變者,只監看選單區即不重算;面板高度於視窗縮放事件之後才更新者,表格恆停在前一次之高度(2026-12-29 修正,#439).
- **why(取小數高度)**:面板未給高度時由表格撐開,重算之結果又改變面板而再觸發.算得之值須等於現值才會停住:以捨入為整數之 `offsetHeight` 計算者,位置、內距、選單高有小數時表格停在 200.4 等值而非 200(實測),且捨入方式依瀏覽器而異.
- **不採用**:以 `watch` 監看 `enableMenu`、`enableInfor`:漏掉視窗縮放、隱藏後顯示.
- **站點全集**:依選單、資訊區之顯示決定之尺寸計算 1 處 ⇒ 已套.盤點:`git grep -nE "tableHeight|menuDetectHeight|offsetHeight|getContentHeight" -- src/components`(`tableHeight` 之寫入 3 處:`data` 初值、`domresize`、`default`;`offsetHeight` 只見於註解).
- **對應測試**:`test/unit-tableEdit.test.mjs` HT1～HT7;`test/e2e-tableCallbackHeight.test.mjs` EH1～EH11.

## R05 未給 `opt.keys` 時,欄位為 `opt.rows` 全部列之欄位聯集

- **規則**:`useKeys` 於 `opt.keys` 為非空陣列時照用,否則以 wsemi `getltdtkeys(opt.rows)` 取聯集(依首次出現之順序);不得只看第一列,各列之欄位可以不同.
- **已知限制**:不支援名為 `__proto__` 之欄位(一般物件無法以指派存放該鍵).新列之 `id` 為自動產生之識別碼,欄位含 `id` 時亦同;要留空者由 `opt.beforeAddRow` 清除.
- **why**:原取自不存在之 `rows.0` 而恆為空,整張表不顯示(2026-12-27 修正).
- **站點全集**:`useKeys` 1 處 ⇒ 已套.盤點:`git grep -nE "getltdtkeys|rows\.0|rows\[0\]" -- src/components`(應只有 `getltdtkeys` 之匯入與使用各 1 筆).
- **對應測試**:`test/unit-tableEdit.test.mjs` UK1～UK4;`test/e2e-tableData.test.mjs` ED1.

## R06 儲存格文字一律顯示為文字,不解析為 HTML

- **規則**:沒有使用 `cell-render` slot 時,資料值與 `opt.kpCellFormat` 之回傳值照原文顯示;要顯示元素者只有 `cell-render` slot 一途.本套件不自行繪製儲存格,由 w-aggrid-vue 負責,其版本須 2.1.108 以上.本套件之其他文字(名稱、說明、選單)以 Vue 之文字插值顯示,不用 `v-html`.
- **盤點**:`git grep -nE "v-html|innerHTML" -- src/components`(應為 0 筆).
- **對應測試**:`test/e2e-tableData.test.mjs` ED18.
