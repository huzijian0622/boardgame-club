import {library,gameMatches,catalogVersion} from '../src/data.js'

const builtins=new Map(library.map(game=>[game.id,game]))
const oldPrizes=new Set(['g2','g4','g10'])

// Run inside the same optimistic write as the first sync. Retrying a failed
// write starts from the latest snapshot, never from a partially migrated copy.
export function syncLibrary(data,now=Date.now()){
 if(data.catalogVersion>=1){
  // Refresh built-in descriptions without disturbing later member additions.
  data.games=data.games.map(g=>builtins.get(g.id)||g)
  return false
 }
 const original=data.games
 const previous=new Map(original.map(g=>[g.id,g]))
 const ids=new Map()
 data.games=library.map(game=>{
  const copies=original.filter(g=>g.id===game.id||gameMatches(game,g.name))
  // Before Salem and Werewolf shipped, clubs could already own a custom copy.
  const custom=!previous.has(game.id)&&['g12','g13'].includes(game.id)&&copies[0]
  const active=custom?{...custom,name:game.name,art:library.some(g=>g.art===custom.art)?custom.art:game.art}:game
  for(const copy of copies)ids.set(copy.id,active.id)
  ids.set(game.id,active.id)
  return active
 })
 const cancelled=new Set()
 data.events=data.events.filter(e=>{
  if(ids.has(e.gid)){
   e.gid=ids.get(e.gid)
   return true
  }
  const old=previous.get(e.gid)
  const name=old?.name||'已下架桌游'
  if(e.start<=now){
   // Keep the original time, seats and participants. A snapshot is never bookable.
   e.archivedGame={id:e.gid,name,category:old?.category??null,art:'/logo.svg',archived:true}
   return true
  }
  cancelled.add(e.id)
  if(!e.demo){
   const when=new Date(e.start+28800000).toISOString().slice(0,16).replace('T',' ')
   for(const id of new Set(e.players)){
    const member=data.members[id]
    if(member)member.notes.unshift({text:'《'+name+'》已下架，'+when+' 的组局已取消。',at:now})
   }
  }
  return false
 })
 for(const member of Object.values(data.members)){
  member.subs=[...new Set(member.subs.map(id=>ids.get(id)).filter(Boolean))]
  for(const note of member.notes)if(cancelled.has(note.eid))delete note.eid
  for(const row of member.wallet?.redeemed||[]){
   if(oldPrizes.has(row.id)&&previous.has(row.id))row.name??='《'+previous.get(row.id).name+'》奖品'
  }
 }
 data.catalogVersion=catalogVersion
 return true
}

// Optional deployment-time sync, with exactly the same transition as member
// reads. Do not create a club, change user identity or execute client actions.
export async function applyLibrary(store){
 for(let i=0;i<5;i++){
  const row=await store.read()
  if(!row)return {catalogReady:false}
  const data=JSON.parse(row.payload),before=data.events.length
  if(syncLibrary(data)){
   const payload=JSON.stringify(data)
   if(Buffer.byteLength(payload)>850000)return {catalogReady:false}
   if(!await store.save(row.rev,{rev:row.rev+1,payload}))continue
  }
  return {catalogReady:true,count:data.games.length,cancelled:before-data.events.length}
 }
 return {catalogReady:false}
}
