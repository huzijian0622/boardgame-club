import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {randomBytes,createHash} from 'node:crypto'
import {join} from 'node:path'
import {versions} from './club-art.mjs'
import settings from '../wechat/settings.js'
const project=JSON.parse(await readFile('wechat/project.config.json','utf8'))
const root=JSON.parse(await readFile('project.config.json','utf8'))
if(root.appid!==project.appid||root.miniprogramRoot!=='wechat/'||project.miniprogramRoot!=='./')throw Error('微信项目目录或 AppID 不一致')
if(project.appid!==(settings.appId||'touristappid')||settings.appId&&!/^wx[a-f0-9]{16}$/.test(settings.appId)){
 throw Error('微信 AppID 配置不一致，请使用 scripts/wechat-config.mjs')
}
// Only the catalog rollout job can request immediate activation. Keep its
// short-lived proof outside the function zip, checkout and workflow artifacts.
let activation=null
if(process.env.GITHUB_EVENT_NAME==='push'&&process.env.RUNNER_TEMP&&
   JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH,'utf8')).before==='fa268a53b94615e47bf8c74fe83c74cc53f7c4a2'){
 const proof=randomBytes(32).toString('hex')
 activation={digest:createHash('sha256').update(proof).digest('hex'),until:Date.now()+600000}
 await writeFile(join(process.env.RUNNER_TEMP,'club-catalog-once'),proof,{mode:0o600,flag:'wx'})
}
await build({define:{__CLUB_ACTIVATION__:JSON.stringify(activation),__CLUB_ART__:JSON.stringify(versions)},entryPoints:['worker/function.js'],platform:'node',format:'cjs',bundle:true,minify:true,target:'node18',outfile:'.function/index.js'})
await writeFile('.function/package.json',JSON.stringify({type:'commonjs',main:'index.js'}))
