//e2e 共用層: 只放專案組態與專案專屬原語(宿主頁之開啟與掛載、中介檔目錄、表格與選單之讀取及操作)
//共用實作一律經 e2eLib.mjs 引用 w-package-tools-e2e, 本檔與測試檔皆不得自行啟動瀏覽器
import fs from 'fs'
import path from 'path'
import assert from 'assert/strict'
import { fileURLToPath, pathToFileURL } from 'url'
import { mdiDeleteForever, mdiDownload, mdiMonitorArrowDown, mdiTextBoxPlusOutline, mdiUpload } from '@mdi/js/mdi.js'
import { launchBrowser, openCasePage, waitGridIdle, waitUntilExist } from './e2eLib.mjs'


//projRoot, 本模組位於 test/tools/, 上兩層為專案根; 相對路徑一律由此解析
export const projRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
export const testDir = path.join(projRoot, 'test')

//VIEWPORT, 各案例之確定性視窗
const VIEWPORT = { width: 1000, height: 800 }

//ICONS, 選單按鈕之圖示路徑(按鈕無文字, 提示文字須停留才出現, 故以圖示定位; 取自圖示套件, 不手抄)
const ICONS = {
    add: mdiTextBoxPlusOutline,
    remove: mdiDeleteForever,
    download: mdiDownload,
    downloadDisplay: mdiMonitorArrowDown,
    upload: mdiUpload,
}


//useTmpDir, 各測試檔專用之中介檔目錄 test/_tmp/<name>/(已 gitignore), 由該檔 after 刪除; 不得使用 ./tmp(AI 代理暫存區, 隨時會被清除)
export function useTmpDir(name) {
    let root = path.join(testDir, '_tmp')
    let dir = path.join(root, name)
    return {
        dir,
        file: (fn) => path.join(dir, fn),
        clean: () => {
            fs.rmSync(dir, { recursive: true, force: true })
            //test/_tmp 已無其他測試檔之目錄時一併移除; 並行之另一檔可能正要建立, 失敗即略過
            try {
                if (fs.readdirSync(root).length === 0) {
                    fs.rmdirSync(root)
                }
            }
            catch (err) {}
        },
    }
}


//openHost, 每案例一個新瀏覽器與新頁面, 開宿主頁並載入待測之 umd; 收集 console 與 pageerror; 頁面不連網: http(s) 請求一律中止並記於 ctx.net
//autoInstall: false, 受管瀏覽器之取得於測試檔之 before 以 ensureBrowser 處理, 案例內不下載
export async function openHost(fpUmd, opt = {}) {
    let { viewport = VIEWPORT } = opt
    let browser = await launchBrowser({ autoInstall: false })
    let ctx = {
        browser,
        page: null,
        logs: [],
        pageErrors: [],
        net: [],
        close: async () => {
            await browser.close()
        },
    }
    try {
        let page = await openCasePage(browser, { contextOptions: { viewport } })
        ctx.page = page
        page.on('console', (m) => ctx.logs.push({ type: m.type(), text: m.text() }))
        page.on('pageerror', (e) => ctx.pageErrors.push(String(e)))
        await page.route(/^https?:/, (route) => {
            ctx.net.push(route.request().url())
            return route.abort()
        })
        await page.goto(pathToFileURL(path.join(testDir, 'pages', 'table.html')).href)
        await page.addScriptTag({ path: fpUmd })
    }
    catch (err) {
        await browser.close()
        throw err
    }
    return ctx
}


//mountTable, 於宿主頁掛載元件(setup, 非 act): fn 於頁面內執行, 回傳宿主頁 __mount 之 cfg(可含回呼函數); arg 為傳給 fn 之可序列化參數
//minCells 大於 0 時等表格靜止; 為 0 時(無表格或無資料列)只等元件掛載
export async function mountTable(ctx, fn, arg = null, opt = {}) {
    let { minCells = 1 } = opt
    await ctx.page.evaluate(`window.__mount((${fn.toString()})(${JSON.stringify(arg)}))`)
    if (minCells > 0) {
        await waitGridIdle(ctx.page, { minCells, timeout: 30000 })
    }
    else {
        await waitUntilExist(ctx.page, '元件掛載', () => !!document.querySelector('#t'), { timeout: 30000 })
    }
}


//ensureBrowser, 測試檔之 before 內取得受管瀏覽器(本機已有即直接返回; 缺檔才安裝一次), 時限由呼叫端以 LAUNCH_HOOK_TIMEOUT_MS 掛於 before
export async function ensureBrowser() {
    let b = await launchBrowser()
    await b.close()
}


//assertClean, 頁面不得有 pageerror、console 之 error 與 warning(含 Vue 開發版之 [Vue warn]), 亦不得有對外請求
export function assertClean(ctx) {
    let errs = ctx.pageErrors.concat(ctx.logs.filter((m) => m.type === 'error' || m.type === 'warning').map((m) => m.text))
    assert.deepEqual(errs, [], 'pageerror 或 console error/warning')
    assert.deepEqual(ctx.net, [], '對外請求')
}


//menuButton, 選單之按鈕(以圖示路徑定位)
export function menuButton(page, name) {
    return page.locator(`#t [role="button"]:has(svg path[d="${ICONS[name]}"])`)
}


//clickMenu, 以真滑鼠點選單之按鈕
export async function clickMenu(page, name) {
    await menuButton(page, name).click()
}


//tableHeads, 畫面上之表頭 [[欄位鍵, 顯示文字], ...], 依螢幕 x 座標排序(ag-grid 之 DOM 順序不等於畫面順序)
export function tableHeads(page) {
    return page.evaluate(() => {
        return Array.from(document.querySelectorAll('#t .ag-header-row-column .ag-header-cell'))
            .map((e) => ({ x: e.getBoundingClientRect().left, key: e.getAttribute('col-id'), text: e.innerText.trim() }))
            .sort((a, b) => a.x - b.x)
            .map((e) => [e.key, e.text])
    })
}


//tableRows, 畫面上之資料列 [{ 欄位鍵: 顯示文字 }, ...], 依 row-index 排序(含固定於左側之欄)
export function tableRows(page) {
    return page.evaluate(() => {
        let kp = {}
        document.querySelectorAll('#t .ag-center-cols-container .ag-row, #t .ag-pinned-left-cols-container .ag-row').forEach((r) => {
            let ri = Number(r.getAttribute('row-index'))
            kp[ri] = kp[ri] || {}
            r.querySelectorAll('.ag-cell').forEach((c) => {
                kp[ri][c.getAttribute('col-id')] = c.innerText.trim()
            })
        })
        return Object.keys(kp).map(Number).sort((a, b) => a - b).map((ri) => kp[ri])
    })
}


//waitRowCount, 等畫面之資料列數等於 n 後等表格靜止
export async function waitRowCount(page, n) {
    await waitUntilExist(page, `畫面資料列數為 ${n}`, (k) => {
        return document.querySelectorAll('#t .ag-center-cols-container .ag-row').length === k
    }, { timeout: 15000, arg: n })
    await waitGridIdle(page, { minCells: n > 0 ? 1 : 0, stableMs: 300, timeout: 15000 })
}


//cell, 某顯示列之某欄之儲存格
export function cell(page, ri, key) {
    return page.locator(`#t .ag-row[row-index="${ri}"] .ag-cell[col-id="${key}"]`)
}


//headCell, 某欄之表頭格
export function headCell(page, key) {
    return page.locator(`#t .ag-header-row-column .ag-header-cell[col-id="${key}"]`)
}


//editCell, 以真滑鼠雙擊進入編輯並以真鍵盤鍵入後按 Enter
export async function editCell(page, ri, key, text) {
    await cell(page, ri, key).dblclick()
    let ipt = cell(page, ri, key).locator('input')
    await ipt.waitFor({ state: 'visible', timeout: 10000 })
    await page.keyboard.press('Control+A')
    await page.keyboard.type(text)
    await page.keyboard.press('Enter')
    await waitUntilExist(page, `儲存格顯示 ${text}`, (o) => {
        let c = document.querySelector(`#t .ag-row[row-index="${o.ri}"] .ag-cell[col-id="${o.key}"]`)
        return !!c && !c.querySelector('input') && c.innerText.trim() === o.text
    }, { timeout: 10000, arg: { ri, key, text } })
}


//typeFilter, 於某欄之浮動過濾列以真鍵盤輸入(浮動過濾格無 col-id, 以與表頭相同之 aria-colindex 對應)
export async function typeFilter(page, key, text) {
    let idx = await headCell(page, key).getAttribute('aria-colindex')
    await page.locator(`#t .ag-header-row-column-filter .ag-header-cell[aria-colindex="${idx}"] input:not([disabled])`).first().click()
    await page.keyboard.press('Control+A')
    await page.keyboard.press('Backspace')
    if (text !== '') {
        await page.keyboard.type(text)
    }
}


//takeEvents, 取出並清空 success、error 事件之紀錄: [[type, msg, argc], ...]
export async function takeEvents(page) {
    return page.evaluate(() => {
        let ev = window.__ev
        window.__ev = []
        return ev.map((e) => [e.type, e.msg, e.argc])
    })
}


//clickSave, 以真滑鼠點宿主頁之 save 鈕(其處理函數呼叫元件之 save 方法, 為 README 與範例之用法), 回傳該次之結果
export async function clickSave(page) {
    let n = await page.evaluate(() => window.__saves.length)
    await page.locator('#btnSave').click()
    await waitUntilExist(page, 'save 之結果', (k) => window.__saves.length === k + 1, { timeout: 10000, arg: n })
    return page.evaluate(() => window.__saves[window.__saves.length - 1])
}


//setProps, 改變宿主傳入之屬性(setup): fn 於頁面內執行, 收到宿主之 props 物件
export async function setProps(page, fn, arg = null) {
    await page.evaluate(`{ let p = window.__vm.props; (${fn.toString()})(p, ${JSON.stringify(arg)}) }`)
}


//sizes, 面板、選單區(表格之上)與表格之高度及表格下緣距面板下緣之距離(px); 高度過場(0.5 秒)結束後之值
export async function sizes(page) {
    await waitUntilExist(page, '高度過場結束', () => {
        return document.querySelector('#t').getAnimations({ subtree: true }).length === 0
    }, { timeout: 10000 })
    return page.evaluate(() => {
        let t = document.querySelector('#t').getBoundingClientRect()
        let g = document.querySelector('#t .ag-root-wrapper').getBoundingClientRect()
        return { panel: Math.round(t.height), menu: Math.round(g.top - t.top), table: Math.round(g.height), gap: Math.round(t.bottom - g.bottom) }
    })
}


//waitTableHeight, 等表格高度(過場後)為 h, 逾時者回傳當下之值供斷言顯示
export async function waitTableHeight(page, h) {
    await waitUntilExist(page, `表格高度為 ${h}`, (k) => {
        let g = document.querySelector('#t .ag-root-wrapper')
        return !!g && Math.abs(g.getBoundingClientRect().height - k) < 1
    }, { timeout: 5000, arg: h }).catch(() => null)
    return sizes(page)
}
