// Use integer pixels and an intact quiet area, even on low-DPI phones.
// QR payloads are restricted to canonical ASCII links in entry.js.
import {create} from 'qrcode/lib/core/qrcode.js'
export function drawCode(surface,url){
 const bytes=Uint8Array.from(url.split(''),c=>c.charCodeAt(0))
 const {modules}=create([{data:bytes,mode:'byte'}],{errorCorrectionLevel:'M'})
 const scale=9,quiet=4
 surface.width=surface.height=(modules.size+2*quiet)*scale
 const ctx=surface.getContext('2d')
 ctx.fillStyle='#ffffff'
 ctx.fillRect(0,0,surface.width,surface.height)
 ctx.fillStyle='#0c121d'
 for(let y=0;y<modules.size;y++)for(let x=0;x<modules.size;x++){
  if(modules.get(y,x))ctx.fillRect((x+quiet)*scale,(y+quiet)*scale,scale,scale)
 }
 return surface.toDataURL('image/png')
}
