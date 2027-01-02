<template>
    <div
        :changeParamsForInfor="changeParamsForInfor"
        :changeParamsForTable="changeParamsForTable"
        v-domresize="{event:'resize',getSize:getPanelSize}"
        @domresize="domresize"
    >
        <template v-if="hasEffUseOpt">

            <!-- 選單區下緣墊高menuDetectHeight並以同值之負外距抵銷(版面不變): domDetect對高度0之元素不發出事件, 選單與資訊區皆不顯示時若高度為0, 掛載、切換顯示與視窗縮放皆不會重算表格高度 -->
            <div
                ref="menu"
                :style="`padding-bottom:${menuDetectHeight}px; margin-bottom:${-menuDetectHeight}px;`"
                v-domresize
                @domresize="domresize"
            >

                <!-- 編輯模式, 各部分皆依useEditable, 不直接取editable -->
                <template v-if="useEditable">

                    <div
                        :style="`${useInforPadding}`"
                        v-if="enableInfor"
                    >
                        <table style="width:100%;">
                            <tbody>
                                <tr>
                                    <td :style="`${hasEffLabelNameAndDesp?'padding-right:5px;':''} vertical-align:middle; opacity:0.8; font-size:0.8rem; white-space:nowrap;`">{{textLabelDataName}}</td>
                                    <td style="width:100%; vertical-align:middle;">
                                        <WText
                                            style="width:100%;"
                                            :placeholder="textPlaceholderDataName"
                                            v-model="nameTrans"
                                        ></WText>
                                    </td>
                                </tr>
                                <tr>
                                    <td :style="`${hasEffLabelNameAndDesp?'padding-right:5px;':''} vertical-align:middle; opacity:0.8; font-size:0.8rem; white-space:nowrap;`">{{textLabelDataDescription}}</td>
                                    <td style="width:100%; vertical-align:middle;">
                                        <WText
                                            style="width:100%;"
                                            :placeholder="textPlaceholderDataDescription"
                                            v-model="descriptionTrans"
                                        ></WText>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div
                        :style="`${useMenuPaddingStyle} background:${useMenuBackgroundColor};`"
                        v-if="enableMenu"
                    >
                        <div style="display:flex; align-items:center;">

                            <slot
                                name="btns-left"
                                :editable="useEditable"
                            ></slot>

                            <WButtonCircle
                                style="margin:5px;"
                                :icon="mdiTextBoxPlusOutline"
                                :backgroundColor="'white'"
                                :backgroundColorHover="'white'"
                                :tooltip="tooltipAddRow"
                                @click="addRow"
                            ></WButtonCircle>

                            <WButtonCircle
                                style="margin:5px;"
                                :icon="mdiDeleteForever"
                                :iconColor="'#f26'"
                                :backgroundColor="'white'"
                                :backgroundColorHover="'white'"
                                :tooltip="tooltipDeleteSelectedRows"
                                @click="removeRows"
                                v-if="rowsSelect.length>0"
                            ></WButtonCircle>

                            <!-- 下載數據按鈕一律顯示, 無數據列時只下載表頭(提示改用tooltipDownloadExcelFileForHead), 供使用者填寫後上傳 -->
                            <WButtonCircle
                                style="margin:5px;"
                                :icon="mdiDownload"
                                :backgroundColor="'white'"
                                :backgroundColorHover="'white'"
                                :tooltip="useTooltipDownloadExcelFile"
                                @click="downloadData('raw')"
                            ></WButtonCircle>

                            <WButtonCircle
                                style="margin:5px;"
                                :icon="mdiMonitorArrowDown"
                                :backgroundColor="'white'"
                                :backgroundColorHover="'white'"
                                :tooltip="tooltipDownloadExcelFileForDisplay"
                                @click="downloadData('display')"
                                v-if="hasBtnDownloadDisplay"
                            ></WButtonCircle>

                            <!-- 呼叫端於opt.optForUploadData.uploadMode預先指定上傳模式時, 以editable停用模式選擇彈窗(WPopup點擊觸發區即會自行開啟), 由clickUpload直接開啟選檔視窗 -->
                            <WPopup
                                v-model="showPickUploadMode"
                                :labelContent="labelContentForUpload"
                                :cmpZIndex="cmpZIndex"
                                :editable="uploadModePreset===''"
                            >

                                <template v-slot:trigger>
                                    <WButtonCircle
                                        style="margin:5px;"
                                        :icon="mdiUpload"
                                        :backgroundColor="'white'"
                                        :backgroundColorHover="'white'"
                                        :tooltip="tooltipUploadExcelFile"
                                        @click="clickUpload"
                                    ></WButtonCircle>
                                </template>

                                <template v-slot:content>

                                    <div style="padding:10px; font-size:0.8rem; color:#666; background:#eee;">
                                        {{uploadModeTitle}}
                                    </div>

                                    <div style="padding:15px;">

                                        <WButtonChip
                                            style="margin-right:15px;"
                                            :text="kpUploadModeItems['replace']"
                                            :backgroundColor="'white'"
                                            :backgroundColorHover="'#f6f6f6'"
                                            @click="showPickUploadMode=false;uploadData('replace')"
                                        ></WButtonChip>

                                        <WButtonChip
                                            _style="margin:5px;"
                                            :text="kpUploadModeItems['append']"
                                            :backgroundColor="'white'"
                                            :backgroundColorHover="'#f6f6f6'"
                                            @click="showPickUploadMode=false;uploadData('append')"
                                        ></WButtonChip>

                                    </div>

                                </template>

                            </WPopup>

                            <slot
                                name="btns-right"
                                :editable="useEditable"
                            ></slot>

                        </div>
                    </div>

                </template>

                <!-- 顯示模式 -->
                <template v-else>

                    <div :style="`display:flex; align-items:center;`">

                        <div
                            :style="`${useMenuPaddingStyle} background:${useMenuBackgroundColor};`"
                            v-if="enableMenu"
                        >
                            <div style="display:flex; align-items:center;">

                                <slot
                                    name="btns-left"
                                    :editable="useEditable"
                                ></slot>

                                <!-- 下載數據按鈕一律顯示, 無數據列時只下載表頭(提示改用tooltipDownloadExcelFileForHead) -->
                                <WButtonCircle
                                    style="margin:5px;"
                                    :icon="mdiDownload"
                                    :tooltip="useTooltipDownloadExcelFile"
                                    :backgroundColor="'white'"
                                    :backgroundColorHover="'white'"
                                    @click="downloadData('raw')"
                                ></WButtonCircle>

                                <WButtonCircle
                                    style="margin:5px;"
                                    :icon="mdiMonitorArrowDown"
                                    :tooltip="tooltipDownloadExcelFileForDisplay"
                                    :backgroundColor="'white'"
                                    :backgroundColorHover="'white'"
                                    @click="downloadData('display')"
                                    v-if="hasBtnDownloadDisplay"
                                ></WButtonCircle>

                                <slot
                                    name="btns-right"
                                    :editable="useEditable"
                                ></slot>

                            </div>
                        </div>

                        <div
                            :style="`${useInforPadding}`"
                            v-if="enableInfor"
                        >
                            <slot
                                name="infor"
                                :infor="{name:nameTrans,description:descriptionTrans}"
                            >

                                <div :style="`display:inline-block; ${hasEffNameAndDesp?'margin-left:5px;':''}`">
                                    <div style="font-size:1.0rem;">
                                        {{nameTrans}}
                                    </div>
                                    <div style="font-size:0.8rem; opacity:0.8;">
                                        {{descriptionTrans}}
                                    </div>
                                </div>

                            </slot>
                        </div>

                    </div>

                </template>

            </div>

            <WAggridVue
                ref="cmp"
                :height="tableHeight"
                :opt="useOpt"
            >

                <!-- 轉發cell-render, cell-tooltip, head-render, head-tooltip至w-aggrid-vue, 須加v-if守衛: w-aggrid-vue偵測到slot存在即改用slot renderer, 若無條件轉發, 呼叫端未給slot時儲存格與head會被渲染成空白 -->
                <template v-slot:cell-render="props" v-if="$scopedSlots['cell-render']">
                    <slot name="cell-render" v-bind="props"></slot>
                </template>

                <template v-slot:cell-tooltip="props" v-if="$scopedSlots['cell-tooltip']">
                    <slot name="cell-tooltip" v-bind="props"></slot>
                </template>

                <template v-slot:head-render="props" v-if="$scopedSlots['head-render']">
                    <slot name="head-render" v-bind="props"></slot>
                </template>

                <template v-slot:head-tooltip="props" v-if="$scopedSlots['head-tooltip']">
                    <slot name="head-tooltip" v-bind="props"></slot>
                </template>

            </WAggridVue>

        </template>
    </div>
</template>

<script>
import { mdiDownload, mdiMonitorArrowDown, mdiUpload, mdiDeleteForever, mdiTextBoxPlusOutline } from '@mdi/js/mdi.js'
import get from 'lodash-es/get.js'
import map from 'lodash-es/map.js'
import each from 'lodash-es/each.js'
import sortBy from 'lodash-es/sortBy.js'
import pull from 'lodash-es/pull.js'
import size from 'lodash-es/size.js'
import every from 'lodash-es/every.js'
import trim from 'lodash-es/trim.js'
import isEqual from 'lodash-es/isEqual.js'
import isEqualWith from 'lodash-es/isEqualWith.js'
import cloneDeep from 'lodash-es/cloneDeep.js'
import isarr from 'wsemi/src/isarr.mjs'
import isfun from 'wsemi/src/isfun.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import isearr from 'wsemi/src/isearr.mjs'
import isbol from 'wsemi/src/isbol.mjs'
import isobj from 'wsemi/src/isobj.mjs'
import iseobj from 'wsemi/src/iseobj.mjs'
import arr2dt from 'wsemi/src/arr2dt.mjs'
import getltdtkeys from 'wsemi/src/getltdtkeys.mjs'
import ltdtmapping from 'wsemi/src/ltdtmapping.mjs'
import setOwnKey from 'wsemi/src/setOwnKey.mjs'
import genID from 'wsemi/src/genID.mjs'
import getDiag from 'wsemi/src/getDiag.mjs'
import WButtonCircle from 'w-component-vue/src/components/WButtonCircle.vue'
import WPopup from 'w-component-vue/src/components/WPopup.vue'
import WText from 'w-component-vue/src/components/WText.vue'
import WButtonChip from 'w-component-vue/src/components/WButtonChip.vue'
import domResize from 'w-component-vue/src/js/domResize.mjs'
import parseSpace from 'w-component-vue/src/js/parseSpace.mjs'
import convertColor from 'w-component-vue/src/js/convertColor.mjs'
import WAggridVue from 'w-aggrid-vue/src/components/WAggridVue.vue'


//OPT_CHECKS, opt內有對應屬性之鍵(language、editable、hideIds、fixIds、checkId)之有效條件, 不符者視為未給而採屬性之值
const OPT_CHECKS = new Map([
    ['language', (v) => v === 'en' || v === 'zh-tw' || v === 'zh-cn'],
    ['defCellEditable', isbol],
    ['kpHeadHide', isobj],
    ['kpHeadFixLeft', isobj],
    ['kpHeadCheckBox', isobj],
])


//getEffOpt, 取opt內有給之鍵: 值為undefined與null者視為未給, 有對應屬性之鍵另須為有效值
function getEffOpt(opt) {
    return Object.fromEntries(Object.entries(isobj(opt) ? opt : {}).filter(([k, v]) => {
        if (v === undefined || v === null) {
            return false
        }
        return !OPT_CHECKS.has(k) || OPT_CHECKS.get(k)(v)
    }))
}


//getOwn, 取列物件之自有鍵之值, 列不為物件或無該鍵者為undefined; 欄名為字面鍵名(不解析「.」), 不得取到物件之內建成員(例如constructor), 與w-aggrid-vue一致
function getOwn(row, key) {
    return isobj(row) && Object.hasOwn(row, key) ? row[key] : undefined
}


//cloneRows, 逐列各自複製: 整個陣列一次cloneDeep者, 其中為同一物件之數列(或共用之內層物件)複製後仍為同一物件, 編輯其一會改動其他列
function cloneRows(rows) {
    return map(rows, (row) => cloneDeep(row))
}


//logErr, 本組件錯誤之診斷輸出(wsemi getDiag): 預設於console只輸出固定詞彙之label與摘要(錯誤類別與代碼), 不含錯誤訊息原文與所給之值; 原錯誤(經遮罩)只由opt.funLog或opt.logDetail取得, 同w-aggrid-vue
//reason為w-aggrid-vue拒絕時之固定代碼(例如'can not read excel'), 沒有者不給
function logErr(vo, label, err, reason) {
    let diag = getDiag(get(vo, 'opt'), { safeKeys: ['reason'] })
    diag(label, { ...(isestr(reason) ? { reason } : {}), ...diag.brief(err) }, () => err)
}


//markRowsFrom, 新增或刪除列而給予表格新的列陣列(rows)後呼叫, 使該次改變所引發之rowsChange以from('insert'或'delete')交出, 否則w-aggrid-vue只知列陣列換新而交出'load'
//ag-grid之rowDataUpdated事件延後送達, 但由誰接收於發出當下即排定, 且此處之監聽函數先於w-aggrid-vue之處理函數執行; 故只於本次更新期間監聽, 不受其前後之換表影響
function markRowsFrom(vo, rows, from) {
    let getApi = get(vo, '$refs.cmp.getApi')
    let api = isfun(getApi) ? getApi() : null
    if (!isfun(get(api, 'addEventListener'))) {
        return
    }
    let fn = () => {
        if (from === '') {
            return
        }
        vo.rowsFrom = from
        Promise.resolve().then(() => {
            vo.rowsFrom = ''
        })
    }
    api.addEventListener('rowDataUpdated', fn)
    vo.$nextTick(() => {
        //同一次更新內其後又換表或再增刪者, 表格所載入者不是rows, 不由本次交出
        if (get(vo, 'useOpt.rows') !== rows) {
            from = ''
        }
        if (!(isfun(api.isDestroyed) && api.isDestroyed())) {
            api.removeEventListener('rowDataUpdated', fn)
        }
    })
}


//isUploadMode, 有效之上傳模式
function isUploadMode(v) {
    return v === 'replace' || v === 'append'
}


//getContentHeight, 元素內容區之高度(不含框線與內距), 為計算後樣式之小數值, 不用捨入為整數之offsetHeight; 元素不存在或不顯示('auto')者為0
function getContentHeight(ele) {
    if (!ele) {
        return 0
    }
    let cs = getComputedStyle(ele)
    let h = parseFloat(cs.height)
    if (!Number.isFinite(h)) {
        return 0
    }
    if (cs.boxSizing === 'border-box') {
        each(['borderTopWidth', 'borderBottomWidth', 'paddingTop', 'paddingBottom'], (k) => {
            h -= parseFloat(cs[k])
        })
    }
    return h
}


/**
 * 可增刪列、編輯與Excel上傳下載之表格元件
 *
 * 方法(以ref取得元件後呼叫，例如this.$refs.table.save())：
 * save()：無輸入，回傳當前的name、description、rows與修改前的nameTemp、descriptionTemp、rowsTemp所構成的物件，無法儲存時回傳{ err }；為同步函數，不觸發事件
 * uploadData(mode)：開啟選檔視窗上傳Excel檔案，mode為上傳模式字串，可選'replace'、'append'，有效時以其為準，未給或無效時取opt.optForUploadData.uploadMode
 *
 * opt之各鍵給undefined或null者視為未給；opt.language、opt.defCellEditable、opt.kpHeadHide、opt.kpHeadFixLeft、opt.kpHeadCheckBox有對應之屬性，給有效值(各kp物件含空物件)時複寫屬性，無效值視為未給而採屬性之值
 *
 * @vue-prop {String} [language='en'] 輸入指定語系字串，可選'en'、'zh-tw'、'zh-cn'，可被opt.language複寫，預設為'en'
 * @vue-prop {Boolean} [enableInfor=true] 輸入是否使用資訊區(資料名稱name與資料描述description)布林值，預設為true
 * @vue-prop {String} [name=''] 輸入資料名稱字串，name與description任一變更時，資訊區兩者皆重設為所給之值，未存之修改不保留，預設''
 * @vue-prop {String} [description=''] 輸入資料描述字串，預設''
 * @vue-prop {Object} [inforPaddingStyle={v:0,h:0}] 輸入資訊區(資料名稱name與資料描述description)內寬距離物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:0,h:0}
 * @vue-prop {Boolean} [enableMenu=true] 輸入是否使用選單按鈕區布林值，預設為true
 * @vue-prop {Object} [menuPaddingStyle={v:3,h:3}] 輸入選單按鈕區內寬距離物件，可用鍵值為v、h、left、right、top、bottom，v代表同時設定top與bottom，h代表設定left與right，若有重複設定時後面鍵值會覆蓋前面，各鍵值為寬度數字，單位為px，預設{v:3,h:3}
 * @vue-prop {String} [menuBackgroundColor='transparent'] 輸入選單按鈕區背景顏色字串，預設'transparent'
 * @vue-prop {String|Array} [sortColIds=''] 輸入初始化時自動排序數據的欄位，為字串或陣列，若輸入陣列時則依照順序排序，故最末者代表最終排序，各欄名為字面鍵名(含「.」者不解析為巢狀路徑)。預設''
 * @vue-prop {String|Array} [hideIds=''] 輸入欲隱藏欄位字串或陣列，可被opt.kpHeadHide複寫，預設''
 * @vue-prop {String|Array} [fixIds=''] 輸入欲固定於左側欄位字串或陣列，可被opt.kpHeadFixLeft複寫，預設''
 * @vue-prop {String} [checkId=''] 輸入欲使用核選方塊欄位字串，供勾選後刪除列，只在可編輯(見editable)時有作用，顯示模式須使用核選方塊者改給opt.kpHeadCheckBox，可被opt.kpHeadCheckBox複寫，預設''
 * @vue-prop {String|Array} [removeIdsWhenDownload=''] 輸入下載Excel檔案時欲移除的欄位字串或陣列，作用於下載數據與下載過濾後數據，移除後無任何欄位時觸發error事件且不產生檔案，預設''
 * @vue-prop {Function} [funGetLtdtHookWhenDownload=null] 輸入下載Excel檔案時針對ltdt數據階段的攔截處理函數，輸入為各列數據陣列(為副本，值已依useCellFormatWhenDownload格式化)，無數據列時輸入為空陣列，須同步回傳處理後之數據陣列(不支援Promise)且各列皆為非空物件，回傳空陣列時只輸出表頭列，回傳不合約定或函數拋錯時觸發error事件且不產生檔案，預設為null
 * @vue-prop {Function} [funGetMatHookWhenDownload=null] 輸入下載Excel檔案時針對mat數據階段的攔截處理函數，輸入為首列為表頭之二維陣列(已經funGetLtdtHookWhenDownload處理)，須同步回傳處理後之二維陣列(不支援Promise)且至少一列非空，無數據列且funGetLtdtHookWhenDownload未加入數據時只含表頭1列，回傳不合約定或函數拋錯時觸發error事件且不產生檔案，預設為null
 * @vue-prop {Boolean} [useHeadWhenDownload=false] 輸入下載Excel檔案時是否將欄位鍵值轉換成head布林值，此需提供opt.kpHead物件，若欲將下載之檔案填寫後上傳回來，須以opt.kpConvertKeysWhenUploadData將表頭名稱對回欄位鍵值，且opt.kpHead之名稱須非空且不重複，預設為false
 * @vue-prop {Boolean} [useCellFormatWhenDownload=true] 輸入下載Excel檔案時是否依opt.kpCellFormat格式化各欄值布林值，true時下載內容與畫面一致(有格式化函數之欄為格式化後字串)，false時下載原值，無opt.kpCellFormat時無作用，對應w-aggrid-vue之downloadData與downloadDisplayData之useFormat，預設為true；下載之各屬性無效時使用預設，opt.debug為true時提示
 * @vue-prop {Object} [kpColumnFormatWhenDownload={}] 輸入下載Excel檔案時各欄之儲存格格式物件，鍵為欄位key、值為Excel格式代碼字串(例如'@'為文字、'0.00'為2位小數)，套用於整欄(含表頭與其後尚無資料之儲存格)，作用於下載數據、下載過濾後數據與只有表頭之下載，未指定之欄為通用格式；下載之檔欲填寫後上傳時，文字欄給'@'可使輸入之'1-3'、'0780809014'維持原文字，不被Excel轉為日期或數值，對應w-aggrid-vue之downloadData與downloadDisplayData之kpColumnFormat，預設{}
 * @vue-prop {String} [fileNameWhenDownload='data.xlsx'] 輸入下載Excel檔案時儲存檔名稱字串，未以'.xlsx'結尾(不分大小寫)時自動補上，例如'a.b'存為'a.b.xlsx'，預設'data.xlsx'
 * @vue-prop {String} [sheetNameWhenDownload='data'] 輸入下載Excel檔案時sheet名稱字串，須符合Excel分頁名稱規則(至多31字且表情符號等計2字、不含[ ] : * ? / \、首尾非單引號、非History)，不符時改用'data'，預設'data'
 * @vue-prop {Boolean} [editable=false] 輸入是否可編輯布林值，可被opt.defCellEditable複寫：實際可否編輯為opt.defCellEditable(為布林值時)，否則為editable，儲存格、選單按鈕(新增、刪除、上傳)、資訊區輸入框、checkId之核選方塊、opt.kpRowDrag之列拖曳與Delete鍵清除儲存格皆依此值，預設為false
 * @vue-prop {String} [textLabelDataName='Data name:'] 輸入數據名稱字串，預設'Data name:'
 * @vue-prop {String} [textPlaceholderDataName='Please enter data name'] 輸入數據名稱placeholder字串，預設'Please enter data name'
 * @vue-prop {String} [textLabelDataDescription='Data description:'] 輸入數據說明字串，預設'Data description:'
 * @vue-prop {String} [textPlaceholderDataDescription='Please enter data description'] 輸入數據說明placeholder字串，預設'Please enter data description'
 * @vue-prop {String} [tooltipAddRow='add new row'] 輸入新增數據按鈕tooltip字串，預設'add new row'
 * @vue-prop {String} [tooltipDeleteSelectedRows='delete selected rows'] 輸入刪除選擇數據按鈕tooltip字串，預設'delete selected rows'
 * @vue-prop {String} [tooltipDownloadExcelFile='download data to Excel file'] 輸入下載數據成為Excel檔案按鈕tooltip字串，預設'download data to Excel file'
 * @vue-prop {String} [tooltipDownloadExcelFileForDisplay='download filtered data to Excel file'] 輸入下載過濾後數據成為Excel檔案按鈕tooltip字串，預設'download filtered data to Excel file'
 * @vue-prop {String} [tooltipDownloadExcelFileForHead='download headers to Excel file'] 輸入無數據列時下載數據按鈕之tooltip字串，下載數據按鈕於編輯與顯示模式皆一律顯示，無數據列(表格主數據列為0列，即opt.rows為空陣列或數據列已全部刪除，不含置頂置底列)時按下載只有表頭1列之Excel檔案，表頭依opt.keys之順序並套用removeIdsWhenDownload與useHeadWhenDownload，與有數據時所下載檔案之第1列相同，可供使用者填寫後上傳，此時改用本提示文字；不影響下載過濾後數據按鈕；給予空字串則不顯示tooltip，已自訂tooltipDownloadExcelFile語系之呼叫端應一併給予，預設'download headers to Excel file'
 * @vue-prop {String} [tooltipUploadExcelFile='upload data to Excel file'] 輸入上傳Excel數據檔案按鈕tooltip字串，預設'upload data to Excel file'
 * @vue-prop {String} [successMsgFromAddRow='add row successfully'] 輸入新增數據成功事件訊息字串，預設'add row successfully'
 * @vue-prop {String} [errorMsgFromAddRow='can not add row'] 輸入無法新增數據事件訊息字串，例如opt.beforeAddRow拋錯(原因由opt.funLog或opt.logDetail取得)，此時不變動表格數據，預設'can not add row'
 * @vue-prop {String} [errorMsgFromRemoveRow='can not remove selected rows'] 輸入移除數據失敗事件訊息字串，預設'can not remove selected rows'
 * @vue-prop {String} [successMsgFromUploadData='upload data successfully'] 輸入上傳數據成功事件訊息字串，預設'upload data successfully'
 * @vue-prop {String} [errorMsgFromUploadData='can not upload data'] 輸入無法上傳數據事件訊息字串，例如非Excel檔案、指定之sheet不存在、opt.optForUploadData.beforeUpload拋錯或回傳不合約定(原因由opt.funLog或opt.logDetail取得)，此時不變動表格數據，預設'can not upload data'
 * @vue-prop {String} [errorMsgFromUploadEmptyData='no effective data'] 輸入上傳檔案中無有效數據事件訊息字串，即上傳處理後無數據列，或各列於表格欄位之值皆為空(含檔案表頭與表格欄位不符)，此時不變動表格數據，預設'no effective data'
 * @vue-prop {String} [successMsgFromDownloadData='download data successfully'] 輸入下載檔案成功事件訊息字串，預設'download data successfully'
 * @vue-prop {String} [errorMsgFromDownloadData='can not download data'] 輸入無法下載檔案事件訊息字串，例如移除後無任何欄位、下載掛鉤回傳不合約定或拋錯(原因由opt.funLog或opt.logDetail取得)，此時不產生檔案，預設'can not download data'
 * @vue-prop {String} [errorMsgFromNoName='no data name'] 輸入未輸入數據名稱事件訊息字串，預設'no data name'
 * @vue-prop {String} [errorMsgFromNoData='no data'] 輸入未給予有效數據事件訊息字串，預設'no data'
 * @vue-prop {String} [uploadModeTitle='Choose mode of upload:'] 輸入選擇上傳模式彈窗標題字串，opt.optForUploadData.uploadMode有預先指定時不顯示此彈窗，預設'Choose mode of upload:'
 * @vue-prop {String} [uploadModeTextForReplace='Replace'] 輸入取代上傳模式文字字串，預設'Replace'
 * @vue-prop {String} [uploadModeTextForAppend='Append'] 輸入插入於最後上傳模式文字字串，預設'Append'
 * @vue-prop {String} [labelContentForUpload=null] 輸入針對上傳模式之popup彈窗teleport至body內之內容div所給予之wtlp屬性值字串，供查找使用，預設null
 * @vue-event {String} success 當新增數據、上傳數據、下載數據成功時觸發，回傳對應成功訊息字串
 * @vue-event {String} error 當新增數據、移除數據、上傳數據、下載數據失敗時觸發，回傳對應錯誤訊息字串；使用者於上傳選檔視窗取消時不觸發
 * @vue-slot {Object} infor 顯示模式下資訊區之渲染slot，slot props為{ infor }，infor為{ name, description }
 * @vue-slot {Object} btns-left 選單按鈕區最左側之插入slot，slot props為{ editable }，editable為實際可否編輯
 * @vue-slot {Object} btns-right 選單按鈕區最右側之插入slot，slot props為{ editable }，editable為實際可否編輯
 * @vue-slot {Object} cell-render 輸入cell之渲染slot，轉發至w-aggrid-vue，slot props為{ value, valueFormatted, key, row }，value為原值，valueFormatted為該欄有opt.kpCellFormat時之格式化值，否則為undefined
 * @vue-slot {Object} cell-tooltip 輸入cell之tooltip渲染slot，轉發至w-aggrid-vue，slot props為{ value, valueFormatted, key, row }，value為原值，valueFormatted為該欄有opt.kpCellFormat時之格式化值，否則為undefined，slot內容於掛載時取靜態HTML快照，不支援事件綁定、子組件狀態與響應式更新
 * @vue-slot {Object} head-render 輸入head之渲染slot，轉發至w-aggrid-vue，slot props為{ value, key }
 * @vue-slot {Object} head-tooltip 輸入head之tooltip渲染slot，轉發至w-aggrid-vue，slot props為{ value, key }，slot內容於掛載時取靜態HTML快照，不支援事件綁定、子組件狀態與響應式更新
 * @vue-prop {Object} [opt={}] 輸入w-aggrid-vue設定物件，預設{}
 * @vue-prop {Array} [opt.keys] 輸入資料各欄位keys，為列物件之字面鍵名(含「.」者不解析為巢狀路徑)，與物件內建成員同名(例如'constructor')者同一般欄位，未給或為空陣列時取opt.rows全部列之欄位聯集：欄名為整數者依數值由小到大排在最前，其餘依首次出現之順序；要指定順序者給opt.keys
 * @vue-prop {Array} opt.rows 輸入資料列，各列為物件，內含各欄位keys之值，例[{},{},...,{}]，載入時逐列各自複製，其後之編輯不影響所給之資料列，數列為同一物件者亦互不影響。儲存格一律顯示為文字，不解析為HTML，須顯示元素或樣式者使用cell-render slot
 * @vue-prop {Object} [opt.kpHead={}] 輸入key對應head物件，預設各key值為本身key值
 * @vue-prop {String} [opt.defHeadAlignH='center'] 輸入head預設之左右對齊字串，預設為'center'
 * @vue-prop {Object} [opt.kpHeadAlignH={}] 輸入key對應head之左右對齊字串物件，預設各key值為defHeadAlignH
 * @vue-prop {Boolean} [opt.defHeadSort=true] 輸入head預設之是否允許排序布林值，預設為true
 * @vue-prop {Object} [opt.kpHeadSort={}] 輸入key對應head之是否允許排序物件，預設各key值為defHeadSort
 * @vue-prop {Function|String} [opt.defHeadSortMethod=null] 輸入head預設之排序方式函數或字串，若需自行定義則給予函數，若需使用內建的自動轉型判斷方式則給予'auto'字串，預設為null
 * @vue-prop {Object} [opt.kpHeadSortMethod={}] 輸入key對應head之排序方式函數或字串，若需自行定義則給予函數，若需使用內建的自動轉型判斷方式則給予'auto'字串，預設各key值為defHeadSortMethod
 * @vue-prop {Object} [opt.kpHeadFixLeft={}] 輸入key對應head之是否固定於左側物件，為物件(含空物件)時複寫組件fixIds，預設各key值為false
 * @vue-prop {Boolean} [opt.defHeadFilter=true] 輸入head預設之是否允許過濾布林值，預設為true
 * @vue-prop {Object} [opt.kpHeadFilter={}] 輸入key對應head之是否允許過濾物件，預設各key值為defHeadFilter
 * @vue-prop {String} [opt.defHeadFilterType='num'] 輸入head預設過濾器字串，可選'num'、'text'、'time'，其餘值使用預設(opt.debug為true時提示)，預設為'num'
 * @vue-prop {Object} [opt.kpHeadFilterType={}] 輸入key對應head之過濾器物件，可使用'num'、'text'、'time'，未指定之欄採用opt.defHeadFilterType，其餘值亦採用opt.defHeadFilterType(opt.debug為true時提示)，預設{}
 * @vue-prop {Boolean} [opt.defHeadDrag=true] 輸入head預設之是否允許拖曳布林值，預設為true
 * @vue-prop {Object} [opt.kpHeadDrag={}] 輸入key對應head之是否允許拖曳物件，預設各key值為defHeadDrag
 * @vue-prop {Object} [opt.kpHeadCheckBox={}] 輸入key對應head與key的各列是否使用核選方塊物件，為物件(含空物件)時複寫組件checkId，編輯與顯示模式皆有作用，預設各key值為false
 * @vue-prop {Object} [opt.kpHeadFocusHighlight={}] 輸入key對應key的各列於獲得焦點時是否高亮顯示物件，預設各key值為true
 * @vue-prop {Object} [opt.kpHeadHide={}] 輸入key對應head是否隱藏物件，為物件(含空物件)時複寫組件hideIds，預設各key值為false；以w-aggrid-vue之showKeys方法改變顯示之欄後，隱藏之欄與opt.keys之內容皆未變者，其後之設定變更保留showKeys之結果
 * @vue-prop {Object} [opt.kpRowStyle={}] 輸入key對應row style之物件，可設定各key欄之函數，函數給予cell值需回傳之row style，任一函數拋錯時該列不套用任何樣式(其餘各列照常)，並於console以error層級說明，同一份設定只說明一次，預設各key值為undefined
 * @vue-prop {Object} [opt.kpRowDrag={}] 輸入key對應col之是否能拖曳排序物件，只在可編輯(見editable)時有作用，拖曳後之列序為save回傳之列序，表頭過濾或排序生效時不可拖曳，預設各key值為false
 * @vue-prop {Function} [opt.genRowsPinnTop=null] 輸入產生置頂rows函數，輸入為表內全部數據，回傳置頂列陣列，拋錯或回傳非陣列時視為沒有置頂列，表格其餘照常顯示，並於console以error層級說明，同一份設定只說明一次，預設為null
 * @vue-prop {Function} [opt.genRowsPinnBottom=null] 輸入產生置底rows函數，輸入為表內全部數據，回傳置底列陣列，拋錯或回傳非陣列時之處置同opt.genRowsPinnTop，預設為null
 * @vue-prop {Object} [opt.kpColStyle={}] 輸入key對應col style之物件，可設定各key欄之col style，預設各key值為undefined
 * @vue-prop {Object} [opt.kpColSpan={}] 輸入key對應col span之物件，各key值為函數，簽名為(value, key, row, params)，回傳該儲存格合併之欄數，須為1以上之整數或其數字字串，其餘視為1(不合併)，預設各key值為undefined
 * @vue-prop {Number} [opt.defHeadMinWidth=null] 輸入cell預設最小寬度數字，單位為px，為0以上之有限數值或其數字字串，其餘視為未給，預設為null
 * @vue-prop {Number} [opt.defHeadMaxWidth=null] 輸入cell預設最大寬度數字，單位為px，為0以上之有限數值或其數字字串，其餘視為未給，預設為null
 * @vue-prop {Object} [opt.kpHeadWidth={}] 輸入key對應cell之寬度物件，單位為px，各值為0以上之有限數值或其數字字串，其餘視為未給，預設各key值為undefined
 * @vue-prop {String} [opt.defCellAlignH='center'] 輸入cell預設之左右對齊字串，預設為'center'
 * @vue-prop {Object} [opt.kpCellAlignH={}] 輸入key對應cell之左右對齊字串物件，預設各key值為defCellAlignH
 * @vue-prop {Boolean} [opt.defCellEditable=editable] 輸入是否可編輯布林值，為布林值時複寫組件editable(所及之範圍見editable)，預設同組件editable
 * @vue-prop {Object} [opt.kpCellEditable={}] 輸入key對應cell之是否可編輯物件，只控制各欄之儲存格而不影響選單等其他部分，各key值可為布林值，或簽名為(params)=>boolean之函數(params同ag-grid之EditableCallbackParams)逐列判斷，預設各key值為實際可否編輯(見editable)
 * @vue-prop {Object} [opt.kpCellFormat={}] 輸入key對應cell之值格式化函數物件，函數簽名為(value, key, row, params)，回傳顯示字串(顯示為文字，不解析為HTML)，回傳null或undefined代表不格式化維持原值；函數拋錯時該格顯示原值，並於console以error層級說明，同一份設定只說明一次(下載時拋錯則觸發error事件且不產生檔案)；所有原值(含null、undefined、空字串)皆原樣傳入，編輯模式新增列之各欄為空字串(欄位id除外，為自動產生之識別碼)，故函數內須自行處理空值(如回傳null)；作用於顯示與下載(下載時row同為該列完整數據、params為null，可由組件useCellFormatWhenDownload關閉)，排序、過濾、編輯與save回傳之rows仍為原值；與cell-render slot可並用，預設各key值為undefined
 * @vue-prop {Object} [opt.kpConvertKeysWhenUploadData={}] 輸入上傳Excel檔案時將檔案表頭名稱轉為欄位key之對照物件，例如{ '製造商': 'make' }，於opt.optForUploadData.beforeUpload之前套用，值為null、undefined者表頭名不轉換，轉換後與檔案既有表頭同名時依欄序後者覆蓋；檔案內重複之表頭取第一欄：讀取時第2欄起依序改名為'<表頭>_1'、'<表頭>_2'(與其他表頭同名者序號續增)後才比對本物件，預設{}
 * @vue-prop {Function} [opt.rowsChange=function(){}] 輸入rows change之觸發事件，傳入(rows, { from })，rows為表內全部數據之列陣列，from為引發該次觸發之動作：'load'為使用端換入數據(換opt、換opt.rows)，'insert'為新增列，'delete'為刪除勾選列，'edit'為編輯儲存格，'paste'為貼上，'upload'為上傳，'rowDrag'為列拖曳寫回；'load'只表示該次觸發不是在表格內改變數據所致，不代表數據與載入時相同；同一次畫面更新內既增刪列又換入數據者只觸發一次，以實際載入表格之數據為準；其餘規則見w-aggrid-vue之opt.rowsChange，預設為function(){}
 * @vue-prop {Function} [opt.rowClick=function(){}] 輸入row click之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.rowDbClick=function(){}] 輸入row double click之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.rowChange=function(){}] 輸入row change之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.rowChecked=function(){}] 輸入row checked之觸發事件，需使用checkId或kpHeadCheckBox開啟指定key的head與對應rows使用checkbox，有勾選而換表時傳入空陣列，該次呼叫晚於畫面更新，預設為function(){}
 * @vue-prop {Function} [opt.rowMouseEnter=function(){}] 輸入row mouseenter之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.rowMouseLeave=function(){}] 輸入row mouseleave之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.cellClick=function(){}] 輸入cell click之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.cellDbClick=function(){}] 輸入cell double click之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.cellChange=function(){}] 輸入cell change之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.cellMouseEnter=function(){}] 輸入cell mouseenter之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.cellMouseLeave=function(){}] 輸入cell mouseleave之觸發事件，預設為function(){}
 * @vue-prop {Function} [opt.rowDragEnter=function(){}] 輸入開始拖曳列之觸發事件，需使用kpRowDrag，傳入(ind, -1, row)，ind為被拖曳之列之列序，row為被拖曳之整列，預設為function(){}
 * @vue-prop {Function} [opt.rowDragMove=function(){}] 輸入拖曳列移動時之觸發事件，傳入(indFrom, indTo, row)，indFrom為開始拖曳時之列序，indTo為當下之列序，預設為function(){}
 * @vue-prop {Function} [opt.rowDragEnd=function(){}] 輸入於表格內放開被拖曳列之觸發事件，傳入(indFrom, indTo, row, rows)，rows為依opt.keys提取之新列序數據副本，就地修改不影響表格，預設為function(){}
 * @vue-prop {Function} [opt.rowDragLeave=function(){}] 輸入被拖曳列離開表格之觸發事件，傳入同rowDragEnd，預設為function(){}
 * @vue-prop {Function} [opt.rowDragChange=function(){}] 輸入拖曳排序寫回表格後之觸發事件，於rowDragEnd或rowDragLeave之後觸發，傳入同rowDragEnd，rows為寫回後之列序，被拖曳之列已不在表格者不觸發，預設為function(){}
 * @vue-prop {Function} [opt.filterChange=function(){}] 輸入filter change之觸發事件，於掛載時與表頭過濾變更時各觸發1次，過濾中換成無欄位而不顯示之表時亦觸發1次，傳入{ from, filterall, flts, isFilter }，isFilter為是否過濾中(組件據此顯示下載過濾後數據按鈕)，其餘鍵值見w-aggrid-vue之opt.filterChange，預設為function(){}
 * @vue-prop {Boolean} [opt.autoFitColumn=false] 輸入當表格尺寸變更時自動調整欄寬布林值，預設false
 * @vue-prop {String} [opt.language=language] 輸入指定語系字串，可選'en'、'zh-tw'、'zh-cn'，有效時複寫組件language，預設同組件language
 * @vue-prop {Object} [opt.localeText={}] 輸入覆寫表格文字之字典物件，鍵同ag-grid之locale鍵(例如'noRowsToShow'、'filterOoo'，另有'noRowsToShowFiltered')，值為字串(可為空字串)，未給之鍵採用language之內建文字；字串原樣使用，不代入ag-grid之${variable}佔位；非物件時視為未給，值非字串之鍵略過(兩者皆於opt.debug為true時提示)，預設{}
 * @vue-prop {Boolean} [opt.showOverlayWhenFilteredEmpty=true] 輸入有數據列而過濾後無任何列可顯示時，是否顯示提示文字布林值，文字為localeText之'noRowsToShowFiltered'；數據本身為空時顯示者為'noRowsToShow'，不受此限；非布林值時使用預設(opt.debug為true時提示)，預設為true
 * @vue-prop {Boolean} [opt.debug=false] 輸入是否提示無效之選項布林值，恰為true時，opt、下載之各屬性(sheetNameWhenDownload除外)與opt.optForUploadData有給予但無效者由w-aggrid-vue提示，不含所給之值，同一鍵同一原因於頁面載入期間只提示一次，提示內之鍵名為w-aggrid-vue者(例如useCellFormatWhenDownload為useFormat)；交給opt.funLog，未給予時以console.warn輸出，預設為false
 * @vue-prop {Boolean} [opt.logDetail=false] 輸入是否於console輸出診斷訊息(使用端函數拋錯、新增列、上傳、下載失敗與非預期之內部錯誤等)之細節布林值，預設只輸出固定詞彙、鍵名、值之形狀與錯誤類別，不含所給之值與錯誤訊息原文，須恰為true才輸出遮罩後之細節，預設為false
 * @vue-prop {Function} [opt.funLog=null] 輸入診斷訊息之輸出函數，格式為(label, safe, detail)=>{}，label為固定詞彙之訊息，safe為安全摘要物件，detail為遮罩後之細節(例如原錯誤，有細節之訊息才有)；給予時表格與本組件之診斷訊息皆只交給它而不寫console(logDetail不作用)，預設為null
 * @vue-prop {Function} [opt.beforeAddRow=undefined] 輸入編輯模式新增數據前之修改新列事件，輸入newRow，須同步回傳newRow(不支援Promise)且為有內容之物件，回傳不合約定(例如忘記回傳)時不插入新列並觸發error事件(固定文字'invalid opt.beforeAddRow: must return an object')，函數拋錯時不插入新列並觸發error事件(errorMsgFromAddRow，原因由opt.funLog或opt.logDetail取得)，預設為undefined，newRow之各欄為空字串而id為自動產生之識別碼
 * @vue-prop {Object} [opt.optForUploadData={}] 輸入呼叫組件uploadData上傳檔案時用的設定物件，內部調用wsemi的getDataFromExcelFileU8Arr讀取Excel檔案，物件可給予鍵值：uploadMode代表上傳模式字串(可選'replace'、'append'，有給予時點擊上傳按鈕不顯示模式選擇彈窗而直接開啟選檔視窗，未給予或非前述值時由彈窗選擇；直接呼叫組件uploadData並給予有效之模式引數者，以引數為準)，beforeUpload代表上傳前的處理數據函數(輸入讀取所得之數據陣列(已依opt.kpConvertKeysWhenUploadData轉換表頭)，回傳處理後之數據陣列或Promise，各列須為物件，未給予時自動去除於表格各欄位之值皆為空的無效數據；處理後無數據列或各列於表格欄位皆無值時觸發error事件(errorMsgFromUploadEmptyData)，拋錯或回傳非陣列等不合約定時觸發error事件(errorMsgFromUploadData)，皆不變動表格數據；選檔後至處理完成前已換表者，不寫入並觸發error事件(errorMsgFromUploadData))，debug與funLog同opt.debug與opt.funLog而只作用於上傳(未給者採opt.debug與opt.funLog)，parseSheetInd代表提取Excel檔案的第幾個sheet之非負整數或整數字串(依活頁簿分頁順序且含隱藏分頁，預設為0)，組件不會修改此物件，optForUploadData預設{}
 * @vue-prop {Function} [opt.modifyDataWhenSave=undefined] 輸入當儲存時修改儲存數據事件，輸入rows，須同步回傳rows陣列(不支援Promise)，回傳非陣列(例如忘記回傳)時save回傳{ err }且err為固定文字'invalid opt.modifyDataWhenSave: must return an array'，函數拋錯時save回傳{ err }且err為該錯誤，預設為undefined
 * @vue-prop {Boolean} [opt.checkNoDataWhenSave=false] 輸入當儲存時是否檢核無數據布林值，預設false
 * @vue-prop {Number} [cmpZIndex=3000] 輸入彈窗使用z-index數字，供嵌於高z-index彈窗內時提高層級，預設3000
 */
export default {
    directives: {
        domresize: domResize(),
    },
    components: {
        WButtonCircle,
        WPopup,
        WText,
        WButtonChip,
        WAggridVue,
    },
    props: {
        language: {
            type: String,
            default: 'en',
        },
        enableInfor: {
            type: Boolean,
            default: true,
        },
        name: {
            type: String,
            default: '',
        },
        description: {
            type: String,
            default: '',
        },
        inforPaddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 0,
                    h: 0,
                }
            },
        },
        enableMenu: {
            type: Boolean,
            default: true,
        },
        menuPaddingStyle: {
            type: Object,
            default: () => {
                return {
                    v: 3,
                    h: 3,
                }
            },
        },
        menuBackgroundColor: {
            type: String,
            default: 'transparent',
        },
        sortColIds: {
            type: [String, Array],
            default: '',
            // default: 'order',
        },
        hideIds: {
            type: [String, Array],
            default: '',
            // default: () => [
            //     'id',
            //     'mappingId',
            //     'order',
            //     'isActive',
            // ],
        },
        fixIds: {
            type: [String, Array],
            default: '',
        },
        checkId: {
            type: String,
            default: '',
        },
        removeIdsWhenDownload: {
            type: [String, Array],
            default: '',
            // default: () => [
            //     'id',
            //     'mappingId',
            //     'order',
            //     'isActive',
            // ],
        },
        funGetLtdtHookWhenDownload: {
            type: Function,
            default: null,
        },
        funGetMatHookWhenDownload: {
            type: Function,
            default: null,
        },
        useHeadWhenDownload: {
            type: Boolean,
            default: false,
        },
        useCellFormatWhenDownload: {
            type: Boolean,
            default: true,
        },
        kpColumnFormatWhenDownload: {
            type: Object,
            default: () => {
                return {}
            },
        },
        fileNameWhenDownload: {
            type: String,
            default: 'data.xlsx',
        },
        sheetNameWhenDownload: {
            type: String,
            default: 'data',
        },
        editable: {
            type: Boolean,
            default: false,
        },
        textLabelDataName: {
            type: String,
            default: 'Data name:', //數據名稱
        },
        textPlaceholderDataName: {
            type: String,
            default: 'Please enter data name', //請輸入數據名稱
        },
        textLabelDataDescription: {
            type: String,
            default: 'Data description:', //數據說明
        },
        textPlaceholderDataDescription: {
            type: String,
            default: 'Please enter data description', //請輸入數據說明
        },
        tooltipAddRow: {
            type: String,
            default: 'add new row', //新增數據
        },
        tooltipDeleteSelectedRows: {
            type: String,
            default: 'delete selected rows', //刪除選擇數據
        },
        tooltipDownloadExcelFile: {
            type: String,
            default: 'download data to Excel file', //下載數據成為Excel檔案
        },
        tooltipDownloadExcelFileForDisplay: {
            type: String,
            default: 'download filtered data to Excel file', //下載過濾後數據成為Excel檔案
        },
        tooltipDownloadExcelFileForHead: {
            type: String,
            default: 'download headers to Excel file', //下載表頭成為Excel檔案
        },
        tooltipUploadExcelFile: {
            type: String,
            default: 'upload data to Excel file', //上傳數據 Excel 檔案
        },
        successMsgFromAddRow: {
            type: String,
            default: 'add row successfully', //新增數據成功
        },
        errorMsgFromAddRow: {
            type: String,
            default: 'can not add row', //無法新增數據
        },
        errorMsgFromRemoveRow: {
            type: String,
            default: 'can not remove selected rows', //移除數據失敗
        },
        successMsgFromUploadData: {
            type: String,
            default: 'upload data successfully', //上傳數據成功
        },
        errorMsgFromUploadData: {
            type: String,
            default: 'can not upload data', //無法上傳數據
        },
        errorMsgFromUploadEmptyData: {
            type: String,
            default: 'no effective data', //上傳檔案中無有效數據
        },
        successMsgFromDownloadData: {
            type: String,
            default: 'download data successfully', //下載檔案成功
        },
        errorMsgFromDownloadData: {
            type: String,
            default: 'can not download data', //無法下載檔案
        },
        errorMsgFromNoName: {
            type: String,
            default: 'no data name', //未輸入數據名稱
        },
        errorMsgFromNoData: {
            type: String,
            default: 'no data', //未給予有效數據
        },
        uploadModeTitle: {
            type: String,
            default: 'Choose mode of upload:',
        },
        uploadModeTextForReplace: {
            type: String,
            default: 'Replace',
        },
        uploadModeTextForAppend: {
            type: String,
            default: 'Append',
        },
        labelContentForUpload: {
            type: String,
            default: null,
        },
        cmpZIndex: {
            type: Number,
            default: 3000,
        },
        opt: {
            type: Object,
            default: null,
        },
    },
    data: function() {
        return {
            mdiDownload,
            mdiMonitorArrowDown,
            mdiUpload,
            mdiDeleteForever,
            mdiTextBoxPlusOutline,

            tableHeight: 1, //ag-grid需先給予最小高度供顯示, resize才會驅動
            menuDetectHeight: 1, //選單區供尺寸偵測用之墊高(px), 使其高度恆大於0, 為內距而不計入選單區之內容區高度

            showPickUploadMode: false,

            paramsTemp: null,
            settingsTemp: null,

            nameTrans: '',
            descriptionTrans: '',
            rowsSelect: [],
            useOpt: null,

            nameTemp: '',
            descriptionTemp: '',
            rowsTemp: [],

            isFilter: false,

            rowsFrom: '', //即將觸發之rowsChange是否為新增('insert')或刪除('delete')列所致, 否則為空字串, 詳markRowsFrom

        }
    },
    computed: {

        changeParamsForInfor: function() {
            // console.log('computed changeParamsForInfor')

            let vo = this

            //for trigger
            let name = vo.name
            let description = vo.description

            //save
            vo.nameTrans = trim(vo.name)
            vo.descriptionTrans = trim(vo.description)

            //backup, 不能使用vo.nameTrans與vo.descriptionTemp備份, 會導致computed掛勾記憶體無法觸發事件變更
            vo.nameTemp = trim(vo.name)
            vo.descriptionTemp = trim(vo.description)

            vo.___changeParamsForInfor___ = { name, description }
            return ''
        },

        changeParamsForTable: function() {
            //console.log('computed changeParamsForTable')

            let vo = this

            //for trigger, rows通常是undefined變更為有效數據, 此時會驅動; null同未給(undefined), 於兩者間切換不算換表, optKeys亦同
            let rows = get(vo, 'opt.rows') ?? undefined
            let hideIds = vo.hideIds
            let fixIds = vo.fixIds
            let checkId = vo.checkId
            let editable = vo.editable

            //optKeys, 換表時(例如由空表換成另一張空表)rows可能深度相等, 須另比對keys才會重建, 否則欄位與表頭沿用前表
            let optKeys = get(vo, 'opt.keys') ?? undefined

            //settings, 數據列以外之設定, 僅此類變更時不重建(重建會以opt.rows覆蓋編輯中之數據), 改於下方只更新設定
            let settings = { ...vo.opt, rows: null, keys: vo.useKeys, languageOfCmp: vo.language }

            //paramsTemp
            let paramsTemp = {
                rows, hideIds, fixIds, checkId, editable, optKeys
            }

            //check, changeParamsForTable掛在dom上, 可能因為dom變更而被觸發, 或因數據為物件(例如rows)可能被修改, 於dom變更時被視為有變而觸發, 故需添加偵測外部數據是否有變才呼叫genOpt
            if (!isEqual(vo.paramsTemp, paramsTemp)) {

                //genOpt
                vo.genOpt()

                //save
                vo.paramsTemp = cloneDeep(paramsTemp)
                vo.settingsTemp = cloneDeep(settings)

            }
            else if (!isEqualWith(vo.settingsTemp, settings, (a, b) => {
                //函數視為相同: 使用端於模板內寫函數者, 每次重繪皆為新函數
                return isfun(a) && isfun(b) ? true : undefined
            })) {

                //useOpt, 沿用目前(含未存之編輯與增刪)之數據列, w-aggrid-vue之changeParam會偵測而更新
                if (vo.useOpt !== null) {
                    vo.useOpt = vo.genUseOpt(vo.useOpt.rows)
                }

                //save
                vo.settingsTemp = cloneDeep(settings)

            }

            return ''
        },

        kpUploadModeItems: function() {
            //console.log('computed kpUploadModeItems')

            let vo = this

            //kp
            let kp = {
                replace: vo.uploadModeTextForReplace,
                append: vo.uploadModeTextForAppend,
            }

            return kp
        },

        uploadModePreset: function() {
            //console.log('computed uploadModePreset')

            let vo = this

            //uploadMode, 呼叫端於opt.optForUploadData.uploadMode預先指定之上傳模式, 僅接受'replace'與'append', 其餘視為未指定而由彈窗選擇
            let uploadMode = get(vo, 'opt.optForUploadData.uploadMode', '')
            if (!isUploadMode(uploadMode)) {
                uploadMode = ''
            }

            return uploadMode
        },

        useEditable: function() {
            //console.log('computed useEditable')

            let vo = this

            //實際可否編輯: opt.defCellEditable為布林值者優先, 否則取editable; 儲存格、選單、資訊區、核選欄與列拖曳皆只依此值
            let defCellEditable = get(vo, 'opt.defCellEditable')
            if (isbol(defCellEditable)) {
                return defCellEditable
            }

            return vo.editable === true
        },

        useKeys: function() {
            //console.log('computed useKeys')

            let vo = this

            //ks
            let ks = []
            if (isearr(get(vo, 'opt.keys'))) {
                ks = get(vo, 'opt.keys')
            }
            else {
                //未給opt.keys時取opt.rows全部列之欄位聯集(各列欄位可不同), opt.rows非陣列時為[]
                ks = getltdtkeys(get(vo, 'opt.rows'))
            }

            return ks
        },

        useKpHead: function() {
            //console.log('computed useKpHead')

            let vo = this

            //kpHeads
            let kpHeads
            if (iseobj(get(vo, 'opt.kpHead'))) {
                kpHeads = get(vo, 'opt.kpHead')
            }
            else {
                kpHeads = {}
                each(vo.useKeys, (k) => {
                    setOwnKey(kpHeads, String(k), k)
                })
            }

            return kpHeads
        },

        hasEffRows: function() {
            //console.log('computed hasEffRows')

            let vo = this

            return size(get(vo, 'useOpt.rows', [])) > 0
        },

        hasBtnDownloadDisplay: function() {
            //console.log('computed hasBtnDownloadDisplay')

            let vo = this

            //下載過濾後數據按鈕, 過濾中且有數據列時才顯示(下載數據按鈕則一律顯示)
            return vo.isFilter && vo.hasEffRows
        },

        useTooltipDownloadExcelFile: function() {
            //console.log('computed useTooltipDownloadExcelFile')

            let vo = this

            //無數據列時下載數據按鈕實際只下載表頭, 故改用表頭版提示文字
            if (vo.hasEffRows) {
                return vo.tooltipDownloadExcelFile
            }
            return vo.tooltipDownloadExcelFileForHead
        },

        hasEffUseOpt: function() {
            //console.log('computed hasEffUseOpt')

            let vo = this

            return vo.useOpt !== null
        },

        hasEffNameAndDesp: function() {
            //console.log('computed hasEffNameAndDesp')

            let vo = this

            return vo.nameTrans !== '' || vo.descriptionTrans !== ''
        },

        hasEffLabelNameAndDesp: function() {
            //console.log('computed hasEffLabelNameAndDesp')

            let vo = this

            return vo.textLabelDataName !== '' || vo.textLabelDataDescription !== ''
        },

        useInforPadding: function() {
            //console.log('computed useInforPadding')

            let vo = this

            //parseSpace
            let cs = parseSpace(vo.inforPaddingStyle)

            //padding
            let padding = `padding:${cs};`

            return padding
        },

        useMenuPaddingStyle: function() {
            //console.log('computed useMenuPaddingStyle')

            let vo = this

            //parseSpace
            let cs = parseSpace(vo.menuPaddingStyle)

            //padding
            let padding = `padding:${cs};`

            return padding
        },

        useMenuBackgroundColor: function() {
            //console.log('computed useMenuBackgroundColor')

            let vo = this

            return convertColor(vo.menuBackgroundColor)
        },

    },
    methods: {

        getPanelSize: function(ele) {
            // console.log('methods getPanelSize', ele)

            //面板之比較用尺寸, 高度同domresize取內容區高度: 面板高度含內距與框線(box-sizing為border-box)者, 只改內距或框線時外框不變, 以外框比較即不重算
            //內容區高度為0者以1計, 否則視為隱藏而不發出事件; 面板真為隱藏者由偵測器另以外框判定
            return {
                width: ele.offsetWidth,
                height: Math.max(getContentHeight(ele), 1),
            }
        },

        domresize: function(msg) {
            // console.log('methods domresize', msg)

            let vo = this

            //tableHeight, 面板內容區高度扣除選單區(含資訊區)內容區高度, 兩者皆不顯示時選單區高度為0; 面板自身亦受監看, 未給高度之面板由表格撐開, 故算得之值須等於現值才不會逐次改變: 高度取小數, 結果取至0.1px以消去版面單位(1/64px)之捨入
            let minHeight = 200
            let h = getContentHeight(vo.$el) - getContentHeight(vo.$refs.menu)
            vo.tableHeight = Math.max(Math.round(h * 10) / 10, minHeight)

        },

        default: function() {
            // console.log('methods default')

            let vo = this

            //表格隨之移除而不再發出事件, 原有勾選或過濾者以既有之回呼通知使用端; 本函數可能於render內執行, 故延後通知
            //回呼與是否通知皆於此時取定, 通知前可能已換入另一張表, 不得再讀vo.opt
            let opt = vo.opt
            let rowChecked = size(vo.rowsSelect) > 0 ? get(opt, 'rowChecked') : null
            let filterChange = vo.isFilter ? get(opt, 'filterChange') : null
            if (isfun(rowChecked) || isfun(filterChange)) {
                vo.$nextTick(() => {
                    if (vo._isDestroyed) {
                        return
                    }
                    if (isfun(rowChecked)) {
                        rowChecked.call(opt, [])
                    }
                    if (isfun(filterChange)) {
                        filterChange.call(opt, { from: 'heads', filterall: '', flts: [], isFilter: false })
                    }
                })
            }

            vo.tableHeight = 200
            vo.rowsSelect = []
            vo.isFilter = false
            vo.useOpt = null
            vo.rowsTemp = []
            //不能清空nameTrans與descriptionTrans, 因default可能會被genOpt觸發, 而若是name與description變更在前, opt.rows變更在後, nameTrans與descriptionTrans被清空就無法顯示, 故得獨立出來分開處理
            // vo.nameTrans = ''
            // vo.descriptionTrans = ''
            // vo.nameTemp = ''
            // vo.descriptionTemp = ''

        },

        genUseOpt: function(rows) {
            // console.log('methods genUseOpt')

            let vo = this

            //opt, 未給與無效者皆已去除, 不得以vo.opt直接複寫
            let opt = getEffOpt(vo.opt)

            //useOpt
            let useOpt = {

                defCellAlignH: 'center',

                ...opt,

                //由此組件複寫
                language: vo.language,
                rows,
                keys: vo.useKeys,
                defCellEditable: vo.useEditable,
                kpHead: vo.useKpHead,
                rowChecked: function(rs) {
                    // console.log('rowChecked rs', rs)

                    //save
                    vo.rowsSelect = map(rs, (r) => ({ ...r })) //與呼叫端脫勾, 呼叫端改動引數時不影響刪除之對象

                    //call
                    if (isfun(get(vo.opt, 'rowChecked'))) {
                        vo.opt.rowChecked(rs)
                    }

                },
                filterChange: function(msg) {
                    // console.log('filterChange msg', msg)

                    //save
                    let isFilter = get(msg, 'isFilter', false)
                    vo.isFilter = isFilter

                    //call
                    if (isfun(get(vo.opt, 'filterChange'))) {
                        vo.opt.filterChange(msg)
                    }

                },
                rowsChange: function(rs, msg) {
                    // console.log('rowsChange', rs, msg)

                    //from, 本組件新增或刪除列時w-aggrid-vue交出者為'load', 改為'insert'或'delete'
                    let from = vo.rowsFrom
                    vo.rowsFrom = ''
                    if (from !== '' && get(msg, 'from', 'load') === 'load') {
                        msg = { ...msg, from }
                    }

                    //call
                    if (isfun(opt.rowsChange)) {
                        opt.rowsChange(rs, msg)
                    }

                },
            }

            //hideIds
            if (isestr(vo.hideIds)) {
                useOpt.kpHeadHide = arr2dt([vo.hideIds], true)
            }
            else if (isearr(vo.hideIds)) {
                useOpt.kpHeadHide = arr2dt(vo.hideIds, true)
            }

            //fixIds
            if (isestr(vo.fixIds)) {
                useOpt.kpHeadFixLeft = arr2dt([vo.fixIds], true)
            }
            else if (isearr(vo.fixIds)) {
                useOpt.kpHeadFixLeft = arr2dt(vo.fixIds, true)
            }

            //checkId, 核選欄供刪除列用, 故與刪除鈕同於可編輯時才有
            if (vo.useEditable) {
                if (isestr(vo.checkId)) {
                    useOpt.kpHeadCheckBox = arr2dt([vo.checkId], true)
                }
            }

            //modify by opt
            if (iseobj(opt)) {
                let optTemp = cloneDeep({ ...opt, rows: null })
                each(Object.keys(optTemp), (k) => {
                    //defCellEditable已計入useEditable; rowChecked與filterChange亦不複寫, 前面之包裝函數會更新rowsSelect與isFilter後再呼叫呼叫端之回呼, 若被複寫則刪除鈕與下載過濾後數據鈕無法出現; rowsChange之包裝函數改寫from, 亦不複寫
                    if (k !== 'keys' && k !== 'rows' && k !== 'kpHead' && k !== 'editable' && k !== 'defCellEditable' && k !== 'rowChecked' && k !== 'filterChange' && k !== 'rowsChange') { //已於前面使用過就不複寫, 例如rows會被重排序一定不能被複寫回原數據
                        setOwnKey(useOpt, k, optTemp[k])
                    }
                })
            }

            //kpRowDrag, 列拖曳會改變列序, 不可編輯者不提供
            if (!vo.useEditable) {
                delete useOpt.kpRowDrag
            }

            return useOpt
        },

        genOpt: function() {
            // console.log('methods genOpt')

            let vo = this

            //check
            if (size(vo.useKeys) === 0) {
                vo.default()
                return
            }

            //rows
            let rows = null
            if (isarr(get(vo, 'opt.rows'))) { //若有rows則使用

                //rows
                //w-aggrid-vue組件內採取會自動更新外部opt.rows
                //但這邊組件用於專案, 需用cloneDeep斷開與外面記憶體共用問題, 於組件內改變數據才不會影響外面, 另computed有偵測rows故外面改變內部可自動更新
                rows = cloneRows(get(vo, 'opt.rows'))

            }
            else {
                //若沒有rows則使用useKeys產生空數據

                //rows
                rows = [arr2dt(vo.useKeys)]

            }

            //sortColIds
            let sortColIds = isestr(vo.sortColIds) ? [vo.sortColIds] : vo.sortColIds
            if (isearr(sortColIds)) {
                each(sortColIds, (id) => {
                    try {
                        rows = sortBy(rows, isestr(id) ? (row) => getOwn(row, id) : id)
                    }
                    catch (err) {
                        logErr(vo, '[w-table-vue] sorting rows by sortColIds failed, the item is skipped', err)
                    }
                })
            }

            //backup
            vo.rowsTemp = cloneDeep(rows)

            //useOpt
            vo.useOpt = vo.genUseOpt(rows)

            //rowsSelect, 重建後表格亦清空勾選, 惟其通知較晚, 期間之刪除會以前一張表之列序作用於新表, 故於此先清空
            vo.rowsSelect = []

        },

        addRow: function() {
            //console.log('methods addRow')

            let vo = this

            //check
            if (size(vo.useKeys) === 0) {
                vo.default()
                vo.$emit('error', vo.errorMsgFromAddRow)
                return
            }

            //newRow
            let newRow = arr2dt(vo.useKeys)
            // console.log('newRow(ori)', newRow)

            //id
            newRow.id = genID()
            // console.log('newRow(add id)', newRow)

            try {

                //beforeAddRow
                if (isfun(get(vo, 'opt.beforeAddRow'))) {
                    newRow = vo.opt.beforeAddRow(newRow)
                    // console.log('newRow(beforeAddRow)', newRow)

                    //check, 回傳不是有內容之物件(忘記回傳, 或給非同步函數)時不插入
                    if (!iseobj(newRow)) {
                        vo.$emit('error', 'invalid opt.beforeAddRow: must return an object')
                        return
                    }

                }

                //rows, 既有各列已為本組件所有(載入與上傳時皆已複製), 只複製新列; 每次複製全部列者, 耗時隨列數增加
                let rows = [
                    ...vo.useOpt.rows,
                    cloneDeep(newRow), //與呼叫端脫勾, beforeAddRow可能回傳呼叫端持有之物件
                ]

                //save
                vo.useOpt.rows = rows //儲存新rows才有辦法觸發ag-grid展示變更
                markRowsFrom(vo, rows, 'insert')

                //nextTick, 變更數據後頁面會先渲染, nextTick後才能調捲軸, 否則太快執行會被頁面渲染蓋掉
                vo.$nextTick(() => {

                    //getApi
                    let getApi = get(vo, `$refs.cmp.getApi`)

                    //check
                    if (isfun(getApi)) {

                        //ensureIndexVisible, scrollTo(index)
                        let api = getApi()
                        api.ensureIndexVisible(vo.useOpt.rows.length - 1, 'bottom') //捲到最下

                    }

                })

                vo.$emit('success', vo.successMsgFromAddRow)
            }
            catch (err) {
                logErr(vo, '[w-table-vue] adding a row failed', err)
                vo.$emit('error', vo.errorMsgFromAddRow)
            }

        },

        removeRows: function() {
            // console.log('methods removeRows')

            let vo = this

            //rows
            let rows = get(vo, 'useOpt.rows', [])

            //check
            if (size(rows) === 0) {
                return
            }

            //inds
            let inds = map(vo.rowsSelect, 'rowInd')

            //check
            if (size(inds) === 0) {
                return
            }

            //filter, 為新陣列而各列沿用, 不複製全部列, 理由同addRow
            let sInds = new Set(inds)
            rows = rows.filter((row, ind) => !sInds.has(ind))

            //save
            try {
                vo.useOpt.rows = rows
                markRowsFrom(vo, rows, 'delete')
            }
            catch (err) {
                vo.$emit('error', vo.errorMsgFromRemoveRow)
            }

            //reset rowsSelect
            vo.rowsSelect = []

        },

        downloadData: function(mode = 'raw') {
            //console.log('methods downloadData', mode)

            let vo = this

            try {

                //keyFun
                let keyFun = ''
                if (mode === 'raw') {
                    keyFun = 'downloadData'
                }
                else if (mode === 'display') {
                    keyFun = 'downloadDisplayData'
                }
                else {
                    throw new Error(`invlaid mode[${mode}]`)
                }

                //fun
                let fun = get(vo, `$refs.cmp.${keyFun}`)

                //check
                if (!isfun(fun)) {
                    return
                }

                //downloadData
                fun({
                    funGetKeysHook: (keys) => {
                        // console.log('funGetKeysHook', keys)
                        if (isestr(vo.removeIdsWhenDownload)) {
                            pull(keys, vo.removeIdsWhenDownload)
                        }
                        else if (isearr(vo.removeIdsWhenDownload)) {
                            pull(keys, ...vo.removeIdsWhenDownload)
                        }
                        return keys
                    },
                    // funGetLtdtHook: function(ltdt) {
                    //     // console.log('funGetLtdtHook', ltdt)
                    //     return ltdt
                    // },
                    funGetLtdtHook: vo.funGetLtdtHookWhenDownload,
                    // funGetMatHook: function(mat) {
                    //     // console.log('funGetMatHook', mat)
                    //     return mat
                    // },
                    funGetMatHook: vo.funGetMatHookWhenDownload,
                    useHead: vo.useHeadWhenDownload, //default: false
                    useFormat: vo.useCellFormatWhenDownload, //default: true, 依opt.kpCellFormat格式化使下載與畫面一致
                    kpColumnFormat: vo.kpColumnFormatWhenDownload, //default: {}, 各欄於Excel之儲存格格式, 文字欄給'@'者於Excel填寫時不被轉為日期或數值
                    fileName: vo.fileNameWhenDownload, //default: 'data.xlsx', 未以.xlsx結尾者由w-aggrid-vue補上
                    sheetName: vo.sheetNameWhenDownload, //default: data
                    debug: get(vo, 'opt.debug'), //恰為true時提示上列無效之選項
                    funLog: get(vo, 'opt.funLog'),
                })

                vo.$emit('success', vo.successMsgFromDownloadData)
            }
            catch (err) {
                //w-aggrid-vue於無可下載欄位、掛鉤回傳不合約定等情形同步拋錯(訊息含原因)且不產生檔案, 事件只帶固定訊息, 故記錄原因
                logErr(vo, '[w-table-vue] downloading data failed', err)
                vo.$emit('error', vo.errorMsgFromDownloadData)
            }

        },

        clickUpload: function() {
            //console.log('methods clickUpload')

            let vo = this

            //check, 呼叫端已預先指定上傳模式時, 模式選擇彈窗已由WPopup之editable停用, 直接開啟選檔視窗
            if (vo.uploadModePreset !== '') {
                vo.uploadData(vo.uploadModePreset)
                return
            }

            //showPickUploadMode
            vo.showPickUploadMode = true

        },

        uploadData: function(uploadModeSelect) {
            //console.log('methods uploadData', uploadModeSelect)

            let vo = this

            //fun
            let fun = get(vo, `$refs.cmp.uploadData`)

            //check
            if (!isfun(fun)) {
                return
            }

            //optForUploadData, 淺拷貝後才寫入uploadMode與beforeUpload, 不可改寫呼叫端之opt.optForUploadData, 否則首次所選模式會被存入而使後續彈窗選擇失效
            let optForUploadData = get(vo, 'opt.optForUploadData')
            if (!isobj(optForUploadData)) {
                optForUploadData = {}
            }
            optForUploadData = { ...optForUploadData }

            //debug, funLog, 未另給者同表格之opt
            each(['debug', 'funLog'], (k) => {
                optForUploadData[k] = optForUploadData[k] ?? get(vo, ['opt', k])
            })

            //uploadMode, 引數有效時以引數為準, 否則取呼叫端預先指定者, 皆無者原樣交由w-aggrid-vue處置
            optForUploadData.uploadMode = isUploadMode(uploadModeSelect) || vo.uploadModePreset === '' ? uploadModeSelect : vo.uploadModePreset

            //beforeUpload, 包裝呼叫端之beforeUpload(未給予時使用預設之去除無效數據); 回傳值之檢查交由w-aggrid-vue: 無列或各列於表格欄位皆無值時以'no data'或'no matching keys'拒絕, 非陣列等不合約定時以'invalid beforeUpload return'拒絕, 皆於寫入表格前中止, 故取代與附加模式皆不變動表格數據
            let beforeUpload = get(optForUploadData, 'beforeUpload')
            if (!isfun(beforeUpload)) {
                beforeUpload = (rows) => {

                    //calc eff rows, 各列於表格欄位(useKeys)之值皆為空者視為無效, 欄位與表格不符之列寫入後亦為空列故一併去除
                    return rows.filter((row) => {
                        return !every(vo.useKeys, (k) => {
                            let v = getOwn(row, k)
                            return v === '' || v === null || v === undefined
                        })
                    })

                }
            }

            //chkTable, 選檔、讀檔或beforeUpload期間組件已銷毀或已換表(換表時rowsTemp恆為新參照, 見genOpt與default)者拋錯, 不得將前一張表之上傳寫入現有之表
            let rowsTemp = vo.rowsTemp
            let chkTable = () => {
                if (vo._isDestroyed || vo.rowsTemp !== rowsTemp) {
                    throw new Error('table is changed or destroyed during uploading')
                }
            }

            //isErrInBefore, 錯誤是否於beforeUpload內發生, 供與w-aggrid-vue之代碼區分(呼叫端所拋之物件可能亦有msg)
            let isErrInBefore = false

            optForUploadData.beforeUpload = async (rows) => {
                // console.log('beforeUpload', rows)
                try {
                    chkTable()
                    let rs = await beforeUpload(rows)
                    chkTable()
                    return isarr(rs) ? cloneRows(rs) : rs //與呼叫端脫勾
                }
                catch (err) {
                    isErrInBefore = true
                    throw err
                }
            }
            // console.log('optForUploadData', optForUploadData)

            //upload
            fun(optForUploadData)
                .then(() => {

                    //check, 組件已銷毀
                    if (vo._isDestroyed) {
                        return
                    }

                    //emit
                    vo.$emit('success', vo.successMsgFromUploadData)

                    //reset rowsSelect
                    vo.rowsSelect = []

                })
                .catch((err) => {

                    //check, 組件已銷毀
                    if (vo._isDestroyed) {
                        return
                    }

                    //msg, w-aggrid-vue之uploadData拒絕時之代碼
                    let msg = isErrInBefore ? '' : get(err, 'msg')

                    //check, 使用者於選檔視窗取消時w-aggrid-vue之uploadData以{ msg: 'no file' }reject, 屬正常操作, 靜默結束不觸發error事件
                    if (msg === 'no file') {
                        return
                    }

                    //check, 無有效數據: beforeUpload處理後無列('no data'), 或各列於表格欄位皆無值('no data'、'no matching keys', 例如表頭與欄位不符), 此時w-aggrid-vue尚未寫入, 表格數據未變動
                    if (msg === 'no data' || msg === 'no matching keys') {
                        vo.$emit('error', vo.errorMsgFromUploadEmptyData)
                        return
                    }

                    logErr(vo, '[w-table-vue] uploading data failed', err, msg)
                    vo.$emit('error', vo.errorMsgFromUploadData)
                })

        },

        save: function() {
            //console.log('methods save')

            let vo = this

            function core() {

                //save
                let name = trim(vo.nameTrans)
                let description = trim(vo.descriptionTrans)

                //check
                if (!isestr(name)) {
                    return { err: vo.errorMsgFromNoName }
                }

                //rows
                let rows = get(vo, 'useOpt.rows', [])

                //ltdtmapping, 其結果之各值仍與表格共用記憶體, 故須再cloneDeep, 令modifyDataWhenSave改動引數時不影響表格
                rows = cloneDeep(ltdtmapping(rows, vo.useKeys))

                //update fields
                if (isfun(get(vo, 'opt.modifyDataWhenSave'))) {
                    rows = vo.opt.modifyDataWhenSave(rows)
                    // rows = map(rows, (v, k) => {
                    //     if (!isestr(v.id)) {
                    //         v.id = genID()
                    //     }
                    //     v.mappingId = vo.mappingId
                    //     v.order = k
                    //     v.isActive = 'y'
                    //     return v
                    // })

                    //check, 回傳不是陣列(忘記回傳, 或給非同步函數)時回報錯誤, 不得當成數據存出
                    if (!isarr(rows)) {
                        return { err: 'invalid opt.modifyDataWhenSave: must return an array' }
                    }

                }

                //check
                let checkNoDataWhenSave = get(vo, 'opt.checkNoDataWhenSave')
                if (!isbol(checkNoDataWhenSave)) {
                    checkNoDataWhenSave = false
                }
                if (checkNoDataWhenSave && rows.length === 0) {
                    return { err: vo.errorMsgFromNoData }
                }

                //res
                let res = {
                    name,
                    nameTemp: vo.nameTemp,
                    description,
                    descriptionTemp: vo.descriptionTemp,
                    rows: cloneDeep(rows),
                    rowsTemp: cloneDeep(vo.rowsTemp),
                }
                // console.log('res', res)

                return res
            }

            //res
            let res
            try {
                res = core()
            }
            catch (err) {
                res = { err }
            }

            return res
        },

    }
}
</script>

<style scoped>
</style>
