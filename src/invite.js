export * from "./entry.js"
// No identity, organizer, free text or device identifiers in a shared invitation.
// Both clients build and read the same versioned, strictly bounded set of fields.
import {library,day,levels,cats} from './data.js'
export const places=['群内确认','社团活动室','桌游馆','咖啡馆']
export const games=library.map(g=>({...g,tag:cats[g.category]||'待确认',difficulty:levels[g.level]||'待确认',
 players:g.pending?'人数待确认':g.min+'–'+g.max+' 人',length:g.pending?'时长待确认':g.minutes+' 分钟',
 image:'/assets/'+g.art.slice(1,-5)+'.jpg'}))
export const categories=['全部',...[...cats.slice(1),'待确认'].filter(c=>games.some(g=>g.tag===c))]
export const durations=[30,45,60,90,120,150,180,210,240,300,360]
export const version='3.3.0'
const week='日一二三四五六'
const pad=n=>String(n).padStart(2,'0')
const offset=8*3600000
const dateOf=ms=>new Date(ms+offset).toISOString().slice(0,10)
const clockOf=ms=>new Date(ms+offset).toISOString().slice(11,16)
const clean=s=>s.toLowerCase().replace(/\s+/g,'')
export function searchGames(search='',category='全部'){
 const key=clean(search)
 return games.filter(g=>(category==='全部'||category===g.tag)&&
  [g.name,g.en,...(g.aliases||[])].some(name=>clean(name).includes(key)))
}
export function dateOptions(now=Date.now()){
 const weekday=new Date(now+offset).getUTCDay()
 const next=6-weekday
 const days=[0,1,next<2?2:next]
 return {min:dateOf(now),max:dateOf(now+366*day),days:days.map((n,i)=>({
  label:['今天','明天',next<2?'后天':'周六'][i],date:dateOf(now+n*day)
 }))}
}
export function seats(game){
 const min=game.min||2
 return Array.from({length:(game.max||30)-min+1},(_,i)=>min+i)
}
export function draft(game=games[0],now=Date.now()){
 return {gid:game.id,date:dateOf(now+day),time:'19:00',cap:game.max||'',minutes:game.minutes||'',place:0}
}
export function choose(form,game){
 return {...form,gid:game.id,cap:game.max||'',minutes:game.minutes||''}
}
function check(form,now,received){
 const {gid,date,time,cap,minutes,place}=form
 const game=games.find(g=>g.id===gid)
 if(!game)return {error:'请选择桌游'}
 if(!/^20\d\d-\d\d-\d\d$/.test(date)||!/^\d\d:\d\d$/.test(time))return {error:'请填写日期和开局时间'}
 const [y,m,d]=date.split('-').map(Number),[h,t]=time.split(':').map(Number)
 const start=Date.UTC(y,m-1,d,h,t)-offset
 if(dateOf(start)!==date||clockOf(start)!==time)return {error:'日期或时间无效'}
 if(!received&&start<=now)return {error:'请选择未来的开局时间'}
 if(date>dateOf(now+366*day))return {error:'请选择一年以内的时间'}
 if(!seats(game).includes(cap))return {error:'请选择包含发起人在内的总人数'}
 if(!durations.includes(minutes))return {error:'请选择预计时长'}
 if(!Number.isInteger(place)||!places[place])return {error:'请选择集合地点'}
 const end=start+minutes*60000
 const when=m+'月'+d+'日 周'+week[new Date(start+offset).getUTCDay()]
 const span=time+' – '+(dateOf(end)!==date?'次日 ':'')+clockOf(end)
 const token=['v1',gid,date.replace(/-/g,''),time.replace(':',''),cap,minutes,place].join('.')
 return {token,form:{gid,date,time,cap,minutes,place},game,start,end,when,dateLabel:y+'年'+when,span,venue:places[place],
  title:when+' '+time+'｜《'+game.name+'》'+cap+' 人局，回群接龙',
  expired:start<=now,ended:end<=now}
}
export function makeInvite(form,now=Date.now()){return check(form,now,false)}
export function readInvite(token,now=Date.now()){
 const invalid={error:'邀请卡无效，请向发起人索取完整的邀请。'}
 if(typeof token!=='string'||token.length>48)return invalid
 const parts=/^v1\.(g\d{1,3})\.(\d{4})(\d\d)(\d\d)\.(\d\d)(\d\d)\.(\d{1,2})\.(\d{2,3})\.(\d)$/.exec(token)
 if(!parts)return invalid
 const [,gid,y,m,d,h,t,cap,minutes,place]=parts
 const card=check({gid,date:[y,m,d].join('-'),time:h+':'+t,cap:+cap,minutes:+minutes,place:+place},now,true)
 return card.token===token?card:invalid
}
