// Only CloudBase's authenticated profile can supply a member ID.
// Never persist or log the request credential or the profile.
export async function memberId(accessToken,env,request=fetch){
 if(typeof accessToken!=='string'||!accessToken||accessToken.length>16384||!env)return null
 const response=await request('https://'+env+'.ap-shanghai.tcb-api.tencentcloudapi.com/auth/v1/user/me',{
  headers:{Authorization:'Bearer '+accessToken,Accept:'application/json'},
  redirect:'error',signal:AbortSignal.timeout(6000)
 })
 if(response.status===401||response.status===403)return null
 if(!response.ok)throw Error('Identity provider unavailable')
 const profile=await response.json()
 const id=profile.sub||profile.uid
 if(!profile.email||profile.email_verified===false||profile.is_anonymous||typeof id!=='string'||!id)return null
 return id
}
