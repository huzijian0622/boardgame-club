import cloudbase from '@cloudbase/js-sdk'
const env=__CLUB_ENV__
const app=cloudbase.init({env,region:__CLUB_REGION__})
const auth=app.auth({persistence:'local'})
const messages={
 IDENTITY_SERVICE:'身份服务暂时无法连接，请重试。',
 AUTH:'云端返回旧版身份提示，请联系社长。',
 AUTH_CONTEXT:'无法读取云端身份。',
 SESSION_EMPTY:'登录信息已失效，请重新验证邮箱。',
 SESSION_GATEWAY:'登录服务要求重新验证邮箱。',
 AUTH_MISSING:'没有收到登录信息，请刷新页面。',
 AUTH_INPUT:'登录信息不完整，请刷新页面。',
 AUTH_GUEST:'当前为访客身份，请重新登录。',
 AUTH_UID:'身份服务未返回社员编号，请联系社长。',
 AUTH_EMAIL:'身份服务未返回邮箱，请联系社长。',
 AUTH_UNVERIFIED:'身份服务尚未确认邮箱验证状态。',
 AUTH_EXPIRED:'登录已过期，请重新验证邮箱。',
 AUTH_FORBIDDEN:'身份服务拒绝访问，请联系社长。',
 AUTH_PROVIDER:'身份服务未能验证登录信息，请联系社长。',
 DB_CONFIG:'共享大厅还没有数据库访问权限，请联系社长。',
 DB_READ:'无法读取大厅数据，请稍后重试。',
 DB_WRITE:'无法保存社员数据，请稍后重试。',
 INIT:'共享大厅启动失败，请联系社长。',
 NETWORK:'网络连接中断，请检查网络后重试。',
 TIMEOUT:'大厅响应超时，请重试。',
 FUNCTION:'无法调用共享大厅，请稍后重试。',
 RESPONSE:'大厅返回的数据异常，请联系社长。'
}
function failure(code){
 return {error:messages[code]+'（'+code+'）',code}
}
window.clubCloud={
 async hasSession(){
  const {data,error}=await auth.getSession()
  return !!(!error&&data?.session&&data.user&&!data.user.is_anonymous)
 },
 async requestCode(email){
  const {data,error}=await auth.signInWithOtp({email})
  if(error)throw error
  return async token=>{
   const response=await data.verifyOtp({token})
   if(response.error)throw response.error
  }
 },
 async logout(){
  const result=await auth.signOut()
  if(result?.error)throw result.error
 },
 async sync(action,revision,retried=false){
  let stage='SESSION'
  try{
   const login=await auth.getAccessToken()
   const accessToken=typeof login==='string'?login:login?.accessToken||login?.access_token
   if(!accessToken)return failure('SESSION_EMPTY')
   stage='FUNCTION'
   const res=await app.callFunction({name:'boardclubV2',data:{action,revision,memberProof:accessToken}})
   if(res.code&&!res.result)throw res
   stage='RESPONSE'
   const data=typeof res.result==='string'?JSON.parse(res.result):res.result
   if(data?.code==='AUTH_EXPIRED'&&!retried&&!action){
    stage='SESSION'
    const refreshed=await auth.refreshSession()
    if(!refreshed.error&&refreshed.data?.session)return this.sync(action,revision,true)
   }
   if(data?.code&&Object.prototype.hasOwnProperty.call(messages,data.code))return failure(data.code)
   if(data?.error||data?.unchanged||data?.me&&Array.isArray(data.events)&&Array.isArray(data.games))return data
   return failure('RESPONSE')
  }catch(e){
   const reason=String(e?.code)+' '+String(e?.message)
   if(/MISSING_CREDENTIALS|INVALID_CREDENTIALS|missing secretId/i.test(reason))return failure('DB_CONFIG')
   if(/NOT_LOGIN|INVALID_ACCESS_TOKEN|INVALID_REFRESH_TOKEN|TOKEN_EXPIRED|UNAUTHENTICATED|INVALID_GRANT/i.test(reason)){
    // An expired gateway token can be rejected before boardclubV2 runs.
    // Retry only a read, never a grant or another user action.
    if(stage==='FUNCTION'&&!retried&&!action){
     const refreshed=await auth.refreshSession().catch(()=>null)
     if(refreshed?.data?.session&&!refreshed.error)return this.sync(action,revision,true)
    }
    return failure('SESSION_GATEWAY')
   }
   if(/timeout|TIME_LIMIT|timed out/i.test(reason))return failure('TIMEOUT')
   if(navigator.onLine===false||/fetch failed|failed to fetch|networkerror/i.test(reason))return failure('NETWORK')
   if(stage==='SESSION')return failure('SESSION_GATEWAY')
   if(stage==='RESPONSE')return failure('RESPONSE')
   // Only show an SDK error category, never raw messages or a session token.
   const category=String(e?.code||'')
   if(/^(?:FUNCTIONS?|EXCEED|ACCESS|INVALID|PERMISSION|RESOURCE|ENV|AUTH|REQUEST|OPERATION|QUOTA|TCB|UNKNOWN|SYS)_[A-Z_]{2,42}$/.test(category)){
    return {error:messages.FUNCTION+'（'+category+'）',code:'FUNCTION'}
   }
   return failure('FUNCTION')
  }
 }
}
