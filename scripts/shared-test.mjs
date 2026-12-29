import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {games,version} from '../src/library.js'
import {catalogService} from '../worker/catalog.js'
import {documentStore} from '../worker/pgdoc.js'
import {isOperator} from '../worker/operator.js'
import {configURL,functionURL} from '../src/entry.js'
import {listing} from '../src/catalog.js'
const require=createRequire(import.meta.url)
const {main}=require('../.function/index.js')
const read=path=>readFileSync(path,'utf8')
const fn=read('.function/index.js')
assert.doesNotMatch(fn,/TCB_UUID|WX_OPENID|invitation_rooms_v1|memberProof|wechatProof|reviewProof|WECHAT_APP_SECRET/)
assert.throws(()=>documentStore('club'))
assert.throws(()=>documentStore('invitation_rooms_v1'))
for(const channel of ['wechat','mini-email','wechat-http','review','club-room-1',undefined]){
 assert.equal((await main({channel,op:'create'})).code,'SERVICE_RETIRED')
}
for(const op of ['create','join','rename','ticket','code','manage','saveGame','status','tag']){
 assert.equal((await main({channel:'club-library-1',op})).code,'SERVICE_RETIRED')
}
const admin={channel:'club-operator-1',admin:true,uid:'admin'}
assert.equal((await main({...admin,op:'manage'})).code,'ADMIN')
const orig=globalThis.fetch
try{
 globalThis.fetch=async(url,init)=>{
  assert.equal(new URL(url).pathname,'/auth/v1/user/me')
  assert.equal(init.headers.Authorization,'Bearer unit-test')
  return Response.json({sub:'other-user',email:'other@example.org',email_verified:true})
 }
 assert.equal(await isOperator('unit-test'),false)
 assert.equal((await main({...admin,op:'saveGame',operatorToken:'unit-test'})).code,'ADMIN')
 globalThis.fetch=async()=>Response.json({error:'invalid_token'},{status:401})
 assert.equal(await isOperator('expired'),false)
}finally{globalThis.fetch=orig}
console.log('PASS former room and member routes retired, protected writes, server identity checks and document allowlist')
const db=new Map()
const service=catalogService(id=>({
 async read(){return structuredClone(db.get(id)??{rev:0})},
 async save(rev,value){
  if((db.get(id)?.rev||0)!==rev)return false
  db.set(id,structuredClone({rev:rev+1,value}))
  return true
 }
}),async token=>token==='test')
const readAll=()=>service.run({op:'catalog'})
const write=(op,rev,params={})=>service.run({op,rev,...params,operatorToken:'test'})
const initial=await Promise.all([readAll(),readAll()])
assert.deepEqual(initial[0],initial[1])
assert.equal(initial[0].items.length,7)
assert.deepEqual(await service.run({op:'catalog',rev:1}),{rev:1,unchanged:true})
const photo='data:image/jpeg;base64,'+readFileSync('wechat/assets/0.jpg').toString('base64')
const item={...initial[0].items[0],id:undefined,name:'测试桌游',minutes:55,feature:'week',status:'hidden',aliases:['猫咪']}
assert.equal((await write('saveGame',1,{game:item})).code,'INPUT')
assert.equal((await write('saveGame',1,{game:item,image:'data:image/svg+xml,bad'})).code,'INPUT')
for(const invalid of [{min:5,max:2},{level:'length'},{tag:'全部'},{name:' '},{minutes:0},{desc:'长'.repeat(501)}]){
 assert.equal((await write('saveGame',1,{game:{...item,...invalid},image:photo})).code,'INPUT')
}
const saved=await write('saveGame',1,{game:item,image:photo})
assert.equal(saved.rev,2)
const game=saved.items[0],id=game.id
assert.equal(id,'g17')
assert.equal((await readAll()).items.length,7)
assert.equal((await service.run({op:'cover',id:game.cover})).code,'INPUT')
assert.equal((await write('preview',2,{id:game.cover})).image,photo)
assert.equal((await service.run({op:'cover',id:'club'})).code,'INPUT')
const race=await Promise.all(['单人','双人'].map(to=>write('tag',2,{from:'',to})))
assert.equal(race.filter(x=>x.code==='REVISION').length,1)
const edited=await write('saveGame',3,{game:{...game,name:'云端新作',tag:race.find(x=>x.tags).tags.at(-1),status:'active'}})
assert.equal(edited.rev,4)
assert.equal(listing(await readAll()).games[0].name,'云端新作')
assert.equal((await write('tag',4,{from:edited.tags.at(-1),to:''})).code,'INPUT')
assert.equal((await write('tag',4,{from:edited.tags.at(-1),to:'新分类'})).items[0].tag,'新分类')
assert.equal((await service.run({op:'cover',id:game.cover})).image,photo)
assert.equal((await write('status',5,{id,status:'purge'})).code,'INPUT')
console.log('PASS concurrent seed, new cover, edit, featured sorting, category integrity, stale revisions, invalid inputs')
const project=JSON.parse(read('project.config.json'))
assert.equal(project.miniprogramRoot,'wechat/')
assert.equal(project.appid,JSON.parse(read('wechat/project.config.json')).appid)
const files=readdirSync('wechat',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('project.private')).map(f=>f.parentPath+'/'+f.name)
assert.ok(files.reduce((n,path)=>n+statSync(path).size,0)<2097152)
for(const file of files.filter(f=>/\.(js|json|wxml|wxss)$/.test(f))){
 const code=read(file)
 assert.doesNotMatch(code,/clipboard|CLOUDBASE_APIKEY|WECHAT_APP_SECRET|OpenID|authorize|scope\.|登录|头像|商城|预约|组局|昵称|分享|邀请|报名|验证码|手机号|shareAppMessage|open-type|club-room|operatorToken|club-operator|admin\.html/i,file)
 for(const [,api] of code.matchAll(/\bwx\.(\w+)/g))assert.ok(['removeStorageSync','getStorageSync','setStorageSync','request'].includes(api),api)
}
assert.deepEqual(require('../wechat/pages/club/model.js').games,games)
for(const g of games)assert.ok(statSync('wechat'+g.image).size>0)
const storage=new Map()
let app,page,offline=false
globalThis.App=x=>{app=x}
globalThis.Page=x=>{page=x}
globalThis.getApp=()=>app
globalThis.wx={
 getStorageSync:k=>storage.get(k),setStorageSync:(k,v)=>storage.set(k,v),removeStorageSync:k=>storage.delete(k),
 request:async({url,data,header,success,fail})=>{
  if(offline)return fail({errMsg:'network'})
  if(!data){assert.equal(url,configURL);return success({statusCode:200,data:{key:'mock'}})}
  assert.equal(header.Authorization,'Bearer mock')
  assert.equal(url,functionURL)
  assert.equal(data.channel,'club-library-1')
  assert(['catalog','cover'].includes(data.op))
  success({statusCode:200,data:await service.run(data)})
 }
}
require('../wechat/app.js')
app.onLaunch()
require('../wechat/pages/club/index.js')
page.setData=patch=>{
 for(const [k,v] of Object.entries(patch)){
  if(k.startsWith('covers.'))page.data.covers[k.slice(7)]=v
  else page.data[k]=v
 }
}
const tick=()=>new Promise(done=>setImmediate(done))
try{
 page.onLoad()
 await tick()
 page.enter()
 assert.equal(page.data.version,version)
 assert.equal(page.data.total,8)
 assert.equal(page.data.covers[game.cover],photo)
 page.search({detail:{value:'猫咪'}})
 assert.equal(page.data.results.length,1)
 page.surprise()
 assert.equal(page.data.game.name,'云端新作')
 page.close()
 page.reset()
 page.category({currentTarget:{dataset:{name:'新分类'}}})
 assert.equal(page.data.results.length,1)
 offline=true
 page.onLoad()
 await tick()
 assert.match(page.data.catalogStatus,/缓存/)
 assert.equal(page.data.total,8)
 offline=false
 await write('status',5,{id,status:'deleted'})
 await page.syncCatalog()
 assert.equal(page.data.total,7)
 assert.equal(page.data.category,'全部')
 assert.equal((await write('status',6,{id,status:'hidden'})).items[0].status,'hidden')
 assert.equal((await write('status',7,{id,status:'active'})).items[0].status,'active')
 await write('status',8,{id,status:'deleted'})
 assert.equal((await write('status',9,{id,status:'purge'})).items.length,7)
 for(const [,name] of read('wechat/pages/club/index.wxml').matchAll(/(?:bind|catch)\w+="(\w+)"/g))assert.equal(typeof page[name],'function',name)
 console.log('PASS native read-only package, artwork, offline cache, search, soft deletion, restore and removal')
}finally{page.onUnload()}
