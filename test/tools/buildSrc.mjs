//自現行 src 打包 w-table-vue.umd.js 至指定夾(打包前清空); 由 srcDist.mjs 以子行程執行, 亦可直接執行: node --max-old-space-size=640 test/tools/buildSrc.mjs <輸出夾>
//入口、名稱與外部設定同 toolg/gDistRollupComps.mjs; 不壓縮、不產 sourcemap 以縮短時間
import path from 'path'
import rollupFiles from 'w-package-tools/src/rollupFiles.mjs'
import { getSrcComponents } from './srcDir.mjs'


let fdTar = process.argv[2]
if (!fdTar) {
    throw new Error('未給輸出夾')
}


await rollupFiles({
    fns: 'WTableVue.vue',
    fdSrc: getSrcComponents(),
    fdTar: path.resolve(fdTar),
    nameDistType: 'kebabCase',
    bMinify: false,
    bSourcemap: false,
    bLog: false,
    globals: {
        'vue': 'Vue',
    },
    external: [
        'vue',
    ],
})
