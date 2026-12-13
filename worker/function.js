import {memberId} from './identity.js'
import {Auth} from '@cloudbase/js-sdk/oauth'
import sdk from '@cloudbase/node-sdk'
import {webcrypto} from 'node:crypto'
import {shared} from './shared.js'
globalThis.crypto??=webcrypto
const env='insufficient-quail-d2c4637511257'
const profiles=new Auth({env,clientId:env,request:async(path,options)=>{
 const credentials=await options.getCredentials()
 const response=await fetch('https://'+env+'.api.tcloudbasegateway.com/auth'+path,{
  headers:{Authorization:'Bearer '+credentials.access_token,'X-SDK-Version':'@cloudbase/js-sdk/'+sdk.version},
  redirect:'error',signal:AbortSignal.timeout(6500)
 })
 const data=await response.json()
 if(!response.ok||data.code||data.error)throw {error:data.error||data.code||'HTTP_'+response.status}
 return data
}})
let app
export async function main(event,context){
 // The invocation context is supplied by CloudBase. Never accept identities from event data.
 let stage='INIT'
 try{
  app??=sdk.init({region:'ap-shanghai',env})
  let uid,reason='AUTH_MISSING'
  if(event?.memberProof){
   stage='IDENTITY_SERVICE'
   uid=await memberId(event.memberProof,profiles,code=>{reason=code;return null})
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
    const result=await table.where({_id:app.database().command.in(['club'])}).limit(1).get()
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
  return await shared(store,{uid},event)
 }catch(e){
  const code=/MISSING_CREDENTIALS|INVALID_CREDENTIALS|missing secretId/i.test(String(e.code)+' '+e.message)?'DB_CONFIG':stage
  console.error('boardclubV2',code)
  const reason=String(e.code||e.name);const detail=/^[a-zA-Z0-9_.-]{1,48}$/.test(reason)?reason:'UNKNOWN';return {code:code+'_'+detail,error:'共享大厅连接失败（'+code+'_'+detail+'）'}
 }
}
