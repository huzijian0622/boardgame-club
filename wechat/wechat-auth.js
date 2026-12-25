// Same HTTPS exchange as CloudBase signInWithOpenId({useWxCloud:false}).
// Each login starts with a fresh WeChat code. Only CloudBase exchanges it.
// WeChat tokens live in this app instance, never Page.data or persistent storage.
const {post,failure}=require('./transport')

module.exports=function createWechatAuth(env,appId){
 const base='https://'+env+'.api.tcloudbasegateway.com'
 const auth=(path,body)=>post(base+'/auth/v1/'+path+'?client_id='+env,body)
 let session=null
 function loginCode(){
  return new Promise((resolve,reject)=>{
   const fail=()=>reject(failure('无法获取微信登录凭证，请重新打开小程序（WX_LOGIN）'))
   if(!wx.login||!wx.request)return fail()
   try{
    wx.login({timeout:10000,success:r=>r?.code?resolve(r.code):fail(),fail})
   }catch{fail()}
  })
 }
 async function authorize(){
  const code=await loginCode()
  const grant=await auth('provider/token',{
   provider_id:appId,provider_code:code,provider_params:{provider_code_type:'open_id',appid:appId}
  })
  if(typeof grant.provider_token!=='string'||!grant.provider_token)throw failure('未收到微信验证结果（WX_GRANT）')
  const account=await auth('signin/with/provider',{provider_token:grant.provider_token})
  if(typeof account.access_token!=='string'||!account.access_token)throw failure('未收到微信登录凭证（WX_SESSION）')
  return {access:account.access_token,until:Date.now()+1000*(Number(account.expires_in)||3600)}
 }
 function revoke(current){
  if(current?.access)auth('revoke',{token:current.access}).catch(()=>{})
 }
 function logout(){
  const last=session
  session=null
  revoke(last)
 }
 async function bind(email){
  // A fresh WeChat proof is required even with an active email session.
  if(!email.active())throw failure('请先用社员邮箱登录')
  const current=await authorize()
  try{
   const result=await email.sync({type:'wx.link'},undefined,current.access)
   if(!result.me?.wechatLinked)throw failure('未确认绑定，请稍后刷新')
   return result
  }finally{revoke(current)}
 }
 async function sync(action,revision,retry=true){
  try{
   if(!session||session.until<=Date.now()+30000)session=await authorize()
   const input={channel:'wechat-http',client:'club-v3',wechatProof:session.access}
   if(action)input.action=action
   else if(revision)input.revision=revision
   else input.action={type:'wx.login'}
   const result=await post(base+'/v1/functions/boardclubV2',input,session.access)
   if(result.error){
    if(!result.code&&typeof result.error==='string'&&result.error.length<120)throw failure(result.error)
    throw failure('微信暂时无法读取社员信息，请稍后再试（WX_SYNC）')
   }
   if(result.unchanged&&revision&&!action)return result
   if(!result.me&&['unbound','pending'].includes(result.status))return result
   if(!result.me||result.me.admin!==false||result.me.wechat||result.members||
      !Array.isArray(result.games)||!Array.isArray(result.events))throw failure('请检查桌游社云函数版本（WX_RESPONSE）')
   return result
  }catch(e){
   if(e.kind==='expired'||e.kind==='wxExpired'){
    session=null
    // Only reads can be retried. A booking may already have reached the server.
    if(!action&&retry)return sync(undefined,undefined,false)
    throw failure('微信登录已过期，请重新登录','expired')
   }
   throw e
  }
 }
 // WeChat authentication is only for the protected HTTPS transport here.
 // Never call wx.login's member enrollment route or reuse a member session.
 async function review(account,password){
  const current=await authorize()
  try{
   const result=await post(base+'/v1/functions/boardclubV2',{
    channel:'review',client:'club-v3',account,password
   },current.access)
   if(result.code==='REVIEW_DENIED')throw failure('测试账号或密码有误，请检查大小写')
   if(result.code==='REVIEW_LIMIT')throw failure('尝试过于频繁，请稍等一分钟')
   if(result.practice!==true||result.schema!==1||result.error||result.me)
    throw failure('测试登录暂不可用，请稍后重试')
  }catch(e){
   if(e.kind==='expired')throw failure('微信验证已失效，请重新点击进入测试大厅')
   throw e
  }finally{revoke(current)}
 }
 return {sync,bind,logout,review}
}
