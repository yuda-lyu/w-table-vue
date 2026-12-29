//WTableEdit 自身之計算、事件與回傳(不起瀏覽器, 子元件為替身)
//規格: src/components/WTableEdit.vue 之 JSDoc 與 sgud/rule/rulebook.md R03(回呼之回傳值)、R04(表格高度)
//案名標[紅]者以 1.0.111 之 src 會紅, 標[對照]者改前改後皆綠
import assert from 'assert/strict'
import Vue from 'vue'
import loadVue from './tools/loadVue.mjs'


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

        it('AR2[紅] 拋錯時不插入、不外拋, 觸發 error 事件(errorMsgFromAddRow)並將原因記錄於 console', function() {
            let err = new Error('from callback')
            let { vm, ev } = create({
                errorMsgFromAddRow: '不能新增',
                opt: genOpt({
                    beforeAddRow: () => {
                        throw err
                    }
                })
            })
            let logs = []
            let log = console.log
            console.log = (...a) => logs.push(a)
            try {
                vm.addRow()
            }
            finally {
                console.log = log
            }
            assert.deepEqual(ev, [['error', '不能新增']])
            assert.equal(logs.length, 1)
            assert.equal(logs[0][0], err)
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

    })

})
