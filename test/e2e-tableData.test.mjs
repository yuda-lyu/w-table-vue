//e2e: 數據之載入、編輯、增刪、排序、過濾、存檔與換表(真瀏覽器、真滑鼠鍵盤)
//規格: src/components/WTableEdit.vue 之 JSDoc、README〈用法〉、sgud/rule/rulebook.md R01、R02、R06～R10
//案名標[紅]者以修正前之 src 會紅(加入該案時之前一版), 標[對照]者改前改後皆綠
import fs from 'fs'
import assert from 'assert/strict'
import getDataFromExcelFileU8Arr from 'wsemi/src/getDataFromExcelFileU8Arr.mjs'
import getExcelU8ArrFromData from 'wsemi/src/getExcelU8ArrFromData.mjs'
import { LAUNCH_HOOK_TIMEOUT_MS, typeIntoInput, waitGridIdle, waitUntilExist } from './tools/e2eLib.mjs'
import { BUILD_TIMEOUT, buildSrcDist } from './tools/srcDist.mjs'
import { getFormats } from './tools/readXlsxParts.mjs'
import { assertClean, cell, clickMenu, clickSave, editCell, ensureBrowser, headCell, menuButton, mountTable, openHost, setProps, tableHeads, tableRows, takeEvents, typeFilter, useTmpDir, waitRowCount } from './tools/e2e-setup.mjs'


let tmp = useTmpDir('e2e-tableData')

//ROWS, 各欄之值逐筆相異; qty 之大小次序與列次不同
const ROWS = [
    { id: 'r1', name: 'apple', qty: 20 },
    { id: 'r2', name: 'banana', qty: 5 },
    { id: 'r3', name: 'cherry', qty: 30 },
]


describe('e2e-tableData', function() {
    let fpUmd = null
    let ctx = null

    before(async function() {
        this.timeout(LAUNCH_HOOK_TIMEOUT_MS + BUILD_TIMEOUT)
        await ensureBrowser()
        fpUmd = await buildSrcDist(tmp.dir)
    })

    after(function() {
        tmp.clean()
    })

    beforeEach(async function() {
        ctx = await openHost(fpUmd)
    })

    afterEach(async function() {
        await ctx.close()
    })

    //mount, 掛載三欄三列之編輯表格; arg.props 併入屬性, arg.opt 併入 opt
    let mount = async (arg = {}, opt = {}) => {
        await mountTable(ctx, (a) => ({
            props: {
                name: 'N0',
                description: 'D0',
                editable: true,
                ...a.props,
                opt: { keys: ['id', 'name', 'qty'], kpHeadFilterType: { id: 'text', name: 'text' }, rows: a.rows, ...a.opt },
            },
        }), { rows: ROWS, ...arg }, opt)
        return ctx.page
    }

    //inputs, 編輯模式之名稱與說明輸入框(以 placeholder 定位)
    let inputs = (page) => ({
        name: page.getByPlaceholder('Please enter data name'),
        description: page.getByPlaceholder('Please enter data description'),
    })

    it('ED1[紅] 未給 opt.keys: 以各列欄位之聯集為欄, 可新增列與存檔', async function() {
        await mountTable(ctx, () => ({ props: { name: 'N0', editable: true, opt: { rows: [{ a: 1 }, { b: 4, c: 5 }] } } }), null, { minCells: 0 })
        let page = ctx.page
        await waitUntilExist(page, '表頭', () => document.querySelectorAll('#t .ag-header-row-column .ag-header-cell').length === 3)
        await waitRowCount(page, 2)
        assert.deepEqual(await tableHeads(page), [['a', 'a'], ['b', 'b'], ['c', 'c']])
        assert.deepEqual(await tableRows(page), [{ a: '1', b: '', c: '' }, { a: '', b: '4', c: '5' }])
        await clickMenu(page, 'add')
        await waitRowCount(page, 3)
        assert.deepEqual(await takeEvents(page), [['success', 'add row successfully', 1]])
        let r = await clickSave(page)
        assert.deepEqual(r.rows, [{ a: 1, b: '', c: '' }, { a: '', b: 4, c: 5 }, { a: '', b: '', c: '' }])
        assertClean(ctx)
    })

    it('ED2[對照] 載入: 依 opt.keys 之順序顯示欄(表頭取 opt.kpHead)與各列之值, hideIds 之欄不顯示; 名稱與說明顯示於輸入框', async function() {
        let page = await mount({ props: { hideIds: 'id' }, opt: { keys: ['id', 'qty', 'name'], kpHead: { id: '主鍵', qty: '數量', name: '品名' } } })
        assert.deepEqual(await tableHeads(page), [['qty', '數量'], ['name', '品名']])
        assert.deepEqual(await tableRows(page), [{ qty: '20', name: 'apple' }, { qty: '5', name: 'banana' }, { qty: '30', name: 'cherry' }])
        assert.equal(await inputs(page).name.inputValue(), 'N0')
        assert.equal(await inputs(page).description.inputValue(), 'D0')
        //隱藏之欄仍於存檔內容
        assert.deepEqual((await clickSave(page)).rows.map((r) => r.id), ['r1', 'r2', 'r3'])
        assertClean(ctx)
    })

    it('ED3[對照] 顯示模式: 名稱與說明為文字, 無新增列與上傳鈕而有下載鈕', async function() {
        let page = await mount({ props: { editable: false } })
        assert.equal(await page.getByText('N0', { exact: true }).isVisible(), true)
        assert.equal(await page.getByText('D0', { exact: true }).isVisible(), true)
        assert.equal(await inputs(page).name.count(), 0)
        assert.equal(await menuButton(page, 'download').count(), 1)
        assert.equal(await menuButton(page, 'add').count(), 0)
        assert.equal(await menuButton(page, 'upload').count(), 0)
        assertClean(ctx)
    })

    it('ED4[紅] 編輯名稱、說明與儲存格後存檔: 當前之值與修改前之值(nameTemp、descriptionTemp、rowsTemp)分別回傳, 不觸發事件', async function() {
        let page = await mount()
        await typeIntoInput(page, inputs(page).name, 'N1')
        await typeIntoInput(page, inputs(page).description, 'D1')
        await editCell(page, 1, 'name', 'blueberry')
        assert.deepEqual(await clickSave(page), {
            name: 'N1',
            nameTemp: 'N0',
            description: 'D1',
            descriptionTemp: 'D0',
            rows: [ROWS[0], { id: 'r2', name: 'blueberry', qty: 5 }, ROWS[2]],
            rowsTemp: ROWS,
        })
        assert.deepEqual(await takeEvents(page), [])
        assertClean(ctx)
    })

    it('ED5[對照] 名稱清空後存檔: 只回傳 { err: errorMsgFromNoName }', async function() {
        let page = await mount()
        await inputs(page).name.click()
        await page.keyboard.press('Control+A')
        await page.keyboard.press('Backspace')
        assert.equal(await inputs(page).name.inputValue(), '')
        assert.deepEqual(await clickSave(page), { err: 'no data name' })
        assertClean(ctx)
    })

    it('ED6[對照] 新增列: 空白列加於最末, 填值後存出; 使用端之 opt.rows 不受影響', async function() {
        let page = await mount()
        await clickMenu(page, 'add')
        await waitRowCount(page, 4)
        assert.deepEqual(await takeEvents(page), [['success', 'add row successfully', 1]])
        await editCell(page, 3, 'name', 'durian')
        let r = await clickSave(page)
        assert.deepEqual(r.rows.slice(0, 3), ROWS)
        assert.equal(r.rows.length, 4)
        assert.deepEqual([r.rows[3].name, r.rows[3].qty], ['durian', ''])
        assert.match(r.rows[3].id, /\S/) //id 為欄位之一時, 新列帶自動產生之 id
        assert.deepEqual(r.rowsTemp, ROWS)
        assert.deepEqual(await page.evaluate(() => JSON.parse(JSON.stringify(window.__vm.props.opt.rows))), ROWS)
        assertClean(ctx)
    })

    it('ED7[對照] 點表頭排序後勾選並刪除: 刪除畫面上所勾之列, 其餘列依原次序存出', async function() {
        let page = await mount({ props: { checkId: 'id' } })
        assert.equal(await menuButton(page, 'remove').count(), 0)
        //數量遞增: banana(5)、apple(20)、cherry(30)
        await headCell(page, 'qty').getByText('qty', { exact: true }).click()
        await waitUntilExist(page, '依數量遞增', () => document.querySelector('#t .ag-row[row-index="0"] .ag-cell[col-id="name"]').innerText.trim() === 'banana')
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        assert.deepEqual((await tableRows(page)).map((r) => r.name), ['banana', 'apple', 'cherry'])
        //勾選畫面第 2 列(apple)
        await cell(page, 1, 'id').locator('input[type="checkbox"]').click()
        await menuButton(page, 'remove').waitFor({ state: 'visible' })
        await clickMenu(page, 'remove')
        await waitRowCount(page, 2)
        assert.deepEqual((await tableRows(page)).map((r) => r.name), ['banana', 'cherry'])
        assert.equal(await menuButton(page, 'remove').count(), 0)
        assert.deepEqual((await clickSave(page)).rows, [ROWS[1], ROWS[2]])
        assertClean(ctx)
    })

    it('ED8[對照] sortColIds: 載入時依欄排序, 存檔之 rows 與 rowsTemp 為排序後之列次', async function() {
        let page = await mount({ props: { sortColIds: 'qty' } })
        assert.deepEqual((await tableRows(page)).map((r) => r.name), ['banana', 'apple', 'cherry'])
        let r = await clickSave(page)
        assert.deepEqual(r.rows, [ROWS[1], ROWS[0], ROWS[2]])
        assert.deepEqual(r.rowsTemp, [ROWS[1], ROWS[0], ROWS[2]])
        assertClean(ctx)
    })

    it('ED9[對照] 過濾: 只顯示相符之列並出現下載過濾後數據鈕, 存檔仍為全部列; 清除過濾後復原', async function() {
        let page = await mount()
        assert.equal(await menuButton(page, 'downloadDisplay').count(), 0)
        await typeFilter(page, 'name', 'an')
        await waitRowCount(page, 1)
        assert.deepEqual((await tableRows(page)).map((r) => r.name), ['banana'])
        assert.equal(await menuButton(page, 'downloadDisplay').count(), 1)
        assert.deepEqual((await clickSave(page)).rows, ROWS)
        await typeFilter(page, 'name', '')
        await waitRowCount(page, 3)
        assert.equal(await menuButton(page, 'downloadDisplay').count(), 0)
        assertClean(ctx)
    })

    it('ED10[對照] 全部列刪除後存檔: 開啟 opt.checkNoDataWhenSave 時只回傳 { err: errorMsgFromNoData }, 關閉時 rows 為空陣列', async function() {
        let page = await mount({ rows: [ROWS[0]], props: { checkId: 'id' }, opt: { checkNoDataWhenSave: true } })
        await cell(page, 0, 'id').locator('input[type="checkbox"]').click()
        await menuButton(page, 'remove').waitFor({ state: 'visible' })
        await clickMenu(page, 'remove')
        await waitRowCount(page, 0)
        assert.deepEqual(await clickSave(page), { err: 'no data' })
        await setProps(page, (p) => {
            p.opt.checkNoDataWhenSave = false
        })
        assert.deepEqual((await clickSave(page)).rows, [])
        assertClean(ctx)
    })

    it('ED11[對照] R02: 由空表換成另一張空表(只有 opt.keys 不同)時欄位重建', async function() {
        await mountTable(ctx, () => ({ props: { name: 'N0', editable: true, opt: { keys: ['a', 'b'], rows: [] } } }), null, { minCells: 0 })
        let page = ctx.page
        await waitUntilExist(page, '表頭 a', () => !!document.querySelector('#t .ag-header-cell[col-id="a"]'))
        await setProps(page, (p) => {
            p.opt = { keys: ['c', 'd', 'e'], rows: [] }
        })
        await waitUntilExist(page, '表頭 c', () => !!document.querySelector('#t .ag-header-cell[col-id="c"]'))
        await waitGridIdle(page, { stableMs: 300 })
        assert.deepEqual(await tableHeads(page), [['c', 'c'], ['d', 'd'], ['e', 'e']])
        assertClean(ctx)
    })

    it('ED12[對照] R02: 只改 opt.kpHead 時更新表頭而保留未存之新增列; 換成新表之 rows 時以新表重建', async function() {
        let page = await mount()
        await clickMenu(page, 'add')
        await waitRowCount(page, 4)
        await editCell(page, 3, 'name', 'durian')
        await setProps(page, (p) => {
            p.opt = { ...p.opt, kpHead: { id: '主鍵', name: '品名', qty: '數量' } }
        })
        await waitUntilExist(page, '新表頭', () => document.querySelector('#t .ag-header-row-column .ag-header-cell[col-id="name"]').innerText.trim() === '品名')
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        assert.deepEqual(await tableHeads(page), [['id', '主鍵'], ['name', '品名'], ['qty', '數量']])
        assert.deepEqual((await tableRows(page)).map((r) => r.name), ['apple', 'banana', 'cherry', 'durian'])
        await setProps(page, (p) => {
            p.opt = { ...p.opt, rows: [{ id: 's1', name: 'fig', qty: 8 }] }
        })
        await waitRowCount(page, 1)
        assert.deepEqual(await tableRows(page), [{ id: 's1', name: 'fig', qty: '8' }])
        let r = await clickSave(page)
        assert.deepEqual([r.rows, r.rowsTemp], [[{ id: 's1', name: 'fig', qty: 8 }], [{ id: 's1', name: 'fig', qty: 8 }]])
        assertClean(ctx)
    })

    it('ED13[對照] R01: 使用端給 opt.rowChecked 與 opt.filterChange 時照常被呼叫, 且刪除鈕與下載過濾後數據鈕仍出現', async function() {
        await mountTable(ctx, (rows) => ({
            props: {
                name: 'N0',
                editable: true,
                checkId: 'id',
                opt: {
                    keys: ['id', 'name', 'qty'],
                    kpHeadFilterType: { id: 'text', name: 'text' },
                    rows,
                    rowChecked: (rs) => window.__cb.push(['rowChecked', rs.map((r) => r.rowInd)]),
                    filterChange: (msg) => window.__cb.push(['filterChange', msg.isFilter]),
                },
            },
        }), ROWS)
        let page = ctx.page
        await cell(page, 2, 'id').locator('input[type="checkbox"]').click()
        await menuButton(page, 'remove').waitFor({ state: 'visible' })
        await typeFilter(page, 'name', 'an')
        await menuButton(page, 'downloadDisplay').waitFor({ state: 'visible' })
        let cb = await page.evaluate(() => window.__cb)
        assert.deepEqual(cb.filter((c) => c[0] === 'rowChecked')[0], ['rowChecked', [2]])
        assert.deepEqual(cb.filter((c) => c[0] === 'filterChange').map((c) => c[1]).slice(-1), [true])
        assertClean(ctx)
    })

    it('ED14[對照] 取消上傳之選檔視窗: 不觸發事件、不變動數據; 名稱與數據之修改前之值可供使用端還原', async function() {
        let page = await mount({ opt: { optForUploadData: { uploadMode: 'replace' } } })
        await editCell(page, 0, 'name', 'avocado')
        let pm = page.waitForEvent('filechooser')
        await clickMenu(page, 'upload')
        let fc = await pm
        //無頭瀏覽器無選檔視窗可按取消, 以瀏覽器於取消時送出之 cancel 事件代之
        await fc.element().evaluate((e) => e.dispatchEvent(new Event('cancel', { bubbles: true })))
        let r = await clickSave(page)
        assert.deepEqual(r.rows, [{ ...ROWS[0], name: 'avocado' }, ROWS[1], ROWS[2]])
        assert.deepEqual([r.nameTemp, r.descriptionTemp, r.rowsTemp], ['N0', 'D0', ROWS])
        assert.deepEqual(await takeEvents(page), [])
        assertClean(ctx)
    })

    //downloadFile, 以真滑鼠點下載鈕並讀回下載檔: data 為內容(值一律轉字串), cols 為各欄之 Excel 格式代碼(未指定之欄不列)
    let downloadFile = async (page, name) => {
        let pm = page.waitForEvent('download')
        await clickMenu(page, name)
        let u8a = new Uint8Array(fs.readFileSync(await (await pm).path()))
        let d = await getDataFromExcelFileU8Arr(u8a, { fmt: 'array' })
        return { data: d[0].data.map((r) => r.map((v) => String(v))), cols: getFormats(u8a).cols }
    }

    it('ED17[紅] kpColumnFormatWhenDownload: 下載數據、下載過濾後數據與只有表頭之下載, 各欄皆依欄位帶格式而不依位置; 未給時為通用格式', async function() {
        let page = await mount({
            props: { useHeadWhenDownload: true, removeIdsWhenDownload: 'id', kpColumnFormatWhenDownload: { id: '0.00', name: '@' } },
            opt: { kpHead: { id: '主鍵', name: '品名', qty: '數量' } },
        })
        assert.deepEqual(await downloadFile(page, 'download'), { data: [['品名', '數量'], ['apple', '20'], ['banana', '5'], ['cherry', '30']], cols: { 0: '@' } })

        await typeFilter(page, 'name', 'an')
        await waitRowCount(page, 1)
        await menuButton(page, 'downloadDisplay').waitFor({ state: 'visible' })
        assert.deepEqual(await downloadFile(page, 'downloadDisplay'), { data: [['品名', '數量'], ['banana', '5']], cols: { 0: '@' } })

        //無數據列: 只有表頭 1 列, 供填寫後上傳
        await setProps(page, (p) => {
            p.opt = { ...p.opt, rows: [] }
        })
        await waitRowCount(page, 0)
        assert.deepEqual(await downloadFile(page, 'download'), { data: [['品名', '數量']], cols: { 0: '@' } })

        await setProps(page, (p) => {
            p.kpColumnFormatWhenDownload = undefined
        })
        assert.deepEqual(await downloadFile(page, 'download'), { data: [['品名', '數量']], cols: {} })
        assert.deepEqual((await takeEvents(page)).map((v) => v[0]), ['success', 'success', 'success', 'success'])
        assertClean(ctx)
    })

    //uploadFile, 以真滑鼠點上傳鈕並於選檔視窗選取由 rows 產生之 Excel 檔
    let uploadFile = async (page, rows) => {
        let u8a = await getExcelU8ArrFromData(rows)
        let pm = page.waitForEvent('filechooser')
        await clickMenu(page, 'upload')
        await (await pm).setFiles({ name: 'data.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(u8a) })
    }

    it('ED15[紅] 只換 opt 之其他設定: 保留勾選與未存之編輯, 其後之 Excel 上傳依新設定轉換表頭', async function() {
        let page = await mount({ props: { checkId: 'id' }, opt: { optForUploadData: { uploadMode: 'append' }, kpConvertKeysWhenUploadData: { 品名: 'id' } } })
        await editCell(page, 0, 'name', 'avocado')
        await cell(page, 1, 'id').locator('.ag-checkbox-input').click()
        await menuButton(page, 'remove').waitFor({ state: 'visible' })
        await setProps(page, (p) => {
            p.opt = { ...p.opt, kpConvertKeysWhenUploadData: { 品名: 'name', 數量: 'qty' }, kpHead: { id: '主鍵', name: '品名', qty: '數量' } }
        })
        await waitUntilExist(page, '新表頭', () => document.querySelector('#t .ag-header-row-column .ag-header-cell[col-id="name"]').innerText.trim() === '品名')
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })

        //刪除鈕與畫面之勾選一致, 刪除者為所勾選之列
        assert.deepEqual([await menuButton(page, 'remove').isVisible(), await cell(page, 1, 'id').locator('.ag-checkbox-input').isChecked()], [true, true])
        await clickMenu(page, 'remove')
        await waitRowCount(page, 2)

        await uploadFile(page, [{ 品名: 'elder', 數量: '7' }])
        await waitRowCount(page, 3)
        let r = await clickSave(page)
        assert.deepEqual(r.rows, [{ ...ROWS[0], name: 'avocado' }, ROWS[2], { id: '', name: 'elder', qty: '7' }])
        assert.deepEqual(r.rowsTemp, ROWS)
        assert.deepEqual(await takeEvents(page), [['success', 'upload data successfully', 1]])
        assertClean(ctx)
    })

    it('ED16[紅] 上傳處理期間使用端換成另一張表: 新表不被寫入, 觸發 error 事件', async function() {
        await mountTable(ctx, (rows) => ({
            props: {
                name: 'A',
                editable: true,
                opt: {
                    keys: ['id', 'name', 'qty'],
                    rows,
                    optForUploadData: {
                        uploadMode: 'replace',
                        beforeUpload: (rs) => new Promise((resolve) => {
                            window.__finish = () => resolve(rs)
                        }),
                    },
                },
            },
        }), ROWS)
        let page = ctx.page
        await uploadFile(page, [{ id: 'u1', name: 'uploaded', qty: 1 }])
        await waitUntilExist(page, 'beforeUpload 被呼叫', () => typeof window.__finish === 'function')
        await setProps(page, (p) => {
            p.name = 'B'
            p.opt = { keys: ['id', 'name', 'qty'], rows: [{ id: 's1', name: 'fig', qty: 8 }] }
        })
        await waitRowCount(page, 1)
        await page.evaluate(() => window.__finish())
        await waitUntilExist(page, 'error 事件', () => window.__ev.length > 0)
        assert.deepEqual(await takeEvents(page), [['error', 'can not upload data', 1]])
        assert.deepEqual(await tableRows(page), [{ id: 's1', name: 'fig', qty: '8' }])
        let r = await clickSave(page)
        assert.deepEqual([r.name, r.rows, r.rowsTemp], ['B', [{ id: 's1', name: 'fig', qty: 8 }], [{ id: 's1', name: 'fig', qty: 8 }]])
        assertClean(ctx)
    })

    it('ED18[紅] 含標籤或實體之資料值與格式化回傳值: 原樣顯示為文字, 編輯與存檔亦同', async function() {
        await mountTable(ctx, (rows) => ({
            props: {
                name: 'N0',
                editable: true,
                opt: { keys: ['id', 'name', 'qty'], rows, kpCellFormat: { qty: (v) => `<i>${v}</i>` } },
            },
        }), [
            { id: 'r1', name: '<b>a</b>', qty: 1 },
            { id: 'r2', name: 'a & b &amp; c', qty: 2 },
            { id: 'r3', name: '<hr class="x">c', qty: 3 },
        ])
        let page = ctx.page
        assert.deepEqual((await tableRows(page)).map((v) => [v.name, v.qty]), [['<b>a</b>', '<i>1</i>'], ['a & b &amp; c', '<i>2</i>'], ['<hr class="x">c', '<i>3</i>']])
        await editCell(page, 0, 'name', '<u>e</u>')
        await waitGridIdle(page, { minCells: 9 }) //編輯後該格會重繪一次, 靜止後才讀
        assert.equal((await tableRows(page))[0].name, '<u>e</u>')
        //innerTags, 文字被解析時才會出現於儲存格內之元素
        let innerTags = await page.evaluate(() => Array.from(document.querySelectorAll('#t .ag-cell b, #t .ag-cell i, #t .ag-cell u, #t .ag-cell hr')).length)
        assert.equal(innerTags, 0)
        let r = await clickSave(page)
        assert.deepEqual(r.rows.map((v) => v.name), ['<u>e</u>', 'a & b &amp; c', '<hr class="x">c'])
        assertClean(ctx)
    })

    //modeOf, 畫面各部分是否為編輯: 使用端之 slot 所收之 editable、新增與上傳鈕、名稱與說明之輸入框、核選欄、列拖曳之把手
    let modeOf = async (page) => ({
        slot: await page.locator('#t [data-slot="btns-left"]').innerText(),
        add: await menuButton(page, 'add').count(),
        upload: await menuButton(page, 'upload').count(),
        inputs: await page.locator('#t input[placeholder^="Please enter"]').count(),
        checks: await page.locator('#t .ag-row input[type="checkbox"]').count(),
        drags: await page.locator('#t .ag-row .ag-drag-handle').count(),
    })
    const EDITING = { slot: 'true', add: 1, upload: 1, inputs: 2, checks: 3, drags: 3 }
    const SHOWING = { slot: 'false', add: 0, upload: 0, inputs: 0, checks: 0, drags: 0 }

    //mountMode, editable 與 opt.defCellEditable(null 為未給)
    let mountMode = async (editable, def) => {
        await mountTable(ctx, (a) => ({
            props: {
                name: 'N0',
                editable: a.editable,
                checkId: 'id',
                opt: { keys: ['id', 'name', 'qty'], kpRowDrag: { qty: true }, rows: a.rows, ...(a.def === null ? {} : { defCellEditable: a.def }) },
            },
            slots: { 'btns-left': (p) => String(p.editable) },
        }), { rows: ROWS, editable, def })
        return ctx.page
    }

    //clearByKey, 點選儲存格後按 Delete 鍵, 回傳其後該格之文字
    let clearByKey = async (page, ri, key) => {
        await cell(page, ri, key).click()
        await page.keyboard.press('Delete')
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        return (await tableRows(page))[ri][key]
    }

    it('ED19[紅] R07: editable 為 false 而 opt.defCellEditable 為 true 時整個元件為編輯模式; 執行期改為 false 時整個轉為顯示模式並保留未存之編輯', async function() {
        let page = await mountMode(false, true)
        assert.deepEqual(await modeOf(page), EDITING)
        await editCell(page, 0, 'name', 'avocado')
        assert.equal(await clearByKey(page, 1, 'name'), '')
        await setProps(page, (p) => {
            p.opt = { ...p.opt, defCellEditable: false }
        })
        await waitUntilExist(page, '顯示模式', () => document.querySelector('#t [data-slot="btns-left"]').innerText === 'false')
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        assert.deepEqual(await modeOf(page), SHOWING)
        assert.equal(await clearByKey(page, 2, 'name'), 'cherry')
        await cell(page, 2, 'name').dblclick()
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        assert.equal(await page.locator('#t .ag-cell input:not([type="checkbox"])').count(), 0)
        assert.deepEqual((await clickSave(page)).rows.map((r) => r.name || ''), ['avocado', '', 'cherry'])
        assertClean(ctx)
    })

    it('ED20[紅] R07: editable 為 true 而 opt.defCellEditable 為 false 時整個元件為顯示模式; 改為未給時依 editable', async function() {
        let page = await mountMode(true, false)
        assert.deepEqual(await modeOf(page), SHOWING)
        assert.equal(await clearByKey(page, 0, 'name'), 'apple')
        await setProps(page, (p) => {
            p.opt = { ...p.opt, defCellEditable: undefined }
        })
        await waitUntilExist(page, '編輯模式', () => document.querySelector('#t [data-slot="btns-left"]').innerText === 'true')
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        assert.deepEqual(await modeOf(page), EDITING)
        assert.equal(await clearByKey(page, 0, 'name'), '')
        assertClean(ctx)
    })

    it('ED21[紅] R01: opt 之值為 undefined、null 或無效者視為未給, 仍依 hideIds、fixIds、checkId 與 editable', async function() {
        let page = await mount({ props: { hideIds: 'qty', fixIds: 'id', checkId: 'id' } })
        let state = async () => ({
            heads: (await tableHeads(page)).map((v) => v[0]),
            fixed: await page.locator('#t .ag-pinned-left-header .ag-header-cell[col-id="id"]').count() > 0,
            checks: await page.locator('#t .ag-row input[type="checkbox"]').count(),
            add: await menuButton(page, 'add').count(),
        })
        let ans = { heads: ['id', 'name'], fixed: true, checks: 3, add: 1 }
        assert.deepEqual(await state(), ans, '未給')
        for (let k of ['undefined', 'null', '無效']) {
            await setProps(page, (p, a) => {
                let v = { undefined, null: null, 無效: 'x' }[a.k]
                p.opt = { ...p.opt, kpHeadHide: v, kpHeadFixLeft: v, kpHeadCheckBox: v, defCellEditable: v, language: v, kpHead: { name: a.k } }
            }, { k })
            await waitUntilExist(page, '新表頭', (t) => document.querySelector('#t .ag-header-row-column .ag-header-cell[col-id="name"]').innerText.trim() === t, { arg: k })
            await waitGridIdle(page, { minCells: 1, stableMs: 300 })
            assert.deepEqual(await state(), ans, k)
        }
        assertClean(ctx)
    })

    //mountState, 已勾選第 1 列並以 name 欄過濾之表, 其 rowChecked 與 filterChange 記於 window.__cb
    let mountState = async () => {
        await mountTable(ctx, (rows) => ({
            props: {
                name: 'N0',
                editable: true,
                checkId: 'id',
                opt: {
                    keys: ['id', 'name', 'qty'],
                    kpHeadFilterType: { id: 'text', name: 'text' },
                    rows,
                    rowChecked: (rs) => window.__cb.push(['rowChecked', rs.map((r) => r.rowInd)]),
                    filterChange: (m) => window.__cb.push(['filterChange', m.isFilter]),
                },
            },
        }), ROWS)
        let page = ctx.page
        await typeFilter(page, 'name', 'an')
        await waitRowCount(page, 1)
        await cell(page, 0, 'id').locator('input[type="checkbox"]').click()
        await menuButton(page, 'remove').waitFor({ state: 'visible' })
        await menuButton(page, 'downloadDisplay').waitFor({ state: 'visible' })
        await takeCb(page)
        return page
    }
    let takeCb = (page) => page.evaluate(() => window.__cb.splice(0))
    let buttons = async (page) => [await menuButton(page, 'remove').count(), await menuButton(page, 'downloadDisplay').count()]

    it('ED22[紅] R02: 換成無欄位而不顯示之表時, 以 rowChecked 與 filterChange 各通知一次; 其後換成新表時, 刪除鈕與下載過濾後數據鈕皆不出現', async function() {
        let page = await mountState()
        await setProps(page, (p) => {
            p.opt = { rows: [], rowChecked: p.opt.rowChecked, filterChange: p.opt.filterChange }
        })
        await waitUntilExist(page, '表格移除', () => !document.querySelector('#t .ag-root-wrapper'))
        assert.deepEqual(await takeCb(page), [['rowChecked', []], ['filterChange', false]])
        await setProps(page, (p) => {
            p.opt = { ...p.opt, keys: ['id'], rows: [{ id: 's1' }] }
        })
        await waitRowCount(page, 1)
        assert.deepEqual(await buttons(page), [0, 0])
        assertClean(ctx)
    })

    it('ED23[對照] R02: 換成同欄之新表時, 勾選清空並通知一次; 表頭過濾仍作用於新表, 故過濾狀態與下載過濾後數據鈕維持', async function() {
        let page = await mountState()
        await setProps(page, (p) => {
            p.opt = { ...p.opt, rows: [{ id: 's1', name: 'mango', qty: 1 }, { id: 's2', name: 'fig', qty: 2 }] }
        })
        await waitUntilExist(page, '新表之列', () => document.querySelector('#t .ag-row[row-index="0"] .ag-cell[col-id="name"]').innerText.trim() === 'mango')
        await waitGridIdle(page, { minCells: 1, stableMs: 500 })
        assert.deepEqual([(await tableRows(page)).map((r) => r.name), await buttons(page), await takeCb(page)], [['mango'], [0, 1], [['rowChecked', []]]])
        //換成不同欄之新表: 過濾不再存在
        await setProps(page, (p) => {
            p.opt = { ...p.opt, keys: ['id', 'x'], rows: [{ id: 't1', x: 1 }, { id: 't2', x: 2 }] }
        })
        await waitRowCount(page, 2)
        await waitUntilExist(page, '過濾解除之通知', () => window.__cb.length > 0)
        assert.deepEqual([await buttons(page), await takeCb(page)], [[0, 0], [['filterChange', false]]])
        assertClean(ctx)
    })

    it('ED29[紅] R02: opt.keys 於未給與 null 間切換時, 未存之編輯與勾選仍在; 由 null 換成空陣列時以 opt.rows 重建', async function() {
        await mountTable(ctx, (rows) => ({
            props: { name: 'N0', editable: true, checkId: 'id', opt: { kpHeadFilterType: { id: 'text', name: 'text' }, rows } },
        }), ROWS)
        let page = ctx.page
        await editCell(page, 0, 'name', 'edited')
        await cell(page, 1, 'id').locator('input[type="checkbox"]').click()
        await menuButton(page, 'remove').waitFor({ state: 'visible' })
        //同時換名稱, 以輸入框顯示新名稱為新屬性已送達並繪製之證據
        let change = async (name, keys) => {
            await setProps(page, (p, a) => {
                let { keys, ...o } = p.opt
                p.opt = a.has ? { ...o, keys: a.keys } : o
                p.name = a.name
            }, { name, has: keys !== undefined, keys })
            await waitUntilExist(page, `名稱為 ${name}`, (v) => document.querySelector('#t input[placeholder="Please enter data name"]').value === v, { arg: name })
            await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        }
        for (let [name, keys] of [['N1', null], ['N2', undefined], ['N3', null]]) {
            await change(name, keys)
            assert.deepEqual([(await tableRows(page)).map((r) => r.name), await menuButton(page, 'remove').count()], [['edited', 'banana', 'cherry'], 1], name)
        }
        let r = await clickSave(page)
        assert.deepEqual([r.rows, r.rowsTemp], [[{ ...ROWS[0], name: 'edited' }, ROWS[1], ROWS[2]], ROWS])
        await change('N4', [])
        assert.deepEqual([(await tableRows(page)).map((r) => r.name), await menuButton(page, 'remove').count()], [['apple', 'banana', 'cherry'], 0])
        assertClean(ctx)
    })

    it('ED30[紅] R02: 移除表格與換入另一張表於同一批更新內時, 移除之通知只送到移除當下之回呼, 換入之表只收到掛載時之 filterChange', async function() {
        let page = await mountState()
        await setProps(page, (p) => {
            let on = (who) => ({
                rowChecked: (rs) => window.__cb.push([who, 'rowChecked', rs.length]),
                filterChange: (m) => window.__cb.push([who, 'filterChange', m.isFilter]),
            })
            //使用端之監看晚於表格建立, 故於同一批更新內、表格移除後才執行
            let stop = window.__vm.$watch('props.opt', () => {
                stop()
                window.__cb.push(['表格已移除', !document.querySelector('#t .ag-root-wrapper')])
                p.opt = { keys: ['id'], rows: [{ id: 's1' }], ...on('換入') }
            })
            p.opt = { rows: [], ...on('移除') }
        })
        await waitRowCount(page, 1)
        await waitUntilExist(page, '換入之表掛載時之通知', () => window.__cb.some((c) => c[0] === '換入' && c[1] === 'filterChange'))
        await waitGridIdle(page, { minCells: 1, stableMs: 500 })
        let cb = await takeCb(page)
        assert.deepEqual([cb.filter((c) => c[0] !== '換入'), cb.filter((c) => c[0] === '換入')], [
            [['表格已移除', true], ['移除', 'rowChecked', 0], ['移除', 'filterChange', false]],
            [['換入', 'filterChange', false]],
        ])
        assert.deepEqual(await buttons(page), [0, 0])
        assertClean(ctx)
    })

    it('ED31[對照] R02: 只移除表格時, 通知送到移除當下 opt 所給之回呼各一次, 不送到前一張表者', async function() {
        let page = await mountState()
        await setProps(page, (p) => {
            p.opt = {
                rows: [],
                rowChecked: (rs) => window.__cb.push(['移除', 'rowChecked', rs.length]),
                filterChange: (m) => window.__cb.push(['移除', 'filterChange', m.isFilter]),
            }
        })
        await waitUntilExist(page, '表格移除', () => !document.querySelector('#t .ag-root-wrapper'))
        await waitUntilExist(page, '過濾解除之通知', () => window.__cb.some((c) => c[1] === 'filterChange'))
        assert.deepEqual(await takeCb(page), [['移除', 'rowChecked', 0], ['移除', 'filterChange', false]])
        assertClean(ctx)
    })

    it('ED24[紅] R08: 欄位與物件內建成員同名時, 排序、顯示、編輯、新增、上傳與存檔皆如同一般欄位', async function() {
        await mountTable(ctx, (json) => ({
            props: {
                name: 'N0',
                editable: true,
                sortColIds: 'constructor',
                opt: { rows: JSON.parse(json), optForUploadData: { uploadMode: 'append' } },
            },
        }), '[{"constructor":"c2","toString":"t2","__proto__":"p2"},{"toString":"t3"},{"constructor":"c1","__proto__":"p1"}]')
        let page = ctx.page
        //表格以 <欄名>_1 為此類欄位之 col-id, 表頭文字仍為欄名
        assert.deepEqual((await tableHeads(page)).map((v) => v[1]), ['constructor', 'toString', '__proto__'])
        let texts = async () => (await tableRows(page)).map((r) => ['constructor_1', 'toString_1', '__proto___1'].map((k) => r[k]))
        assert.deepEqual(await texts(), [['c1', '', 'p1'], ['c2', 't2', 'p2'], ['', 't3', '']])
        await editCell(page, 0, 'toString_1', 'T')
        await editCell(page, 2, '__proto___1', 'P')
        await clickMenu(page, 'add')
        await waitRowCount(page, 4)
        await editCell(page, 3, 'constructor_1', 'C')
        await uploadFile(page, [{ constructor: 'c5', toString: 't5', z: '' }, { constructor: '', toString: '', z: 'only z' }])
        await waitRowCount(page, 5)
        //__proto__ 為鍵之物件不可經 page.evaluate 傳回, 於頁面內轉為字串
        let json = await page.evaluate(() => JSON.stringify(window.__vm.$refs.t.save().rows))
        assert.equal(json, '[{"constructor":"c1","toString":"T","__proto__":"p1"},{"constructor":"c2","toString":"t2","__proto__":"p2"},{"constructor":"","toString":"t3","__proto__":"P"},{"constructor":"C","toString":"","__proto__":""},{"constructor":"c5","toString":"t5","__proto__":""}]')
        assertClean(ctx)
    })

    it('ED25[紅] R09: opt.rows 之數列為同一物件時, 編輯其一只改該列, 其他列與使用端之物件不變', async function() {
        await mountTable(ctx, () => {
            window.__row = { id: 'r', name: 'same' }
            return { props: { name: 'N0', editable: true, opt: { keys: ['id', 'name'], rows: [window.__row, window.__row, window.__row] } } }
        })
        let page = ctx.page
        await editCell(page, 1, 'name', 'edited')
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        assert.deepEqual((await tableRows(page)).map((r) => r.name), ['same', 'edited', 'same'])
        let r = await clickSave(page)
        assert.deepEqual([r.rows.map((v) => v.name), r.rowsTemp.map((v) => v.name)], [['same', 'edited', 'same'], ['same', 'same', 'same']])
        assert.equal(await page.evaluate(() => window.__row.name), 'same')
        assertClean(ctx)
    })

    //froms, 掛載時加上 opt.rowsChange 之表格所記錄之 [列數, from], 取出後清空; w-aggrid-vue 未給第 2 引數者為 null
    let mountFroms = async () => {
        await mountTable(ctx, (rows) => {
            window.__froms = []
            return {
                props: {
                    name: 'N0',
                    editable: true,
                    checkId: 'id',
                    opt: {
                        keys: ['id', 'name', 'qty'],
                        rows,
                        rowsChange: (rs, msg) => window.__froms.push([rs.length, msg ? msg.from : null]),
                        optForUploadData: { uploadMode: 'append' },
                    },
                },
            }
        }, ROWS)
        return ctx.page
    }
    //takeFroms, 取出並清空 rowsChange 各次之紀錄; 事件延後送達, 故先等到至少 n 次, 再等表格靜止以涵蓋多出之觸發
    let takeFroms = async (page, n = 0) => {
        if (n > 0) {
            await waitUntilExist(page, `rowsChange 觸發 ${n} 次`, (k) => window.__froms.length >= k, { arg: n })
        }
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        return page.evaluate(() => window.__froms.splice(0))
    }

    it('ED32[紅] R11: 新增列之 rowsChange 以 from 為 insert、刪除勾選列以 delete 各觸發一次; 新增後同一次更新內換入數據者只觸發一次且不為 insert', async function() {
        let page = await mountFroms()
        assert.deepEqual(await takeFroms(page), [], '初次載入不觸發')
        await clickMenu(page, 'add')
        await waitRowCount(page, 4)
        assert.deepEqual(await takeFroms(page, 1), [[4, 'insert']])
        await cell(page, 1, 'id').locator('input[type="checkbox"]').click()
        await menuButton(page, 'remove').waitFor({ state: 'visible' })
        await clickMenu(page, 'remove')
        await waitRowCount(page, 3)
        assert.deepEqual(await takeFroms(page, 1), [[3, 'delete']])

        //同一次更新內新增並換入
        await page.evaluate(() => {
            window.__vm.$refs.t.addRow()
            window.__vm.props.opt = { ...window.__vm.props.opt, rows: [{ id: 's1', name: 'fig', qty: 8 }] }
        })
        await waitRowCount(page, 1)
        let r = await takeFroms(page, 1)
        assert.deepEqual([r.length, r[0][0], r[0][1] ?? 'load'], [1, 1, 'load'])

        //換入後隨即新增(不同次更新): 依序各觸發一次
        await page.evaluate(async () => {
            window.__vm.props.opt = { ...window.__vm.props.opt, rows: [{ id: 't1', name: 'g1', qty: 1 }, { id: 't2', name: 'g2', qty: 2 }] }
            await window.__vm.$nextTick()
            window.__vm.$refs.t.addRow()
        })
        await waitRowCount(page, 3)
        assert.deepEqual((await takeFroms(page, 2)).map((v) => v[1] ?? 'load'), ['load', 'insert'])

        //新增後隨即換入(不同次更新)
        await page.evaluate(async () => {
            window.__vm.$refs.t.addRow()
            await window.__vm.$nextTick()
            window.__vm.props.opt = { ...window.__vm.props.opt, rows: [{ id: 'u1', name: 'h1', qty: 1 }] }
        })
        await waitRowCount(page, 1)
        assert.deepEqual((await takeFroms(page, 2)).map((v) => v[1] ?? 'load'), ['insert', 'load'])
        assertClean(ctx)
    })

    it('ED33[對照] R11: 編輯、上傳、換入數據之 from 同 w-aggrid-vue; 切換欄位顯示不觸發', async function() {
        let page = await mountFroms()
        await editCell(page, 0, 'name', 'avocado')
        let r = await takeFroms(page, 1)
        if (r.length === 1 && r[0][1] === null) {
            this.skip() //w-aggrid-vue 2.1.110 以前不給第 2 引數
        }
        assert.deepEqual(r, [[3, 'edit']])
        await uploadFile(page, [{ id: 'u1', name: 'uploaded', qty: 1 }])
        await waitRowCount(page, 4)
        assert.deepEqual(await takeFroms(page, 1), [[4, 'upload']])
        await setProps(page, (p) => {
            p.opt = { ...p.opt, kpHeadHide: { qty: true } }
        })
        await waitUntilExist(page, '隱藏欄', () => !document.querySelector('#t .ag-header-row-column .ag-header-cell[col-id="qty"]'))
        await waitGridIdle(page, { minCells: 1, stableMs: 300 })
        assert.deepEqual(await takeFroms(page), [])
        await setProps(page, (p) => {
            p.opt = { ...p.opt, rows: [{ id: 's1', name: 'fig', qty: 8 }] }
        })
        await waitRowCount(page, 1)
        assert.deepEqual(await takeFroms(page, 1), [[1, 'load']])
        assertClean(ctx)
    })

    it('ED34[紅] R10: opt.debug 為 true 時, 下載之屬性無效者提示一次而不含所給之值, 檔案照常以預設下載; 未給 opt.debug 者不提示', async function() {
        //w-aggrid-vue 之提示以 console.warn 輸出; 屬性之型別不符另有 Vue 開發版之警告, 故只取 w-aggrid-vue 者
        let page = await mount({ props: { kpColumnFormatWhenDownload: 'CANARY' } })
        let hints = () => ctx.logs.filter((m) => m.text.startsWith('[w-aggrid-vue downloadData]')).map((m) => [m.type, m.text])
        let ans = { data: [['id', 'name', 'qty'], ['r1', 'apple', '20'], ['r2', 'banana', '5'], ['r3', 'cherry', '30']], cols: {} }
        assert.deepEqual(await downloadFile(page, 'download'), ans)
        assert.deepEqual(hints(), [])
        await setProps(page, (p) => {
            p.opt = { ...p.opt, debug: true }
        })
        assert.deepEqual(await downloadFile(page, 'download'), ans)
        let r = hints()
        assert.equal(r.length, 1, JSON.stringify(r))
        assert.equal(r[0][0], 'warning')
        assert.match(r[0][1], /^\[w-aggrid-vue downloadData\] invalid opt\.kpColumnFormat: must be .+, using default .+$/)
        assert.ok(!r[0][1].includes('CANARY'))
        await downloadFile(page, 'download')
        assert.equal(hints().length, 1, '同一原因只提示一次')
    })

    it('ED26[紅] R10: 下載檔名含「.」而未以 .xlsx 結尾時補 .xlsx; 已為 .xlsx 結尾(不分大小寫)者不變', async function() {
        let page = await mount({ props: { fileNameWhenDownload: '2026.12' } })
        for (let [name, ans] of [['2026.12', '2026.12.xlsx'], ['report', 'report.xlsx'], ['A.XLSX', 'A.XLSX']]) {
            await setProps(page, (p, v) => {
                p.fileNameWhenDownload = v
            }, name)
            let pm = page.waitForEvent('download')
            await clickMenu(page, 'download')
            assert.equal((await pm).suggestedFilename(), ans)
        }
        assertClean(ctx)
    })

    it('ED27[對照] opt.kpHeadFilterType 未指定或為不支援之 set 之欄, 採 opt.defHeadFilterType', async function() {
        let page = await mount({ opt: { defHeadFilterType: 'text', kpHeadFilterType: { name: 'set' } } })
        await typeFilter(page, 'name', 'an')
        await waitRowCount(page, 1)
        assert.deepEqual((await tableRows(page)).map((r) => r.id), ['r2'])
        await typeFilter(page, 'name', '')
        await waitRowCount(page, 3)
        await typeFilter(page, 'id', 'r3')
        await waitRowCount(page, 1)
        assert.deepEqual((await tableRows(page)).map((r) => r.id), ['r3'])
        assertClean(ctx)
    })

    it('ED28[對照] 有勾選與未存之編輯時新增列: 編輯保留而勾選清空, 其後編輯新列與刪除所勾之數列皆正確存出', async function() {
        let page = await mount({ props: { checkId: 'id' } })
        await editCell(page, 1, 'name', 'blueberry')
        await cell(page, 0, 'id').locator('input[type="checkbox"]').click()
        await menuButton(page, 'remove').waitFor({ state: 'visible' })
        await clickMenu(page, 'add')
        await waitRowCount(page, 4)
        await waitUntilExist(page, '表格更新後清空勾選', () => window.__vm.$refs.t.rowsSelect.length === 0)
        assert.equal(await menuButton(page, 'remove').count(), 0)
        await editCell(page, 3, 'name', 'elder')
        await cell(page, 0, 'id').locator('input[type="checkbox"]').click()
        await cell(page, 2, 'id').locator('input[type="checkbox"]').click()
        await waitUntilExist(page, '勾選兩列', () => window.__vm.$refs.t.rowsSelect.length === 2)
        await clickMenu(page, 'remove')
        await waitRowCount(page, 2)
        await editCell(page, 1, 'name', 'endive')
        let r = await clickSave(page)
        assert.deepEqual([r.rows.map((v) => [v.name, v.qty]), r.rowsTemp], [[['blueberry', 5], ['endive', '']], ROWS])
        assertClean(ctx)
    })

})
