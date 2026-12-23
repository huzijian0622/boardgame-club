import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import settings from '../wechat/settings.js'
const project=JSON.parse(await readFile('wechat/project.config.json','utf8'))
if(project.appid!==(settings.appId||'touristappid')||settings.appId&&!/^wx[a-f0-9]{16}$/.test(settings.appId)){
 throw Error('微信 AppID 配置不一致，请使用 scripts/wechat-config.mjs')
}
await build({entryPoints:['worker/function.js'],platform:'node',format:'cjs',bundle:true,minify:true,target:'node18',outfile:'.function/index.js'})
import {writeFile} from 'node:fs/promises'
await writeFile('.function/package.json',JSON.stringify({type:'commonjs',main:'index.js'}))
