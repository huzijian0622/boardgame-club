// Only CloudBase's authenticated profile can supply a member ID.
// Never persist or log the request credential or the profile.
export async function memberIdentity(accessToken,authApi,deny=()=>null){
 if(typeof accessToken!=='string'||!accessToken||accessToken.length>16384)return deny('AUTH_INPUT')
 let profile
 try{
  profile=await authApi.getUserInfo({credentials:{access_token:accessToken,token_type:'Bearer'}})
 }catch(e){
  const reason=String(e.error||e.code||'')
  if(/unauthenticated|invalid_token|token_expired/i.test(reason))return deny('AUTH_EXPIRED')
  if(reason==='SDK_UPGRADE_REQUIRED')return deny('AUTH_SDK')
  return deny('AUTH_PROVIDER_'+(/^[a-zA-Z0-9_.]{1,40}$/.test(reason)?reason:e.name==='TypeError'?'TYPE':'OTHER'))
 }
 if(profile.data?.sub||profile.data?.uid)profile=profile.data
 const id=profile.sub||profile.uid
 if(profile.is_anonymous)return deny('AUTH_GUEST')
 if(typeof id!=='string'||!id)return deny('AUTH_UID')
 if(typeof profile.email!=='string'||!profile.email.trim())return deny('AUTH_EMAIL')
 const verified=profile.email_verified??profile.emailVerified
 if(verified===false||verified==='false')return deny('AUTH_UNVERIFIED')
 // Authentication can tolerate legacy profiles. Elevation requires explicit verification.
 const admin=verified===true&&profile.email.trim().toLowerCase()==='875578174@qq.com'
 return {uid:id,admin}
}
