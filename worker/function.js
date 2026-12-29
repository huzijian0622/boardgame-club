// Old installations can still call this name. Never inspect identity, load the
// previous database or accept writes. The original records stay in place.
export async function main(){
 return {code:'SERVICE_RETIRED',error:'桌游社已升级，请刷新网页或打开新版小程序。'}
}
