import {createHash} from 'node:crypto'
import {functionURL} from '../src/entry.js'

// This is the same operator the club verified for rc administration. Never
// trust a client-side role, email or decoded JWT, even on the admin site.
const operatorHash='0c4d18d809231129060e3c723ab5f962d40a9d282765bd05c1953ec7856b6711'
export async function isOperator(token){
 if(typeof token!=='string'||!token||token.length>16384||/\s/.test(token))return false
 const response=await fetch(new URL('/auth/v1/user/me',functionURL),{
  headers:{Authorization:'Bearer '+token,'X-SDK-Version':'@cloudbase/js-sdk/4.2.2'},
  signal:AbortSignal.timeout(5000),redirect:'error'
 })
 if(response.status>=500||response.status===429)throw Error('IDENTITY')
 if(!response.ok)return false
 const raw=await response.json()
 if(!raw||raw.error||raw.code)return false
 const data=raw.data??raw
 const profile=data.sub||data.uid?data:data.user
 const id=profile?.sub||profile?.uid
 if(!id||typeof id!=='string'||[profile.is_anonymous,profile.isAnonymous].some(v=>[true,'true',1,'1'].includes(v)))return false
 if([profile.email_verified,profile.emailVerified].some(v=>[false,'false',0,'0'].includes(v)))return false
 return profile.email?.trim().toLowerCase()==='875578174@qq.com'&&createHash('sha256').update(id).digest('hex')===operatorHash
}
