import {createHash,randomBytes} from 'node:crypto'
import {readInvite,isRoom,validName,nameTip} from '../src/invite.js'
const failed=(code,error)=>({code,error})
const invalid=failed('INVALID','邀请信息有误，请重新打开邀请卡。')
const digest=value=>createHash('sha256').update(value).digest('base64url')
const operations=new Set(['create','read','join','leave','rename','cancel','code'])
const unavailable=failed('MISSING','邀请已失效或不存在，请联系发起人。')
const idFor=secret=>'r1'+digest('room:'+secret).slice(0,22)
const owned=(key,secret)=>digest('seat:'+key+':'+secret)
const snapshot=(room,secret,now)=>{
 const card=readInvite(room.token,now)
 return {key:room.key,token:room.token,cancelled:!!room.cancelled,closed:card.expired||!!room.cancelled,
  capacity:card.form.cap,seats:room.seats.map(({name,proof},i)=>({name,host:i===0,mine:proof===owned(room.key,secret)}))}
}
// One small, bounded ledger. Optimistic revisions serialize the last seat even
// across different function instances. A room never refers to a member record.
export async function handle(store,event,makeCode,clock=Date.now){
 const {op,secret='',name,token}=event
 if(op==='ticket')return {secret:randomBytes(24).toString('hex')}
 if(!operations.has(op)||typeof secret!=='string'||((op!=='read'&&op!=='code'||secret)&&!/^[a-f0-9]{48}$/.test(secret)))return invalid
 const key=op==='create'?idFor(secret):event.key
 if(!isRoom(key))return invalid
 if(['create','join','rename'].includes(op)&&!validName(name))return failed('NAME',nameTip)
 const proof=owned(key,secret)
 for(let attempt=0;attempt<8;attempt++){
  const {rev,rooms}=await store.read()
  const now=clock()
  const active=rooms.filter(r=>r.end>now)
  let changed=active.length!==rooms.length
  for(const r of active){
   if(r.start<=now&&r.seats.length){r.seats=[];changed=true}
  }
  let room=active.find(r=>r.key===key)
  let problem
  if(op==='create'&&!room){
   const card=readInvite(token,now)
   if(card.error||card.expired)return failed('DATE','请核对开局时间和场次。')
   if(active.length>=128||active.filter(r=>r.created>now-60000).length>=12)return failed('LIMIT','当前组局较多，请稍后再试。')
   room={token,key,created:now,start:card.start,end:card.end,seats:[{name,proof}]}
   active.push(room);changed=true
  }else if(!room)problem=unavailable
  else if(op==='create'&&token!==room.token)problem=failed('RETRY','请返回表单重新生成。')
  else if(op!=='read'&&(room.cancelled||room.start<=now))problem=failed('CLOSED','本场已取消或截止。')
  else if(op==='code')return makeCode(key)
  else if(op!=='read'&&op!=='create'){
   const seats=room.seats
   const index=seats.findIndex(s=>s.proof===proof)
   const conflict=typeof name==='string'&&seats.some((s,i)=>i!==index&&s.name.toLowerCase()===name?.toLowerCase())
   if(op==='join'&&index<0){
    if(seats.length>=readInvite(room.token,now).form.cap)problem=failed('FULL','刚刚已满员，等有人退出后再试。')
    else if(conflict)problem=failed('DUPLICATE','本局已有人使用这个昵称，换一个吧。')
    else{seats.push({proof,name});changed=true}
   }else if(op==='leave'){
    if(index===0)problem=failed('HOST','发起人可以取消整场组局。')
    else if(index>0){seats.splice(index,1);changed=true}
   }else if(op==='rename'){
    if(index<0)problem=failed('NOT_JOINED','请先在本设备加入本局。')
    else if(conflict)problem=failed('DUPLICATE','本局已有人使用这个昵称，换一个吧。')
    else if(seats[index].name!==name){seats[index].name=name;changed=true}
   }else if(op==='cancel'){
    if(index!==0)problem=failed('HOST','只有发起设备可以取消本局。')
    else{room.cancelled=true;room.seats=[];changed=true}
   }
  }
  if(changed&&!await store.save(rev,active))continue
  return problem||snapshot(room,secret,now)
 }
 return failed('BUSY','同时报名的人较多，请刷新后重试。')
}
