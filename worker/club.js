import {library,day,prizes,gameMatches} from '../src/data.js'
import {originalSpirits,spiritById} from '../src/spirits.js'
export class Rule extends Error {}
function check(ok,message='请检查填写的内容'){if(!ok)throw new Rule(message)}
function str(x,max,required=true){check(typeof x==='string'&&x.trim().length<=max&&(!required||x.trim()));return x.trim()}
function num(x,min,max){check(Number.isInteger(x)&&x>=min&&x<=max);return x}
function notify(member,text,eid){
 member.notes.unshift({text,eid,at:Date.now()})
 member.notes=member.notes.slice(0,40)
}
export function enroll(data,uid){
 const user=data.members[uid]={name:'体验玩家',av:0,subs:[],notes:[]}
 notify(user,'欢迎试用桌游社！所有组局均为模拟体验，只在当前浏览器中生效。')
}
function emptyWallet(){return {balance:0,redeemed:[],equipped:null}}
function equip(member,id){
 const wallet=member.wallet??=emptyWallet()
 check(id===null||(spiritById(id)&&wallet.redeemed.some(row=>row.id===id)),'请先兑换这个头像')
 wallet.equipped=id
}
function publicProfile({av,name,wallet}){
 return {av,name,...(wallet?.equipped?{special:wallet.equipped}:{})}
}
function grant(data,uid,a,now){
 check(typeof a.target==='string'&&Object.hasOwn(data.members,a.target),'找不到这名社员')
 const recipient=data.members[a.target],wallet=recipient.wallet??=emptyWallet()
 if(a.type==='restoreAvatar'){
  const item=originalSpirits.find(s=>s.id===a.id)
  check(item,'仅支持补录旧版头像')
  check(!wallet.redeemed.some(row=>row.id===item.id),'这名社员已经拥有该头像')
  wallet.redeemed.push({id:item.id,at:now,cost:0,restored:true})
  notify(recipient,'管理员已为你补录「'+item.name+'」，可在个人设置中佩戴。')
  return
 }
 const amount=num(a.amount,1,Number.MAX_SAFE_INTEGER)
 const reason=str(a.reason??'',40,false)
 const requestId=str(a.requestId,80)
 const grants=data.grants??=[]
 const previous=grants.find(row=>row.requestId===requestId)
 if(previous){
  check(previous.by===uid&&previous.to===a.target&&previous.amount===amount&&previous.reason===reason,'发放请求已变更，请重新确认')
  return
 }
 check(Number.isSafeInteger(wallet.balance+amount),'余额超出范围')
 wallet.balance+=amount
 grants.push({requestId,by:uid,to:a.target,amount,reason,at:now})
 notify(recipient,'管理员发放了 '+amount+' rc'+(reason?' · '+reason:''))
}
export function perform(data,uid,a,now=Date.now(),admin=false,makeId=uniqueId){
 const me=data.members[uid], game=data.games.find(g=>g.id===a.gid), ev=data.events.find(e=>e.id===a.id)
 switch(a.type){
 case 'read': me.read=now;break
 case 'grantRC':case 'restoreAvatar':
  check(admin===true,'仅管理员可发放 rc 或补录头像')
  grant(data,uid,a,now);break
 case 'redeem':{
  const item=spiritById(a.id)||prizes.find(p=>p.id===a.id)
  check(item,'没有找到这件奖品')
  check(a.expectedCost===undefined||a.expectedCost===item.cost,'价格已更新，请刷新商城后重新确认')
  const wallet=me.wallet??=emptyWallet()
  check(wallet.redeemed.filter(row=>row.id===item.id).length<item.stock,'已达到兑换上限')
  check(wallet.balance>=item.cost,'rc 余额不足')
  wallet.balance-=item.cost
  wallet.redeemed.push({id:item.id,cost:item.cost,at:now})
  break}
 case 'equip':equip(me,a.id);break
 case 'profile':{
  const name=str(a.name,12),av=num(a.av,0,11)
  if(a.special!==undefined)equip(me,a.special)
  me.name=name;me.av=av;break}
 case 'clear':
  check(uid===data.owner,'只有管理员能清理示例')
  data.events=data.events.filter(e=>!e.demo)
  break
 case 'sub':
  check(game,'没有找到这款桌游')
  me.subs=me.subs.filter(id=>id!==a.gid)
  if(a.on)me.subs.unshift(a.gid)
  break
 case 'add':{
  const name=str(a.name,26)
  check(!data.games.some(g=>gameMatches(g,name)),'仓库已有同名桌游')
  const min=num(a.min,1,30),max=num(a.max,Math.max(2,min),30)
  data.games.unshift({id:makeId(),name,category:num(a.category,1,5),min,max,minutes:num(a.minutes,10,720),level:num(a.level,0,2),desc:str(a.desc,350,false),art:a.image?'/covers/'+a.image:library[num(a.art,0,Math.max(14,library.length)-1)%library.length].art})
  break}
 case 'create':{
  check(game,'请先选择桌游')
  const cap=num(a.cap,Math.max(2,game.min??2),game.max??30),duration=num(a.duration,10,720)
  check(Number.isSafeInteger(a.start)&&a.start>now&&a.start<now+730*day,'请选择未来两年内的时间')
  const entry={id:makeId(),gid:game.id,place:str(a.place,60),start:a.start,cap,duration,note:str(a.note,350,false),players:[uid]}
  check(!data.events.some(e=>e.start===entry.start&&e.players[0]===uid),'你已在同一时间发起了组局')
  data.events.unshift(entry)
  for(const [other,member] of Object.entries(data.members))if(other!==uid&&member.subs.includes(a.gid))notify(member,me.name+' 发起了你订阅的《'+game.name+'》，快来预约吧！',entry.id)
  break}
 case 'join':case 'leave':case 'cancel':{
  check(ev&&!ev.archivedGame,'该组局已取消或已结束')
  check(now<ev.start,'这场组局已经开始了')
  const title='《'+data.games.find(g=>g.id===ev.gid).name+'》'
  const host=ev.players[0],index=ev.players.indexOf(uid)
  if(a.type==='join'){
   check(index<0,'你已经预约了该组局')
   ev.players.push(uid)
   notify(data.members[host],me.name+(ev.players.length>ev.cap?' 加入了候补队列 ':' 预约了你的组局 ')+title,ev.id)
  }else if(a.type==='leave'){
   check(index>0,'无法退出组局')
   ev.players.splice(index,1)
   if(index<ev.cap&&ev.players.length>=ev.cap)notify(data.members[ev.players[ev.cap-1]],title+' 候补成功，你已获得正式席位！',ev.id)
   notify(data.members[host],me.name+' 退出了你的组局 '+title,ev.id)
  }else{
   check(host===uid,'只有发起人可以取消组局')
   ev.players.slice(1).forEach(p=>notify(data.members[p],me.name+' 取消了 '+ev.place+' 的组局 '+title))
   data.events=data.events.filter(e=>e!==ev)
  }
  break}
 default:throw new Rule('不支持此操作')
 }
}
export function view(data,uid,rev,admin=false){
 const {members,events,games,owner}=data
 const member=members[uid]
 const notes=member.notes.map(note=>note.text.startsWith('欢迎加入开局社！')?{...note,text:note.text.replace('欢迎加入开局社！','欢迎加入桌游社！')}:note)
 const me={...publicProfile(member),subs:member.subs,read:member.read,notes,wallet:member.wallet||emptyWallet(),admin:admin===true,owner:uid===owner}
 // Earlier clients assume every event points into the active library.
 const result={rev,me,events:[],games}
 for(const e of events){
  const index=e.players.indexOf(uid)
  if(e.archivedGame&&index<0)continue
  const list=e.archivedGame?(result.history??=[]):result.events
  list.push({...e,index,players:e.players.map(id=>publicProfile(members[id]))})
 }
 if(me.admin){
  result.members=Object.entries(members).map(([id,m])=>({id,...publicProfile(m),self:id===uid}))
  result.grants=(data.grants||[]).slice(-10).reverse().map(({to,amount,reason,at})=>({name:members[to].name,amount,reason,at}))
 }
 return result
}
function uniqueId(){return crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-")}
