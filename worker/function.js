import {handle} from './rooms.js'
import {store} from './pgdoc.js'
import {getCode} from './wxacode.js'
export async function main(event){
 // Old clients cannot access the ledger, user accounts or member records.
 if(event?.channel!=='club-room-1')return {code:'SERVICE_RETIRED',error:'桌游社已升级，请刷新网页或打开新版小程序。'}
 try{
  if(event.op==='health'){await store.read();return {ready:true,mode:!process.env.WECHAT_APP_SECRET?'rule':process.env.WECHAT_CODE_VERSION==='release'?'release':'trial'}}
  return await handle(store,event,getCode)
 }catch(e){
  const code=/^(STORE_[A-Z]+|WX_[A-Z]+(_-?\d+)?)$/.test(e.message)?e.message:'BUSY'
  return {code,error:event.op==='code'?'小程序码暂时不可用，请稍后重试。':'暂时无法同步本局，请稍后刷新。'}
 }
}
