# 規則帳本

本檔為套件設計與開發階段之規則帳本(藍圖),為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.當前已做到哪些記於`sgud/state/state.md`.過長時依類型拆為`rulebook_<類型>.md`,本檔只留索引.

## R01 `genOpt` 已包裝或整理過之 `opt` 鍵,不得被呼叫端之 `opt` 複寫回去

- **規則**:`src/components/WTableEdit.vue` 之 `genUseOpt` 先組 `useOpt`,再以 `//modify by opt` 迴圈把呼叫端 `opt` 之其餘鍵複寫上去.下列鍵須列入該迴圈之排除清單:`rows`(已複製並依 `sortColIds` 排序)、`keys` 與 `kpHead`(已補預設)、`rowChecked`、`filterChange` 與 `rowsChange`(已換成包裝函數)、`editable` 與 `defCellEditable`(已計入實際可否編輯,見 R07).日後再包裝其他回呼時,包裝與排除清單兩處同時改,且包裝函數更新內部狀態後仍須呼叫呼叫端之同名回呼.
- **why**:`rowChecked` 之包裝更新 `rowsSelect`(編輯模式之刪除鈕依此顯示),`filterChange` 之包裝更新 `isFilter`(下載過濾後數據鈕依此顯示);若被呼叫端之回呼蓋掉,兩個按鈕不會出現(2026-10-06 審查所得,同日修正).`rowsChange` 之包裝改寫第 2 引數之 `from`(見 R11).
- **未給與無效值**:複寫前先以 `getEffOpt` 去除,`genUseOpt` 內不得直接展開 `vo.opt`.
  - 任一鍵之值為 `undefined`、`null` 者視為未給;`false`、`0`、空字串為所給之值.
  - 有對應屬性之五鍵另須為有效值,否則亦視為未給而採屬性之值:`language` 為 `'en'`、`'zh-tw'`、`'zh-cn'`;`defCellEditable` 為布林值;`kpHeadHide`、`kpHeadFixLeft`、`kpHeadCheckBox` 為物件.空物件為有效值,照樣複寫(代表各欄皆不隱藏、不固定、無核選欄).
  - 其餘鍵之無效值原樣交給 w-aggrid-vue 處置.
- **why(未給)**:使用端以 `{ kpHeadHide: cond ? {…} : undefined }` 組設定時,原會蓋掉 `hideIds` 而顯示應隱藏之欄(2026-12-30 修正).
- **刻意不套**:`language`、`kpHeadHide`(取自 `hideIds`)、`kpHeadFixLeft`(取自 `fixIds`)、`kpHeadCheckBox`(取自 `checkId`)由 prop 給值,而 JSDoc 各該 prop 載明可被 `opt` 之對應鍵複寫,不得加入排除清單.
- **站點全集**:`genUseOpt` 之 `//modify by opt` 迴圈 1 處、`getEffOpt` 之使用 1 處 ⇒ 已套.盤點:`git grep -n "k !== 'rowChecked'" -- src`(應 1 筆,且該列同時含上列 8 鍵)、`git grep -n -e "getEffOpt(" -e "\.\.\.vo\.opt" -- src/components`(應 3 筆:`changeParamsForTable` 之設定比較、`getEffOpt` 之定義與使用).
- **對應測試**:`test/e2e-tableData.test.mjs` ED13(`rowChecked`、`filterChange` 照常被呼叫,且刪除鈕與下載過濾後數據鈕仍出現)、ED8(`rows` 之初始排序不被蓋回)、ED2(`keys`、`kpHead`)、ED3(`editable` 由 prop 控制)、ED21(五鍵之未給與無效值)、ED32(`rowsChange` 照常被呼叫);`test/unit-tableEdit.test.mjs` OP1～OP4、RF1.

## R02 換表之重建判定須比對 `opt.keys`;其餘設定改變時只更新設定,不重建

- **規則**:`src/components/WTableEdit.vue` 之 `changeParamsForTable` 以深度比較分兩層判定:
  1. `opt.rows`、`opt.keys`、`hideIds`、`fixIds`、`checkId`、`editable` 任一改變時,呼叫 `genOpt` 重建,表格數據與修改前之值(`rowsTemp`)換為新的 `opt.rows`,未存之修改不保留.`opt.rows`、`opt.keys` 之 `null` 與未給(`undefined`、沒有該鍵)視為相同,於讀取處即轉為 `undefined` 再比對;空陣列與兩者不同,照常重建.
  2. 只有其餘設定(`opt` 之其他鍵含 `kpHead`、`language`,以及未給 `opt.keys` 時之欄序)改變時,以 `genUseOpt` 就目前之數據列重組設定,保留未存之編輯、增刪與勾選.
- 比較設定時函數一律視為相同:使用端於模板內寫函數者,每次重繪皆為新函數.故**只換函數**而其他設定不變者不更新;`beforeAddRow`、`modifyDataWhenSave`、`rowChecked`、`filterChange`、`optForUploadData` 於執行時才由當下之 `opt` 取用,不受此限.
- **勾選與過濾狀態**:不得留到新表.
  - 重建時 `genOpt` 即清空 `rowsSelect`:ag-grid 亦清空勾選,但 `rowChecked([])` 之通知較晚,期間按刪除會以前一張表之列序刪除新表之列.通知由 ag-grid 之事件發出,不另發.
  - `isFilter` 由 ag-grid 之 `filterChange` 維持:同欄之表頭過濾於換數據後仍有效,故不自行歸零;欄位改變而過濾消失時 ag-grid 自會通知.
  - 換成無欄位而不顯示之表時表格被移除,不再有任何通知:由 `default` 清除兩者,原有勾選或過濾者以 `opt.rowChecked([])`、`opt.filterChange({ from: 'heads', filterall: '', flts: [], isFilter: false })` 各通知一次.`default` 可能於繪製中執行,故延至下一次更新後才通知,屆時元件已銷毀者不通知.所用之回呼與是否通知,於移除當下自當時之 `opt` 取定,通知時不再讀 `vo.opt`:其間可能已換入另一張表,新表之回呼不得收到前一張表之通知.
  - 只更新設定(第 2 層)時兩者不變.
- **換表之識別**:重建與清空時 `rowsTemp` 恆為新參照,只更新設定時不變;非同步之操作(`uploadData`)以此判定期間是否已換表,已換表或元件已銷毀者不得寫入.
- **why**:①由空表換成另一張空表時 `rows` 深度相等,不比對 `keys` 就不會重建(2026-10-06 修正).②重建會覆蓋編輯中之數據,只改設定時不得重建.③原只更新 `kpHead`,其餘設定改變時沿用舊值,例如上傳之表頭對照改了仍寫入舊欄位;上傳處理期間換表,前一張表之上傳寫入新表(2026-12-27 修正).④原於換成無欄位之表後,`isFilter` 殘留,其後換入之新表仍顯示下載過濾後數據鈕(2026-12-30 修正).⑤使用端以 `cond ? […] : null` 組 `opt` 時,`null` 與未給間之切換不是換表,重建即失去未存之編輯(2027-01-01 修正).
- **名稱與說明**:`name`、`description` 任一改變時,資訊區兩者一併重設(`changeParamsForInfor`).不分開重設:換成名稱相同而說明不同之另一張表時,前一張表未存之名稱會留到新表.
- **站點全集**:`changeParamsForTable` 1 處、非同步寫入 1 處(`uploadData`) ⇒ 已套.盤點:`git grep -n "rows, hideIds, fixIds, checkId, editable, optKeys" -- src`(應 1 筆)、`git grep -nE "vo\.(paramsTemp|settingsTemp) =" -- src`(應 3 筆)、`git grep -nE "async|\.then\(" -- src/components`(應 3 筆:`uploadData` 2;`markRowsFrom` 之清除標記 1,只改 `rowsFrom`,不適用)、`git grep -nE "vo\.(rowsSelect|isFilter) = " -- src/components`(應 7 筆:`default` 2、`rowChecked` 與 `filterChange` 之包裝各 1、`genOpt` 1、`removeRows` 1、`uploadData` 1).
- **元件已銷毀**:非同步完成後之成功與失敗分支皆先判斷 `_isDestroyed`,已銷毀者不改狀態、不發事件、不輸出訊息.盤點:`git grep -n "_isDestroyed" -- src/components`(應 4 筆:`default` 之通知、`uploadData` 之寫入前、成功、失敗).
- **延後執行者**:`$nextTick` 內不讀 `vo.opt`.盤點:`git grep -n "nextTick(" -- src/components`(應 3 筆:`default` 之通知,已套;`addRow` 之捲動與 `markRowsFrom` 之解除監聽,不讀 `opt`,不適用)、`git grep -n "?? undefined" -- src/components`(應 2 筆:`opt.rows`、`opt.keys`).
- **對應測試**:`test/unit-tableEdit.test.mjs` ST1～ST6、UP2～UP4、UP9、UP10、TB1～TB5;`test/e2e-tableData.test.mjs` ED11(空表換成另一張空表時欄位重建)、ED12(只改 `kpHead`;換 `rows` 時重建)、ED15(只改其他設定)、ED16(上傳期間換表)、ED22、ED23(換表後之勾選與過濾狀態)、ED29(`null` 與未給間切換)、ED30(移除與換表於同一批更新)、ED31(只移除).

## R03 使用端回呼之回傳值,於本元件使用前先檢查;不合約定者不變動數據,並以約定之出口回報

- **規則**:本元件自己使用其回傳值之回呼(`opt.beforeAddRow`、`opt.modifyDataWhenSave`),呼叫後立即檢查回傳型別,呼叫本身在 `try` 內:
  - `opt.beforeAddRow` 須同步回傳有內容之物件(`iseobj`),否則不插入新列,觸發 `error` 事件 `'invalid opt.beforeAddRow: must return an object'`;拋錯時不插入,原因依 R12 記錄,觸發 `error` 事件 `errorMsgFromAddRow`.
  - `opt.modifyDataWhenSave` 須同步回傳陣列(`isarr`,空陣列合法),否則 `save` 只回傳 `{ err: 'invalid opt.modifyDataWhenSave: must return an array' }`;拋錯時 `save` 回傳 `{ err }`,`err` 為該錯誤.
  - 訊息為固定文字,格式 `invalid <參數名>: must return …`,不含收到之值.回傳 Promise(非同步函數)依不合約定處理.
- **脫勾**:交給回呼之數據與回呼交回之數據,皆不得與表格或使用端共用記憶體:`modifyDataWhenSave` 收到複本;`rowChecked` 之引數與內部之 `rowsSelect` 為不同物件;`beforeAddRow`、`beforeUpload` 之回傳值複製後才寫入.否則回呼失敗仍改動表格、改動引數使刪除鈕刪錯列、編輯新列改動使用端之數據(2026-12-27 修正).
- **錯誤之來源**:`beforeUpload` 所拋之物件可能亦有 `msg`,不得與 w-aggrid-vue 之代碼(`no file`、`no data`、`no matching keys`)混同,一律為 `errorMsgFromUploadData`.
- **why**:忘記回傳是最常見之誤用;不檢查時 `beforeAddRow` 會插入空白列並回報成功,`modifyDataWhenSave` 會存出不是陣列之 `rows`(2026-12-27 修正).
- **不套**(回傳值由 w-aggrid-vue 使用與檢查,本元件只轉交,並將其失敗轉為 `error` 事件):`opt.optForUploadData.beforeUpload`、`funGetLtdtHookWhenDownload`、`funGetMatHookWhenDownload`.不使用回傳值:`opt.rowChecked`、`opt.filterChange`、`opt.rowsChange`(包裝見 R01、R11).其餘 `opt` 之函數(`kpCellFormat`、`kpRowStyle`、`genRowsPinnTop`、`genRowsPinnBottom`、`kpHeadSortMethod` 等)原樣交給 w-aggrid-vue;其拋錯之處置(表格照常、提示一次)亦由 w-aggrid-vue 負責.
- **站點全集**:2 處 ⇒ 已套.盤點:`git grep -nE "= vo\.opt\.[A-Za-z]+\(" -- src/components`(使用回傳值者,應 2 筆;每筆之後須有型別檢查與固定文字)、`git grep -n "must return" -- src/components`(應含上列 2 個固定文字之程式列).日後新增使用回傳值之回呼者同此.
- **對應測試**:`test/unit-tableEdit.test.mjs` SV2～SV4、AR1～AR4、CB1～CB3、UP1、UP5～UP7;`test/e2e-tableCallbackHeight.test.mjs` EC1、EC2.

## R04 表格高度為面板高度扣除選單區高度;選單區之高度恆須能被偵測

- **規則**:`src/components/WTableEdit.vue` 之 `domresize` 計算 `tableHeight = max(面板內容區高度 - 選單區高度, 200)`.兩者皆由 `getContentHeight` 取計算後樣式之小數高度,不含上下框線與內距(使用端可直接於元件給之;`box-sizing` 兩種皆同),相減後取至 0.1px.選單區(選單列加資訊區)皆不顯示時選單區高度為 0,不得以選單區高度大於 0 為計算之前提.選單區之 `padding-bottom` 墊高 `menuDetectHeight`(1px),以同值之負 `margin-bottom` 抵銷,為內距故不計入.
- **監看兩處**:選單區(`v-domresize` 預設,含視窗縮放)與根元素(`{event:'resize',getSize:getPanelSize}`,只取元素本身之尺寸改變).根元素之比較用高度須與 `domresize` 同以 `getContentHeight` 取得,寬度為 `offsetWidth`;內容區高度為 0 者以 1 計,否則偵測器視為隱藏而不發出事件.
- **why**:`v-domresize` 對高度為 0 之元素不發出事件,視窗縮放亦然;選單與資訊區皆不顯示時若不墊高,掛載、執行期關閉、視窗縮放、由隱藏轉為顯示皆不會重算,表格停在約 2px 或前一次之高度(2026-12-27 修正).
- **why(框線與內距)**:未扣除者,表格超出面板內緣;面板未給高度時,表格撐高面板,每次重算(切換選單、視窗縮放)再增高同一量(1.0.111 顯示選單時即如此,2026-12-27 修正).
- **why(監看根元素)**:使用端於執行期改變面板高度而視窗與選單區不變者,只監看選單區即不重算;面板高度於視窗縮放事件之後才更新者,表格恆停在前一次之高度(2026-12-29 修正,#439).
- **why(以內容區高度比較)**:`box-sizing` 為 `border-box` 而面板高度不變者,只改上下內距或框線時外框高度不變;以預設之 `offsetHeight` 比較即不重算,表格超出面板或留白(2026-12-30 修正).
- **已知限制**:面板高度以極慢之過場改變(每幀不足 1px)時,偵測器不逐幀發出,過場結束後表格高度與面板內容區之差至多 1px.
- **why(取小數高度)**:面板未給高度時由表格撐開,重算之結果又改變面板而再觸發.算得之值須等於現值才會停住:以捨入為整數之 `offsetHeight` 計算者,位置、內距、選單高有小數時表格停在 200.4 等值而非 200(實測),且捨入方式依瀏覽器而異.
- **不採用**:以 `watch` 監看 `enableMenu`、`enableInfor`:漏掉視窗縮放、隱藏後顯示.
- **站點全集**:依選單、資訊區之顯示決定之尺寸計算 1 處 ⇒ 已套.盤點:`git grep -nE "tableHeight|menuDetectHeight|offsetHeight|getContentHeight|getPanelSize" -- src/components`(`tableHeight` 之寫入 3 處:`data` 初值、`domresize`、`default`;`getContentHeight` 之使用 3 處:`getPanelSize` 1、`domresize` 2;`offsetHeight` 只見於註解).
- **對應測試**:`test/unit-tableEdit.test.mjs` HT1～HT8;`test/e2e-tableCallbackHeight.test.mjs` EH1～EH12.

## R05 未給 `opt.keys` 時,欄位為 `opt.rows` 全部列之欄位聯集

- **規則**:`useKeys` 於 `opt.keys` 為非空陣列時照用,否則以 wsemi `getltdtkeys(opt.rows)` 取聯集;不得只看第一列,各列之欄位可以不同.
- **欄序**:欄名為整數者依數值由小到大排在最前,其餘依首次出現之順序(物件鍵序之通則,不另行改變);要指定順序者給 `opt.keys`.
- **新列之 `id`**:新列之 `id` 為自動產生之識別碼,欄位含 `id` 時亦同;要留空者由 `opt.beforeAddRow` 清除.
- **why**:原取自不存在之 `rows.0` 而恆為空,整張表不顯示(2026-12-27 修正).
- **站點全集**:`useKeys` 1 處 ⇒ 已套.盤點:`git grep -nE "getltdtkeys|rows\.0|rows\[0\]" -- src/components`(應只有 `getltdtkeys` 之匯入與使用各 1 筆).
- **對應測試**:`test/unit-tableEdit.test.mjs` UK1～UK4;`test/e2e-tableData.test.mjs` ED1.

## R06 儲存格文字一律顯示為文字,不解析為 HTML

- **規則**:沒有使用 `cell-render` slot 時,資料值與 `opt.kpCellFormat` 之回傳值照原文顯示;要顯示元素者只有 `cell-render` slot 一途.本套件不自行繪製儲存格,由 w-aggrid-vue 負責,其版本須 2.1.108 以上.本套件之其他文字(名稱、說明、選單)以 Vue 之文字插值顯示,不用 `v-html`.
- **盤點**:`git grep -nE "v-html|innerHTML" -- src/components`(應為 0 筆).
- **對應測試**:`test/e2e-tableData.test.mjs` ED18.

## R07 可否編輯為單一之值,各部分只讀 `useEditable`

- **規則**:`useEditable` 為 `opt.defCellEditable`(布林值時),否則為 `editable === true`.下列各部分只依此值,不得直接讀 `editable` 或 `opt.defCellEditable`:選單按鈕(新增、刪除、上傳)、資訊區輸入框、`btns-left` 與 `btns-right` 之 slot props、交給表格之 `defCellEditable`、`checkId` 之核選欄、列拖曳(不可編輯時不交出 `opt.kpRowDrag`).
- Delete 鍵清除儲存格由 ag-grid 依儲存格可否編輯處理,交出同一之 `defCellEditable` 即一致.
- **不受此限**:`opt.kpCellEditable` 為逐欄、逐列之控制,只作用於儲存格,原樣交出;`opt.kpHeadCheckBox` 於編輯與顯示模式皆有作用.
- **why**:原儲存格依 `opt.defCellEditable` 而其餘依 `editable`,兩者不同時出現[有新增、刪除鈕而儲存格不可編輯]或[儲存格可編輯而無任何編輯按鈕](2026-12-30 修正).
- **站點全集**:template 5 處(`v-if` 1、slot props 4)、script 3 處 ⇒ 已套.盤點:`git grep -nE "vo\.editable" -- src/components`(應 2 筆:`changeParamsForTable` 之觸發用讀取、`useEditable`)、`git grep -nE "=\"useEditable\"|vo\.useEditable" -- src/components`(應 8 筆).
- **對應測試**:`test/unit-tableEdit.test.mjs` EM1～EM4;`test/e2e-tableData.test.mjs` ED3、ED19、ED20.

## R08 以欄名讀寫列物件與對照表時,只認自有鍵

- **規則**:欄名由使用端之數據決定,可能與物件內建成員同名.讀取列之值用 `getOwn(row, key)`(`Object.hasOwn` 後取值,欄名為字面鍵名,不以 lodash `get` 解析「.」);寫入以欄名或 `opt` 之鍵名為鍵之物件用 wsemi `setOwnKey`;內部之對照表用 `Map`.不得以 `row[key]`、`get(row, key)`、`obj[key] = v` 直接讀寫.
- 其餘以欄名讀寫者經 wsemi 之 `arr2dt`、`getltdtkeys`、`ltdtmapping`,由各該函數保證.
- **why**:原於上傳去除空白列與初始排序時,無值之列被視為有值(2026-12-30 修正).
- **站點全集**:讀 2 處(`genOpt` 之初始排序、`uploadData` 之去除空白列)、寫 2 處(`useKpHead`、`genUseOpt`) ⇒ 已套.盤點:`git grep -nE "getOwn\(|setOwnKey\(" -- src/components`(應 5 筆,含 `getOwn` 之定義)、`git grep -nE "get\((row|r|v),|\[(k|key|id)\]" -- src/components`(應 4 筆:`getOwn` 之內部;`optTemp[k]`,`k` 取自 `Object.keys`;`cs[k]`,`k` 為固定之樣式名;`optForUploadData[k]`,`k` 為 `debug`、`funLog`).
- **對應測試**:`test/unit-tableEdit.test.mjs` OW1～OW5(鍵名含 `constructor`、`toString`、`__proto__`);`test/e2e-tableData.test.mjs` ED24.

## R09 列之複製:載入時逐列各自複製,其後只複製新加入之列

- **規則**:
  - 自使用端取得之數列(`opt.rows`、`beforeUpload` 之回傳值)以 `cloneRows` 逐列各自複製.不得對整個陣列一次 `cloneDeep`:其中為同一物件之數列,或共用之內層物件,複製後仍為同一物件,編輯其一會改動其他列.
  - 載入後各列為本元件所有:新增列只複製新列,刪除列只組新陣列,既有各列沿用原物件.不得每次複製全部列.
- **why(效能)**:20 欄、無頭瀏覽器各 30 次之實測(毫秒,中位數/最大值;`addRow`、`removeRows` 之執行時間,不含其後之繪製).修正前隨列數線性增加,10,000 列時逾 100 毫秒(2026-12-30 修正):

  | 列數 | 新增:修正前 | 新增:修正後 | 刪除:修正前 | 刪除:修正後 |
  |---|---|---|---|---|
  | 100 | 1.9/6.6 | 0.1/0.4 | 2.5/5.2 | 0.1/0.2 |
  | 1,000 | 14/28.8 | 0.2/0.5 | 19.3/47 | 0.1/0.3 |
  | 10,000 | 91.3/144.4 | 1/3.4 | 170.8/297.7 | 0.7/6.5 |

- **站點全集**:逐列複製 2 處(`genOpt`、`uploadData`)、只複製新列 1 處(`addRow`)、不複製 1 處(`removeRows`) ⇒ 已套.盤點:`git grep -nE "cloneRows\(" -- src/components`(應 3 筆,含定義)、`git grep -nE "cloneDeep\(" -- src/components`(應 10 筆:`cloneRows` 之內部 1、設定之比較用副本 3、`genUseOpt` 之 `opt`(不含 `rows`)1、修改前之值 1、`addRow` 之新列 1、`save` 之輸出 3).
- **對應測試**:`test/unit-tableEdit.test.mjs` CP1、CP2、AR5、RM1、CB3、UP7;`test/e2e-tableData.test.mjs` ED25、ED28.

## R10 轉交 w-aggrid-vue 之引數,於本元件先行決定者

- **上傳模式**:`uploadData(mode)` 之引數為 `'replace'`、`'append'` 時以引數為準;未給或無效時取 `opt.optForUploadData.uploadMode`;其亦未給或無效時,引數原樣交由 w-aggrid-vue 處置.
- **提示之開關與接收**:`opt.debug`、`opt.funLog` 一併交給下載(`downloadData`、`downloadDisplayData`)與上傳(`uploadData`)之方法,使各該方法之無效選項於 `opt.debug` 恰為 `true` 時有提示.上傳以 `opt.optForUploadData` 自給之 `debug`、`funLog` 為準(`null` 視為未給),且不改寫該物件.
- **下載檔名**:`fileNameWhenDownload` 原樣交出,補 `.xlsx` 由 w-aggrid-vue 負責,本元件不自行處理.
- **why**:原以 `opt` 之設定蓋掉呼叫者明給之引數(2026-12-30 修正);未轉交 `debug` 者,下載之屬性給錯時靜默採預設而無從得知(2027-01-02 修正).
- **站點全集**:上傳模式 1 處、轉交 2 處(下載、上傳) ⇒ 已套.盤點:`git grep -n "isUploadMode(uploadModeSelect)" -- src/components`(應 1 筆)、`git grep -nE "opt\.(debug|funLog)'\)|'debug', 'funLog'" -- src/components`(應 3 筆:下載 2、上傳 1)、`git grep -nE "endsWith\(" -- src/components`(應為 0 筆).
- **對應測試**:`test/unit-tableEdit.test.mjs` UP8、UP11、DL2、DL3;`test/e2e-tableData.test.mjs` ED26、ED34.

## R11 `rowsChange` 第 2 引數之 `from`:本元件之增刪列另給名,其餘原樣轉交

- **規則**:
  - `addRow` 所引發之觸發以 `{ from: 'insert' }`、`removeRows` 以 `{ from: 'delete' }` 交出;其餘(`'load'`、`'edit'`、`'paste'`、`'upload'`、`'rowDrag'`)為 w-aggrid-vue 所給,原樣交出.只多給一個引數,觸發之次數與時機不變.
  - 依引發該次觸發之更新判斷,不以時間推定:增刪列後於同一次更新期間監聽 ag-grid 之 `rowDataUpdated`,由該監聽設定名稱,更新後解除.同一次更新內其後又換入數據者,表格所載入者已不是該次增刪之列陣列,交出 `'load'`;先新增再刪除者為 `'delete'`.
  - 只於 w-aggrid-vue 給 `'load'` 或未給第 2 引數(2.1.110 以前)時改寫;後者之其餘觸發沒有第 2 引數.
- **單一擁有者**:模組層 `markRowsFrom`(標記)、`genUseOpt` 之 `rowsChange` 包裝(改寫與轉交).日後新增會換入新列陣列之操作者,於給予 `useOpt.rows` 後呼叫 `markRowsFrom` 並補名稱.
- **why**:w-aggrid-vue 只知列陣列換新,增刪列與使用端換入數據皆為 `'load'`;使用端以 `rowsChange` 判斷有無未存之修改時須能區分(2027-01-02 新增).
- **站點全集**:2 處(`addRow`、`removeRows`) ⇒ 已套.盤點:`git grep -n "markRowsFrom(" -- src/components`(應 3 筆,含定義).
- **對應測試**:`test/unit-tableEdit.test.mjs` RF1～RF5;`test/e2e-tableData.test.mjs` ED32、ED33(ED33 於相依之 w-aggrid-vue 未給 `from` 時略過).

## R12 診斷輸出:主控台只寫固定文字與摘要,原錯誤只經 `opt.funLog` 或 `opt.logDetail` 取得

- **規則**:`catch` 所得之錯誤一律經 `logErr(vo, label, err, reason)` 輸出,不得以 `console` 直接印出錯誤物件或其訊息:錯誤可能為使用端函數所拋,內含數據.`logErr` 以 wsemi `getDiag` 處理:
  - 預設於主控台寫一則:`label`(固定文字,以 `[w-table-vue]` 起首)與摘要(錯誤類別、代碼;上傳失敗另有 w-aggrid-vue 之固定代碼 `reason`).
  - 給 `opt.funLog` 者改只交給該函數,第 3 引數為原錯誤;`opt.logDetail` 恰為 `true` 者主控台附細節.
- `error` 事件之內容不受此限,仍為固定文字.
- **站點全集**:4 處(`genOpt` 之初始排序、`addRow`、`downloadData`、`uploadData`) ⇒ 已套.盤點:`git grep -n "logErr(" -- src/components`(應 5 筆,含定義)、`git grep -nE "^[^/]*console\.(log|warn|error)\(" -- src/components`(應為 0 筆).
- **對應測試**:`test/unit-tableEdit.test.mjs` DG1～DG3.
