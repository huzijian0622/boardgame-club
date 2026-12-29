import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {games,readInvite,version} from '../src/invite.js'
const require=createRequire(import.meta.url)
const {main}=require('../.function/index.js')
const read=path=>readFileSync(path,'utf8')
const db=read('.function/index.js')
assert.doesNotMatch(db,/boardclub_v2|CloudBase|fetch\(|require\(|process\.env/)
for(const channel of ['wechat','mini-email','wechat-http','review',undefined]){
 const result=await main({channel,action:{type:'create'}},{})
 assert.deepEqual(Object.keys(result).sort(),['code','error'])
 assert.equal(result.code,'SERVICE_RETIRED')
}
console.log('PASS retired member service, no credential access or database I/O')
const project=JSON.parse(read('project.config.json'))
assert.equal(project.miniprogramRoot,'wechat/')
assert.equal(project.appid,JSON.parse(read('wechat/project.config.json')).appid)
const files=readdirSync('wechat',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('project.private')).map(f=>f.parentPath+'/'+f.name)
assert.ok(files.reduce((n,path)=>n+statSync(path).size,0)<2097152)
for(const file of files.filter(f=>/\.(js|json|wxml|wxss)$/.test(f))){
 const code=read(file)
 assert.doesNotMatch(code,/clipboard|boardclubV2|cloudbase|OpenID|authorize|scope\.|登录|头像|商城|订阅|绑定码|验证码|手机号|隐私授权|发放 rc/i,file)
 for(const [,api] of code.matchAll(/\bwx\.(\w+)/g))assert.ok(['removeStorageSync','pageScrollTo'].includes(api),api)
}
assert.deepEqual(require('../wechat/pages/club/model.js').games,games)
for(const game of games)assert.ok(statSync('wechat'+game.image).size>0)
let app,page
const removed=[]
globalThis.App=x=>{app=x}
globalThis.Page=x=>{page=x}
globalThis.getApp=()=>app
globalThis.wx={removeStorageSync:k=>removed.push(k),pageScrollTo(){}}
require('../wechat/app.js')
app.onLaunch()
assert.deepEqual(removed,['club.email.v1','club.wechat.signedIn','club.privacy'])
require('../wechat/pages/club/index.js')
page.setData=patch=>Object.assign(page.data,patch)
try{
 page.onLoad({})
 page.enter()
 assert.equal(page.data.version,version)
 page.search({detail:{value:'荣耀之城'}})
 assert.equal(page.data.results.length,1)
 page.reset()
 const tap=id=>({currentTarget:{dataset:{id}}})
 page.detail(tap('g15'))
 page.create(tap('g15'))
 page.generate()
 assert.match(page.data.error,/人数/)
 for(const [field,value] of [['cap',3],['minutes',3],['place',2]])page.change({currentTarget:{dataset:{field}},detail:{value:String(value)}})
 page.generate()
 const card=page.data.card
 assert.equal(card.form.cap,5)
 assert.equal(card.form.minutes,90)
 assert.equal(card.venue,'桌游馆')
 const share=page.onShareAppMessage()
 assert.equal(share.imageUrl,card.game.image)
 assert.equal(share.path,'/pages/club/index?i='+card.token)
 const token=share.path.split('?i=')[1]
 assert.deepEqual(readInvite(token),card)
 page.edit()
 assert.deepEqual(page.data.form,card.form)
 page.library()
 app.onShow({query:{i:token}})
 page.onShow()
 assert.equal(page.data.screen,'card')
 assert.equal(page.data.received,true)
 page.onLoad({i:token})
 assert.equal(page.data.opening,false)
 assert.equal(page.data.card.token,token)
 page.onLoad({i:'malformed'})
 assert.equal(page.data.screen,'invalid')
 assert.equal(page.onShareAppMessage().path,'/pages/club/index')
 const wxml=read('wechat/pages/club/index.wxml')
 for(const [,name] of wxml.matchAll(/(?:bind|catch)\w+="(\w+)"/g))assert.equal(typeof page[name],'function',name)
 assert.match(wxml,/open-type="share"/)
 console.log('PASS native static package, no account or permission APIs, native share, cold and warm opens, web parity')
}finally{page.onUnload()}
