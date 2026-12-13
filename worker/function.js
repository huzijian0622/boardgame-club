import {memberId} from './identity.js'
import sdk from '@cloudbase/node-sdk'
import {webcrypto} from 'node:crypto'
import {shared} from './shared.js'
globalThis.crypto??=webcrypto
let app
export async function main(event,context){
 // The invocation context is supplied by CloudBase. Never accept identities from event data.
 let stage='INIT'
 try{
  app??=sdk.init({env:process.env.TCB_ENV||process.env.SCF_NAMESPACE})
  stage='AUTH'
  const caller=app.auth().getUserInfo()
  const runtime=sdk.getCloudbaseContext(context?.environment||context?.environ?context:undefined)
  let uid=runtime.TCB_UUID||caller.uid||context?.extendedContext?.userId
  const anonymous=caller.isAnonymous||String(runtime.TCB_ISANONYMOUS_USER)==='true'||runtime.LOGINTYPE==='ANONYMOUS'
  let reason=anonymous?'AUTH_GUEST':'AUTH_MISSING'
  if(!uid&&!anonymous&&event?.memberProof){
   stage='IDENTITY_SERVICE'
   uid=await memberId(event.memberProof,process.env.TCB_ENV,fetch,code=>{reason=code;return null})
  }
  if(!uid||anonymous){
   console.warn('boardclubV2 identity',reason)
   return {error:'无法确认当前登录身份（'+reason+'）',code:reason}
  }
  if(process.env.TCB_ENV&&!process.env.SCF_NAMESPACE&&!process.env.CLOUDBASE_APIKEY)
   return {error:'共享大厅尚未配置数据库访问权限，请联系社长。',code:'DB_CONFIG'}
  stage='DB_READ'
  const table=app.database().collection('boardclub_v2')
  const store={
   async read(){
    stage='DB_READ'
    const result=await table.where({_id:'club'}).limit(1).get()
    if(!Array.isArray(result.data))throw Error('Unexpected database response')
    return result.data[0]
   },
   async save(rev,next){
    stage='DB_WRITE'
    if(rev)return (await table.where({_id:'club',rev}).update(next)).updated===1
    try{await table.add({_id:'club',...next});return true}
    catch(e){
     if(await this.read())return false
     stage='DB_WRITE'
     throw e
    }
   }
  }
  return await shared(store,{uid,isAnonymous:anonymous},event)
 }catch(e){
  const code=/MISSING_CREDENTIALS|INVALID_CREDENTIALS|missing secretId/i.test(String(e.code)+' '+e.message)?'DB_CONFIG':stage
  console.error('boardclubV2',code)
  return {code,error:'共享大厅连接失败，请稍后重试。'}
 }
}
