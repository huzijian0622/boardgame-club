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
  app??=sdk.init({endPointMode:'CLOUD_API',region:'ap-shanghai',env:process.env.TCB_ENV||process.env.SCF_NAMESPACE})
  let uid,reason='AUTH_MISSING'
  if(event?.memberProof){
   stage='IDENTITY_SERVICE'
   uid=await memberId(event.memberProof,app.auth().oauthInstance.authApi,code=>{reason=code;return null})
  }else{
   stage='AUTH_CONTEXT'
   const runtime=sdk.getCloudbaseContext(context?.environment||context?.environ?context:undefined)
   if(String(runtime.TCB_ISANONYMOUS_USER)==='true'||runtime.LOGINTYPE==='ANONYMOUS')reason='AUTH_GUEST'
   else uid=runtime.TCB_UUID
  }
  if(!uid){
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
