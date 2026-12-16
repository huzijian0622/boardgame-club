const adminEmail='875578174@qq.com'
const address=p=>typeof p?.email==='string'?p.email.trim().toLowerCase():''
const subject=p=>p?.sub||p?.uid||p?.id
function unwrap(response){
 if(response?.uid||response?.sub)return response
 const body=response?.data??response
 return subject(body)?body:body?.user??body
}

// Only consider CloudBase's own top-level, email-specific proof. Generic
// confirmed_at may refer to a phone. User-editable metadata is never evidence.
function emailProof(profile){
 const flags=[profile.email_verified,profile.emailVerified].filter(value=>value!=null)
 if(flags.some(value=>value===false||value==='false'))return false
 if(flags.length)return flags.every(value=>value===true||value==='true')?true:null
 const at=profile.email_confirmed_at
 if(typeof at!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(at))return null
 const time=Date.parse(at)
 return time>0&&time<=Date.now()?true:null
}

// Only CloudBase's authenticated profile can supply a member ID.
// Never persist or log the request credential or the profile.
export async function memberIdentity(accessToken,authApi,deny=()=>null){
 if(typeof accessToken!=='string'||!accessToken||accessToken.length>16384)return deny('AUTH_INPUT')
 const credentials={access_token:accessToken,token_type:'Bearer'}
 let profile
 try{
  profile=unwrap(await authApi.getUserInfo({credentials}))
 }catch(e){
  const reason=String(e.error||e.code||'')
  if(/unauthenticated|invalid_token|token_expired/i.test(reason))return deny('AUTH_EXPIRED')
  if(reason==='SDK_UPGRADE_REQUIRED')return deny('AUTH_SDK')
  return deny('AUTH_PROVIDER_'+(/^[a-zA-Z0-9_.]{1,40}$/.test(reason)?reason:e.name==='TypeError'?'TYPE':'OTHER'))
 }
 const id=profile?.sub||profile?.uid
 if(profile?.is_anonymous)return deny('AUTH_GUEST')
 if(typeof id!=='string'||!id)return deny('AUTH_UID')
 if(!address(profile))return deny('AUTH_EMAIL')
 let verified=emailProof(profile)
 if(verified===false)return deny('AUTH_UNVERIFIED')
 // v1 can omit verification. Recheck the same server-authenticated subject
 // using v2, without trusting the browser or changing an existing member ID.
 if(address(profile)===adminEmail&&verified===null){
  try{
   const other=unwrap(await authApi.getUserInfo({version:'v2',credentials}))
   if(!other?.is_anonymous&&subject(other)===id&&address(other)===adminEmail){
    verified=emailProof(other)
   }
  }catch{
   // Keep ordinary access if the optional verification service is unavailable.
  }
 }
 if(verified===false)return deny('AUTH_UNVERIFIED')
 return {uid:id,admin:verified===true&&address(profile)===adminEmail}
}
