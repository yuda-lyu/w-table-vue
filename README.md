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
| WTableEdit | [language], [enableInfor], [name], [description], [inforPaddingStyle], [enableMenu], [menuPaddingStyle], [menuBackgroundColor], [sortColIds], [hideIds], [fixIds], [checkId], [removeIdsWhenDownload], [funGetLtdtHookWhenDownload], [funGetMatHookWhenDownload], [useHeadWhenDownload], [useCellFormatWhenDownload], [fileNameWhenDownload], [sheetNameWhenDownload], [editable], [textLabelDataName], [textPlaceholderDataName], [textLabelDataDescription], [textPlaceholderDataDescription], [tooltipAddRow], [tooltipDeleteSelectedRows], [tooltipDownloadExcelFile], [tooltipDownloadExcelFileForDisplay], [tooltipDownloadExcelFileForHead], [tooltipUploadExcelFile], [successMsgFromAddRow], [errorMsgFromAddRow], [errorMsgFromRemoveRow], [successMsgFromUploadData], [errorMsgFromUploadData], [errorMsgFromUploadEmptyData], [successMsgFromDownloadData], [errorMsgFromDownloadData], [errorMsgFromNoName], [errorMsgFromNoData], [uploadModeTitle], [uploadModeTextForReplace], [uploadModeTextForAppend], [labelContentForUpload], [opt], opt.keys, opt.rows, [opt.kpHead], [opt.defHeadAlignH], [opt.kpHeadAlignH], [opt.defHeadSort], [opt.kpHeadSort], [opt.defHeadSortMethod], [opt.kpHeadSortMethod], [opt.kpHeadFixLeft], [opt.defHeadFilter], [opt.kpHeadFilter], [opt.defHeadFilterType], [opt.kpHeadFilterType], [opt.defHeadDrag], [opt.kpHeadDrag], [opt.kpHeadCheckBox], [opt.kpHeadFocusHighlight], [opt.kpHeadHide], [opt.kpRowStyle], [opt.kpRowDrag], [opt.genRowsPinnTop], [opt.genRowsPinnBottom], [opt.kpColStyle], [opt.kpColSpan], [opt.defHeadMinWidth], [opt.defHeadMaxWidth], [opt.kpHeadWidth], [opt.defCellAlignH], [opt.kpCellAlignH], [opt.defCellEditable], [opt.kpCellEditable], [opt.kpCellFormat], [opt.kpConvertKeysWhenUploadData], [opt.rowsChange], [opt.rowClick], [opt.rowDbClick], [opt.rowChange], [opt.rowChecked], [opt.rowMouseEnter], [opt.rowMouseLeave], [opt.cellClick], [opt.cellDbClick], [opt.cellChange], [opt.cellMouseEnter], [opt.cellMouseLeave], [opt.filterChange], [opt.autoFitColumn], [opt.language], [opt.beforeAddRow], [opt.optForUploadData], [opt.modifyDataWhenSave], [opt.checkNoDataWhenSave], [cmpZIndex] | 事件:save、success、error |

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

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-table-vue/global.html).