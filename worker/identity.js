import {createHash} from 'node:crypto'
const adminEmail='875578174@qq.com'
const address=p=>typeof p?.email==='string'?p.email.trim().toLowerCase():''
function unwrap(response){
 if(response?.uid||response?.sub)return response
 const body=response?.data??response
 return body?.sub||body?.uid?body:body?.user??body
}

// SHA-256 of the operator-confirmed CloudBase member UID. The profile's UID and
// login email must both match. A missing optional email_verified flag no longer
// removes the role from this specific account. An explicit denial still wins.
const adminUidHash='0c4d18d809231129060e3c723ab5f962d40a9d282765bd05c1953ec7856b6711'
// This hint only offers an email sign-in shortcut. It confers no role.
export const canVerifyOperator=uid=>createHash('sha256').update(uid).digest('hex')===adminUidHash
function isAdministrator(id,profile,uidHash){
 return address(profile)===adminEmail&&createHash('sha256').update(id).digest('hex')===uidHash
}

// Only CloudBase's authenticated profile can supply a member ID.
// Never persist or log the request credential or the profile.
export async function verifiedProfile(accessToken,authApi,deny=()=>null){
 if(typeof accessToken!=='string'||!accessToken||accessToken.length>16384)return deny('AUTH_INPUT')
 const credentials={access_token:accessToken,token_type:'Bearer'}
 let profile
 try{
  profile=unwrap(await authApi.getUserInfo({credentials}))
 }catch(e){
  const reason=String(e.error||e.code||'')
  if(/unauthenticated|invalid_token|token_expired|invalid_access_token|access_token_invalid|HTTP_401/i.test(reason))return deny('AUTH_EXPIRED')
  if(reason==='SDK_UPGRADE_REQUIRED')return deny('AUTH_SDK')
  return deny('AUTH_PROVIDER_'+(/^[a-zA-Z0-9_.]{1,40}$/.test(reason)?reason:e.name==='TypeError'?'TYPE':'OTHER'))
 }
 const id=profile?.sub||profile?.uid
 if(profile?.is_anonymous||profile?.isAnonymous)return deny('AUTH_GUEST')
 if(typeof id!=='string'||!id)return deny('AUTH_UID')
 return {id,profile}
}

export async function memberIdentity(accessToken,authApi,deny=()=>null,uidHash=adminUidHash){
 let reason
 const verified=await verifiedProfile(accessToken,authApi,code=>{reason=code;return null})
 if(!verified)return deny(reason)
 const {id,profile}=verified
 if(!address(profile))return deny('AUTH_EMAIL')
 if([profile.email_verified,profile.emailVerified].some(v=>v===false||v==='false'||v===0||v==='0'))
  return deny('AUTH_UNVERIFIED')
 return {uid:id,admin:isAdministrator(id,profile,uidHash)}
}
