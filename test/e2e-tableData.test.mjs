//e2e: 數據之載入、編輯、增刪、排序、過濾、存檔與換表(真瀏覽器、真滑鼠鍵盤)
//規格: src/components/WTableEdit.vue 之 JSDoc、README〈用法〉、sgud/rule/rulebook.md R01、R02
//案名標[紅]者以 1.0.111 之 src 會紅, 標[對照]者改前改後皆綠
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

})
