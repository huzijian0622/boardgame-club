const {tiles,cats}=require('../../catalog')
const pad=n=>String(n).padStart(2,'0')
function dateTime(ms){
 const t=new Date(ms+28800000)
 return {date:t.getUTCFullYear()+'-'+pad(t.getUTCMonth()+1)+'-'+pad(t.getUTCDate()),
  time:pad(t.getUTCHours())+':'+pad(t.getUTCMinutes())}
}
function moment(ms){
 const t=dateTime(ms),today=dateTime(Date.now()).date,tomorrow=dateTime(Date.now()+86400000).date
 return (t.date===today?'今天':t.date===tomorrow?'明天':t.date.slice(5).replace('-','/'))+'  '+t.time
}
function avatar(member){
 const tile=tiles[member.special]
 if(typeof tile==='number')return {name:member.name,src:'/assets/night-spirits.webp',
   style:'width:300%;height:200%;left:-'+(tile%3*100)+'%;top:-'+(Math.floor(tile/3)*100)+'%;'}
 return {name:member.name,src:'/assets'+(typeof tile==='string'?tile:'/av'+member.av+'.svg'),style:''}
}
function model(state){
 const games=state.games.map(g=>({...g,art:'/assets'+(/^\/[0-9]+\.webp$/.test(g.art)?g.art:'/0.webp'),
  cat:cats[g.category],subscribed:!!state.me&&state.me.subs.includes(g.id)}))
 const events=state.events.filter(e=>e.start>Date.now()).sort((a,b)=>a.start-b.start).map(e=>{
  const game=games.find(g=>g.id===e.gid)
  const free=Math.max(0,e.cap-e.players.length)
  const roster=e.players.map(avatar)
  const badge=e.index===0?'我发起的':e.index>=e.cap?'候补第 '+(e.index-e.cap+1)+' 位':e.index>0?'已预约':free?'余 '+free+' 席':'可候补'
  return {...e,game,free,roster,faces:roster.slice(0,4),badge,timeLabel:moment(e.start),
   action:e.index===0?'取消组局':e.index>=0?'退出预约':free?'预约席位':'加入候补'}
 }).filter(e=>e.game)
 return {games,events,mine:events.filter(e=>e.index>=0),subs:games.filter(g=>g.subscribed),
  self:state.me?avatar(state.me):null,balance:state.me?state.me.wallet.balance:0,
  notes:state.me?state.me.notes.map(n=>({text:n.text,when:moment(n.at),unread:n.at>(state.me.read||0)})):[]}
}
module.exports={dateTime,model}
