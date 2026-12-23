const {avatar,moment,baseFaces}=require('./model')
const {catalogFor}=require('./content')
const toast=title=>wx.showToast({title,icon:'none'})
const clean=()=>({manageTab:0,target:null,amount:'',reason:'',choice:null,review:null,received:false,memberSearch:'',members:[],grants:[]})
const initial={...clean(),baseFaces,kind:'珍藏头像',kinds:['珍藏头像','全部奖品','折扣券','周边','桌游'],
 trying:false,help:false,celebrate:false,profile:null,amounts:[40,80,160,300],manageTabs:['发放 rc','补录头像','发放记录']}
function directory(state,query){
 const catalog=catalogFor(state)
 const members=state.members.map(m=>({...avatar(m,catalog),id:m.id,last:m.id.slice(-6),label:m.name+(m.self?'（我）':'')}))
 return {members:members.filter(x=>x.last.includes(query.trim())||x.label.toLowerCase().includes(query.trim().toLowerCase())),
  grants:state.grants.map(g=>({...g,when:moment(g.at)}))}
}
const methods={
 shopTab(e){
  this.setData({kind:e.currentTarget.dataset.kind,trying:false,celebrate:false,help:false})
  wx.pageScrollTo({scrollTop:0,duration:140})
 },
 inspect(e){
  const item=this.data.gallery.find(s=>s.id===e.currentTarget.dataset.id)
  if(!item)return
  this.setData({kind:'珍藏头像',featured:item,trying:false,celebrate:false})
  wx.pageScrollTo({scrollTop:0,duration:180})
 },
 info(){this.setData({help:!this.data.help})},
 tryOn(){this.setData({trying:!this.data.trying,celebrate:false})},
 async buy(e){
  if(!this.needMember()||this.data.busy)return
  if(this.data.demo)return toast('体验模式不能兑换，登录后可使用真实余额')
  const {balance,featured,rewards}=this.data
  const id=e.currentTarget.dataset.id
  const item=id?rewards.find(p=>p.id===id):featured
  if(!item)return
  if(item.owned){
   if(await this.sync({type:'equip',id:item.active?null:item.id})){
    this.setData({trying:false})
    toast(item.active?'已恢复基础头像':'已佩戴，组局名单可见')
   }
   return
  }
  if(balance<item.cost||item.left===0)return
  this.setData({panel:'purchase',purchase:item,trying:false})
 },
 async purchase(){
  if(this.data.busy||this.data.panel!=='purchase')return
  const {purchase:p}=this.data
  if(await this.sync({type:'redeem',id:p.id,expectedCost:p.cost})){
   this.close()
   this.setData({celebrate:!!p.face})
   toast(p.face?'兑换成功，点击立即佩戴':'兑换成功，可在「我的兑换」查看')
  }
 },
 profile(){
  if(this.needMember())this.setData({panel:'profile',profile:this.data.self})
 },
 chooseFace(e){
  const {av,id}=e.currentTarget.dataset
  const p=this.data.profile
  this.setData({profile:avatar({name:p.name,av:id?p.av:Number(av),special:id},catalogFor(this.state))})
 },
 nickname(e){this.setData({profile:{...this.data.profile,name:e.detail.value}})},
 async saveProfile(){
  const {name,av,special}=this.data.profile
  if(!name.trim())return toast('请填写昵称')
  if(await this.sync({type:'profile',name:name.trim(),av,special:special||null})){
   this.close()
   toast('资料已更新')
  }
 },
 async manage(){
  if(this.data.operatorHint)return this.switchEmail()
  if(!this.data.admin)return
  this.setData({...clean(),panel:'manage',...directory(this.state,'')})
 },
 manageTab(e){
  if(!this.data.admin||this.data.busy)return
  this.setData({...clean(),manageTab:Number(e.currentTarget.dataset.index),...directory(this.state,'')})
 },
 lookup(e){
  if(this.data.admin)this.setData({memberSearch:e.detail.value,...directory(this.state,e.detail.value)})
 },
 chooseMember(e){
  const target=this.data.members.find(m=>m.id===e.currentTarget.dataset.id)
  if(target)this.setData({target})
 },
 amount(e){this.setData({amount:String(e.currentTarget.dataset.n||e.detail.value)})},
 reason(e){this.setData({reason:e.detail.value})},
 chooseLegacy(e){this.setData({choice:this.data.gallery.find(s=>s.id===e.currentTarget.dataset.id&&!s.art)})},
 reviewGrant(){
  const {admin,target,choice,amount,reason,manageTab}=this.data
  if(!admin||!target)return toast('请先选择社员')
  if(manageTab===1){
   if(!choice)return toast('请选择头像')
   this.setData({review:{type:'restoreAvatar',target:target.id,id:choice.id}})
  }else{
   if(!/^\d+$/.test(amount)||!Number.isSafeInteger(+amount)||+amount<1)return toast('请填写有效的正整数')
   // This is only a deduplication key. Keep it across manual retries.
   const requestId='mini-'+Date.now()+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2)
   this.setData({review:{type:'grantRC',target:target.id,amount:+amount,reason:reason.trim(),requestId}})
  }
 },
 revise(){if(!this.data.busy)this.setData({review:null})},
 async grant(){
  const {review,received,admin,busy}=this.data
  if(!admin||!review||received||busy)return
  if(await this.sync(review))this.setData({received:true})
 }
}
module.exports={initial,methods,clean,directory}
