import {memberIdentity,verifiedProfile} from './identity.js'
import {Auth} from '@cloudbase/js-sdk/oauth'
import sdk from '@cloudbase/node-sdk'
import {webcrypto,createHash} from 'node:crypto'
import {applyLibrary} from './library.js'
import {shared} from './shared.js'
import {configured,wechatKey,providerKey} from './wechat.js'
import wechat from '../wechat/settings.js'
globalThis.crypto??=webcrypto
const env='insufficient-quail-d2c4637511257'
async function authRead(path,accessToken){
 const response=await fetch('https://'+env+'.api.tcloudbasegateway.com/auth'+path,{
  headers:{Authorization:'Bearer '+accessToken,'X-SDK-Version':'@cloudbase/js-sdk/'+sdk.version},
  redirect:'error',signal:AbortSignal.timeout(6500)
 })
 const data=await response.json()
 if(!response.ok||data.code||data.error)throw {error:data.error||data.code||'HTTP_'+response.status}
 return data
}
const profiles=new Auth({env,clientId:env,request:async(path,options)=>{
 const credentials=await options.getCredentials()
 return authRead(path,credentials.access_token)
}})

async function verifyWechat(proof){
 let expired=false
 const verified=await verifiedProfile(proof,profiles,code=>{expired=code==='AUTH_EXPIRED';return null})
 if(!verified)return {code:expired?'WX_EXPIRED':'WX_PROOF',error:'无法验证微信登录，请重新登录微信'}
 const {profile}=verified
 let key=providerKey(profile,wechat.appId)
 if(!key&&profile.open_id&&!profile.providers?.length&&!profile.identities?.length){
  // Some versions return the bindings separately from the user profile.
  const list=await authRead('/v1/user/provider',proof)
  const providers=Array.isArray(list?.data)?list.data.filter(p=>p?.bind===true):[]
  key=providerKey({providers,open_id:profile.open_id},wechat.appId)
 }
 return key?{key}:{code:'WX_PROVIDER',error:'未核实当前小程序的微信身份，请检查微信小程序登录方式'}
}

// Depending on the runtime CloudBase supplies a parsed object, JSON text,
// or the legacy semicolon-delimited environ. Only the platform's second
// argument and its SDK-injected identity are trusted, never the event body.
function runtimeIdentity(context){
 const raw=context?.environment||context?.environ
 if(!raw)return sdk.getCloudbaseContext()
 let fields=raw
 if(typeof raw==='string'){
  if(raw.trimStart().startsWith('{')){
   try{fields=JSON.parse(raw)}catch{return {}}
  }else if(/^[A-Za-z_][A-Za-z0-9_]*=/.test(raw)){
   return sdk.getCloudbaseContext({environ:raw})
  }else return {}
 }
 if(!fields||typeof fields!=='object'||Array.isArray(fields))return {}
 // Never combine partial identifiers from two sources.
 if(['WX_OPENID','WX_APPID','TCB_UUID','TCB_ISANONYMOUS_USER','LOGINTYPE'].some(key=>Object.hasOwn(fields,key)))return fields
 return sdk.getCloudbaseContext()
}

export async function main(event,context){
 // The invocation context is supplied by CloudBase. Never accept identities from event data.
 let stage='INIT'
 try{

  // A deploy capability only runs the fixed catalog transition. It cannot
  // supply an identity, access a member view or perform any client action.
  const rollout=typeof __CLUB_ACTIVATION__==='undefined'?null:__CLUB_ACTIVATION__
  const activation=rollout&&Date.now()<rollout.until&&typeof event?.activate==='string'&&
   event.activate.length===64&&createHash('sha256').update(event.activate).digest('hex')===rollout.digest
  let uid,admin=false,reason='AUTH_MISSING',miniKey=null,linkKey=null,canLink=false
  const fullMini=event?.client==='club-v3'
  const fromWechat=event?.channel==='wechat'
  const miniEmail=event?.channel==='mini-email'
  const viaWechatAuth=event?.channel==='wechat-http'
  if(activation){
   stage='LIBRARY'
  }else if(viaWechatAuth){
   if(event.memberProof)return {code:'WX_PROOF',error:'请使用微信登录'}
   stage='WX_IDENTITY'
   const wxIdentity=await verifyWechat(event.wechatProof)
   if(!wxIdentity.key)return wxIdentity
   miniKey=wxIdentity.key
  }else if(miniEmail||(event?.memberProof&&!fromWechat)){
   // Email clients must prove their CloudBase identity, even with a runtime UID.
   stage='IDENTITY_SERVICE'
   const identity=await memberIdentity(event.memberProof,profiles,code=>{reason=code;return null})
   uid=identity?.uid
   admin=(!miniEmail||fullMini)&&identity?.admin===true
   canLink=(!miniEmail||fullMini)&&!!uid&&configured(wechat.appId)
   if(miniEmail&&uid&&event.action?.type==='wx.link'){
    stage='WX_IDENTITY'
    const wxIdentity=await verifyWechat(event.wechatProof)
    if(!wxIdentity.key)return wxIdentity
    linkKey=wxIdentity.key
   }
  }else{
   stage='AUTH_CONTEXT'
   const runtime=runtimeIdentity(context)
   if(fromWechat||runtime.WX_OPENID||runtime.WX_APPID){
    miniKey=wechatKey(runtime,wechat.appId)
    if(!miniKey||event?.memberProof){
     console.warn('boardclubV2 native login rejected',!runtime.WX_APPID?'NO_APPID':!runtime.WX_OPENID?'NO_OPENID':'ORIGIN')
     return {code:'WX_ORIGIN',error:'微信身份未确认，请检查小程序 AppID 和云环境关联。（WX_ORIGIN）'}
    }
    if(event?.action?.type==='wx.login')console.info('boardclubV2 native login accepted')
   }else if(String(runtime.TCB_ISANONYMOUS_USER)==='true'||runtime.LOGINTYPE==='ANONYMOUS')reason='AUTH_GUEST'
   else if(typeof runtime.TCB_UUID==='string')uid=runtime.TCB_UUID
  }
  if(!activation&&!uid&&!miniKey){
   console.warn('boardclubV2 identity',reason)
   return {error:'无法确认当前登录身份（'+reason+'）',code:reason}
  }
  if(process.env.TCB_ENV&&!process.env.SCF_NAMESPACE&&!process.env.CLOUDBASE_APIKEY)
   return {error:'共享大厅尚未配置数据库访问权限，请联系社长。',code:'DB_CONFIG'}
  stage='DB_READ'
  const endpoint='https://'+env+'.api.tcloudbasegateway.com/v1/database/instances/(default)/databases/(default)/collections/boardclub_v2/documents'
  async function documents(method,body){
   const query=method==='GET'?'?limit=1&query='+encodeURIComponent(JSON.stringify({_id:{$in:['club']}})):''
   const response=await fetch(endpoint+query,{method,redirect:'error',signal:AbortSignal.timeout(6000),
    headers:{Authorization:'Bearer '+process.env.CLOUDBASE_APIKEY,'Content-Type':'application/json','X-SDK-Version':'@cloudbase/js-sdk/'+sdk.version},
    body:body?JSON.stringify(body):undefined})
   const result=await response.json()
   if(!response.ok||result.error||result.code)throw {code:result.code||result.error||'HTTP_'+response.status}
   return result
  }
  const store={
   async read(){
    stage='DB_READ'
    const result=await documents('GET')
    const rows=result.list??result.data??result.documents??(result.list===null?[]:undefined)
    if(!Array.isArray(rows))throw {code:'FORMAT'}
    const row=rows[0]
    if(!row)return
    const rev=Number(row.rev?.$numberInt??row.rev)
    if(!Number.isSafeInteger(rev)||rev<1||typeof row.payload!=='string')throw {code:'ROW'}
    return {rev,payload:row.payload}
   },
   async save(rev,next){
    stage='DB_WRITE'
    const data={...next,rev:{$numberInt:String(next.rev)}}
    if(rev)return (await documents('PATCH',{query:{_id:'club',rev:{$numberInt:String(rev)}},data:{$set:data},multi:true,upsert:false,replaceMode:false})).updated===1
    try{await documents('POST',{data:[{_id:'club',...data}]});return true}
    catch(e){
     if(await this.read())return false
     stage='DB_WRITE'
     throw e
    }
   }
  }
  if(activation)return await applyLibrary(store)
  const input=miniKey&&event?.action?.type==='wx.login'?{}:event
  return await shared(store,{uid,admin,miniKey,linkKey,canLink,miniEmail,fullMini},input)
 }catch(e){
  const code=/MISSING_CREDENTIALS|INVALID_CREDENTIALS|missing secretId/i.test(String(e.code)+' '+e.message)?'DB_CONFIG':stage
  console.error('boardclubV2',code)
  const reason=String(e.code||e.name);const detail=/^[a-zA-Z0-9_.-]{1,48}$/.test(reason)?reason:'UNKNOWN';return {code:code+'_'+detail,error:'共享大厅连接失败（'+code+'_'+detail+'）'}
 }
}
