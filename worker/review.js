import {scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import credential from './review-credential.js'

const derive=promisify(scrypt)
const deny={code:'REVIEW_DENIED',error:'测试账号或密码有误'}
const slow={code:'REVIEW_LIMIT',error:'尝试次数过多，请稍后再试'}

// The HTTPS gateway authenticates the calling client. This separate check
// grants only a local practice session, never an identity for shared().
export function createVerifier(record){
 let start=0,attempts=0,running=0
 return async event=>{
  const {account,password}=event
  if(process.env.CLUB_REVIEW_DISABLED==='true'||event.client!=='club-v3'||
     event.action!==undefined||event.memberProof||event.wechatProof||
     account!==record.account||typeof password!=='string'||password.length<8||password.length>64)return deny
  const now=Date.now()
  if(now-start>=60000){start=now;attempts=0}
  // Cap CPU and memory use per function instance, including concurrent requests.
  if(running>=2||attempts>=15)return slow
  attempts++
  running++
  try{
   const actual=await derive(password,Buffer.from(record.salt,'hex'),32,{N:32768,maxmem:67108864})
   return timingSafeEqual(actual,Buffer.from(record.digest,'hex'))?{practice:true,schema:1}:deny
  }finally{running--}
 }
}
export const verifyReview=createVerifier(credential)
