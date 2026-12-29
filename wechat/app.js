const {entryKey}=require('./pages/club/model')
// Remove old client login markers on upgrade. Never restore a session.
App({
 onLaunch(){
  for(const key of ['club.email.v1','club.wechat.signedIn','club.privacy']){
   try{wx.removeStorageSync(key)}catch{}
  }
 },
 onShow(options){
  // A share may reopen the running page without another Page.onLoad.
  this.incoming=entryKey(options?.query)
 }
})
