const app=getApp()
const {imageError,buildLabel}=require('./content')
const {library,cats,levels}=require('../../catalog')
const board=require('./board')
const store=require('./store')
const {model,dateTime,details,defaults}=require('./model')
const demo=require('../../demo')
const privacy=require('./privacy')
const {practice}=require('../../practice')
const empty=()=>({games:library,events:[],me:null})
const toast=title=>wx.showToast({title,icon:'none',duration:2100})
const site='https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com/#lobby'

const sky=Array.from({length:45},(_,i)=>'left:'+((i*37.51)%100)+'%;top:'+((i*i*3.764+i*89.5)%100)+'%;opacity:'+(0.2+i%6/8)+';animation-delay:-'+(i*.13)+'s')
Page({
 ...board.methods,...store.methods,...privacy.methods,imageError,
 data:{
  buildLabel:buildLabel(),media:{},...privacy.initial,testLogin:false,testing:false,testError:'',
  ...board.initial,...store.initial,cats,levels,classes:cats.slice(1),sky,
  sparks:sky.slice(7,23),emptySchedule:['还没有即将开始的组局','还没有发起组局','还没有历史组局'],
  titles:{purchase:'确认兑换',create:'发起组局',add:'录入桌游',filters:'筛选',game:'桌游详情',event:'组局详情',invite:'邀请好友',manage:'社员管理',profile:'个人设置',link:'微信小程序',messages:'消息通知'},
  landed:false,opening:false,signup:false,pairCode:'',link:null,
  pieces:['ace','meeple','pawn','chip','coin','coin','coin'],offlineOnly:false,demo:false,busy:false,
  email:'',otp:'',sent:false,seconds:0,viaMail:false,linked:false,authBusy:'',
  status:'guest',error:'',panel:'',code:'',checkCode:'',pendingUntil:'',selected:null,
  games:[],events:[],mine:[],subs:[],notes:[],self:null,balance:0,form:{},caps:[]
 },
 async onLoad(options){
  this.target=/^[a-zA-Z0-9-]{1,90}$/.test(options.event||'')?options.event:''
  this.setData({privacyAgreed:privacy.accepted(),demo:app.demo,offlineOnly:app.demo,opening:!this.target&&!app.entered})
  if(app.demo){this.render(demo.sample());return}
  this.render(empty())
  // An old login marker cannot authorize a new privacy revision.
  if(!this.data.privacyAgreed){
   app.email.forget()
   wx.removeStorageSync('club.wechat.signedIn')
   return
  }
  this.setData({busy:true})
  const saved=!app.mismatch&&await app.email.restore()
  if(this.disposed)return
  this.setData({busy:false,viaMail:saved})
  if(saved||wx.getStorageSync('club.wechat.signedIn'))return this.sync()
 },
 enter(){
  app.entered=true
  this.setData({opening:false,landed:false})
 },
 land(){this.setData({landed:true})},
 replay(){
  this.setData({landed:false,opening:false})
  setTimeout(()=>{if(!this.disposed)this.setData({opening:true})},50)
 },
 visit(){
  if(this.data.busy||this.data.self||app.email.active())return
  this.target=''
  this.changeEmail()
  this.cache=undefined
  this.setData({demo:true,viaMail:false,tab:0,email:'',otp:''})
  this.render(this.localSample||demo.sample())
  this.go(0)
 },
 leaveGuest(){
  this.localSample=this.state
  this.setData({demo:false})
  this.render(empty())
  this.go(2)
 },
 onShow(){
  this.countdown()
  if(!this.data.testing&&!this.data.demo&&['active','pending'].includes(this.data.status)&&!this.data.busy)this.sync()
  if(!this.data.demo){
   clearInterval(this.timer)
   this.timer=setInterval(()=>{
    if(this.data.busy||this.data.demo||this.data.testing||this.disposed||this.data.error)return
    if(this.data.status==='pending'||(this.data.status==='active'&&Date.now()-this.lastRead>=(this.data.panel==='link'?5000:15000)))this.sync()
   },6000)
  }
 },
 onHide(){clearInterval(this.timer);clearInterval(this.clock)},
 onUnload(){clearInterval(this.timer);clearInterval(this.clock);this.disposed=true;this.simulate=null;this.resumeConsent=null;this.localSample=null;this.state=null},
 async onPullDownRefresh(){
  try{if(!this.data.demo&&this.data.status!=='guest')await this.sync()}
  finally{wx.stopPullDownRefresh()}
 },
 render(state){
  this.lastRead=Date.now()
  this.state=state
  const view=model(state,this.data.self?this.data.featured?.id:null)
  const active=!!state.me
  const status=active?'active':state.status||'guest'
  let panel=this.data.panel
  if(!active||panel==='manage'&&!view.admin)panel=''
  if(!view.admin&&this.data.admin)this.setData(store.clean())
  let selected=null
  if(['game','create','event'].includes(panel)){
   selected=details(view,panel,this.data.selected?.id)
   if(!selected)panel=''
  }
  if(active&&this.target){
   selected=details(view,'event',this.target)
   this.target=''
   if(selected)panel='event'
   else toast('组局已结束或取消')
  }
  const changes={...view,status,linked:!!state.me?.wechatLinked,panel,selected:selected||null,error:'',code:'',
   checkCode:state.checkCode||'',pendingUntil:state.expires?dateTime(state.expires).time:''}
  if(panel==='purchase'){
   const price=view.gallery.concat(view.rewards).find(item=>item.id===this.data.purchase?.id)
   if(!price||price.cost!==this.data.purchase.cost){
    changes.panel=''
    changes.purchase=null
    toast('商品已更新，请重新确认')
   }
  }
  if(!active&&status!=='guest')changes.tab=2
  changes.link=state.me?.wechat||null
  changes.pairCode=changes.link?.status==='ready'?state.pairCode||this.data.pairCode:''
  if(panel==='manage')Object.assign(changes,store.directory(state,this.data.memberSearch))
  if(!active)Object.assign(changes,store.clean(),{form:{},caps:[],purchase:null,profile:null,trying:false,kind:'珍藏头像',draftGame:null})
  if(active&&!this.data.self)changes.signup=false
  if(active&&this.data.status==='pending'){changes.tab=0;toast('已关联原有社员账号')}
  this.setData(changes)
  this.filter()
 },
 async sync(action){
  if(this.data.busy)return false
  if(!this.data.demo&&!this.data.privacyAgreed)return false
  this.setData({busy:true,error:''})
  try{
   let result
   if(this.data.testing)result=this.simulate(action)
   else if(this.data.demo)result=action?demo.play(this.state,action):this.state
   else result=await app.request(action,this.cache)
   if(this.disposed)return false
   if(result.unchanged){
    const now=Date.now()
    // No re-render of an open form when the server returns an unchanged revision.
    if(this.data.events.some(e=>e.start<=now)||dateTime(now).date!==dateTime(this.lastRead).date)this.render(this.state)
    else this.lastRead=now
    return true
   }
   if(!this.data.demo&&!this.data.testing){
    this.cache=result.me?{rev:result.rev,viewer:result.viewer}:undefined
    if(result.me&&!app.email.active())wx.setStorageSync('club.wechat.signedIn',true)
    else wx.removeStorageSync('club.wechat.signedIn')
   }
   this.render(result.me?result:{...empty(),...result})
   if(result.pairCode)delete result.pairCode
   return !!result.me
  }catch(e){
   if(!this.disposed){
    const message=e.message||'未能连接，请稍后重试'
    if(!this.data.self&&!app.email.active())wx.removeStorageSync('club.wechat.signedIn')
    if(e.kind==='expired'||e.kind==='member'){
     this.cache=undefined
     this.render(empty())
     this.setData({viaMail:false,tab:2,otp:'',sent:false})
    }
    if(action&&e.kind!=='expired'&&e.kind!=='member')toast(message)
    else this.setData({error:message})
   }
   return false
  }finally{if(!this.disposed)this.setData({busy:false})}
 },
 showReview(){
  if(app.demo||this.data.busy||this.data.self||app.email.active())return
  if(this.requireConsent(()=>this.showReview()))return
  this.showEmail()
  this.changeEmail()
  this.setData({testLogin:true,testError:'',email:'',signup:false})
 },
 exitReviewForm(){
  if(!this.data.busy)this.setData({testLogin:false,testError:''})
 },
 async enterReview(e){
  if(!this.data.testLogin||!this.data.privacyAgreed||this.data.busy||this.data.self||app.demo||app.email.active())return
  if(app.mismatch)return this.setData({testError:'请核对小程序 AppID'})
  const {account,password}=e.detail.value
  if(!account?.trim()||!password)return this.setData({testError:'请填写测试账号和密码'})
  this.setData({busy:true,authBusy:'test',testError:''})
  try{
   await app.wechat.review(account.trim(),password)
   if(this.disposed)return
   this.simulate=practice()
   this.cache=undefined
   this.target=''
   this.setData({testLogin:false,testing:true,viaMail:false,tab:0})
   this.render(this.simulate())
   this.go(0)
  }catch(e){
   if(!this.disposed)this.setData({testError:e.message||'无法登录，请稍后再试'})
  }finally{if(!this.disposed)this.setData({busy:false,authBusy:''})}
 },
 showEmail(){
  if(this.data.busy||app.demo)return
  if(!this.data.self){
   app.wechat.logout()
   this.setData({status:'guest',tab:2,error:'',code:'',checkCode:'',testLogin:false,testError:''})
  }
  wx.pageScrollTo({scrollTop:0,duration:150})
 },
 inputEmail(e){this.setData({email:e.detail.value,error:''})},
 inputOtp(e){
  const otp=e.detail.value.replace(/\D/g,'').slice(0,10)
  this.setData({otp,error:''})
  return otp
 },
 countdown(){
  clearInterval(this.clock)
  if(!this.resendAt)return
  const tick=()=>{
   const seconds=Math.max(0,Math.ceil((this.resendAt-Date.now())/1000))
   if(!this.disposed)this.setData({seconds})
   if(!seconds)clearInterval(this.clock)
  }
  tick()
  if(this.data.seconds)this.clock=setInterval(tick,1000)
 },
 changeEmail(){
  if(this.data.busy)return
  app.email.reset()
  this.setData({otp:'',sent:false,error:''})
 },
 async sendOtp(){
  if(this.data.busy||this.data.seconds||app.demo)return
  if(app.mismatch)return this.setData({error:'请核对小程序 AppID'})
  if(this.requireConsent(()=>this.sendOtp()))return
  const email=this.data.email.trim()
  this.setData({busy:true,authBusy:'send',error:''})
  try{
   await app.email.send(email,this.data.signup)
   if(this.disposed)return
   this.resendAt=Date.now()+60000
   this.setData({email,sent:true,otp:''})
   this.countdown()
  }catch(e){if(!this.disposed)this.setData({error:e.message})}
  finally{if(!this.disposed)this.setData({busy:false,authBusy:''})}
 },
 async enterEmail(){
  if(this.data.busy||app.demo||app.mismatch)return
  if(this.requireConsent(()=>this.enterEmail()))return
  if(!app.email.active()){
   if(!this.data.sent)return this.sendOtp()
   this.setData({busy:true,authBusy:'verify',error:''})
   try{
    await app.email.verify(this.data.otp)
    app.wechat.logout()
    if(this.disposed)return
    wx.removeStorageSync('club.wechat.signedIn')
    this.cache=undefined
    clearInterval(this.clock)
    this.resendAt=0
    this.setData({viaMail:true,otp:'',sent:false,email:'',seconds:0})
   }catch(e){
    if(!this.disposed)this.setData({error:e.message,otp:''})
    return
   }finally{if(!this.disposed)this.setData({busy:false,authBusy:''})}
  }
  if(await this.sync()){
   this.setData({tab:this.data.admin&&this.verifyAfterLogin?2:0})
   this.verifyAfterLogin=false
   this.filter()
   wx.pageScrollTo({scrollTop:0,duration:120})
  }
 },
 bindWechat(){
  if(this.data.busy||!this.data.self||!this.data.viaMail||this.data.linked)return
  const member=this.data.self.name
  wx.showModal({
   title:'绑定当前微信？',
   content:'确认绑定到社员「'+member+'」？以后用这个微信就能查看预约、头像和 rc。可用邮箱登录解除绑定。',
   confirmText:'确认绑定',
   success:async res=>{
    if(!res.confirm||this.disposed||!this.data.viaMail||this.data.self?.name!==member)return
    if(await this.sync({type:'wx.link'}))toast('绑定成功，下次可用微信一键登录')
   }
  })
 },
 login(){
  if(app.demo||this.data.busy)return
  if(this.requireConsent(()=>this.login()))return
  if(!this.data.self&&app.email.active())return this.enterEmail()
  if(!this.data.self)this.changeEmail()
  return this.sync()
 },
 logout(){
  if(this.data.busy)return
  this.simulate=null
  this.verifyAfterLogin=false
  this.setData({testing:false,testLogin:false,testError:'',checkCode:'',pendingUntil:''})
  app.email.logout()
  app.wechat.logout()
  app.nativeReady=false
  wx.removeStorageSync('club.wechat.signedIn')
  clearInterval(this.clock)
  this.resendAt=0
  this.target=''
  this.cache=undefined
  this.render(empty())
  this.setData({tab:2,signup:false,search:'',filters:defaults(),cat:0,form:{},viaMail:false,email:'',otp:'',sent:false,seconds:0})
  this.filter()
 },
 inputCode(e){this.setData({code:e.detail.value})},
 claim(){
  const code=this.data.code.replace(/[\s-]/g,'').toUpperCase()
  if(!/^[A-F0-9]{16}$/.test(code))return toast('请填写网页生成的 16 位绑定码')
  this.sync({type:'wx.claim',code})
 },
 copySite(){wx.setClipboardData({data:site})},
 switchEmail(){
  if(this.data.busy)return
  wx.showModal({title:'改用邮箱验证',content:'退出当前微信登录后，使用同一社员的邮箱验证码登录，即可管理绑定。管理员可在「我的」中发放 rc。',confirmText:'切换登录',success:r=>{
   if(r.confirm&&!this.disposed&&!this.data.busy){this.logout();this.verifyAfterLogin=true;this.showEmail()}
  }})
 },
 switchSignup(){
  if(this.data.busy)return
  this.changeEmail()
  this.setData({signup:!this.data.signup})
 },
 linkPanel(){
  if(this.data.testing)return
  if(!this.data.viaMail)return this.switchEmail()
  this.setData({panel:'link'})
 },
 async linkAction(e){
  const type=e.currentTarget.dataset.type
  if(!this.data.viaMail||this.data.busy)return
  if(type==='copy')return wx.setClipboardData({data:this.data.pairCode})
  if(type==='wx.unlink'){
   return wx.showModal({title:'解除微信绑定？',content:'此微信下次需要重新绑定。邮箱账号、预约和余额会保留。',confirmText:'确认解除',
    success:async r=>{if(r.confirm&&await this.sync({type}))toast('已解除绑定')}})
  }
  if(['wx.begin','wx.cancel','wx.confirm'].includes(type))await this.sync({type,checkCode:this.data.link?.checkCode})
 },
 clearSamples(){
  if(!this.data.canClear||!this.data.viaMail)return
  wx.showModal({title:'清除所有示例场次？',content:'将清除示例及其预约，无法恢复。社员组局、订阅和仓库会保留。',success:async r=>{
   if(r.confirm&&await this.sync({type:'clear'}))toast('已清除示例场次')
  }})
 },
 invite(){if(!this.data.testing)this.setData({panel:'invite'})},
 copyInvite(){
  if(this.data.testing)return
  const e=this.data.selected
  if(e&&this.data.panel==='event'&&!this.data.demo)wx.setClipboardData({data:site.split('#')[0]+'?event='+encodeURIComponent(e.id)})
  else this.copySite()
 },
 nav(e){this.go(Number(e.currentTarget.dataset.tab),e.currentTarget.dataset.kind)},
 go(tab,kind){
  if([3,4].includes(tab)&&!this.needMember())return
  this.close()
  this.setData({testLogin:false,testError:'',tab,cursor:0,search:'',cat:0,filters:defaults(),kind:kind||'珍藏头像',trying:false,celebrate:false,help:false})
  this.filter()
  wx.pageScrollTo({scrollTop:0,duration:140})
  if(!this.data.testing&&!this.data.demo&&this.data.self&&Date.now()-this.lastRead>6000)this.sync()
 },
 close(){
  this.setData({panel:'',selected:null,purchase:null,profile:null,draftGame:null,...store.clean()})
 },
 block(){},
 needMember(){
  if(this.data.self)return true
  this.close()
  this.setData({tab:2})
  wx.pageScrollTo({scrollTop:0,duration:120})
  return false
 },
 async book(){
  const e=this.data.selected
  if(!e||e.ended||this.data.busy)return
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
 onShareAppMessage(){
  const {selected,panel}=this.data
  const path='/pages/club/index'
  if(!this.data.testing&&!this.data.demo&&panel==='event'&&selected)return {title:'来桌游社一起玩《'+selected.game.name+'》',path:path+'?event='+encodeURIComponent(selected.id)}
  return {title:'桌游社 · 今天，玩点啥？',path}
 }
})
