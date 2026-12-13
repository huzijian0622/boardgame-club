// Only CloudBase's authenticated profile can supply a member ID.
// Never persist or log the request credential or the profile.
export async function memberId(accessToken,env,request=fetch,deny=()=>null){
 if(typeof accessToken!=='string'||!accessToken||accessToken.length>16384||!env)return deny('AUTH_INPUT')
 const response=await request('https://'+env+'.ap-shanghai.tcb-api.tencentcloudapi.com/auth/v1/user/me',{
  headers:{Authorization:'Bearer '+accessToken,Accept:'application/json'},
  redirect:'error',signal:AbortSignal.timeout(6000)
 })
 if(response.status===401)return deny('AUTH_EXPIRED')
 if(response.status===403)return deny('AUTH_FORBIDDEN')
 if(!response.ok)throw Error('Identity provider unavailable')
 const body=await response.json()
 if(body.error||body.code&&!['0','200','SUCCESS'].includes(String(body.code))){
  const value=String(body.error||body.code)
  const code=/^[a-zA-Z_][a-zA-Z_0-9.]{1,38}$|^[0-9]{1,7}$/.test(value)?value:'UNKNOWN'
  return deny('AUTH_PROVIDER_'+code)
 }
 const profile=body.data?.sub||body.data?.uid?body.data:body
 const id=profile.sub||profile.uid
 if(profile.is_anonymous)return deny('AUTH_GUEST')
 if(typeof id!=='string'||!id)return deny('AUTH_UID')
 if(!profile.email)return deny('AUTH_EMAIL')
 if(profile.email_verified===false)return deny('AUTH_UNVERIFIED')
 return id
}
