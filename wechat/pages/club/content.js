const local=require('../../catalog')
const base='https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com'
const imagePath=p=>typeof p==='string'&&/^\/[A-Za-z0-9_-]+\.(webp|svg)$/.test(p)
const artPath=p=>'/assets'+(imagePath(p)?p:'/0.webp')
const packaged={...local,media:{...local.media,...local.extra},covers:local.library.map(g=>({art:g.art,label:g.en.split(':')[0]}))}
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
 const media={}
 for(const path of Object.keys(c.media)){
  const hash=c.media[path]
  if(!imagePath(path)||!/^[a-f0-9]{16}$/.test(hash))continue
  if(hash!==local.media[path])media[artPath(path)]=base+path+'?v='+hash
 }
 return {media,hero:c.hero,cats:c.cats,levels:c.levels,classes:c.cats.slice(1),difficulty:['不限',...c.levels],
  covers:c.covers.map(item=>artPath(item.art)),labels:c.covers.map(item=>item.label),
  kinds:['珍藏头像','全部奖品',...new Set(c.prizes.map(p=>p.kind))],
  contentVersion:c.version?c.version.slice(0,6):''}
}
function imageError(e){
 const key=e.currentTarget.dataset.asset
 if(!key?.startsWith('/assets/')||!this.data.media[key]?.startsWith(base+'/'))return
 const path=key.slice(7)
 const fallback=local.media[path]?key:/^\/\d+\.webp$/.test(path)?'/assets/0.webp':'/assets/av0.svg'
 this.setData({media:{...this.data.media,[key]:fallback}})
}
function buildLabel(){
 let mode
 try{mode=wx.getAccountInfoSync().miniProgram.envVersion}catch(_){}
 return '原生版 3.1.0 · '+({develop:'开发版',trial:'体验版',release:'正式版'}[mode]||'微信小程序')
}
module.exports={artPath,catalogFor,content,imageError,buildLabel}
