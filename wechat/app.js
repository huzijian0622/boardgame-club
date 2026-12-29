// No account, incoming social data or automatic navigation.
App({onLaunch(){
 for(const key of ['club.email.v1','club.wechat.signedIn','club.privacy']){
  try{wx.removeStorageSync(key)}catch{}
 }
}})
