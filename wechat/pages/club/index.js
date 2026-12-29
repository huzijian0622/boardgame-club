const {entryKey,isRoom,scanURL,displayName,validName,nameTip,nameNotice,games,categories,places,durations,version,searchGames,seats,draft,choose,dateOptions,makeInvite,readInvite}=require('./model')
const {client}=require('./rooms')
const {drawCode}=require('./qr')
const app=getApp()
function transport(url,data,key){
 return new Promise((resolve,reject)=>wx.request({
  url,data,timeout:13000,method:key?'POST':'GET',
  header:key?{'Content-Type':'application/json',Authorization:'Bearer '+key}:{},
  success({statusCode,data}){
   if(statusCode<200||statusCode>=300)return reject(Error('组局服务暂时不可用，请稍后刷新。'))
   try{resolve(typeof data==='string'?JSON.parse(data):data)}catch{reject(Error('无法读取场次，请刷新。'))}
  },
  fail(e){reject(Error(/domain list|合法域名/i.test(e.errMsg||'')?'组局域名尚未在微信公众平台配置。':'网络连接失败，请稍后重试。'))}
 }))
}
const service=client(transport,{get:k=>wx.getStorageSync(k),set:(k,v)=>wx.setStorageSync(k,v),remove:k=>wx.removeStorageSync(k)})
const emptyRoom={showPoster:false,room:null,roomKey:'',busy:false,editName:false,codeImage:'',codeHint:'',qrBusy:false,confirm:'',fallback:false}

const sky=Array.from({length:45},(_,i)=>'left:'+((i*37.51)%100)+'%;top:'+((i*i*3.764+i*89.5)%100)+'%;opacity:'+(0.2+i%6/8))
const home='/pages/club/index'
const top=()=>wx.pageScrollTo({scrollTop:0,duration:0})
const byId=id=>games.find(g=>g.id===id)
Page({
 data:{
  ...emptyRoom,online:true,nameNotice,nickname:displayName(),version,opening:false,sky,pieces:['ace','meeple','pawn','chip','coin','coin','coin'],
  games,categories,places,durations,labels:games.map(g=>g.name),durationLabels:durations.map(n=>n+' 分钟'),
  wall:[[2,5,1],[6,0,4],[1,4,3],[5,3,2]].map(ids=>ids.map(i=>games[i].image)),
  category:'全部',query:'',results:games,game:null,screen:'library',error:'',form:null,card:null,
  picking:false,selected:games[0],dates:dateOptions(),capacity:[],capIndex:0,gameIndex:0,minuteIndex:0
 },
 onLoad(options={}){
  const key=entryKey(options)
  if(key!==undefined){app.incoming=undefined;this.receive(key)}
  else this.setData({opening:!app.entered})
 },
 onShow(){
  if(app.incoming!==undefined){
   const key=app.incoming
   app.incoming=undefined
   if(this.data.roomKey!==key||!this.data.room)this.receive(key)
  }
  if(this.data.roomKey){if(this.data.room&&!this.data.room.closed)this.refresh()}
  else if(this.data.card)this.setData({card:readInvite(this.data.card.token)})
  this.setData({dates:dateOptions()})
  clearInterval(this.clock)
  this.clock=setInterval(()=>{
   if(this.data.roomKey){if(this.data.room&&!this.data.room.closed)this.refresh()}
   else if(this.data.card)this.setData({card:readInvite(this.data.card.token)})
   if(this.data.dates.min!==dateOptions().min)this.setData({dates:dateOptions()})
  },12000)
 },
 onHide(){clearInterval(this.clock)},
 onUnload(){this.seq=(this.seq||0)+1;clearInterval(this.clock)},
 enter(){app.entered=true;this.setData({opening:false})},
 filter(query,category){this.setData({query,category,results:searchGames(query,category)})},
 search(e){this.filter(e.detail.value,this.data.category)},
 category(e){this.filter(this.data.query,e.currentTarget.dataset.name)},
 reset(){this.filter('','全部')},
 detail(e){this.setData({game:byId(e.currentTarget.dataset.id)})},
 close(){this.setData({game:null})},
 stop(){},
 library(){
  this.seq=(this.seq||0)+1
  this.setData({...emptyRoom,screen:'library',game:null,error:'',card:null,received:false})
  top()
 },
 create(e){
  service.available().then(online=>this.setData({online})).catch(()=>{})
  const game=byId(e?.currentTarget?.dataset?.id)
  const form=game?draft(game):this.data.form||draft()
  this.fill(form)
  top()
 },
 fill(form){
  const selected=byId(form.gid)
  const capacity=seats(selected)
  this.seq=(this.seq||0)+1
  this.setData({...emptyRoom,screen:'form',form,selected,dates:dateOptions(),game:null,card:null,received:false,
   gameIndex:games.indexOf(selected),capacity,capIndex:Math.max(0,capacity.indexOf(form.cap)),
   minuteIndex:Math.max(0,durations.indexOf(form.minutes)),error:''})
 },
 pickGame(e){this.fill(choose(this.data.form,games[+e.detail.value]))},
 change(e){
  const {field,value}=e.currentTarget.dataset
  let input=value??e.detail.value
  if(field==='cap')input=this.data.capacity[+input]
  if(field==='minutes')input=durations[+input]
  if(field==='place')input=+input
  this.fill({...this.data.form,[field]:input})
 },
 nickname(e){this.setData({nickname:e.detail.value,error:''})},
 async generate(){
  if(this.data.busy)return
  if(!this.data.online)return this.localCard()
  const card=makeInvite(this.data.form)
  if(card.error)return this.setData({error:card.error})
  const name=this.data.nickname.trim()
  if(!validName(name))return this.setData({error:nameTip})
  const seq=this.seq=(this.seq||0)+1
  this.setData({busy:true,error:'',fallback:false})
  try{
   const room=await service.create(card.token,name)
   if(this.seq!==seq)return
   this.showRoom(room)
   this.code()
   top()
  }catch(e){
   if(this.seq===seq)this.setData({busy:false,error:e.message,fallback:true})
  }
 },
 localCard(){
  const card=makeInvite(this.data.form)
  if(card.error)return this.setData({error:card.error})
  this.setData({...emptyRoom,screen:'card',card,error:'',received:false})
  top()
 },
 receive(key){
  this.seq=(this.seq||0)+1
  app.entered=true
  const common={...emptyRoom,received:true,opening:false,game:null,error:'',form:null}
  if(isRoom(key)){
   this.setData({...common,screen:'loading',roomKey:key,card:null,nickname:displayName()})
   this.refresh()
  }else{
   const card=readInvite(key)
   this.setData({...common,screen:card.error?'invalid':'card',card:card.error?null:card,error:card.error||''})
  }
  top()
 },
 showRoom(room){
  this.setData({screen:'card',room,roomKey:room.key,card:room.card,received:!room.host,busy:false,
   ...(room.closed?{showPoster:false,editName:false,confirm:'',codeImage:'',codeHint:''}:{}),error:''})
 },
 refresh(){
  if(this.data.busy||!this.data.roomKey||this.refreshing===this.seq)return
  const seq=this.refreshing=this.seq
  return service.update(this.data.roomKey).then(room=>{
   if(this.seq===seq){
    const error=this.data.error
    this.showRoom(room)
    if(error&&!this.networkError)this.setData({error})
    this.networkError=false
   }
  }).catch(e=>{
   if(this.seq!==seq)return
   this.networkError=true
   if(e.code==='MISSING')this.setData({...emptyRoom,error:e.message,screen:'invalid',card:null})
   else this.setData({error:e.message})
  }).finally(()=>{if(this.refreshing===seq)this.refreshing=null})
 },
 rename(){this.setData({nickname:this.data.room.mine,editName:true,confirm:'',error:''})},
 dismiss(){this.setData({editName:false,confirm:'',error:''})},
 confirm(){this.setData({confirm:this.data.room.host?'cancel':'leave',editName:false,error:''})},
 async act(e){
  const op=e.currentTarget.dataset.op
  const {room,busy}=this.data
  if(!room||room.closed||busy)return
  const name=this.data.nickname.trim()
  if(['join','rename'].includes(op)&&!validName(name))return this.setData({error:nameTip})
  const seq=this.seq=(this.seq||0)+1
  this.setData({busy:true,error:''})
  try{
   const result=await service.update(room.key,op,['join','rename'].includes(op)?name:undefined)
   if(this.seq!==seq)return
   this.showRoom(result)
   this.dismiss()
   this.setData({nickname:result.mine||displayName()})
  }catch(e){
   if(this.seq!==seq)return
   this.setData({busy:false,error:e.message})
   this.refresh()
  }
 },
 togglePoster(){
  this.setData({showPoster:!this.data.showPoster,editName:false,confirm:''})
  top()
 },
 async code(){
  const {roomKey:key,room}=this.data
  if(!room||room.closed||this.data.qrBusy)return
  this.setData({qrBusy:true,codeHint:''})
  try{
   const result=await service.code(key)
   if(this.data.roomKey!==key||this.data.room.closed)return
   if(result)this.setData({showPoster:true,codeImage:result.image,codeHint:result.version==='release'?'微信扫码 · 加入本局':'体验版小程序码 · 仅限体验成员'})
   else{
    const surface=wx.createOffscreenCanvas({type:'2d',width:560,height:560})
    this.setData({showPoster:true,codeImage:drawCode(surface,scanURL(key)),codeHint:'普通二维码 · 微信规则生效后可直达小程序'})
   }
  }catch(e){
   if(this.data.roomKey===key)this.setData({codeHint:'暂时无法生成扫码图片，请直接转发小程序卡片。'})
  }finally{if(this.data.roomKey===key)this.setData({qrBusy:false})}
 },
 edit(){
  const {card,received}=this.data
  if(!card)return
  this.fill(received||card.expired?draft(card.game):card.form)
  top()
 },
 onShareAppMessage(){
  const {room}=this.data
  if(room&&!room.closed&&room.card.start>Date.now())return {title:room.card.title,path:home+'?i='+room.key,imageUrl:room.card.game.image}
  const card=!room&&this.data.card&&readInvite(this.data.card.token)
  if(card&&!card.expired&&!card.error)return {title:card.title,path:home+'?i='+card.token,imageUrl:card.game.image}
  return {title:'桌游社 · 今天，玩点啥？',path:home,imageUrl:games[0].image}
 }
})
