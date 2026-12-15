import {library,day} from '../src/data.js'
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
export function perform(data,uid,a,now=Date.now()){
 const me=data.members[uid], game=data.games.find(g=>g.id===a.gid), ev=data.events.find(e=>e.id===a.id)
 switch(a.type){
 case 'read': me.read=now;break
 case 'profile':
  me.name=str(a.name,12);me.av=num(a.av,0,11);break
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
  check(!data.games.some(g=>g.name.toLowerCase()===name.toLowerCase()),'仓库已有同名桌游')
  const min=num(a.min,1,30),max=num(a.max,Math.max(2,min),30)
  data.games.unshift({id:uniqueId(),name,category:num(a.category,1,5),min,max,minutes:num(a.minutes,10,720),level:num(a.level,0,2),desc:str(a.desc,350,false),art:a.image?'/covers/'+a.image:library[num(a.art,0,library.length-1)].art})
  break}
 case 'create':{
  check(game,'请先选择桌游')
  const cap=num(a.cap,Math.max(2,game.min),game.max),duration=num(a.duration,10,720)
  check(Number.isSafeInteger(a.start)&&a.start>now&&a.start<now+730*day,'请选择未来两年内的时间')
  const entry={id:uniqueId(),gid:game.id,place:str(a.place,60),start:a.start,cap,duration,note:str(a.note,350,false),players:[uid]}
  check(!data.events.some(e=>e.start===entry.start&&e.players[0]===uid),'你已在同一时间发起了组局')
  data.events.unshift(entry)
  for(const [other,member] of Object.entries(data.members))if(other!==uid&&member.subs.includes(a.gid))notify(member,me.name+' 发起了你订阅的《'+game.name+'》，快来预约吧！',entry.id)
  break}
 case 'join':case 'leave':case 'cancel':{
  check(ev,'该组局已取消')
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
export function view(data,uid,rev){
 const {members,events,games,owner}=data
 const member=members[uid]
 const notes=member.notes.map(note=>note.text.startsWith('欢迎加入开局社！')?{...note,text:note.text.replace('欢迎加入开局社！','欢迎加入桌游社！')}:note)
 return {rev,me:{...member,notes,admin:uid===owner},events:events.map(e=>({...e,index:e.players.indexOf(uid),players:e.players.map(id=>({av:members[id].av,name:members[id].name}))})),games}
}
function uniqueId(){return crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-")}
