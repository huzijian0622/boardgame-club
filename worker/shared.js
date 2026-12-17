import {createHash} from 'node:crypto'
import {perform,view,Rule} from './club.js'
import {library,addMissingGames} from '../src/data.js'

// One conditional write commits the roster, waitlist and notifications together.
export async function shared(store,{uid,isAnonymous,admin=false},{action,revision}={}){
 if(!uid||isAnonymous||uid in Object.prototype)return {error:'请重新登录会员账号'}
 if(action && (action.image||action.cover||typeof action.type!=='string'))return {error:'请使用内置封面'}
 // Role and account can change independently of a club data write. The
 // viewer tag is for cache validation only and never authorizes any action.
 const viewer=createHash('sha256').update(JSON.stringify([uid,admin===true])).digest('hex')
 const snapshot=(state,rev)=>({...view(state,uid,rev,admin),viewer})
 for(let attempt=0;attempt<8;attempt++){
  const row=await store.read()
  const rev=row?.rev||0
  const state=row?JSON.parse(row.payload):{games:library.slice(),members:{},events:[],owner:null}
  const fresh=!state.members[uid]
  // Apply the catalog change inside the same revision check as member edits.
  const added=addMissingGames(state.games)
  if(!fresh&&!action&&!added){
   // Older clients only send the numerical revision.
   const same=revision===rev||revision?.rev===rev&&revision.viewer===viewer
   return same?{unchanged:true}:snapshot(state,rev)
  }
  if(fresh){
   const n=Object.keys(state.members).length
   state.members[uid]={name:'社员'+(n+1),av:n%12,subs:[],notes:[]}
  }
  try{if(action)perform(state,uid,action,Date.now(),admin)}
  catch(e){if(e instanceof Rule)return {error:e.message};throw e}
  const payload=JSON.stringify(state)
  if(Buffer.byteLength(payload)>850000)return {error:'社团容量已满，请联系管理员'}
  if(await store.save(rev,{rev:rev+1,payload}))return snapshot(state,rev+1)
 }
 return {error:'多人正在同时操作，请重试'}
}
