//受測之 w-table-vue.umd.js: 測試檔於 before 呼叫 buildSrcDist, 自現行 src 打包至 test/_tmp/<測試檔名>/, 不使用專案 dist/(改 src 後未重建者驗不到本次修改)
import fs from 'fs'
import path from 'path'
import { spawn } from 'child_process'
import { projRoot } from './srcDir.mjs'


//BUILD_TIMEOUT, before 內打包之時限(單獨打包約 10 秒, 他套件同時測試時數倍)
export const BUILD_TIMEOUT = 300000


//HEAP_MB, 打包子行程之 V8 堆積上限: 未限制時單一行程用量逾 1 GB(ag-grid 與 mdi 皆經 babel 轉譯), 限制後約 700 MB 而耗時相同
const HEAP_MB = 640


//buildSrcDist, 自 src 打包至 fdTar, 回傳 umd 檔之絕對路徑
export async function buildSrcDist(fdTar) {
    fs.mkdirSync(fdTar, { recursive: true })
    let out = ''
    let code = await new Promise((resolve, reject) => {
        let p = spawn(process.execPath, [`--max-old-space-size=${HEAP_MB}`, path.join(projRoot, 'test', 'tools', 'buildSrc.mjs'), fdTar], {
            cwd: projRoot,
            windowsHide: true,
            stdio: ['ignore', 'pipe', 'pipe'],
        })
        p.stdout.on('data', (d) => (out += d))
        p.stderr.on('data', (d) => (out += d))
        p.on('error', reject)
        p.on('close', resolve)
    })
    let fp = path.join(fdTar, 'w-table-vue.umd.js')
    if (code !== 0 || !fs.existsSync(fp)) {
        throw new Error(`打包失敗(離開碼 ${code}): ${out.slice(-2000)}`)
    }
    return fp
}
