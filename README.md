# w-table-vue
A table component for vue(vue2).

![language](https://img.shields.io/badge/language-JavaScript-orange.svg) 
[![language](https://img.shields.io/badge/vue-2.x-brightgreen.svg)](https://github.com/vuejs/vue) 
[![npm version](http://img.shields.io/npm/v/w-table-vue.svg?style=flat)](https://npmjs.org/package/w-table-vue) 
[![license](https://img.shields.io/npm/l/w-table-vue.svg?style=flat)](https://npmjs.org/package/w-table-vue) 
[![npm download](https://img.shields.io/npm/dt/w-table-vue.svg)](https://npmjs.org/package/w-table-vue) 
[![npm download](https://img.shields.io/npm/dm/w-table-vue.svg)](https://npmjs.org/package/w-table-vue) 
[![jsdelivr download](https://img.shields.io/jsdelivr/npm/hm/w-table-vue.svg)](https://www.jsdelivr.com/package/npm/w-table-vue)

## 定位

可增刪列、編輯與Excel上傳下載之Vue2表格元件

## 何時用 / 不適用

- 適用:要現成的資料編輯畫面(`WTableEdit`):資料名稱與說明欄、表格、新增列、刪除勾選列(核選欄以 `checkId` 指定)、Excel 下載與上傳按鈕
- 適用:`editable` 切換唯讀與編輯,`opt` 沿用 w-aggrid-vue 的設定;`language`(en、zh-tw、zh-cn)作用於表格內建文字,本元件之欄位標籤與按鈕提示另以文字 prop 指定(預設英文)
- 不適用:只要表格本體、按鈕與版面自己做者,請用 w-aggrid-vue
- 不適用:只要把 JSON 以巢狀表格展示者,請用 w-jsonview-table

## API 一覽

<!-- wpt:api:start files=components/WTableVue.vue -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| WTableEdit | [language], [enableInfor], [name], [description], [inforPaddingStyle], [enableMenu], [menuPaddingStyle], [menuBackgroundColor], [sortColIds], [hideIds], [fixIds], [checkId], [removeIdsWhenDownload], [funGetLtdtHookWhenDownload], [funGetMatHookWhenDownload], [useHeadWhenDownload], [useCellFormatWhenDownload], [kpColumnFormatWhenDownload], [fileNameWhenDownload], [sheetNameWhenDownload], [editable], [textLabelDataName], [textPlaceholderDataName], [textLabelDataDescription], [textPlaceholderDataDescription], [tooltipAddRow], [tooltipDeleteSelectedRows], [tooltipDownloadExcelFile], [tooltipDownloadExcelFileForDisplay], [tooltipDownloadExcelFileForHead], [tooltipUploadExcelFile], [successMsgFromAddRow], [errorMsgFromAddRow], [errorMsgFromRemoveRow], [successMsgFromUploadData], [errorMsgFromUploadData], [errorMsgFromUploadEmptyData], [successMsgFromDownloadData], [errorMsgFromDownloadData], [errorMsgFromNoName], [errorMsgFromNoData], [uploadModeTitle], [uploadModeTextForReplace], [uploadModeTextForAppend], [labelContentForUpload], [opt], [opt.keys], opt.rows, [opt.kpHead], [opt.defHeadAlignH], [opt.kpHeadAlignH], [opt.defHeadSort], [opt.kpHeadSort], [opt.defHeadSortMethod], [opt.kpHeadSortMethod], [opt.kpHeadFixLeft], [opt.defHeadFilter], [opt.kpHeadFilter], [opt.defHeadFilterType], [opt.kpHeadFilterType], [opt.defHeadDrag], [opt.kpHeadDrag], [opt.kpHeadCheckBox], [opt.kpHeadFocusHighlight], [opt.kpHeadHide], [opt.kpRowStyle], [opt.kpRowDrag], [opt.genRowsPinnTop], [opt.genRowsPinnBottom], [opt.kpColStyle], [opt.kpColSpan], [opt.defHeadMinWidth], [opt.defHeadMaxWidth], [opt.kpHeadWidth], [opt.defCellAlignH], [opt.kpCellAlignH], [opt.defCellEditable], [opt.kpCellEditable], [opt.kpCellFormat], [opt.kpConvertKeysWhenUploadData], [opt.rowsChange], [opt.rowClick], [opt.rowDbClick], [opt.rowChange], [opt.rowChecked], [opt.rowMouseEnter], [opt.rowMouseLeave], [opt.cellClick], [opt.cellDbClick], [opt.cellChange], [opt.cellMouseEnter], [opt.cellMouseLeave], [opt.filterChange], [opt.autoFitColumn], [opt.language], [opt.beforeAddRow], [opt.optForUploadData], [opt.modifyDataWhenSave], [opt.checkNoDataWhenSave], [cmpZIndex] | 事件:save、success、error |

<!-- wpt:api:end -->

## Example
To view some examples for more understanding, visit examples:

> **all components:** [web](//yuda-lyu.github.io/w-table-vue/examples/app.html) [[source code](https://github.com/yuda-lyu/w-table-vue/blob/master/docs/examples/app.html)]

## Installation

### Using npm(ES6 module):
```alias
npm i w-table-vue
```
Import all components:
```alias
//choose component
<w-table-edit
    ...
></w-table-edit>

//import
import WTableVue from 'w-table-vue'

//use
Vue.use(WTableVue)
```
Import one component:
```alias
//choose component
<w-table-edit
    ...
></w-table-edit>

//import
import WTableEdit from 'w-table-vue/src/components/WTableEdit.vue'

//component
Vue.component('w-table-edit',WTableEdit)
//or
export default {
    components: {
        WTableEdit,
        //or
        'w-table-edit': WTableEdit,
    },
    ...
}
```

### In a browser(UMD module):

Add script for vue.
```alias
<script src="https://cdn.jsdelivr.net/npm/vue@2.x/dist/vue.min.js"></script>
```

Add script for w-aggrid-vue, ag-grid-community and ag-grid-vue have been bundled into the umd file(css included), only vue is required.
```alias
<script src="https://yuda-lyu.github.io/w-table-vue/dist/w-table-vue.umd.js"></script>
```

Directly use:
```alias
//app and component
<div id="app">
    <w-table-edit
        style="width:600px; height:400px;"
        :name="name"
        :description="description"
        :opt="opt"
        :editable="true"
    ></w-table-edit>
</div>

//use
Vue.use(window['w-table-vue'])

//new
new Vue({
    el: '#app',
    data: {
        name: 'Car Price',
        description: 'The relationship between different car types and prices',
        opt: {
            keys: ['make', 'model', 'price'],
            kpHeadFilterType: { //default: num (num,text,time,set)
                'make': 'text',
                'model': 'text',
                'price': 'num',
            },
            rows: [
                { make: 'Toyota', model: 'Celica', price: 35000 },
                { make: 'Ford', model: 'Mondeo', price: 32000 },
                { make: 'Porsche', model: 'Boxter', price: 72000 },
            ],
        },
    }
})
```

## 用法

以 `Vue.use` 註冊後,用 `w-table-edit` 顯示可編輯表格(取自本 README〈In a browser〉之範例,改為匯入寫法):

```vue
<template>
    <w-table-edit
        style="width:600px; height:400px;"
        :name="name"
        :description="description"
        :opt="opt"
        :editable="true"
    ></w-table-edit>
</template>

<script>
import Vue from 'vue'
import WTableVue from 'w-table-vue'

Vue.use(WTableVue)

export default {
    data: function() {
        return {
            name: 'Car Price',
            description: 'The relationship between different car types and prices',
            opt: {
                keys: ['make', 'model', 'price'],
                kpHeadFilterType: { make: 'text', model: 'text', price: 'num' },
                rows: [
                    { make: 'Toyota', model: 'Celica', price: 35000 },
                    { make: 'Ford', model: 'Mondeo', price: 32000 },
                    { make: 'Porsche', model: 'Boxter', price: 72000 },
                ],
            },
        }
    },
}
</script>
```

## Breaking changes

版本晚於 1.0.116:

- **面板高度於執行期改變時,表格高度隨之重算**(例:以 `style` 改變 `height`,或面板高度隨外層容器改變).原只於視窗縮放,或選單與資訊區之尺寸改變時重算.曾於改變面板高度後自行觸發 `window` 之 `resize` 事件者可移除.
- **面板未給高度時,表格維持下限 200px**,不隨面板位置、內距之小數而增減.

版本晚於 1.0.115:

- **儲存格一律顯示為文字,不解析為 HTML**:沒有使用 `cell-render` slot 時,資料值與 `opt.kpCellFormat` 之回傳值一律照原文顯示(`<b>a</b>` 顯示為這 8 個字元).要顯示元素、樣式或連結者改用 `cell-render` slot.

版本晚於 1.0.111:

- **未給 `opt.keys` 時,欄位取 `opt.rows` 全部列之欄位聯集**(依首次出現之順序).原整張表不顯示、亦無新增列鈕,`save` 之 `rows` 為空陣列.
- **`save` 之 `nameTemp` 為修改前之名稱**(原與 `name` 相同,皆為當前之名稱).
- **`opt.modifyDataWhenSave` 回傳非陣列(例如忘記回傳,或給非同步函數)時,`save` 只回傳 `{ err: 'invalid opt.modifyDataWhenSave: must return an array' }`**.原照常回傳而 `rows` 不是陣列;同時開啟 `opt.checkNoDataWhenSave` 者,`err` 可能為與成因無關之錯誤.須同步回傳陣列.
- **`opt.beforeAddRow` 回傳不是有內容之物件(例如忘記回傳、回傳 `{}`,或給非同步函數)時,不插入新列,並觸發 `error` 事件 `'invalid opt.beforeAddRow: must return an object'`**(原插入空白列並觸發 `success` 事件).須同步回傳新列.
- **`opt.beforeAddRow` 拋錯時,不插入新列,並觸發 `error` 事件**(文字為 `errorMsgFromAddRow`,原因記錄於主控台).原不觸發任何事件,錯誤外拋.
- **不顯示選單與資訊區(`enableMenu`、`enableInfor` 皆為 `false`)時,表格填滿面板**(原高度約 2px).執行期切換兩者之顯示、視窗縮放、面板由隱藏轉為顯示時亦重新計算;面板高度不足或未給者,表格高度為下限 200px,與有選單時相同.
- **只有 `opt` 之其他設定或 `language` 改變時,表格隨之更新並保留未存之編輯、增刪與勾選**(原只有 `opt.kpHead` 會更新,其餘沿用掛載時之值).只換函數而其他設定不變者不更新.
- **上傳之讀檔或 `opt.optForUploadData.beforeUpload` 期間已換表者,不寫入並觸發 `error` 事件**(文字為 `errorMsgFromUploadData`;原寫入新表);元件已移除者不再呼叫 `beforeUpload`.
- **`opt.optForUploadData.beforeUpload` 拋出 `{ msg: 'no file' }` 等物件時,一律觸發 `error` 事件 `errorMsgFromUploadData`**(原可能被當成取消選檔而沒有事件).
- **回呼與表格不再共用數據**:改動 `opt.modifyDataWhenSave`、`opt.rowChecked` 所收到之數據,不影響表格與刪除之對象;`opt.beforeAddRow`、`beforeUpload` 所回傳之數據於複製後才寫入.
- **直接於元件給框線或內距(`style`、`class` 之 `border`、`padding`)時,表格高度扣除其上下合計**,表格不超出面板內緣.原未扣除;面板未給高度者,每次切換選單或縮放視窗,表格會再增高同一量.曾以縮小面板高度等方式補償者須移除該補償.

## Testing

```alias
npm test
```

- 一次跑完 `test/*.test.mjs`:`unit-` 開頭者於 node 直接載入 `src` 之元件(子元件為替身),`e2e-` 開頭者自 `src` 臨時打包後以無視窗之瀏覽器操作,不使用 `dist`,故改動 `src` 後不必先重建 `dist`.
- 須 Node.js 22.15 以上(`unit-` 測試以 `module.registerHooks` 載入 `.vue`).
- 瀏覽器由 `w-package-tools-e2e` 取得,本機沒有時第一次執行會下載一次;測試頁面不連網.
- 只跑一檔:`npx mocha test/unit-tableEdit.test.mjs`、`npx mocha test/e2e-tableData.test.mjs --timeout 180000`.
- 案名標[紅]者以 1.0.111 之 `src` 會失敗,標[對照]者改前改後皆通過.以環境變數 `TEST_SRC_COMPONENTS` 指定另一份 `src/components`(須位於本套件資料夾內)即可驗證.

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-table-vue/global.html).