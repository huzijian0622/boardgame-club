import cloudbase from '@cloudbase/js-sdk'
const env=__CLUB_ENV__
const app=cloudbase.init({env,region:__CLUB_REGION__})
const auth=app.auth({persistence:'local'})
window.clubCloud={
 async requestCode(email){
  const {data,error}=await auth.signInWithOtp({email})
  if(error)throw error
  return async token=>{
   const response=await data.verifyOtp({token})
   if(response.error)throw response.error
  }
 },
 async logout(){await auth.signOut()},
 async sync(action,revision){
  const {result}=await app.callFunction({name:'boardclubV2',data:{action,revision}})
  return result
 }
}
