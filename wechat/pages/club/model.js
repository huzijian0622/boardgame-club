const local=require('../../catalog')
const {content,artPath,catalogFor}=require('./content')
const pad=n=>String(n).padStart(2,'0')
const day=86400000
function dateTime(ms){
 const t=new Date(ms+28800000)
 return {date:t.getUTCFullYear()+'-'+pad(t.getUTCMonth()+1)+'-'+pad(t.getUTCDate()),
  time:pad(t.getUTCHours())+':'+pad(t.getUTCMinutes()),week:t.getUTCDay()}
}
function moment(ms){
 const t=dateTime(ms),today=dateTime(Date.now()).date,tomorrow=dateTime(Date.now()+day).date
 return (t.date===today?'今天':t.date===tomorrow?'明天':t.date.slice(5).replace('-','/'))+'  '+t.time
}
function avatar(member,catalog=local){
 const {spirits,ranks}=catalog
 const spirit=spirits.find(s=>s.id===member.special)
 const tile=spirit?.art||spirit?.tile
 const base={name:member.name||'',av:member.av||0,special:spirit?.id||'',color:spirit?ranks[spirit.rank].color:''}
 if(typeof tile==='number')return {...base,src:artPath('/night-spirits.webp'),
   style:'width:300%;height:200%;left:-'+(tile%3*100)+'%;top:-'+(Math.floor(tile/3)*100)+'%;'}
 return {...base,src:artPath(typeof tile==='string'?tile:'/av'+base.av+'.svg'),style:''}
}
const baseFaces=Array.from({length:12},(_,av)=>avatar({av}))
function mall(me,games,selected,catalog){
 const {prizes,spirits,ranks}=catalog
 const {balance=0,redeemed=[],equipped}=me?.wallet||{}
 const gallery=spirits.map(s=>{
  const rank=ranks[s.rank],owned=redeemed.some(row=>row.id===s.id)
  return {...s,owned,active:equipped===s.id,face:avatar({special:s.id},catalog),holiday:s.id==='nailong-christmas',tone:rank.color,
   shade:s.art?'#17665e':rank.shade,tier:rank.name,missing:s.cost-balance,
   label:equipped===s.id?'佩戴中':owned?'已收藏':s.cost+' rc'}
 })
 const featured=gallery.find(s=>s.id===selected)||gallery.find(s=>s.active)||gallery[gallery.length-1]
 const rewards=prizes.map(p=>({...p,art:games.find(g=>g.id===p.gid)?.art||'',
  left:Math.max(0,p.stock-redeemed.filter(r=>r.id===p.id).length)}))
 const history=redeemed.slice().reverse().map(r=>{
  const p=gallery.find(s=>s.id===r.id)||rewards.find(s=>s.id===r.id)
  const t=dateTime(r.at)
  return {id:r.id,name:p?.name||r.name||'奖品',face:p?.face||null,art:p?.art||'',when:t.date+' '+t.time,
   cost:r.restored?'管理员补录':(r.cost??p?.cost)+' rc'}
 })
 return {gallery,featured,festive:gallery.find(s=>s.holiday)||null,collection:gallery.filter(s=>s.owned),rewards,history,balance}
}
function model(state,selection){
 const me=state.me,now=Date.now(),catalog=catalogFor(state)
 const {cats,levels}=catalog
 const games=state.games.map(g=>({...g,art:g.localArt||artPath(g.art),
  cat:cats[g.category]||'玩法待确认',difficulty:levels[g.level]||'待确认',subscribed:!!me&&me.subs.includes(g.id),count:0}))
 const index=new Map(games.map(g=>[g.id,g]))
 const all=state.events.concat(state.history||[]).filter(e=>e.archivedGame||index.has(e.gid)).map(e=>{
  const game=e.archivedGame?{...e.archivedGame,cat:'已下架',art:artPath(e.archivedGame.art)}:index.get(e.gid)
  const ended=!!e.archivedGame||e.start<=now
  if(!ended)game.count++
  const free=Math.max(0,e.cap-e.players.length)
  const roster=e.players.map(m=>avatar(m,catalog))
  const badge=ended?'已开始':e.index===0?'我发起的':e.index>=e.cap?'候补第 '+(e.index-e.cap+1)+' 位':e.index>0?'已预约':free?'余 '+free+' 席':'可候补'
  return {...e,game,free,ended,roster,faces:roster.slice(0,Math.min(4,e.cap)),badge,timeLabel:moment(e.start),
   seats:Math.min(e.players.length,e.cap),endTime:dateTime(e.start+e.duration*60000).time,
   action:ended?'再开一局':e.index===0?'取消组局':e.index>=e.cap?'退出候补':e.index>0?'退出预约':free?'预约席位':'加入候补'}
 }).sort((a,b)=>a.start-b.start)
 const events=all.filter(e=>!e.ended)
 const notes=(me?.notes||[]).map(n=>({text:n.text,when:moment(n.at),unread:n.at>(me.read||0),eid:all.some(e=>e.id===n.eid)?n.eid:''}))
 return {games,events,mine:events.filter(e=>e.index>=0),past:all.filter(e=>e.ended&&e.index>=0).reverse(),
  subs:(me?.subs||[]).map(id=>index.get(id)).filter(Boolean),self:me?avatar(me,catalog):null,
  notes,unread:notes.filter(n=>n.unread).length,admin:me?.admin===true,operatorHint:!!me?.verifyOperator,
  canClear:!!me?.owner&&all.some(e=>e.demo),...content(catalog),...mall(me,games,selection,catalog)}
}
function conflict(list,start,duration,id){
 return list.find(e=>e.id!==id&&e.index>=0&&e.index<e.cap&&e.start<start+duration*60000&&e.start+e.duration*60000>start)?.game.name||''
}
function details(v,kind,id){
 if(kind==='game'||kind==='create'){
  const game=v.games.find(g=>g.id===id)
  if(!game)return null
  return {...game,sessions:v.events.filter(e=>e.gid===id).map(({id,timeLabel,place,badge})=>({id,timeLabel,place,badge}))}
 }
 const e=v.events.concat(v.past).find(e=>e.id===id)
 if(!e)return null
 return {...e,conflict:e.index<0&&!e.ended?conflict(v.mine.concat(v.past),e.start,e.duration,id):''}
}
const defaults=()=>({level:0,duration:0,count:'',date:'',only:false,time:0,sort:0})
function filtered(d){
 const {tab,cursor,search,cat,filters:f}=d
 const query=search.trim().toLowerCase()
 const gameList=tab===1||tab===4
 const list=gameList?(tab===1?d.games:d.subs):tab===3?
  (cursor===2?d.past:cursor===1?d.mine.filter(e=>e.index===0):d.mine):d.events
 const today=Date.now()
 const results=list.filter(e=>{
  const g=gameList?e:e.game
  if(gameList&&g.pending&&(+f.count||f.duration))return false
  if(cat&&g.category!==cat||f.level&&g.level!==f.level-1)return false
  const minutes=gameList?g.minutes:e.duration
  if(f.duration===1&&minutes>60||f.duration===2&&(minutes<=60||minutes>120)||f.duration===3&&minutes<=120)return false
  if(+f.count&&(gameList?g.max<+f.count||g.min>+f.count:e.free<+f.count))return false
  if(!gameList){
   const t=dateTime(e.start)
   if(f.only&&!e.free||f.date&&f.date!==t.date||f.time===1&&t.date!==dateTime(today).date||
    f.time===2&&t.date!==dateTime(today+day).date||f.time===3&&![0,6].includes(t.week)||
    f.time===4&&(e.start<=today||t.date>=dateTime(today+7*day).date))return false
  }
  return [g.name,g.en,...(g.aliases||[]),e.place,e.players?.[0]?.name].join(' ').toLowerCase().includes(query)
 })
 if(gameList&&f.sort)results.sort((a,b)=>Number(!!a.pending)-Number(!!b.pending)||(f.sort===1?a.minutes-b.minutes:f.sort===2?a.level-b.level:b.max-a.max))
 const count=[f.level,f.duration,+f.count,f.date,f.only].filter(Boolean).length
 return {results,gameList,filterCount:count,filtered:!!(count||cat||search||f.time||f.sort)}
}
module.exports={dateTime,model,details,avatar,baseFaces,defaults,filtered,conflict,moment}
