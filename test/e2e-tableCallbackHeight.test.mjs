//e2e: 使用端回呼之回傳值(R03)與表格高度(R04)(真瀏覽器、真滑鼠)
//規格: src/components/WTableEdit.vue 之 JSDoc、sgud/rule/rulebook.md R03、R04
//案名標[紅]者以修正前之 src 會紅(加入該案時之前一版), 標[對照]者改前改後皆綠
import assert from 'assert/strict'
import { LAUNCH_HOOK_TIMEOUT_MS, waitGridIdle, waitUntilExist } from './tools/e2eLib.mjs'
import { BUILD_TIMEOUT, buildSrcDist } from './tools/srcDist.mjs'
import { assertClean, clickMenu, clickSave, ensureBrowser, mountTable, openHost, setProps, sizes, tableRows, takeEvents, useTmpDir, waitRowCount, waitTableHeight } from './tools/e2e-setup.mjs'


let tmp = useTmpDir('e2e-tableCallbackHeight')

const ROWS = [{ a: 1, b: 'x' }, { a: 2, b: 'y' }]
const MSG_ADD = 'invalid opt.beforeAddRow: must return an object'
const MSG_SAVE = 'invalid opt.modifyDataWhenSave: must return an array'


describe('e2e-tableCallbackHeight', function() {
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

    describe('回呼之回傳值', function() {

        //mountCb, 回呼之行為由 window.__mode 決定: ok 為正常回傳, forgot 為改動輸入而忘記回傳, async 為非同步函數, throw 為拋錯
        let mountCb = async () => {
            await mountTable(ctx, (rows) => {
                let genCb = (edit) => (v) => {
                    if (window.__mode === 'throw') {
                        throw new Error('from callback')
                    }
                    edit(v)
                    if (window.__mode === 'forgot') {
                        return undefined
                    }
                    return window.__mode === 'async' ? Promise.resolve(v) : v
                }
                return {
                    props: {
                        name: 'N0',
                        editable: true,
                        opt: {
                            keys: ['a', 'b'],
                            rows,
                            beforeAddRow: genCb((r) => {
                                r.b = 'new'
                            }),
                            modifyDataWhenSave: genCb((rs) => {
                                rs.forEach((r) => {
                                    r.b += '!'
                                })
                            }),
                        },
                    },
                }
            }, ROWS)
            return ctx.page
        }
        let setMode = (page, mode) => page.evaluate((m) => {
            window.__mode = m
        }, mode)

        it('EC1[紅] opt.modifyDataWhenSave 忘記回傳或為非同步函數時, 存檔只得 { err: 固定文字 }; 正常回傳時存出其回傳之陣列', async function() {
            let page = await mountCb()
            await setMode(page, 'forgot')
            assert.deepEqual(await clickSave(page), { err: MSG_SAVE })
            await setMode(page, 'async')
            assert.deepEqual(await clickSave(page), { err: MSG_SAVE })
            await setMode(page, 'throw')
            assert.deepEqual(await clickSave(page), { err: { name: 'Error', message: 'from callback' } })
            await setMode(page, 'ok')
            assert.deepEqual((await clickSave(page)).rows, [{ a: 1, b: 'x!' }, { a: 2, b: 'y!' }])
            assert.deepEqual(await takeEvents(page), [])
            assertClean(ctx)
        })

        it('EC2[紅] opt.beforeAddRow 忘記回傳、為非同步函數或拋錯時不插入新列並觸發 error 事件; 正常回傳時插入', async function() {
            let page = await mountCb()
            for (let [mode, msg] of [['forgot', MSG_ADD], ['async', MSG_ADD], ['throw', 'can not add row']]) {
                await setMode(page, mode)
                await clickMenu(page, 'add')
                assert.deepEqual(await takeEvents(page), [['error', msg, 1]], mode)
            }
            await setMode(page, 'ok')
            await clickMenu(page, 'add')
            await waitRowCount(page, 3)
            assert.deepEqual(await takeEvents(page), [['success', 'add row successfully', 1]])
            assert.deepEqual(await tableRows(page), [{ a: '1', b: 'x' }, { a: '2', b: 'y' }, { a: '', b: 'new' }])
            assertClean(ctx)
        })

    })

    describe('表格高度', function() {

        //mountH, 面板預設寬 700 高 400; arg 為 { editable, menu, infor, style, show }
        let mountH = async (arg, opt) => {
            await mountTable(ctx, (a) => ({
                props: { name: 'N0', description: 'D0', editable: a.editable, enableMenu: a.menu, enableInfor: a.infor, opt: { keys: ['a', 'b'], rows: a.rows } },
                style: a.style,
                show: a.show,
            }), { rows: ROWS, ...arg }, opt)
            return ctx.page
        }

        //assertFill, 表格貼齊選單區下緣與面板下緣(面板高 panel), 選單區高度為 0 與否同 hasMenu
        let assertFill = async (page, panel, hasMenu, label) => {
            let menu = (await sizes(page)).menu
            assert.equal(menu > 0, hasMenu, `${label}: 選單區高度 ${menu}`)
            assert.deepEqual(await waitTableHeight(page, panel - menu), { panel, menu, table: panel - menu, gap: 0 }, label)
        }

        for (let editable of [true, false]) {
            let mode = editable ? '編輯模式' : '顯示模式'

            it(`EH1[紅] ${mode}: 選單與資訊區皆不顯示時, 表格填滿面板`, async function() {
                let page = await mountH({ editable, menu: false, infor: false })
                await assertFill(page, 400, false, '掛載')
                assertClean(ctx)
            })

            it(`EH2[紅] ${mode}: 執行期切換選單與資訊區之顯示, 每次皆重算使表格填滿其餘高度`, async function() {
                let page = await mountH({ editable, menu: true, infor: true })
                await assertFill(page, 400, true, '選單與資訊區')
                for (let [enableMenu, enableInfor] of [[true, false], [false, false], [false, true], [false, false], [true, true]]) {
                    await setProps(page, (p, a) => {
                        p.enableMenu = a.enableMenu
                        p.enableInfor = a.enableInfor
                    }, { enableMenu, enableInfor })
                    await assertFill(page, 400, enableMenu || enableInfor, `enableMenu=${enableMenu}, enableInfor=${enableInfor}`)
                }
                assertClean(ctx)
            })

        }

        it('EH3[紅] 無選單而面板高度隨視窗改變時, 視窗縮放後重算', async function() {
            let page = await mountH({ editable: true, menu: false, infor: false, style: { width: '700px', height: 'calc(100vh - 100px)' } })
            await assertFill(page, 700, false, '視窗高 800')
            await page.setViewportSize({ width: 1000, height: 600 })
            await assertFill(page, 500, false, '視窗高 600')
            assertClean(ctx)
        })

        it('EH4[紅] 無選單而面板先隱藏後顯示時, 顯示後重算', async function() {
            let page = await mountH({ editable: true, menu: false, infor: false, show: false }, { minCells: 0 })
            await page.evaluate(() => {
                window.__vm.show = true
            })
            await page.locator('#t .ag-root-wrapper').waitFor({ state: 'visible' })
            await assertFill(page, 400, false, '顯示後')
            assertClean(ctx)
        })

        it('EH5[紅] 面板未給高度: 無選單時表格為下限 200, 切換選單與視窗縮放後仍為 200', async function() {
            let page = await mountH({ editable: true, menu: false, infor: false, style: { width: '700px' } })
            assert.deepEqual(await waitTableHeight(page, 200), { panel: 200, menu: 0, table: 200, gap: 0 }, '掛載')
            await setProps(page, (p) => {
                p.enableMenu = true
            })
            await waitUntilExist(page, '選單列', () => document.querySelector('#t').offsetHeight > 200)
            await waitGridIdle(page, { minCells: 1, stableMs: 600 })
            let s = await sizes(page)
            assert.deepEqual([s.menu > 0, s.table, s.gap], [true, 200, 0], '開啟選單')
            await page.setViewportSize({ width: 1000, height: 600 })
            await waitGridIdle(page, { minCells: 1, stableMs: 600 })
            assert.deepEqual(await sizes(page), s, '視窗縮放')
            assertClean(ctx)
        })

        //BOX, 使用端直接於組件所給之框線與內距, 上緣 5 + 7, 下緣 3 + 9, 合計 24
        const BOX = { width: '700px', border: '5px solid #aaa', borderBottomWidth: '3px', padding: '7px 7px 9px 7px' }

        it('EH7[紅] 面板未給高度而有框線與內距: 掛載、切換選單與視窗縮放後表格皆為下限 200, 不因自身撐高面板而持續增高', async function() {
            let page = await mountH({ editable: true, menu: false, infor: false, style: BOX })
            await waitTableHeight(page, 200)
            await waitGridIdle(page, { minCells: 1, stableMs: 1200 })
            let s = await sizes(page)
            assert.deepEqual([s.table, s.panel], [200, 224], '掛載')
            for (let enableMenu of [true, false, true]) {
                await setProps(page, (p, b) => {
                    p.enableMenu = b
                }, enableMenu)
                await waitUntilExist(page, '選單列', (b) => {
                    return (document.querySelector('#t').offsetHeight > 224) === b
                }, { arg: enableMenu })
                await waitGridIdle(page, { minCells: 1, stableMs: 600 })
                s = await sizes(page)
                assert.deepEqual([s.table, s.gap], [200, 12], `enableMenu=${enableMenu}`)
            }
            for (let height of [600, 700]) {
                await page.setViewportSize({ width: 1000, height })
                await waitGridIdle(page, { minCells: 1, stableMs: 600 })
                assert.deepEqual(await sizes(page), s, `視窗高 ${height}`)
            }
            assertClean(ctx)
        })

        it('EH8[紅] 面板有給高度且有框線與內距: 表格填滿面板內緣而不超出, 有無選單皆同', async function() {
            let page = await mountH({ editable: true, menu: false, infor: false, style: { ...BOX, height: '400px', boxSizing: 'border-box' } })
            assert.deepEqual(await waitTableHeight(page, 376), { panel: 400, menu: 12, table: 376, gap: 12 }, '無選單')
            await setProps(page, (p) => {
                p.enableMenu = true
            })
            await waitUntilExist(page, '選單列', () => {
                return document.querySelector('#t .ag-root-wrapper').getBoundingClientRect().top - document.querySelector('#t').getBoundingClientRect().top > 30
            })
            await waitGridIdle(page, { minCells: 1, stableMs: 600 })
            let s = await sizes(page)
            assert.deepEqual([s.panel, s.menu + s.table, s.gap], [400, 388, 12], '有選單')
            assertClean(ctx)
        })

        for (let [enableMenu, enableInfor] of [[true, true], [false, false]]) {

            it(`EH9[紅] 視窗不變而使用端於執行期改變面板高度時重算, 增高、減低與回復皆填滿: enableMenu=${enableMenu}, enableInfor=${enableInfor}`, async function() {
                let page = await mountH({ editable: false, menu: enableMenu, infor: enableInfor })
                await assertFill(page, 400, enableMenu, '掛載')
                for (let h of [560, 300, 400]) {
                    await page.evaluate((v) => {
                        window.__vm.style = { width: '700px', height: `${v}px` }
                    }, h)
                    await assertFill(page, h, enableMenu, `面板高 ${h}`)
                }
                assertClean(ctx)
            })

        }

        it('EH10[紅] 面板高度由使用端於視窗縮放事件後才更新時, 每次縮放後皆填滿當次之高度, 不停在前一次之高度', async function() {
            let page = await mountH({ editable: true, menu: false, infor: false, style: { width: '700px', height: '700px' } })
            await assertFill(page, 700, false, '掛載')
            await page.evaluate(() => {
                window.addEventListener('resize', () => {
                    setTimeout(() => {
                        window.__vm.style = { width: '700px', height: `${window.innerHeight - 100}px` }
                    }, 100)
                })
            })
            for (let height of [600, 900, 700]) {
                await page.setViewportSize({ width: 1000, height })
                await assertFill(page, height - 100, false, `視窗高 ${height}`)
            }
            assertClean(ctx)
        })

        //recalc, 於尺寸靜止後連續重算兩次(以視窗縮放事件觸發), 每次等過場與後續之重算結束; 回傳 { calc: 期間算得之表格高度(含靜止時之現值, 依先後), drawn: 期間畫面之表格高度 }
        let recalc = async (page) => {
            await waitGridIdle(page, { minCells: 1, stableMs: 800 })
            return page.evaluate(async () => {
                let t = window.__vm.$refs.t
                let g = document.querySelector('#t .ag-root-wrapper')
                let calc = [t.tableHeight]
                let drawn = []
                let ob = new ResizeObserver(() => drawn.push(g.getBoundingClientRect().height))
                ob.observe(g)
                let unwatch = t.$watch('tableHeight', (h) => calc.push(h))
                for (let i = 0; i < 2; i++) {
                    window.dispatchEvent(new Event('resize'))
                    await new Promise((resolve) => setTimeout(resolve, 700))
                    calc.push(t.tableHeight)
                }
                unwatch()
                ob.disconnect()
                return { calc, drawn }
            })
        }

        for (let boxSizing of ['content-box', 'border-box']) {

            it(`EH11[對照] 面板未給高度而位置、四邊之內距與框線、選單列之高皆有小數: 表格維持下限 200, 連續兩次重算之值全等: ${boxSizing}`, async function() {
                let page = await mountH({ editable: true, menu: true, infor: true, style: { width: '700px', boxSizing, padding: '0.3px 0.6px 0.7px 0.4px', border: '1.3px solid #aaa', borderBottomWidth: '2.6px', fontSize: '13.7px' } })
                for (let top of [0.4, 0.7]) {
                    await page.evaluate((v) => {
                        document.querySelector('#bar').style.marginBottom = `${10 + v}px`
                        document.querySelector('#t > div > div').style.paddingTop = `${v}px`
                    }, top)
                    let { calc, drawn } = await recalc(page)
                    assert.deepEqual(calc, [200, 200, 200], `位移 ${top}`)
                    assert.ok(drawn.length > 0 && drawn.every((h) => Math.abs(h - 200) < 0.05), `位移 ${top}: 表格高 ${drawn}`)
                }
                assertClean(ctx)
            })

            it(`EH12[${boxSizing === 'border-box' ? '紅' : '對照'}] 執行期只改面板之垂直內距、框線或高度時重算, 表格填滿面板之內容區, 其後連續重算之值全等: ${boxSizing}`, async function() {
                let base = { width: '700px', height: '400px', boxSizing, border: '0px solid #aaa', padding: '0px' }
                let page = await mountH({ editable: false, menu: false, infor: false, style: base })
                await waitTableHeight(page, 400)
                //ans 為內容區高度: border-box 為高度扣除上下內距與框線, content-box 為高度
                let isBorder = boxSizing === 'border-box'
                for (let [style, h, edge] of [
                    [{ padding: '30px 0' }, 400, 60],
                    [{ padding: '10.4px 0' }, 400, 20.8],
                    [{ borderWidth: '20px 0' }, 400, 40],
                    [{ borderWidth: '0px', padding: '0px' }, 400, 0],
                    [{ height: '500px' }, 500, 0],
                    [{ height: '433.37px', padding: '7.7px 0 3.3px 0' }, 433.37, 11],
                ]) {
                    await page.evaluate((s) => {
                        window.__vm.style = s
                    }, { ...base, ...style })
                    let ans = isBorder ? h - edge : h
                    await waitTableHeight(page, ans)
                    let { calc, drawn } = await recalc(page)
                    let label = JSON.stringify(style)
                    assert.ok(Math.abs(calc[0] - ans) < 0.1, `${label}: 表格高度 ${calc[0]}, 應為 ${ans}`)
                    assert.deepEqual(calc, [calc[0], calc[0], calc[0]], label)
                    assert.ok(drawn.length > 0 && drawn.every((v) => Math.abs(v - calc[0]) < 0.1), `${label}: 表格高 ${drawn}`)
                }
                assertClean(ctx)
            })

        }

        it('EH6[對照] 供偵測用之墊高不改變版面: 表格上緣即選單列之下緣', async function() {
            let page = await mountH({ editable: true, menu: true, infor: false })
            let r = await page.evaluate(() => {
                let t = document.querySelector('#t').getBoundingClientRect()
                let g = document.querySelector('#t .CompCssWAggridVue').getBoundingClientRect()
                let bar = document.querySelector('#t > div > div').getBoundingClientRect()
                return { menuTop: bar.top - t.top, gapBarToTable: g.top - bar.bottom, bar: bar.height }
            })
            assert.equal(r.menuTop, 0)
            assert.equal(r.gapBarToTable, 0)
            assert.ok(r.bar > 30, `選單列高度 ${r.bar}`)
            assertClean(ctx)
        })

    })

})
