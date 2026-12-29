// Remove old client login markers on upgrade. Never restore a session.
App({
 onLaunch(){
  for(const key of ['club.email.v1','club.wechat.signedIn','club.privacy']){
   try{wx.removeStorageSync(key)}catch{}
  }
 },
 onShow(options){
  // A share may reopen the running page without another Page.onLoad.
  if(options?.query?.i!==undefined)this.incoming=options.query.i
  else this.incoming=undefined
 }
})
