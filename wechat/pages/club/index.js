const {reader,games,categories,version,listing,searchGames}=require('./model')
const app=getApp()
function transport(url,data,key){
 return new Promise((resolve,reject)=>wx.request({
  url,data,timeout:13000,method:key?'POST':'GET',
  header:key?{'Content-Type':'application/json',Authorization:'Bearer '+key}:{},
  success({statusCode,data}){
   if(statusCode<200||statusCode>=300)return reject(Error('仓库暂时不可用，请稍后刷新。'))
   try{resolve(typeof data==='string'?JSON.parse(data):data)}catch{reject(Error('无法读取仓库，请刷新。'))}
  },
  fail(e){reject(Error(/domain list|合法域名/i.test(e.errMsg||'')?'请在微信公众平台的 request 合法域名中添加 '+url.split('/').slice(0,3).join('/'):'网络连接失败，请稍后重试。'))}
 }))
}
const service=reader(transport,{get:k=>wx.getStorageSync(k),set:(k,v)=>wx.setStorageSync(k,v),remove:k=>wx.removeStorageSync(k)})
const sky=Array.from({length:45},(_,i)=>'left:'+((i*37.51)%100)+'%;top:'+((i*i*3.764+i*89.5)%100)+'%;opacity:'+(0.2+i%6/8))
const wall=pool=>pool.length?[[2,5,1],[6,0,4],[1,4,3],[5,3,2]].map(ids=>ids.map(i=>{
 const {image,cover}=pool[i%pool.length]
 return {image,cover}
})):[]
Page({
 data:{
  version,opening:false,sky,pieces:['ace','meeple','pawn','chip','coin','coin','coin'],
  categories,wall:wall(games),covers:{},catalogStatus:'同步中',
  category:'全部',query:'',results:games,game:null,total:games.length
 },
 onLoad(){
  this.pool=games
  this.setData({opening:!app.entered})
  const saved=service.cachedCatalog()
  if(saved)this.applyCatalog(saved)
  this.syncCatalog()
 },
 byId(id){return this.pool.find(g=>g.id===id)},
 async loadArt(items){
  const ids=[...new Set(items.map(g=>g.cover).filter(Boolean))]
  const run=async()=>{
   while(ids.length&&!this.disposed){
    const id=ids.shift()
    if(this.data.covers[id])continue
    try{
     const image=await service.cover(id)
     if(!this.disposed)this.setData({['covers.'+id]:image})
    }catch{}
   }
  }
  await Promise.all([run(),run(),run()])
 },
 applyCatalog(data){
  const {games:pool,categories}=listing(data)
  const category=categories.includes(this.data.category)?this.data.category:'全部'
  this.revision=data.rev
  this.pool=pool
  const patch={total:pool.length,categories,category,wall:wall(pool),
   results:searchGames(this.data.query,category,pool),game:pool.find(g=>g.id===this.data.game?.id)||null}
  this.setData(patch)
  this.loadArt(pool)
 },
 async syncCatalog(){
  if(this.loadingCatalog)return
  this.loadingCatalog=true
  this.lastSync=Date.now()
  this.setData({catalogStatus:'同步中'})
  try{
   const data=await service.catalog(this.revision)
   if(this.disposed)return
   if(data)this.applyCatalog(data)
   else this.loadArt(this.pool)
   this.setData({catalogStatus:'云端已同步'})
  }catch(e){
   if(!this.disposed)this.setData({catalogStatus:this.revision?'使用缓存 · 重试':'内置仓库 · 重试'})
  }finally{this.loadingCatalog=false}
 },
 onShow(){
  if(!this.loadingCatalog)this.syncCatalog()
  clearInterval(this.clock)
  this.clock=setInterval(()=>this.syncCatalog(),60000)
 },
 onHide(){clearInterval(this.clock)},
 onUnload(){this.disposed=true;clearInterval(this.clock)},
 enter(){app.entered=true;this.setData({opening:false})},
 filter(query,category){this.setData({query,category,results:searchGames(query,category,this.pool)})},
 search(e){this.filter(e.detail.value,this.data.category)},
 category(e){this.filter(this.data.query,e.currentTarget.dataset.name)},
 reset(){this.filter('','全部')},
 detail(e){this.setData({game:this.byId(e.currentTarget.dataset.id)})},
 close(){this.setData({game:null})},
 stop(){},
 surprise(){
  const hits=this.data.results
  if(hits.length)this.setData({game:hits[Math.floor(Math.random()*hits.length)]})
 }
})
