// CloudBase Auth v1 over HTTPS, following signInWithOtp({options:{shouldCreateUser:false}}).
// Never put session credentials, verification tickets or raw SDK errors into Page.data or logs.
const key='club.email.v1'
const text=value=>typeof value==='string'&&value.length>0
const {failure,post,expired}=require('./transport')

// Only use encrypted asynchronous storage. Older clients keep the session in memory.
function storage(method,data){
 return new Promise(resolve=>{
  try{
   if(!wx.canIUse?.('setStorage.object.encrypt'))return resolve()
   wx[method]({key,encrypt:true,...(data?{data}:{}),success:r=>resolve(r?.data),fail:()=>resolve()})
  }catch{resolve()}
 })
}

module.exports=function emailClient(env){
 const base='https://'+env+'.api.tcloudbasegateway.com'
 const auth=(path,body)=>post(base+'/auth/v1/'+path+'?client_id='+env,body)
 let session=null,ticket=null
 async function save(result){
  if(!text(result?.access_token))throw failure(expired,'expired')
  const seconds=Math.max(1,Number(result.expires_in)||3600)
  session={access:result.access_token,refresh:result.refresh_token||session?.refresh||'',until:Date.now()+seconds*1000}
  try{wx.removeStorageSync(key)}catch{}
  await storage('setStorage',session)
 }
 function clear(){
  session=null
  ticket=null
  try{wx.removeStorageSync(key)}catch{}
 }
 async function refresh(){
  if(!session?.refresh)throw failure(expired,'expired')
  await save(await auth('token',{client_id:env,client_secret:'',grant_type:'refresh_token',refresh_token:session.refresh}))
 }
 async function sync(action,revision,wechatProof){
  try{
   if(!session)throw failure(expired,'expired')
   if(session.until<Date.now()+30000)await refresh()
   const send=()=>post(base+'/v1/functions/boardclubV2',{
    channel:'mini-email',memberProof:session.access,action,revision,...(wechatProof?{wechatProof}:{})
   },session.access)
   let result
   try{result=await send()}
   catch(e){
    // Never replay a booking or any other write after a failed response.
    if(action||e.kind!=='expired')throw e
    await refresh()
    result=await send()
   }
   if(result.error){
    if(!result.code&&typeof result.error==='string'&&result.error.length<120)throw failure(result.error)
    throw failure('暂时无法读取社员信息，请稍后重试')
   }
   if(result.unchanged&&revision&&!action)return result
   if(!result.me||result.me.admin!==false||result.me.wechat||result.members||
      !Array.isArray(result.games)||!Array.isArray(result.events))throw failure('请检查桌游社云函数是否已更新')
   return result
  }catch(e){
   if(e.kind==='expired'||e.kind==='member')clear()
   throw e
  }
 }
 return {
  active:()=>!!session,
  async restore(){
   if(!session){
    const saved=await storage('getStorage')
    if(text(saved?.access)&&Number.isFinite(saved.until))session=saved
   }
   return !!session
  },
  async send(email){
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw failure('请填写有效的社员邮箱')
   const r=await auth('verification',{email,usage:'email',target:'USER'})
   if(!text(r.verification_id)||r.is_user===false)throw failure('请使用网页端已经注册的社员邮箱')
   ticket={email,id:r.verification_id}
  },
  reset(){ticket=null},
  async verify(code){
   if(!ticket)throw failure('请重新发送验证码')
   if(!/^[0-9]{4,10}$/.test(code))throw failure('请填写邮件中的数字验证码')
   const {email,id}=ticket
   const r=await auth('verification/verify',{verification_id:id,verification_code:code})
   if(!text(r.verification_token))throw failure('验证码无效或已过期')
   const account=await auth('signin',{username:email,verification_token:r.verification_token})
   ticket=null
   await save(account)
  },
  sync,
  logout(){
   const token=session?.access
   clear()
   if(token)auth('revoke',{token}).catch(()=>{})
  }
 }
}
