//受測原始碼(src/components)之位置
//環境變數 TEST_SRC_COMPONENTS 有給時改用該夾(須位於專案根之下以解析 node_modules, 相對路徑以工作目錄解析): 供以修前版或逐處改回之副本驗證測試會轉紅
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'


export const projRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')


export function getSrcComponents() {
    let fd = process.env.TEST_SRC_COMPONENTS
    if (!fd) {
        return path.join(projRoot, 'src', 'components')
    }
    fd = path.resolve(fd)
    if (!fs.existsSync(path.join(fd, 'WTableEdit.vue'))) {
        throw new Error(`TEST_SRC_COMPONENTS 找不到 WTableEdit.vue: ${fd}`)
    }
    return fd
}
