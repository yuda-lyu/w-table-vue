import fs from 'fs'
import path from 'path'
import module from 'module'
import { fileURLToPath, pathToFileURL } from 'url'
import { parse, compileTemplate } from 'vue/compiler-sfc'
import { getSrcComponents } from './srcDir.mjs'


//於 node 直接載入本套件之 .vue(不起瀏覽器, 不需建置): 以載入掛鉤將 .vue 編成 ESM
//其他套件之 .vue(w-component-vue、w-aggrid-vue)以空元件之替身取代: 只驗本元件自身之計算、事件與回傳; 與真元件之整合由 e2e 驗


//cvVue, 將單檔元件轉為 ESM 原始碼, 樣式不處理
function cvVue(fp) {
    let source = fs.readFileSync(fp, 'utf8')
    let d = parse({ source, filename: fp })
    let t = compileTemplate({ source: d.template.content, filename: fp })
    if (t.errors.length > 0) {
        throw new Error(`can not compile template of ${fp}: ${t.errors.join('; ')}`)
    }
    let n = d.script.content.split('export default {').length - 1
    if (n !== 1) {
        throw new Error(`can not find the only one "export default {" in ${fp}`)
    }
    let script = d.script.content.replace('export default {', () => 'const __cmp = {')
    return `${script}\n${t.code}\n__cmp.render = render\n__cmp.staticRenderFns = staticRenderFns\nexport default __cmp\n`
}


module.registerHooks({
    load(url, context, nextLoad) {
        if (!url.startsWith('file:') || !url.endsWith('.vue')) {
            return nextLoad(url, context)
        }
        let source = url.includes('/node_modules/') ? `export default { render: function(h) { return h('div') } }\n` : cvVue(fileURLToPath(url))
        return { format: 'module', source, shortCircuit: true }
    },
})


//loadVue, 載入本套件之元件設定物件, name 為元件檔名(不含副檔名)
async function loadVue(name) {
    let r = await import(pathToFileURL(path.join(getSrcComponents(), `${name}.vue`)).href)
    return r.default
}


export default loadVue
