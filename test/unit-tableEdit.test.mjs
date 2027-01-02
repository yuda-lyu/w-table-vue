//WTableEdit 自身之計算、事件與回傳(不起瀏覽器, 子元件為替身)
//規格: src/components/WTableEdit.vue 之 JSDoc 與 sgud/rule/rulebook.md R01～R05、R07～R11
//案名標[紅]者以修正前之 src 會紅(加入該案時之前一版), 標[對照]者改前改後皆綠
import fs from 'fs'
import path from 'path'
import assert from 'assert/strict'
import Vue from 'vue'
import loadVue from './tools/loadVue.mjs'
import { getSrcComponents } from './tools/srcDir.mjs'


Vue.config.productionTip = false
Vue.config.devtools = false

const MSG_ADD = 'invalid opt.beforeAddRow: must return an object'
const MSG_SAVE = 'invalid opt.modifyDataWhenSave: must return an array'

//BAD, 回呼回傳不合約定之情形: [說明, 回傳值]; 陣列與空物件是否合約定依回呼而異, 由各案另加
const BAD = [
    ['忘記回傳', () => undefined],
    ['null', () => null],
    ['字串', () => 'abc'],
    ['空字串', () => ''],
    ['數字', () => 5],
    ['true', () => true],
    ['非同步函數', () => Promise.resolve([{ a: 1, b: 'x' }])],
    ['函數', () => () => {}],
]


describe('unit-tableEdit', function() {
    let Cmp = null

    before(async function() {
        Cmp = Vue.extend(await loadVue('WTableEdit'))
    })

    //create, 建立未掛載之實例並執行一次 render(changeParamsForInfor、changeParamsForTable 於 render 時讀取), ev 為事件紀錄
    let create = (props) => {
        let vm = new Cmp({ propsData: { name: 'N0', description: 'D0', editable: true, ...props } })
        let ev = []
        vm.$on('success', (msg) => ev.push(['success', msg]))
        vm.$on('error', (msg) => ev.push(['error', msg]))
        vm._render()
        return { vm, ev }
    }

    //catchLogs, 執行 fn(可為非同步)期間所寫之 console.log、warn、error, 各為 [層級, ...引數]
    let catchLogs = async (fn) => {
        let logs = []
        let org = { log: console.log, warn: console.warn, error: console.error }
        for (let k of Object.keys(org)) {
            console[k] = (...a) => logs.push([k, ...a])
        }
        try {
            await fn()
        }
        finally {
            Object.assign(console, org)
        }
        return logs
    }

    //genOpt, 兩欄兩列之 opt
    let genOpt = (o = {}) => ({ keys: ['a', 'b'], rows: [{ a: 1, b: 'x' }, { a: 2, b: 'y' }], ...o })

    describe('欄位清單(opt.keys 之 JSDoc: 未給或為空陣列時取 opt.rows 全部列之欄位聯集)', function() {

        it('UK1[紅] 未給 opt.keys 時為全部列之欄位聯集, 依首次出現之順序', function() {
            let { vm } = create({ opt: { rows: [{ b: 1 }, { a: 2, b: 3 }, { c: 4 }] } })
            assert.deepEqual(vm.useOpt.keys, ['b', 'a', 'c'])
            assert.deepEqual(vm.useOpt.kpHead, { b: 'b', a: 'a', c: 'c' })
            assert.deepEqual(vm.save().rows, [{ b: 1, a: '', c: '' }, { b: 3, a: 2, c: '' }, { b: '', a: '', c: 4 }])
        })

        it('UK2[紅] opt.keys 為空陣列時同未給', function() {
            let { vm } = create({ opt: { keys: [], rows: [{ a: 1, b: 2 }] } })
            assert.deepEqual(vm.useOpt.keys, ['a', 'b'])
        })

        it('UK3[對照] 有給 opt.keys 時只用 opt.keys, 不併入列內之其他欄位', function() {
            let { vm } = create({ opt: { keys: ['b'], rows: [{ a: 1, b: 2 }] } })
            assert.deepEqual(vm.useOpt.keys, ['b'])
            assert.deepEqual(vm.save().rows, [{ b: 2 }])
        })

        it('UK4[對照] 無任何欄位可取(rows 為空陣列、未給、非陣列)時不建表, 新增列觸發 error 事件', function() {
            for (let opt of [{ rows: [] }, {}, { rows: 'abc' }, { rows: [{}] }]) {
                let { vm, ev } = create({ opt })
                assert.deepEqual(vm.useKeys, [], JSON.stringify(opt))
                assert.equal(vm.useOpt, null, JSON.stringify(opt))
                vm.addRow()
                assert.deepEqual(ev, [['error', 'can not add row']], JSON.stringify(opt))
            }
        })

    })

    describe('save(JSDoc: name、description、rows 為當前, nameTemp、descriptionTemp、rowsTemp 為修改前; 無法儲存時為 { err })', function() {

        it('SV1[紅] 修改名稱與說明後, nameTemp 與 descriptionTemp 為修改前之值', function() {
            let { vm } = create({ opt: genOpt() })
            vm.nameTrans = ' N1 '
            vm.descriptionTrans = ' D1 '
            assert.deepEqual(vm.save(), {
                name: 'N1',
                nameTemp: 'N0',
                description: 'D1',
                descriptionTemp: 'D0',
                rows: [{ a: 1, b: 'x' }, { a: 2, b: 'y' }],
                rowsTemp: [{ a: 1, b: 'x' }, { a: 2, b: 'y' }],
            })
        })

        it('SV2[紅] opt.modifyDataWhenSave 回傳非陣列時只回傳 { err: 固定文字 }, 不論是否檢核無數據', function() {
            for (let checkNoDataWhenSave of [false, true]) {
                for (let [name, f] of [...BAD, ['空物件', () => ({})], ['物件', () => ({ a: 1 })]]) {
                    let { vm } = create({ opt: genOpt({ checkNoDataWhenSave, modifyDataWhenSave: f }) })
                    assert.deepEqual(vm.save(), { err: MSG_SAVE }, `${name}, checkNoDataWhenSave=${checkNoDataWhenSave}`)
                }
            }
        })

        it('SV3[對照] opt.modifyDataWhenSave 收到當前數據, 其回傳之陣列(含空陣列)即為存出之 rows', function() {
            let got = []
            let f = (rows) => {
                got.push(rows.map((r) => ({ ...r })))
                return rows.map((r) => ({ ...r, c: r.a * 10 }))
            }
            let { vm } = create({ opt: genOpt({ modifyDataWhenSave: f }) })
            assert.deepEqual(vm.save().rows, [{ a: 1, b: 'x', c: 10 }, { a: 2, b: 'y', c: 20 }])
            assert.deepEqual(got, [[{ a: 1, b: 'x' }, { a: 2, b: 'y' }]])
            let r = create({ opt: genOpt({ modifyDataWhenSave: () => [] }) })
            assert.deepEqual(r.vm.save().rows, [])
        })

        it('SV4[對照] opt.modifyDataWhenSave 拋錯時 err 為該錯誤', function() {
            let err = new Error('from callback')
            let { vm } = create({
                opt: genOpt({
                    modifyDataWhenSave: () => {
                        throw err
                    }
                })
            })
            let r = vm.save()
            assert.deepEqual(Object.keys(r), ['err'])
            assert.equal(r.err, err)
        })

        it('SV5[對照] 名稱為空(含空白)時 err 為 errorMsgFromNoName, 不呼叫 opt.modifyDataWhenSave', function() {
            let n = 0
            let { vm } = create({
                errorMsgFromNoName: '缺名稱',
                opt: genOpt({
                    modifyDataWhenSave: (rows) => {
                        n++
                        return rows
                    }
                })
            })
            vm.nameTrans = '  '
            assert.deepEqual(vm.save(), { err: '缺名稱' })
            assert.equal(n, 0)
        })

        it('SV6[對照] 開啟 opt.checkNoDataWhenSave 且無數據時 err 為 errorMsgFromNoData, 未開啟時 rows 為空陣列', function() {
            let on = create({ errorMsgFromNoData: '缺數據', opt: { keys: ['a'], rows: [], checkNoDataWhenSave: true } })
            assert.deepEqual(on.vm.save(), { err: '缺數據' })
            let off = create({ opt: { keys: ['a'], rows: [] } })
            assert.deepEqual(off.vm.save().rows, [])
        })

    })

    describe('回呼與呼叫端脫勾(R03), 換設定不重建(R02)', function() {

        it('CB1[紅] opt.modifyDataWhenSave 改動引數之巢狀值後忘記回傳或拋錯時, 表格數據不變', function() {
            for (let mode of ['forgot', 'throw', 'ok']) {
                let f = (rows) => {
                    rows[0].a.qty = 9
                    if (mode === 'throw') {
                        throw new Error('from callback')
                    }
                    return mode === 'ok' ? rows : undefined
                }
                let { vm } = create({ opt: { keys: ['a'], rows: [{ a: { qty: 1 } }], modifyDataWhenSave: f } })
                let r = vm.save()
                assert.deepEqual(mode === 'ok' ? r.rows : Object.keys(r), mode === 'ok' ? [{ a: { qty: 9 } }] : ['err'], mode)
                assert.deepEqual(vm.useOpt.rows, [{ a: { qty: 1 } }], mode)
            }
        })

        it('CB2[紅] opt.rowChecked 改動引數時, 刪除者仍為勾選之列', function() {
            let { vm } = create({
                checkId: 'a',
                opt: genOpt({
                    rowChecked: (rs) => {
                        rs[0].rowInd += 1
                        rs.push({ rowInd: 1 })
                    }
                })
            })
            vm.useOpt.rowChecked([{ rowInd: 0, rowIndShow: 0, data: { a: 1, b: 'x' } }])
            vm.removeRows()
            assert.deepEqual(vm.save().rows, [{ a: 2, b: 'y' }])
        })

        it('CB3[紅] opt.beforeAddRow 回傳呼叫端持有之列時, 其後編輯新列不改動該列', function() {
            let opt = genOpt({ beforeAddRow: () => opt.rows[0] })
            let { vm } = create({ opt })
            vm.addRow()
            vm.useOpt.rows[2].b = 'edited'
            assert.deepEqual(opt.rows, [{ a: 1, b: 'x' }, { a: 2, b: 'y' }])
            assert.deepEqual(vm.save().rows[2], { a: 1, b: 'edited' })
        })

        it('ST1[紅] 只換數據列以外之設定時更新設定, 未存之數據列與修改前之值不變', function() {
            let { vm } = create({ opt: genOpt({ kpConvertKeysWhenUploadData: { X: 'a' }, defCellAlignH: 'left' }) })
            vm.addRow()
            vm.useOpt.rows[0].b = 'edited'
            let { rowsTemp } = vm
            vm.opt = genOpt({ kpConvertKeysWhenUploadData: { X: 'b' }, kpHead: { a: 'A', b: 'B' } })
            vm.language = 'zh-tw'
            vm._render()
            assert.deepEqual([vm.useOpt.kpConvertKeysWhenUploadData, vm.useOpt.defCellAlignH, vm.useOpt.kpHead, vm.useOpt.language], [{ X: 'b' }, 'center', { a: 'A', b: 'B' }, 'zh-tw'])
            assert.deepEqual(vm.save().rows, [{ a: 1, b: 'edited' }, { a: 2, b: 'y' }, { a: '', b: '' }])
            assert.equal(vm.rowsTemp, rowsTemp)
        })

        it('ST2[紅] 未給 opt.keys 而換入值相同、鍵序不同之列時, 欄序隨之更新', function() {
            let { vm } = create({ opt: { rows: [{ a: 1, b: 2 }] } })
            vm.opt = { rows: [{ b: 2, a: 1 }] }
            vm._render()
            assert.deepEqual(vm.useOpt.keys, ['b', 'a'])
            assert.deepEqual(vm.useOpt.kpHead, { b: 'b', a: 'a' })
        })

        it('ST4[紅] 換成新設定後再換回原設定, 仍隨之更新; 只換 language 亦更新', function() {
            let { vm } = create({ opt: genOpt({ defCellAlignH: 'left' }) })
            for (let v of ['right', 'left']) {
                vm.opt = genOpt({ defCellAlignH: v })
                vm._render()
                assert.equal(vm.useOpt.defCellAlignH, v)
            }
            vm.language = 'zh-tw'
            vm._render()
            assert.equal(vm.useOpt.language, 'zh-tw')
        })

        it('ST5[對照] 無欄位而未建表時只換設定, 不建表亦不拋錯', function() {
            let { vm } = create({ opt: { rows: [] } })
            let errs = []
            Vue.config.errorHandler = (err) => errs.push(err)
            try {
                vm.opt = { rows: [], kpHead: { a: 'A' } }
                vm._render()
            }
            finally {
                Vue.config.errorHandler = undefined
            }
            assert.deepEqual([vm.useOpt, errs], [null, []])
        })

        it('ST3[對照] 內容相同(含只有函數為新參照)者不更新; 換 rows 者重建', function() {
            let mkOpt = () => genOpt({ kpHead: { a: 'A' }, cellChange: () => {}, kpCellFormat: { a: () => 'x' } })
            let { vm } = create({ opt: mkOpt() })
            let { useOpt } = vm
            vm.opt = mkOpt()
            vm._render()
            assert.equal(vm.useOpt, useOpt)
            vm.opt = { ...mkOpt(), rows: [{ a: 9, b: 'z' }] }
            vm._render()
            assert.deepEqual([vm.save().rows, vm.save().rowsTemp], [[{ a: 9, b: 'z' }], [{ a: 9, b: 'z' }]])
        })

        it('ST6[紅] opt.keys、opt.rows 於未給、undefined 與 null 間切換時不重建, 未存之編輯、新增列與勾選仍在; 由 null 換成空陣列時重建', function() {
            let rows = [{ a: 1, b: 'x' }, { a: 2, b: 'y' }]
            for (let [key, base, ans] of [
                ['keys', { rows }, rows],
                ['rows', { keys: ['a', 'b'] }, []],
            ]) {
                let { vm } = create({ checkId: 'a', opt: { ...base } })
                vm.addRow()
                vm.useOpt.rows[0].b = 'edited'
                vm.useOpt.rowChecked([{ rowInd: 0 }])
                let { useOpt, rowsTemp } = vm
                let saved = vm.save().rows
                assert.deepEqual([saved[0].b, saved.length], ['edited', key === 'keys' ? 3 : 2], key)
                for (let [step, o] of [
                    ['未給 → null', { [key]: null }],
                    ['null → 未給', {}],
                    ['未給 → undefined', { [key]: undefined }],
                    ['undefined → null', { [key]: null }],
                ]) {
                    vm.opt = { ...base, ...o }
                    vm._render()
                    assert.ok(vm.useOpt === useOpt && vm.rowsTemp === rowsTemp, `${key}: ${step}`)
                    assert.deepEqual([vm.save().rows, vm.rowsSelect], [saved, [{ rowInd: 0 }]], `${key}: ${step}`)
                }
                vm.opt = { ...base, [key]: [] }
                vm._render()
                assert.deepEqual([vm.save().rows, vm.rowsSelect], [ans, []], `${key}: null → 空陣列`)
            }
        })

    })

    describe('uploadData(替身表格, 依 w-aggrid-vue 之約定: 取 beforeUpload 之結果後寫入當下之 opt.rows)', function() {

        //setup, 建立實例並換上替身表格; before 為讀完檔而尚未呼叫 beforeUpload 時執行者
        let setup = (optForUploadData, before = () => {}) => {
            let r = create({ errorMsgFromUploadData: '不能上傳', errorMsgFromUploadEmptyData: '無數據', opt: genOpt({ optForUploadData }) })
            r.vm.$refs = {
                cmp: {
                    uploadData: async (o) => {
                        await before(r.vm)
                        let rs = await o.beforeUpload([{ a: 5, b: 'up' }, { a: '', b: null }, { c: 1 }])
                        r.vm.useOpt.rows = rs
                    }
                }
            }
            return r
        }

        //run, 執行上傳並等其結束, 期間不輸出 console.log
        let run = async (vm) => {
            let log = console.log
            console.log = () => {}
            try {
                vm.uploadData('replace')
                await new Promise((resolve) => setTimeout(resolve, 20))
            }
            finally {
                console.log = log
            }
        }

        //change, 換成另一張表
        let change = (vm) => {
            vm.opt = genOpt({ rows: [{ a: 7, b: 'B' }] })
            vm._render()
        }

        it('UP1[對照] 未給 beforeUpload 時去除於表格各欄皆為空之列; 有給時以其結果寫入', async function() {
            let { vm, ev } = setup()
            await run(vm)
            assert.deepEqual([vm.useOpt.rows, ev], [[{ a: 5, b: 'up' }], [['success', 'upload data successfully']]])
            let t = setup({ beforeUpload: async (rows) => [rows[0], rows[0]] })
            await run(t.vm)
            assert.deepEqual(t.vm.useOpt.rows, [{ a: 5, b: 'up' }, { a: 5, b: 'up' }])
        })

        it('UP2[紅] 讀檔或 beforeUpload 期間換成另一張表時, 不寫入新表並觸發 error 事件', async function() {
            let n = 0
            let cs = {
                讀檔期間: setup({
                    beforeUpload: (rows) => {
                        n++
                        return rows
                    }
                }, change),
                beforeUpload期間: setup({
                    beforeUpload: async (rows) => {
                        change(cs.beforeUpload期間.vm)
                        return rows
                    }
                }),
            }
            for (let [name, { vm, ev }] of Object.entries(cs)) {
                await run(vm)
                let r = vm.save()
                assert.deepEqual([r.rows, r.rowsTemp, ev], [[{ a: 7, b: 'B' }], [{ a: 7, b: 'B' }], [['error', '不能上傳']]], name)
            }
            assert.equal(n, 0, '讀檔期間已換表者不呼叫 beforeUpload')
        })

        it('UP3[對照] 期間只換設定時照常寫入', async function() {
            let { vm, ev } = setup(undefined, (vm) => {
                vm.opt = { ...vm.opt, kpHead: { a: 'A', b: 'B' } }
                vm._render()
            })
            await run(vm)
            assert.deepEqual([vm.useOpt.rows, vm.useOpt.kpHead, ev.length], [[{ a: 5, b: 'up' }], { a: 'A', b: 'B' }, 1])
        })

        it('UP4[紅] 期間元件銷毀時, 不呼叫 beforeUpload、不寫入', async function() {
            let n = 0
            let { vm } = setup({
                beforeUpload: (rows) => {
                    n++
                    return rows
                }
            }, (vm) => vm.$destroy())
            await run(vm)
            assert.deepEqual([n, vm.useOpt.rows], [0, [{ a: 1, b: 'x' }, { a: 2, b: 'y' }]])
        })

        it('UP5[紅] beforeUpload 拋出帶 msg 之物件時, 不得當成取消選檔或無有效數據', async function() {
            for (let msg of ['no file', 'no data', 'no matching keys']) {
                let { vm, ev } = setup({
                    beforeUpload: () => {
                        throw { msg } // eslint-disable-line no-throw-literal
                    }
                })
                await run(vm)
                assert.deepEqual(ev, [['error', '不能上傳']], msg)
            }
        })

        it('UP6[對照] 表格以代碼拒絕時: 取消選檔不觸發事件, 無有效數據觸發 errorMsgFromUploadEmptyData', async function() {
            for (let [msg, ans] of [['no file', []], ['no data', [['error', '無數據']]], ['no matching keys', [['error', '無數據']]], ['other', [['error', '不能上傳']]]]) {
                let { vm, ev } = setup(undefined, () => Promise.reject({ msg }))
                await run(vm)
                assert.deepEqual(ev, ans, msg)
            }
        })

        it('UP7[紅] beforeUpload 回傳呼叫端持有之列時, 其後編輯不改動該列', async function() {
            let mine = [{ a: 8, b: { t: 1 } }]
            let { vm } = setup({ beforeUpload: () => mine })
            await run(vm)
            vm.useOpt.rows[0].b.t = 2
            assert.deepEqual(mine, [{ a: 8, b: { t: 1 } }])
        })

    })

    describe('downloadData(替身表格, 只驗交給 w-aggrid-vue 之選項)', function() {

        it('DL1[紅] kpColumnFormatWhenDownload 於下載數據與下載過濾後數據皆交為 kpColumnFormat; 未給時為 {}', function() {
            for (let [props, expect] of [[{ kpColumnFormatWhenDownload: { a: '@', b: '0.00' } }, { a: '@', b: '0.00' }], [{}, {}]]) {
                let { vm, ev } = create({ opt: genOpt(), ...props })
                let calls = []
                vm.$refs = {
                    cmp: {
                        downloadData: (o) => calls.push(['raw', o.kpColumnFormat]),
                        downloadDisplayData: (o) => calls.push(['display', o.kpColumnFormat]),
                    }
                }
                vm.downloadData('raw')
                vm.downloadData('display')
                assert.deepEqual(calls, [['raw', expect], ['display', expect]])
                assert.deepEqual(ev, [['success', 'download data successfully'], ['success', 'download data successfully']])
            }
        })

    })

    describe('addRow(opt.beforeAddRow 之 JSDoc: 須同步回傳有內容之物件, 否則不插入並觸發 error 事件)', function() {

        it('AR1[紅] 回傳不是有內容之物件時不插入, 只觸發 1 次 error 事件且為固定文字', function() {
            for (let [name, f] of [...BAD, ['空物件', () => ({})], ['空陣列', () => []], ['陣列', () => [{ a: 1 }]]]) {
                let { vm, ev } = create({ opt: genOpt({ beforeAddRow: f }) })
                vm.addRow()
                assert.deepEqual(ev, [['error', MSG_ADD]], name)
                assert.deepEqual(vm.save().rows, [{ a: 1, b: 'x' }, { a: 2, b: 'y' }], name)
            }
        })

        it('AR2[紅] 拋錯時不插入、不外拋, 觸發 error 事件(errorMsgFromAddRow)', async function() {
            let err = new Error('from callback')
            let { vm, ev } = create({
                errorMsgFromAddRow: '不能新增',
                opt: genOpt({
                    beforeAddRow: () => {
                        throw err
                    }
                })
            })
            await catchLogs(() => vm.addRow())
            assert.deepEqual(ev, [['error', '不能新增']])
            assert.deepEqual(vm.save().rows, [{ a: 1, b: 'x' }, { a: 2, b: 'y' }])
        })

        it('AR3[對照] 收到各欄為空字串且帶 id 之新列, 回傳之物件插入於最末並觸發 success 事件', function() {
            let got = []
            let { vm, ev } = create({
                opt: genOpt({
                    beforeAddRow: (r) => {
                        got.push({ ...r })
                        return { ...r, b: 'new' }
                    }
                })
            })
            vm.addRow()
            assert.equal(got.length, 1)
            assert.deepEqual([got[0].a, got[0].b, typeof got[0].id], ['', '', 'string'])
            assert.deepEqual(ev, [['success', 'add row successfully']])
            assert.deepEqual(vm.save().rows, [{ a: 1, b: 'x' }, { a: 2, b: 'y' }, { a: '', b: 'new' }])
        })

        it('AR4[對照] 未給 opt.beforeAddRow 時插入空白列, 不改動使用端之 opt.rows', function() {
            let opt = genOpt()
            let { vm, ev } = create({ opt })
            vm.addRow()
            assert.deepEqual(ev, [['success', 'add row successfully']])
            assert.deepEqual(vm.save().rows, [{ a: 1, b: 'x' }, { a: 2, b: 'y' }, { a: '', b: '' }])
            assert.equal(opt.rows.length, 2)
        })

    })

    describe('表格高度(R04: 面板內容區高度扣除選單區高度, 至少 200)', function() {
        let gcs = globalThis.getComputedStyle

        after(function() {
            if (gcs === undefined) {
                delete globalThis.getComputedStyle
            }
            else {
                globalThis.getComputedStyle = gcs
            }
        })

        //panel 為面板元素含框線與內距之高度, menu 為選單區元素含供偵測用之墊高 1 之高度(null 為選單區元素不存在); box 為面板元素之框線與內距
        //sizing 為兩元素之 box-sizing: 計算後樣式之 height 於 border-box 含框線與內距, 於 content-box 不含; 兩種須得相同結果
        const ZERO = { borderTopWidth: '0px', borderBottomWidth: '0px', paddingTop: '0px', paddingBottom: '0px' }
        let cssOf = (h, box, sizing) => {
            let cs = { ...ZERO, ...box }
            let edge = Object.keys(ZERO).reduce((s, k) => s + parseFloat(cs[k]), 0)
            return { ...cs, boxSizing: sizing, height: h === 'auto' ? h : `${sizing === 'border-box' ? h : h - edge}px` }
        }
        let calcBy = (sizing, panel, menu, box) => {
            let { vm } = create({ opt: genOpt() })
            globalThis.getComputedStyle = (ele) => ele.cs
            vm.$el = { cs: cssOf(panel, box, sizing) }
            vm.$refs = menu === null ? {} : { menu: { cs: cssOf(menu, { paddingBottom: '1px' }, sizing) } }
            vm.domresize()
            return vm.tableHeight
        }
        let calc = (panel, menu, box = {}) => {
            let r = calcBy('border-box', panel, menu, box)
            assert.equal(calcBy('content-box', panel, menu, box), r, 'box-sizing 不影響結果')
            return r
        }

        it('HT1[紅] 選單與資訊區皆不顯示(選單區高度 0)時為面板高度', function() {
            assert.equal(calc(400, 1), 400)
            assert.equal(calc(400, null), 400)
        })

        it('HT2[紅] 有選單時為面板高度扣除選單高度(墊高不計入)', function() {
            assert.equal(calc(400, 47), 354)
        })

        it('HT3[對照] 至少 200: 面板過矮或高度為 0 時為 200', function() {
            assert.equal(calc(150, 47), 200)
            assert.equal(calc(0, 1), 200)
        })

        it('HT5[紅] 面板之上下框線與內距各自扣除, 左右者不扣', function() {
            assert.equal(calc(400, 1, { borderTopWidth: '1px' }), 399)
            assert.equal(calc(400, 1, { borderBottomWidth: '2px' }), 398)
            assert.equal(calc(400, 47, { paddingTop: '4px' }), 350)
            assert.equal(calc(400, null, { paddingBottom: '7.5px' }), 392.5)
            assert.equal(calc(400, 1, { borderLeftWidth: '5px', paddingRight: '5px' }), 400)
            assert.equal(calc(224, 1, { borderTopWidth: '5px', borderBottomWidth: '5px', paddingTop: '7px', paddingBottom: '7px' }), 200)
        })

        it('HT6[紅] 面板與選單區之高度有小數時不先捨入為整數, 結果取至 0.1px', function() {
            assert.equal(calc(400.4, 41.3), 360.1)
            assert.equal(calc(400.6, 41.7), 359.9)
            //面板未給高度而由表格撐開: 計算後樣式只有約 3 位小數, 仍須得回原高, 否則每次重算皆改變
            for (let h of [200, 243.7, 560.3]) {
                for (let menu of [41.296875, 47.515625, 117.015625]) {
                    let laid = Math.floor(h * 64) / 64
                    let panel = Number((laid + menu - 1).toFixed(3))
                    assert.equal(calc(panel, Number(menu.toFixed(3))), h, `h=${h}, menu=${menu}`)
                }
            }
        })

        it('HT7[對照] 面板不顯示(計算後高度為 auto)時為 200', function() {
            assert.equal(calc('auto', null), 200)
            assert.equal(calc('auto', 47), 200)
        })

        it('HT4[紅] 選單區墊高 1px 並以負外距抵銷, 使其高度恆大於 0 而能被偵測', function() {
            let { vm } = create({ enableMenu: false, enableInfor: false, opt: genOpt() })
            let menu = vm._render().children.find((n) => n.data && n.data.ref === 'menu')
            assert.equal(menu.data.style, 'padding-bottom:1px; margin-bottom:-1px;')
        })

        it('HT8[紅] 面板之尺寸偵測: 高度取內容區高度, 只改內距或框線亦視為改變; 寬度取 offsetWidth; 內容區高度為 0 者以 1 計而仍能被偵測', function() {
            let { vm } = create({ opt: genOpt() })
            let { value } = vm._render().data.directives.find((d) => d.name === 'domresize')
            assert.equal(value.event, 'resize')
            globalThis.getComputedStyle = (ele) => ele.cs
            for (let sizing of ['border-box', 'content-box']) {
                let size = (h, box) => value.getSize({ offsetWidth: 700, offsetHeight: 400, cs: cssOf(h, box, sizing) })
                assert.deepEqual(size(400, {}), { width: 700, height: 400 }, sizing)
                assert.deepEqual(size(400, { paddingTop: '30px' }), { width: 700, height: 370 }, sizing)
                assert.deepEqual(size(400, { borderBottomWidth: '2px', paddingTop: '7.5px' }), { width: 700, height: 390.5 }, sizing)
                assert.deepEqual(size(60, { paddingTop: '30px', paddingBottom: '30px' }), { width: 700, height: 1 }, sizing)
            }
        })

    })

    describe('opt 與同名屬性之取捨(R01: 有效值複寫屬性; undefined、null 與無效值視為未給)', function() {
        const KEYS = ['language', 'defCellEditable', 'kpHeadHide', 'kpHeadFixLeft', 'kpHeadCheckBox']
        const PROPS = { language: 'zh-tw', hideIds: 'a', fixIds: ['a'], checkId: 'b' }
        const BY_PROPS = ['zh-tw', true, { a: true }, { a: true }, { b: true }]
        let pick = (opt, props = PROPS) => {
            let { vm } = create({ ...props, opt: genOpt(opt) })
            return KEYS.map((k) => vm.useOpt[k])
        }

        it('OP1[紅] 五個有對應屬性之鍵: 有效值(含空物件)採 opt, undefined、null 與無效值採屬性', function() {
            assert.deepEqual(pick({}), BY_PROPS)
            let valids = [['en', 'zh-cn'], [false, true], [{}, { b: true }], [{}, { b: true }], [{}, { a: true }]]
            let invalids = [['', 'xx', 'EN', 5, {}], ['true', 1, 0, {}], ['b', 5, true, ['b'], []], ['b', 5, true, ['b'], []], ['a', 5, true, ['a'], []]]
            KEYS.forEach((k, i) => {
                for (let v of valids[i]) {
                    let ans = BY_PROPS.slice()
                    ans[i] = v
                    //defCellEditable 為 false 時為顯示模式, checkId 不作用
                    if (k === 'defCellEditable' && v === false) {
                        ans[4] = undefined
                    }
                    assert.deepEqual(pick({ [k]: v }), ans, `${k}=${JSON.stringify(v)}`)
                }
                for (let v of [undefined, null, ...invalids[i]]) {
                    assert.deepEqual(pick({ [k]: v }), BY_PROPS, `${k}=${JSON.stringify(v)}`)
                }
            })
        })

        it('OP2[紅] 未給對應屬性而 opt 之值無效時, 交給表格者為未給', function() {
            let r = pick({ language: 'xx', defCellEditable: 'x', kpHeadHide: 'a', kpHeadFixLeft: 5, kpHeadCheckBox: [] }, {})
            assert.deepEqual(r, ['en', true, undefined, undefined, undefined])
        })

        it('OP3[紅] 其餘鍵之 undefined 與 null 視為未給而採預設; false、0、空字串為所給之值', function() {
            for (let v of [undefined, null]) {
                let { vm } = create({ opt: genOpt({ defCellAlignH: v, autoFitColumn: v }) })
                assert.deepEqual([vm.useOpt.defCellAlignH, 'autoFitColumn' in vm.useOpt], ['center', false], String(v))
            }
            let { vm } = create({ opt: genOpt({ defHeadSort: false, defHeadMinWidth: 0, kpHeadWidth: {}, defCellAlignH: 'left' }) })
            assert.deepEqual([vm.useOpt.defHeadSort, vm.useOpt.defHeadMinWidth, vm.useOpt.kpHeadWidth, vm.useOpt.defCellAlignH], [false, 0, {}, 'left'])
        })

        it('OP4[對照] 已整理或包裝之鍵不被 opt 蓋回: rows 為排序後之副本, keys 與 kpHead 已補預設, 回呼為包裝函數', function() {
            let n = 0
            let opt = { rows: [{ a: 2 }, { a: 1 }], keys: [], kpHead: 'x', rowChecked: () => n++, filterChange: () => n++ }
            let { vm } = create({ sortColIds: 'a', opt })
            assert.deepEqual([vm.useOpt.rows, vm.useOpt.keys, vm.useOpt.kpHead], [[{ a: 1 }, { a: 2 }], ['a'], { a: 'a' }])
            vm.useOpt.rowChecked([{ rowInd: 1 }])
            vm.useOpt.filterChange({ isFilter: true })
            assert.deepEqual([vm.rowsSelect, vm.isFilter, n], [[{ rowInd: 1 }], true, 2])
        })

    })

    describe('實際可否編輯(R07: opt.defCellEditable 為布林值者優先, 否則取 editable)', function() {

        //walk, 走訪 render 之節點(含子元件之內容)
        let walk = (n, f) => {
            f(n)
            let cs = [...(n.children || []), ...((n.componentOptions && n.componentOptions.children) || [])]
            cs.forEach((c) => walk(c, f))
        }

        //stateOf, 各部分是否為編輯: 儲存格、新增列鈕、名稱與說明之輸入框數、核選欄、列拖曳
        let stateOf = (vm) => {
            let add = 0
            let inputs = 0
            walk(vm._render(), (n) => {
                let { tooltip, placeholder } = (n.data && n.data.attrs) || {}
                add += tooltip === 'add new row' ? 1 : 0
                inputs += placeholder ? 1 : 0
            })
            let { defCellEditable, kpHeadCheckBox, kpRowDrag } = vm.useOpt
            return [defCellEditable, add, inputs, kpHeadCheckBox, kpRowDrag]
        }
        const ON = [true, 1, 2, { a: true }, { b: true }]
        const OFF = [false, 0, 0, undefined, undefined]

        it('EM1[紅] editable 與 opt.defCellEditable 之各種組合(未給、true、false、無效值): 儲存格、選單、輸入框、核選欄與列拖曳一致', function() {
            let silent = Vue.config.silent
            Vue.config.silent = true //無效值之屬性型別警告
            try {
                for (let editable of [undefined, true, false, 'yes']) {
                    for (let def of [undefined, true, false, 'yes', null]) {
                        let { vm } = create({ editable, checkId: 'a', opt: genOpt({ defCellEditable: def, kpRowDrag: { b: true } }) })
                        let ans = def === true || (def !== false && editable === true)
                        assert.deepEqual(stateOf(vm), ans ? ON : OFF, `editable=${editable}, defCellEditable=${def}`)
                    }
                }
            }
            finally {
                Vue.config.silent = silent
            }
        })

        it('EM2[紅] 執行期只改 opt.defCellEditable 時切換模式, 並保留未存之數據', function() {
            let { vm } = create({ editable: false, checkId: 'a', opt: genOpt({ kpRowDrag: { b: true } }) })
            vm.useOpt.rows[0].b = 'edited'
            for (let [def, ans] of [[true, ON], [false, OFF], [undefined, OFF]]) {
                vm.opt = genOpt({ defCellEditable: def, kpRowDrag: { b: true } })
                vm._render()
                assert.deepEqual(stateOf(vm), ans, String(def))
                assert.equal(vm.useOpt.rows[0].b, 'edited', String(def))
            }
        })

        it('EM3[對照] 顯示模式: checkId 不作用, 給 opt.kpHeadCheckBox 者仍有核選欄; opt.kpCellEditable 原樣交給表格', function() {
            let { vm } = create({ editable: false, checkId: 'a', opt: genOpt({ kpHeadCheckBox: { b: true }, kpCellEditable: { a: true } }) })
            assert.deepEqual([vm.useOpt.kpHeadCheckBox, vm.useOpt.kpCellEditable, vm.useOpt.defCellEditable], [{ b: true }, { a: true }, false])
        })

        it('EM4[紅] 選單兩側之 slot(btns-left、btns-right)於編輯與顯示模式皆收到實際可否編輯', function() {
            for (let [editable, def, ans] of [[false, true, true], [true, false, false], [true, undefined, true], [false, undefined, false]]) {
                let { vm } = create({ editable, opt: genOpt({ defCellEditable: def }) })
                let got = []
                vm.$scopedSlots = {
                    'btns-left': (p) => got.push(['left', p.editable]) && null,
                    'btns-right': (p) => got.push(['right', p.editable]) && null,
                }
                vm._render()
                assert.deepEqual(got, [['left', ans], ['right', ans]], `editable=${editable}, defCellEditable=${def}`)
            }
        })

    })

    describe('換表(R02: 前一張表之勾選與過濾狀態不得留到新表)', function() {

        //mk, 已勾選第 1 列且過濾中之表; cb 為使用端回呼之紀錄
        let mk = (o = {}) => {
            let cb = []
            let fs = { rowChecked: (rs) => cb.push(['rowChecked', rs]), filterChange: (m) => cb.push(['filterChange', m]) }
            let { vm } = create({ checkId: 'a', opt: genOpt({ ...fs, ...o }) })
            vm.useOpt.rowChecked([{ rowInd: 0 }])
            vm.useOpt.filterChange({ from: 'heads', isFilter: true })
            cb.length = 0
            return { vm, cb, fs }
        }
        let MSGS = [['rowChecked', []], ['filterChange', { from: 'heads', filterall: '', flts: [], isFilter: false }]]

        it('TB1[紅] 重建表格(換數據, 或改 hideIds 等而重新載入數據)時清空勾選, 其後之刪除不作用於重建後之表; 過濾狀態由表格通知, 不自行改變', function() {
            for (let [f, rows] of [
                [(vm) => {
                    vm.opt = genOpt({ rows: [{ a: 7, b: 'B' }] })
                }, [{ a: 7, b: 'B' }]],
                [(vm) => {
                    vm.hideIds = 'b'
                }, [{ a: 1, b: 'x' }, { a: 2, b: 'y' }]],
            ]) {
                let { vm } = mk()
                f(vm)
                vm._render()
                vm.removeRows()
                assert.deepEqual([vm.rowsSelect, vm.save().rows, vm.isFilter], [[], rows, true])
            }
        })

        it('TB2[對照] 數據未換而只改 opt 之其他設定時, 勾選與過濾狀態不變', function() {
            for (let o of [{ kpHead: { a: 'A', b: 'B' } }, { defCellEditable: true }, { kpHeadHide: { b: true } }]) {
                let { vm, cb, fs } = mk()
                vm.opt = genOpt({ ...fs, ...o })
                vm._render()
                assert.deepEqual([vm.rowsSelect, vm.isFilter, cb], [[{ rowInd: 0 }], true, []], JSON.stringify(o))
            }
        })

        it('TB3[紅] 換成無欄位而不顯示之表時, 勾選與過濾狀態皆清除, 並以既有之回呼各通知一次', async function() {
            let { vm, cb, fs } = mk()
            vm.opt = { rows: [], ...fs }
            vm._render()
            assert.deepEqual([vm.useOpt, vm.rowsSelect, vm.isFilter], [null, [], false])
            await vm.$nextTick()
            assert.deepEqual(cb, MSGS)
            vm.opt = { rows: [], kpHead: {}, ...fs }
            vm._render()
            vm.addRow()
            await vm.$nextTick()
            assert.deepEqual(cb, MSGS, '原已清除者不再通知')
        })

        it('TB4[紅] 通知只及於有改變者; 未給回呼或通知前已銷毀者不通知', async function() {
            for (let [name, prep, ans] of [
                ['只有勾選', (vm) => vm.useOpt.filterChange({ isFilter: false }), [MSGS[0]]],
                ['只有過濾', (vm) => vm.useOpt.rowChecked([]), [MSGS[1]]],
            ]) {
                let { vm, cb, fs } = mk()
                prep(vm)
                cb.length = 0
                vm.opt = { rows: [], ...fs }
                vm._render()
                await vm.$nextTick()
                assert.deepEqual(cb, ans, name)
            }
            let t = mk()
            t.vm.opt = { rows: [] }
            t.vm._render()
            await t.vm.$nextTick()
            assert.deepEqual([t.cb, t.vm.isFilter], [[], false], '未給回呼')
            let d = mk()
            d.vm.opt = { rows: [], ...d.fs }
            d.vm._render()
            d.vm.$destroy()
            await d.vm.$nextTick()
            assert.deepEqual(d.cb, [], '已銷毀')
        })

        it('TB5[紅] 表格移除後、通知前又換入另一張表或改動回呼時, 只通知移除當下 opt 所給之回呼, this 為該 opt; 其時未給回呼者不通知', async function() {
            let on = (log, me) => ({
                rowChecked: function(rs) {
                    log.push(['rowChecked', rs])
                    me.push(this)
                },
                filterChange: function(m) {
                    log.push(['filterChange', m])
                    me.push(this)
                },
            })
            for (let [name, hasCb, next] of [
                ['換入有欄位之表', true, (vm, fs) => {
                    vm.opt = genOpt(fs)
                }],
                ['換入另一張無欄位之表', true, (vm, fs) => {
                    vm.opt = { rows: [], kpHead: {}, ...fs }
                }],
                ['就地改動該 opt 之回呼', true, (vm, fs) => {
                    Object.assign(vm.opt, fs)
                }],
                ['移除當下未給回呼', false, (vm, fs) => {
                    vm.opt = genOpt(fs)
                }],
            ]) {
                let { vm, cb } = mk()
                let [log, me, logNext, meNext] = [[], [], [], []]
                let optRemove = { rows: [], ...(hasCb ? on(log, me) : {}) }
                vm.opt = optRemove
                vm._render()
                assert.ok(vm.useOpt === null, name)
                next(vm, on(logNext, meNext))
                vm._render()
                await vm.$nextTick()
                assert.deepEqual([log, logNext, cb], [hasCb ? MSGS : [], [], []], name)
                assert.ok(me.every((v) => v === optRemove), name)
            }
        })

    })

    describe('只認列物件與對照表之自有鍵(R08)', function() {
        const NAMES = ['constructor', 'toString', '__proto__']
        let row = (...kvs) => Object.fromEntries(kvs)
        let has = (o, k) => Object.hasOwn(o, k)

        it('OW1[紅] 上傳: 欄位與物件內建成員同名時, 該欄無值之列仍視為無效而去除', async function() {
            for (let k of ['a', ...NAMES]) {
                let { vm } = create({ opt: { keys: [k], rows: [row([k, 'x'])] } })
                let rs = null
                vm.$refs = {
                    cmp: {
                        uploadData: async (o) => {
                            rs = await o.beforeUpload([row(['z', 1]), row([k, 'up']), row([k, '']), row([k, null]), row([k, 0])])
                        }
                    }
                }
                vm.uploadData('replace')
                await new Promise((resolve) => setTimeout(resolve, 5))
                assert.deepEqual(rs.map((r) => has(r, k) && r[k]), ['up', 0], k)
            }
        })

        it('OW2[紅] sortColIds: 欄位與物件內建成員同名時, 無該欄之列視為空值而排於最末; 字串與陣列皆同', function() {
            for (let k of ['a', ...NAMES]) {
                let rows = [row(['i', 1], [k, 'z']), row(['i', 2]), row(['i', 3], [k, 'b'])]
                for (let sortColIds of [k, [k], ['i', k]]) {
                    let { vm } = create({ sortColIds, opt: { keys: ['i', k], rows } })
                    assert.deepEqual(vm.useOpt.rows.map((r) => r.i), [3, 1, 2], JSON.stringify(sortColIds))
                }
            }
        })

        it('OW3[紅] sortColIds: 欄名為字面鍵名, 含「.」者不解析為巢狀路徑', function() {
            let { vm } = create({ sortColIds: 'a.b', opt: { keys: ['i', 'a.b'], rows: [{ 'i': 1, 'a.b': 2, 'a': { b: 1 } }, { 'i': 2, 'a.b': 1, 'a': { b: 2 } }, { i: 3, a: { b: 0 } }] } })
            assert.deepEqual(vm.useOpt.rows.map((r) => r.i), [2, 1, 3])
        })

        it('OW4[紅] 未給 opt.kpHead 時, 各欄(含與物件內建成員同名者)之表頭皆為欄名', function() {
            let { vm } = create({ opt: { rows: [row(...NAMES.map((k) => [k, 1]), ['a', 2])] } })
            assert.deepEqual(vm.useOpt.keys, [...NAMES, 'a'])
            assert.deepEqual(Object.entries(vm.useOpt.kpHead), [...NAMES, 'a'].map((k) => [k, k]))
        })

        it('OW5[對照] 新增列與存檔: 與物件內建成員同名之欄位如同一般欄位', function() {
            let { vm } = create({ opt: { keys: NAMES, rows: [row(['constructor', 'c'], ['__proto__', 'p']), {}] } })
            vm.addRow()
            assert.deepEqual(vm.save().rows.map((r) => Object.entries(r)), [
                [['constructor', 'c'], ['toString', ''], ['__proto__', 'p']],
                NAMES.map((k) => [k, '']),
                NAMES.map((k) => [k, '']),
            ])
        })

    })

    describe('列之複製(R09)', function() {

        it('CP1[紅] 載入: opt.rows 中為同一物件之數列, 或共用同一內層物件之數列, 編輯其一不影響其他列', function() {
            let inner = { q: 1 }
            let one = { a: 1, b: inner }
            let { vm } = create({ opt: { keys: ['a', 'b'], rows: [one, one, { a: 3, b: inner }] } })
            vm.useOpt.rows[0].a = 9
            vm.useOpt.rows[0].b.q = 8
            assert.deepEqual(vm.save().rows, [{ a: 9, b: { q: 8 } }, { a: 1, b: { q: 1 } }, { a: 3, b: { q: 1 } }])
            assert.deepEqual([vm.save().rowsTemp, one], [[{ a: 1, b: { q: 1 } }, { a: 1, b: { q: 1 } }, { a: 3, b: { q: 1 } }], { a: 1, b: { q: 1 } }])
        })

        it('CP2[紅] 上傳: beforeUpload 回傳之陣列內為同一物件之數列各自獨立; 回傳非陣列者原樣交由表格檢查', async function() {
            let one = { a: 1, b: { q: 1 } }
            for (let [ret, check] of [
                [[one, one], (rs) => rs[0] !== rs[1] && rs[0].b !== rs[1].b && rs[0] !== one && rs[1] !== one],
                ['abc', (rs) => rs === 'abc'],
                [undefined, (rs) => rs === undefined],
            ]) {
                let { vm } = create({ opt: genOpt({ optForUploadData: { beforeUpload: () => ret } }) })
                let rs = null
                vm.$refs = {
                    cmp: {
                        uploadData: async (o) => {
                            rs = await o.beforeUpload([{ a: 1 }])
                        }
                    }
                }
                vm.uploadData('replace')
                await new Promise((resolve) => setTimeout(resolve, 5))
                assert.ok(check(rs), JSON.stringify(ret))
            }
        })

        it('AR5[紅] 新增列只複製新列: 既有各列沿用原物件, 數據列為新陣列', function() {
            let { vm } = create({ opt: genOpt() })
            let before = vm.useOpt.rows
            let rs = before.slice()
            vm.addRow()
            assert.notEqual(vm.useOpt.rows, before)
            assert.deepEqual([vm.useOpt.rows.length, vm.useOpt.rows[0] === rs[0], vm.useOpt.rows[1] === rs[1], before.length], [3, true, true, 2])
        })

        it('RM1[紅] 刪除列只移除勾選者: 其餘各列依原次序沿用原物件, 數據列為新陣列; 無勾選或無數據時不變', function() {
            let { vm } = create({ opt: { keys: ['a'], rows: [{ a: 0 }, { a: 1 }, { a: 2 }, { a: 3 }] } })
            let before = vm.useOpt.rows
            let rs = before.slice()
            vm.removeRows()
            assert.equal(vm.useOpt.rows, before)
            vm.rowsSelect = [{ rowInd: 2 }, { rowInd: 0 }]
            vm.removeRows()
            assert.deepEqual([vm.useOpt.rows.length, vm.useOpt.rows[0] === rs[1], vm.useOpt.rows[1] === rs[3], vm.rowsSelect, before.length], [2, true, true, [], 4])
            vm.rowsSelect = [{ rowInd: 0 }, { rowInd: 1 }]
            vm.removeRows()
            assert.deepEqual(vm.useOpt.rows, [])
        })

    })

    describe('上傳模式與銷毀後之處置', function() {

        it('UP8[紅] uploadData 之引數有效時以引數為準, 未給或無效時取 opt.optForUploadData.uploadMode, 其亦未給或無效時原樣交由表格', async function() {
            for (let preset of [undefined, 'replace', 'append', 'xx']) {
                for (let arg of [undefined, 'replace', 'append', 'xx']) {
                    let isMode = (v) => v === 'replace' || v === 'append'
                    let optForUploadData = { uploadMode: preset }
                    let { vm } = create({ opt: genOpt({ optForUploadData }) })
                    let got = []
                    vm.$refs = {
                        cmp: {
                            uploadData: async (o) => {
                                got.push(o.uploadMode)
                            }
                        }
                    }
                    vm.uploadData(arg)
                    let ans = isMode(arg) ? arg : (isMode(preset) ? preset : arg)
                    assert.deepEqual([got, optForUploadData.uploadMode], [[ans], preset], `preset=${preset}, arg=${arg}`)
                }
            }
        })

        it('UP9[紅] 上傳結束時元件已銷毀者, 成功與失敗皆不改狀態、不發事件、不輸出訊息', async function() {
            let logs = []
            let log = console.log
            console.log = (...a) => logs.push(a)
            try {
                for (let end of [() => undefined, () => Promise.reject(new Error('x')), () => Promise.reject({ msg: 'no data' })]) {
                    let { vm } = create({ opt: genOpt() })
                    let calls = []
                    vm.rowsSelect = [{ rowInd: 0 }]
                    vm.$refs = {
                        cmp: {
                            uploadData: async () => {
                                vm.$destroy()
                                vm.$emit = (...a) => calls.push(a) //銷毀後監聽者已移除, 改以替身計次
                                return end()
                            }
                        }
                    }
                    vm.uploadData('replace')
                    await new Promise((resolve) => setTimeout(resolve, 5))
                    assert.deepEqual([vm._isDestroyed, vm.rowsSelect, calls], [true, [{ rowInd: 0 }], []])
                }
            }
            finally {
                console.log = log
            }
            assert.deepEqual(logs, [])
        })

        it('UP10[對照] 上傳成功後清空勾選並觸發 success 事件', async function() {
            let { vm, ev } = create({ opt: genOpt() })
            vm.rowsSelect = [{ rowInd: 0 }]
            vm.$refs = { cmp: { uploadData: async () => {} } }
            vm.uploadData('replace')
            await new Promise((resolve) => setTimeout(resolve, 5))
            assert.deepEqual([vm.rowsSelect, ev], [[], [['success', 'upload data successfully']]])
        })

    })

    describe('轉交 w-aggrid-vue 之引數(rulebook R10)', function() {

        it('DL2[紅] 下載檔名原樣交由表格(補 .xlsx 由 w-aggrid-vue 處理, 存出之檔名見 e2e-tableData ED26), 兩種下載皆同', function() {
            for (let [name, ans] of [['a', 'a'], ['a.b', 'a.b'], ['A.XLSX', 'A.XLSX'], ['', ''], [null, null], [undefined, 'data.xlsx']]) {
                let { vm } = create({ fileNameWhenDownload: name, opt: genOpt() })
                let got = []
                vm.$refs = { cmp: { downloadData: (o) => got.push(o.fileName), downloadDisplayData: (o) => got.push(o.fileName) } }
                vm.downloadData('raw')
                vm.downloadData('display')
                assert.deepEqual(got, [ans, ans], String(name))
            }
        })

        it('DL3[紅] opt.debug 與 opt.funLog 交給兩種下載', function() {
            let funLog = () => {}
            for (let [o, ans] of [[{ debug: true, funLog }, [true, funLog]], [{ debug: false }, [false, undefined]], [{}, [undefined, undefined]]]) {
                let { vm } = create({ opt: genOpt(o) })
                let got = []
                vm.$refs = { cmp: { downloadData: (o) => got.push([o.debug, o.funLog]), downloadDisplayData: (o) => got.push([o.debug, o.funLog]) } }
                vm.downloadData('raw')
                vm.downloadData('display')
                assert.deepEqual(got, [ans, ans])
            }
        })

        it('UP11[紅] opt.debug 與 opt.funLog 交給上傳; opt.optForUploadData 自給者以其為準(null 視為未給), 且不改寫該物件', async function() {
            let f1 = () => {}
            let f2 = () => {}
            for (let [o, own, ans] of [
                [{ debug: true, funLog: f1 }, undefined, [true, f1]],
                [{ debug: true, funLog: f1 }, {}, [true, f1]],
                [{ debug: true, funLog: f1 }, { debug: false, funLog: f2 }, [false, f2]],
                [{ debug: true, funLog: f1 }, { debug: null, funLog: undefined }, [true, f1]],
                [{}, { debug: true, funLog: f2 }, [true, f2]],
                [{}, {}, [undefined, undefined]],
            ]) {
                let keep = own ? { ...own } : own
                let { vm } = create({ opt: genOpt({ ...o, optForUploadData: own }) })
                let got = []
                vm.$refs = {
                    cmp: {
                        uploadData: async (o) => {
                            got.push([o.debug, o.funLog])
                        }
                    }
                }
                vm.uploadData('replace')
                await new Promise((resolve) => setTimeout(resolve, 5))
                assert.deepEqual([got, own], [[ans], keep])
            }
        })

    })

    describe('診斷輸出(opt.logDetail、opt.funLog 之 JSDoc: 預設不含錯誤訊息原文, 原錯誤只由二者取得)', function() {

        //SITES, 各出口: [說明, label, 摘要, 執行]; 執行收到 opt 之附加鍵, 於其內使所給之錯誤發生
        let wait = () => new Promise((resolve) => setTimeout(resolve, 5))
        let genErr = () => Object.assign(new TypeError('CANARY'), { code: 'ENOENT' })
        const SITES = [
            ['初始排序', '[w-table-vue] sorting rows by sortColIds failed, the item is skipped', {}, (o) => {
                let r = create({
                    opt: genOpt({ rows: [{ a: 1, b: 1 }, { a: 2, b: 2 }], ...o }),
                    sortColIds: [() => {
                        throw genErr()
                    }, 'b'],
                })
                assert.deepEqual(r.vm.save().rows, [{ a: 1, b: 1 }, { a: 2, b: 2 }])
            }],
            ['新增列', '[w-table-vue] adding a row failed', {}, (o) => {
                let { vm, ev } = create({
                    opt: genOpt({
                        beforeAddRow: () => {
                            throw genErr()
                        },
                        ...o
                    })
                })
                vm.addRow()
                assert.deepEqual(ev, [['error', 'can not add row']])
            }],
            ['下載', '[w-table-vue] downloading data failed', {}, (o) => {
                let { vm, ev } = create({ opt: genOpt(o) })
                vm.$refs = {
                    cmp: {
                        downloadData: () => {
                            throw genErr()
                        }
                    }
                }
                vm.downloadData('raw')
                assert.deepEqual(ev, [['error', 'can not download data']])
            }],
            ['上傳, 使用端之 beforeUpload 拋錯', '[w-table-vue] uploading data failed', {}, async (o) => {
                let { vm, ev } = create({
                    opt: genOpt({
                        optForUploadData: {
                            beforeUpload: () => {
                                throw Object.assign(genErr(), { msg: 'CANARY' })
                            }
                        },
                        ...o
                    })
                })
                vm.$refs = { cmp: { uploadData: (o) => o.beforeUpload([{ a: 1 }]) } }
                vm.uploadData('replace')
                await wait()
                assert.deepEqual(ev, [['error', 'can not upload data']])
            }],
            ['上傳, 表格以代碼拒絕', '[w-table-vue] uploading data failed', { reason: 'can not read excel' }, async (o) => {
                let { vm, ev } = create({ opt: genOpt(o) })
                vm.$refs = { cmp: { uploadData: () => Promise.reject({ msg: 'can not read excel', err: genErr() }) } }
                vm.uploadData('replace')
                await wait()
                assert.deepEqual(ev, [['error', 'can not upload data']])
            }],
        ]

        it('DG1[紅] 預設: 只寫一則 console, 為固定文字與摘要(錯誤類別與代碼), 不含錯誤訊息原文', async function() {
            for (let [name, label, extra, run] of SITES) {
                let logs = await catchLogs(() => run({}))
                let brief = extra.reason ? { errType: 'object' } : { errType: 'TypeError', errCode: 'ENOENT' }
                assert.deepEqual(logs, [['log', label, { ...extra, ...brief }]], name)
            }
        })

        it('DG2[紅] 給 opt.funLog: 只交給它一次, 第 3 引數為原錯誤; 不寫 console', async function() {
            for (let [name, label, extra, run] of SITES) {
                let got = []
                let logs = await catchLogs(() => run({ funLog: (...a) => got.push(a) }))
                assert.deepEqual(logs, [], name)
                assert.equal(got.length, 1, name)
                let [l, safe, detail] = got[0]
                let err = extra.reason ? detail.err : detail
                assert.deepEqual([l, safe.reason, err instanceof TypeError, err.message, err.code], [label, extra.reason, true, 'CANARY', 'ENOENT'], name)
            }
        })

        it('DG3[紅] opt.logDetail 恰為 true: console 改印細節; 其他值同預設', async function() {
            for (let [name, label, extra, run] of SITES) {
                let logs = await catchLogs(() => run({ logDetail: true }))
                let err = extra.reason ? logs[0][2].err : logs[0][2]
                assert.deepEqual([logs.length, logs[0][1], err.message], [1, label, 'CANARY'], name)
                logs = await catchLogs(() => run({ logDetail: 1 }))
                assert.equal(logs[0][2].message, undefined, name)
            }
        })

    })

    describe('rowsChange 之 from(opt.rowsChange 之 JSDoc: 新增列為 insert, 刪除勾選列為 delete, 其餘同 w-aggrid-vue)', function() {

        //setup, 表格以替身代之: dispatch 取當下已掛上之監聽函數(ag-grid 於發出當下排定接收者), 回傳之函數於其後送達, 並如 w-aggrid-vue 呼叫 rowsChange
        let setup = (o = {}) => {
            let got = []
            let fns = new Set()
            let st = { destroyed: false, nRemove: 0 }
            let api = {
                isDestroyed: () => st.destroyed,
                ensureIndexVisible: () => {},
                addEventListener: (type, f) => {
                    assert.equal(type, 'rowDataUpdated')
                    fns.add(f)
                },
                removeEventListener: (type, f) => {
                    assert.equal(type, 'rowDataUpdated')
                    st.nRemove++
                    fns.delete(f)
                },
            }
            let { vm, ev } = create({ opt: genOpt({ rowsChange: (rows, msg) => got.push([rows.length, msg]), ...o }) })
            vm.$refs = { cmp: { getApi: () => api } }
            let call = (msg) => vm.useOpt.rowsChange(vm.useOpt.rows, msg)
            let dispatch = () => {
                let arr = Array.from(fns)
                return (...a) => {
                    arr.forEach((f) => f())
                    call(...(a.length > 0 ? a : [{ from: 'load' }]))
                }
            }
            return { vm, ev, got, fns, st, call, dispatch }
        }

        it('RF1[紅] 新增列為 insert, 刪除勾選列為 delete, 各只作用於該次觸發; 監聽於更新後解除', async function() {
            let t = setup()
            t.vm.addRow()
            let fire = t.dispatch()
            await t.vm.$nextTick()
            assert.equal(t.fns.size, 0)
            fire()
            t.call({ from: 'load' })
            t.vm.rowsSelect = [{ rowInd: 0 }]
            t.vm.removeRows()
            fire = t.dispatch()
            await t.vm.$nextTick()
            fire()
            t.call({ from: 'edit' })
            assert.deepEqual(t.got, [[3, { from: 'insert' }], [3, { from: 'load' }], [2, { from: 'delete' }], [2, { from: 'edit' }]])
            assert.equal(t.fns.size, 0)
        })

        it('RF2[紅] w-aggrid-vue 未給第 2 引數者, 新增與刪除列仍交出 from', async function() {
            let t = setup()
            t.vm.addRow()
            let fire = t.dispatch()
            await t.vm.$nextTick()
            t.call()
            fire(undefined)
            assert.deepEqual(t.got, [[3, undefined], [3, { from: 'insert' }]])
        })

        it('RF3[紅] 同一次更新內: 先新增再刪除者為 delete; 新增後換入數據者為 load', async function() {
            let t = setup()
            t.vm.addRow()
            t.vm.rowsSelect = [{ rowInd: 0 }]
            t.vm.removeRows()
            let fire = t.dispatch()
            await t.vm.$nextTick()
            fire()
            t.vm.addRow()
            t.vm.opt = { ...t.vm.opt, rows: [{ a: 9, b: 'z' }] }
            t.vm._render()
            fire = t.dispatch()
            await t.vm.$nextTick()
            fire()
            assert.deepEqual(t.got, [[2, { from: 'delete' }], [1, { from: 'load' }]])
        })

        it('RF4[對照] 新增列之通知未引發 rowsChange 者, 不影響其後之觸發; 非 load 者原樣交出', async function() {
            let t = setup()
            t.vm.addRow()
            let arr = Array.from(t.fns)
            await t.vm.$nextTick()
            arr.forEach((f) => f())
            await Promise.resolve()
            await Promise.resolve()
            t.call({ from: 'load' })
            arr.forEach((f) => f())
            t.call({ from: 'paste' })
            t.call({ from: 'load' })
            assert.deepEqual(t.got.map((v) => v[1]), [{ from: 'load' }, { from: 'paste' }, { from: 'load' }])
        })

        it('RF5[紅] 表格不可用(未掛載、取不到 api)或於更新前已銷毀者, 新增與刪除列照常; 未給 opt.rowsChange 或給非函數者不拋錯', async function() {
            let t = setup({ rowsChange: undefined })
            t.vm.addRow()
            t.st.destroyed = true
            await t.vm.$nextTick()
            assert.deepEqual([t.ev, t.st.nRemove], [[['success', 'add row successfully']], 0])
            t.call({ from: 'load' })
            for (let cmp of [undefined, {}, { getApi: () => null }, { getApi: () => undefined }]) {
                let { vm, ev } = create({ opt: genOpt({ rowsChange: 'abc' }) })
                vm.$refs = { cmp }
                let n = 2
                if (!cmp || !cmp.getApi) {
                    vm.addRow()
                    n++
                }
                vm.useOpt.rowsChange(vm.useOpt.rows, { from: 'load' })
                vm.rowsSelect = [{ rowInd: 0 }]
                vm.removeRows()
                await vm.$nextTick()
                assert.equal(vm.useOpt.rows.length, n - 1)
                assert.equal(ev.filter((v) => v[0] === 'error').length, 0)
            }
        })

    })

    describe('說明文件與程式相符', function() {

        it('DC1[紅] JSDoc 所載各字串屬性之預設值(方括號內與「預設」之後)皆同程式', function() {
            let src = fs.readFileSync(path.join(getSrcComponents(), 'WTableEdit.vue'), 'utf8')
            let { props } = Cmp.options
            let n = 0
            for (let [, name, def, desc] of src.matchAll(/@vue-prop \{String(?:\|Array)?\} \[(\w+)=([^\]]*)\] (.*)/g)) {
                let ans = typeof props[name].default === 'string' ? `'${props[name].default}'` : String(props[name].default)
                let tail = desc.slice(desc.lastIndexOf('預設') + 2).replace(/^為/, '').trim()
                assert.deepEqual([def, tail], [ans, ans], name)
                n++
            }
            let all = Object.values(props).filter((p) => [].concat(p.type).includes(String)).length
            assert.equal(n, all, '各字串屬性皆有說明')
        })

    })

})
