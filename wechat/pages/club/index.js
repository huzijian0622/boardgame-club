const app=getApp()
const {library,cats}=require('../../catalog')
const {model,dateTime}=require('./model')
const demo=require('../../demo')
const empty=()=>({games:library,events:[],me:null})
const toast=title=>wx.showToast({title,icon:'none',duration:2100})
const site='https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com/#lobby'

Page({
 data:{
  tabs:['大厅','仓库','我的'],tab:0,cats,cat:0,search:'',results:[],demo:false,busy:false,
  status:'guest',error:'',panel:'',code:'',checkCode:'',pendingUntil:'',selected:null,
  games:[],events:[],mine:[],subs:[],notes:[],self:null,balance:0,form:{},caps:[]
 },
 onLoad(options){
  this.target=/^[a-zA-Z0-9-]{1,90}$/.test(options.event||'')?options.event:''
  this.setData({demo:app.demo})
  if(app.demo){this.render(demo.sample());return}
  this.render(empty())
  if(wx.getStorageSync('club.wechat.signedIn'))this.login()
 },
 onShow(){
  if(!app.demo&&['active','pending'].includes(this.data.status)&&!this.data.busy)this.sync()
  if(!app.demo){
   clearInterval(this.timer)
   this.timer=setInterval(()=>{
    if(this.data.busy||this.data.error)return
    if(this.data.status==='pending'||(this.data.status==='active'&&Date.now()-this.lastRead>=30000))this.sync()
   },6000)
  }
 },
 onHide(){clearInterval(this.timer)},
 onUnload(){clearInterval(this.timer);this.disposed=true},
 async onPullDownRefresh(){
  try{if(!app.demo&&this.data.status!=='guest')await this.sync()}
  finally{wx.stopPullDownRefresh()}
 },
 render(state){
  this.lastRead=Date.now()
  this.state=state
  const view=model(state)
  const active=!!state.me
  const status=active?'active':state.status||'guest'
  let panel=this.data.panel
  if(!active)panel=''
  let selected=null
  if(panel==='event')selected=view.events.find(e=>e.id===this.data.selected.id)
  if(panel==='game'||panel==='create')selected=view.games.find(g=>g.id===this.data.selected.id)
  if(!selected)panel=''
  if(active&&this.target){
   selected=view.events.find(e=>e.id===this.target)
   this.target=''
   if(selected)panel='event'
   else toast('组局已结束或取消')
  }
  const changes={...view,status,panel,selected:selected||null,error:'',code:'',
   checkCode:state.checkCode||'',pendingUntil:state.expires?dateTime(state.expires).time:''}
  if(!active&&status!=='guest')changes.tab=2
  if(!active){changes.form={};changes.caps=[]}
  if(active&&this.data.status==='pending'){changes.tab=0;toast('已关联原有社员账号')}
  this.setData(changes)
  this.filter()
 },
 async sync(action){
  if(this.data.busy)return false
  this.setData({busy:true,error:''})
  try{
   const result=app.demo?(action?demo.play(this.state,action):this.state):await app.request(action,this.cache)
   if(this.disposed)return false
   if(result.unchanged){this.lastRead=Date.now();return true}
   if(!app.demo){
    this.cache=result.me?{rev:result.rev,viewer:result.viewer}:undefined
    if(result.me)wx.setStorageSync('club.wechat.signedIn',true)
    else wx.removeStorageSync('club.wechat.signedIn')
   }
   this.render(result.me?result:{...empty(),...result})
   return !!result.me
  }catch(e){
   if(!this.disposed){
    const message=e.message||'未能连接，请稍后重试'
    this.setData({error:message})
    if(action)toast(message)
   }
   return false
  }finally{if(!this.disposed)this.setData({busy:false})}
 },
 login(){if(!app.demo)this.sync()},
 logout(){
  if(this.data.busy)return
  wx.removeStorageSync('club.wechat.signedIn')
  this.target=''
  this.cache=undefined
  this.render(empty())
  this.setData({tab:2,search:'',cat:0})
  this.filter()
 },
 inputCode(e){this.setData({code:e.detail.value})},
 claim(){
  const code=this.data.code.replace(/[\s-]/g,'').toUpperCase()
  if(!/^[A-F0-9]{16}$/.test(code))return toast('请填写网页生成的 16 位绑定码')
  this.sync({type:'wx.claim',code})
 },
 copySite(){wx.setClipboardData({data:site})},
 nav(e){
  const tab=Number(e.currentTarget.dataset.tab)
  this.setData({tab,panel:'',selected:null})
  wx.pageScrollTo({scrollTop:0,duration:150})
  if(!app.demo&&this.data.status==='active')this.sync()
 },
 filter(){
  const {search,cat,games}=this.data
  const query=search.trim().toLowerCase()
  this.setData({results:games.filter(g=>(!cat||g.category===cat)&&
    (g.name+' '+(g.en||'')).toLowerCase().includes(query))})
 },
 category(e){this.setData({cat:Number(e.currentTarget.dataset.cat)});this.filter()},
 search(e){this.setData({search:e.detail.value});this.filter()},
 close(){this.setData({panel:'',selected:null})},
 block(){},
 detail(e){
  const {kind,id}=e.currentTarget.dataset
  const selected=(kind==='game'?this.data.games:this.data.events).find(v=>v.id===id)
  if(selected)this.setData({panel:kind,selected})
 },
 needMember(){
  if(this.data.self)return true
  this.close()
  this.setData({tab:2})
  wx.pageScrollTo({scrollTop:0,duration:120})
  return false
 },
 async subscribe(){
  if(!this.needMember())return
  const g=this.data.selected
  if(await this.sync({type:'sub',gid:g.id,on:!g.subscribed}))toast(g.subscribed?'已取消订阅':'已订阅，新局可在「我的」查看')
 },
 read(){this.sync({type:'read'})},
 async book(){
  const e=this.data.selected
  if(!e||this.data.busy)return
  const type=e.index===0?'cancel':e.index>0?'leave':'join'
  const update=async()=>{
   if(await this.sync({type,id:e.id})){
    const saved=this.data.events.find(v=>v.id===e.id)
    this.close()
    toast(type==='join'?(saved&&saved.index>=saved.cap?'已加入候补':'预约成功'):type==='cancel'?'组局已取消':'已退出')
   }
  }
  if(type==='join')return update()
  wx.showModal({title:e.action+'？',content:'《'+e.game.name+'》 · '+e.timeLabel,confirmText:'确认',success:res=>{if(res.confirm)update()}})
 },
 create(){
  if(!this.needMember())return
  const game=this.data.panel==='game'?this.data.selected:this.data.games[0]
  const d=dateTime(Date.now()+86400000)
  this.setData({form:{date:d.date,time:'19:00',place:'',note:''},today:dateTime(Date.now()).date,panel:'create'})
  this.setGame(game)
 },
 setGame(g){
  const caps=[]
  for(let i=Math.max(g.min,2);i<=g.max;i++)caps.push(i)
  this.setData({selected:g,caps,'form.cap':g.max,gameIndex:this.data.games.findIndex(item=>item.id===g.id),capIndex:caps.length-1})
 },
 changeGame(e){this.setGame(this.data.games[Number(e.detail.value)])},
 field(e){
  const key=e.currentTarget.dataset.field
  const value=key==='cap'?this.data.caps[Number(e.detail.value)]:e.detail.value
  this.setData({['form.'+key]:value})
  if(key==='cap')this.setData({capIndex:Number(e.detail.value)})
 },
 async submit(){
  const {form,selected}=this.data
  const start=Date.parse(form.date+'T'+form.time+':00+08:00')
  if(!Number.isFinite(start)||start<=Date.now())return toast('请选择未来的时间')
  if(!form.place.trim())return toast('请填写见面地点')
  if(await this.sync({type:'create',gid:selected.id,cap:form.cap,start,duration:selected.minutes,place:form.place.trim(),note:form.note.trim()})){
   this.close()
   this.setData({tab:0})
   wx.pageScrollTo({scrollTop:0,duration:150})
   toast('组局已发布')
  }
 },
 onShareAppMessage(){
  const {selected,panel}=this.data
  const path='/pages/club/index'
  if(!app.demo&&panel==='event'&&selected)return {title:'来桌游社一起玩《'+selected.game.name+'》',path:path+'?event='+encodeURIComponent(selected.id)}
  return {title:'桌游社 · 今天，玩点啥？',path}
 }
})
