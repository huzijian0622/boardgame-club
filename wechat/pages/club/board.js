const {library}=require('../../catalog')
const {artPath}=require('./content')
const {dateTime,details,conflict,defaults,filtered}=require('./model')
const toast=title=>wx.showToast({title,icon:'none'})
const startOf=f=>Date.parse(f.date+'T'+f.time+':00+08:00')
const initial={
 tab:0,cursor:0,cat:0,search:'',compact:false,filters:defaults(),draft:defaults(),results:[],
 tabs:[{id:0,label:'大厅',icon:'House'},{id:1,label:'仓库',icon:'Boxes'},{id:3,label:'预约',icon:'CalendarCheck'},
  {id:5,label:'商城',icon:'Store'},{id:2,label:'我的',icon:'UserRound'}],
 headings:['近期组局','桌游仓库','我的','我的预约','我的订阅','兑换商城'],
 times:['全部时间','今天','明天','周末','未来 7 天'],sorts:['默认排序','时长从短到长','难度从低到高','人数从多到少'],
 ranges:['不限','1 小时内','1–2 小时','超 2 小时'],difficulty:['不限','入门','进阶','硬核'],
 schedules:['即将开始','我发起的','历史组局'],covers:library.map(g=>artPath(g.art)),
 labels:library.map(g=>g.en.split(':')[0]||g.name),wall:[[2,5,1],[6,0,4],[1,4,3],[5,3,2]],random:false,created:false,
}
const methods={
 filter(){this.setData(filtered(this.data))},
 reset(){this.setData({cat:0,search:'',filters:defaults()});this.filter()},
 category(e){this.setData({cat:Number(e.currentTarget.dataset.cat)});this.filter()},
 search(e){this.setData({search:e.detail.value});this.filter()},
 clearSearch(){this.setData({search:''});this.filter()},
 layout(){this.setData({compact:!this.data.compact})},
 switchSchedule(e){this.setData({cursor:Number(e.currentTarget.dataset.index)});this.reset()},
 sort(e){
  const n=Number(e.detail.value)
  this.setData({filters:{...this.data.filters,...(this.data.gameList?{sort:n}:{time:n,date:''})}})
  this.filter()
 },
 showFilters(){this.setData({panel:'filters',draft:{...this.data.filters}})},
 draft(e){
  const {key,n}=e.currentTarget.dataset
  const value=n!==undefined?Number(n):e.detail.value
  this.setData({draft:{...this.data.draft,[key]:value,...(key==='date'?{time:0}:{})}})
 },
 resetFilters(){this.setData({draft:defaults()})},
 applyFilters(){
  const {draft:f}=this.data
  if(f.count&&(!Number.isInteger(+f.count)||+f.count<1||+f.count>30))return toast('人数范围为 1 到 30 人')
  this.setData({filters:f})
  this.filter()
  this.close()
 },
 detail(e){
  const {kind,id}=e.currentTarget.dataset
  this.openDetail(kind,id)
 },
 openDetail(kind,id,flags={}){
  const selected=details(this.data,kind,id)
  if(!selected)return toast('这场组局已取消')
  this.setData({panel:kind,selected,random:false,created:false,...flags})
 },
 lucky(){
  if(!this.needMember())return
  let list=this.data.events.filter(e=>e.index<0&&e.free>0)
  if(!list.length)return toast('暂无可加入的空位，来发起一局吧')
  if(list.length>1)list=list.filter(e=>e.id!==this.data.selected?.id)
  this.openDetail('event',list[Math.floor(Math.random()*list.length)].id,{random:true})
 },
 async subscribe(e){
  if(!this.needMember())return
  const id=e?.currentTarget?.dataset?.id
  const g=id?this.data.games.find(x=>x.id===id):this.data.selected
  if(g&&await this.sync({type:'sub',gid:g.id,on:!g.subscribed}))toast(g.subscribed?'已取消订阅':'已订阅，有新局时会通知你')
 },
 messages(){
  if(!this.needMember())return
  this.setData({panel:'messages'})
  if(this.data.unread)this.sync({type:'read'})
 },
 calendar(){
  const e=this.data.selected
  if(this.data.testing||this.data.demo||!e||e.ended||e.index<0||e.index>=e.cap)return
  if(!wx.addPhoneCalendar)return toast('请用手机微信打开，或在网页端添加日历')
  this.optionalPrivacy(()=>{
   if(this.data.panel!=='event'||this.data.selected?.id!==e.id)return
   wx.addPhoneCalendar({title:'桌游社 · '+e.game.name,startTime:Math.floor(e.start/1000),endTime:Math.floor(e.start/1000)+e.duration*60,
    location:e.place,description:e.note,alarm:true,alarmOffset:-1800,success:()=>toast('已加入日历'),fail:()=>toast('未添加，请检查日历权限')})
  })
 },
 create(e){
  if(!this.needMember())return
  const id=e?.currentTarget?.dataset?.id
  const game=id?this.data.games.find(g=>g.id===id):this.data.panel==='game'?this.data.selected:this.data.panel==='event'?this.data.selected.game:this.data.games[0]
  const d=dateTime(Date.now()+86400000)
  this.setData({form:{date:d.date,time:'19:00',place:'',note:''},today:dateTime(Date.now()).date,panel:'create'})
  this.setGame(game)
 },
 setGame(g){
  const caps=[]
  for(let i=Math.max(g.min||2,2);i<=(g.max||30);i++)caps.push(i)
  this.setData({selected:g,caps,form:{...this.data.form,cap:g.max||'',duration:g.minutes||''},
   gameIndex:this.data.games.findIndex(item=>item.id===g.id),capIndex:g.pending?0:caps.length-1})
  this.warnOverlap()
 },
 warnOverlap(){
  const {mine,past,form}=this.data
  this.setData({overlap:conflict(mine.concat(past),startOf(form),Number(form.duration))})
 },
 changeGame(e){this.setGame(this.data.games[Number(e.detail.value)])},
 field(e){
  const key=e.currentTarget.dataset.field
  const value=key==='cap'?this.data.caps[Number(e.detail.value)]:e.detail.value
  this.setData({form:{...this.data.form,[key]:value}})
  if(key==='cap')this.setData({capIndex:Number(e.detail.value)})
  if(['duration','time','date'].includes(key))this.warnOverlap()
 },
 async submit(){
  const {form,selected}=this.data
  const start=startOf(form),duration=Number(form.duration)
  if(!Number.isFinite(start)||start<=Date.now())return toast('请选择未来的时间')
  if(!this.data.caps.includes(form.cap))return toast('请选择本场总人数')
  if(!Number.isInteger(duration)||duration<10||duration>720)return toast('请填写 10 到 720 分钟')
  if(!form.place.trim())return toast('请填写见面地点')
  if(await this.sync({type:'create',gid:selected.id,cap:form.cap,start,duration,place:form.place.trim(),note:form.note.trim()})){
   this.go(0)
   const event=this.data.events.find(e=>e.index===0&&e.gid===selected.id&&e.start===start)
   if(event)this.openDetail('event',event.id,{created:true})
   toast('组局已发布')
  }
 },
 add(){
  if(!this.needMember())return
  this.setData({follow:this.data.panel==='create',panel:'add',draftGame:{name:'',category:1,level:0,min:2,max:4,minutes:60,desc:'',art:0}})
 },
 gameField(e){
  const {key,art}=e.currentTarget.dataset
  let value=key==='art'?Number(art):e.detail.value
  if(key==='category')value=Number(value)+1
  if(key==='level')value=Number(value)
  this.setData({draftGame:{...this.data.draftGame,[key]:value,...(key==='art'?{localArt:''}:{})}})
 },
 localCover(){
  if(!this.data.demo||!wx.chooseMedia)return
  this.optionalPrivacy(()=>{
   if(!this.data.demo||this.data.panel!=='add')return
   wx.chooseMedia({count:1,sourceType:['album'],mediaType:['image'],sizeType:['compressed'],success:r=>{
    if(this.disposed||!this.data.demo||this.data.panel!=='add'||!this.data.privacyAgreed)return
    const file=r.tempFiles[0]
    if(file.size>12*1024*1024)return toast('请选择 12 MB 内的图片')
    this.setData({draftGame:{...this.data.draftGame,localArt:file.tempFilePath}})
   }})
  })
 },
 async saveGame(){
  const g=this.data.draftGame,name=g.name.trim(),min=+g.min,max=+g.max,minutes=+g.minutes
  if(!name)return toast('请填写桌游名称')
  if(![min,max,minutes].every(Number.isInteger)||min<1||max<Math.max(2,min)||max>30)return toast('请核对人数范围，最多 30 人')
  if(minutes<10||minutes>720)return toast('请填写 10 到 720 分钟')
  if(await this.sync({...g,type:'add',name,min,max,minutes})){
   const game=this.data.games.find(x=>x.name===name)
   if(this.data.follow){
    this.setData({panel:'create'})
    this.setGame(game)
   }else this.openDetail('game',game.id)
   toast('桌游已录入仓库')
  }
 }
}
module.exports={initial,methods}
