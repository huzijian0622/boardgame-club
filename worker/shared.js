import {createHash} from 'node:crypto'
import {perform,view,Rule} from './club.js'
import {library,addMissingGames} from '../src/data.js'
import {linkState,webLink,resolveMini} from './wechat.js'

// Resolve the WeChat mapping inside every CAS attempt. A concurrent unlink
// must invalidate an in-flight mini-program write as well as the next read.
export async function shared(store,identity,{action,revision}={}){
 const {miniKey,canLink=false}=identity
 const admin=!miniKey&&identity.admin===true
 if(identity.isAnonymous||(!miniKey&&(!identity.uid||identity.uid in Object.prototype)))return {error:'请重新登录会员账号'}
 if(action && (action.image||action.cover||typeof action.type!=='string'))return {error:'请使用内置封面'}
 for(let attempt=0;attempt<8;attempt++){
  const row=await store.read()
  const rev=row?.rev||0
  const state=row?JSON.parse(row.payload):{games:library.slice(),members:{},events:[],owner:null}
  const now=Date.now()
  let uid=identity.uid,reply,extra
  try{
   if(miniKey){
    const resolved=resolveMini(state,miniKey,action,now)
    if(resolved.reply&&!resolved.write)return resolved.reply
    uid=resolved.uid
    reply=resolved.reply
   }
   if(!reply){
    const fresh=!state.members[uid]
    if(fresh){
     const n=Object.keys(state.members).length
     state.members[uid]={name:'社员'+(n+1),av:n%12,subs:[],notes:[]}
    }
    const added=addMissingGames(state.games)
    if(action){
     extra=webLink(state,uid,action,now,canLink&&!miniKey)
     if(!extra)perform(state,uid,action,now,admin)
    }
    const dirty=fresh||!!action||added>0
    const link=canLink&&!miniKey?linkState(state.members[uid],now):null
    const viewer=createHash('sha256').update(JSON.stringify([uid,admin,link?.status])).digest('hex')
    if(!dirty&&(revision===rev||revision?.rev===rev&&revision.viewer===viewer))return {unchanged:true}
    reply={...view(state,uid,dirty?rev+1:rev,admin),viewer,...extra}
    if(link)reply.me.wechat=link
    if(miniKey)reply.me.wallet={balance:reply.me.wallet.balance}
    if(!dirty)return reply
   }
  }catch(e){if(e instanceof Rule)return {error:e.message};throw e}
  const payload=JSON.stringify(state)
  if(Buffer.byteLength(payload)>850000)return {error:'社团容量已满，请联系管理员'}
  if(await store.save(rev,{rev:rev+1,payload}))return reply
 }
 return {error:'多人正在同时操作，请重试'}
}
