const local=require('../../catalog')
const {nativePath,hostedPath}=require('../../art')
const base='https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com'
const imagePath=p=>typeof p==='string'&&/^\/[A-Za-z0-9_-]+\.(webp|svg)$/.test(p)
const artPath=p=>'/assets'+nativePath(imagePath(p)?p:'/0.webp')
const localSource={}
for(const source of Object.keys(local.media))localSource[artPath(source)]=source
const remote=(path,hash)=>base+hostedPath(path)+'?v='+hash
const packaged={...local,media:{...local.media,...local.extra},covers:local.library.map(g=>({art:g.art,label:g.en.split(':')[0]||g.name}))}
function catalogFor(state){
 const c=state.catalog
 if(c?.schema!==1||!c.hero||!c.media||!/^[a-f0-9]{12}$/.test(c.version)||
    ![c.cats,c.levels,c.covers,c.spirits,c.ranks,c.prizes].every(Array.isArray)||
    !c.spirits.length||!c.spirits.every(s=>c.ranks[s.rank]&&(imagePath(s.art)||Number.isInteger(s.tile))))return packaged
 return c
}
// Neither URLs nor code are supplied by members. Only versioned image names
// from the deployed catalog can replace a bundled picture.
function content(c){
 const media={},covers=c.covers.slice(0,c.coverCount)
 for(const path of Object.keys(c.media)){
  const hash=c.media[path]
  if(!imagePath(path)||!/^[a-f0-9]{16}$/.test(hash))continue
  if(hash!==local.media[path])media[artPath(path)]=remote(path,hash)
 }
 return {media,hero:c.hero,cats:c.cats,levels:c.levels,classes:c.cats.slice(1),difficulty:['不限',...c.levels],
  covers:covers.map(item=>artPath(item.art)),labels:covers.map(item=>item.label),
  kinds:['珍藏头像','全部奖品',...new Set(c.prizes.map(p=>p.kind))],
  contentVersion:c.version?c.version.slice(0,6):''}
}
function imageError(e){
 const key=e.currentTarget.dataset.asset
 if(!key?.startsWith('/assets/'))return
 const current=this.data.media[key]
 const source=localSource[key]
 // Each path can switch only once. Local images work even before login.
 if(!current&&source){
  this.setData({media:{...this.data.media,[key]:remote(source,local.media[source])}})
 }else if(current?.startsWith(base+'/')){
  const original=source&&remote(source,local.media[source])
  const fallback=source&&current!==original?key:/^\/assets\/\d+\.jpg$/.test(key)?'/assets/0.jpg':'/assets/av0.svg'
  this.setData({media:{...this.data.media,[key]:fallback}})
 }
}
function buildLabel(){
 let mode
 try{mode=wx.getAccountInfoSync().miniProgram.envVersion}catch(_){}
 return '原生版 3.1.2 · '+({develop:'开发版',trial:'体验版',release:'正式版'}[mode]||'微信小程序')
}
module.exports={artPath,catalogFor,content,imageError,buildLabel}
