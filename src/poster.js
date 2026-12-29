// Share the public ticket fields only. Never add attendee names or seat credentials.
export async function poster(card,qr,art){
 const load=async src=>{
  const img=new Image()
  img.src=src
  await img.decode()
  return img
 }
 const [cover,code]=await Promise.all([load(art),load(qr.image)])
 const canvas=document.createElement('canvas')
 canvas.width=900;canvas.height=1260
 const c=canvas.getContext('2d')
 const lime='#c1fa54',blue='#b5c8dd',white='#f5f8ff'
 function type(str,x,y,size,color=white,bold=600){
  c.fillStyle=color
  c.font=bold+' '+size+'px "PingFang SC","Microsoft YaHei",sans-serif'
  c.fillText(str,x,y)
 }
 function rect(x,y,w,h,r,color){
  c.fillStyle=color;c.beginPath()
  if(c.roundRect)c.roundRect(x,y,w,h,r)
  else c.rect(x,y,w,h)
  c.fill()
 }
 rect(0,0,900,1260,0,'#0c121d')
 const dw=900,dh=500
 const scale=Math.max(dw/cover.width,dh/cover.height)
 const sw=dw/scale,sh=dh/scale
 c.drawImage(cover,(cover.width-sw)/2,(cover.height-sh)/2,sw,sh,0,0,dw,dh)
 const shade=c.createLinearGradient(0,0,0,500)
 shade.addColorStop(0,'#0c121d55');shade.addColorStop(.36,'#0c121d18');shade.addColorStop(1,'#0c121d')
 rect(0,0,900,500,0,shade)
 rect(52,48,300,68,34,lime)
 type('桌游社   /   邀请卡',82,94,30,'#162117',750)
 type(card.game.name,52,436,86,white,850)
 type(card.dateLabel,56,548,48)
 type(card.span,56,616,43,lime,750)
 type('北京时间',620,614,32,blue,400)
 type(card.venue+'   ·   '+card.form.cap+' 人局   ·   '+card.form.minutes+' 分钟',56,700,37)
 c.strokeStyle='#415167';c.lineWidth=2;c.setLineDash([10,10]);c.beginPath();c.moveTo(56,766);c.lineTo(844,766);c.stroke()
 rect(54,830,360,360,22,'white')
 c.imageSmoothingEnabled=qr.version!=='rule'
 c.drawImage(code,64,840,340,340)
 type('一起来玩吧',464,932,54,lime,800)
 type(qr.version==='rule'?'微信扫码查看邀请':'微信扫码加入本局',464,1014,38)
 type(qr.version==='trial'?'仅限体验成员':qr.version==='rule'?'普通链接二维码':'小程序内确认席位',464,1080,30,blue,400)
 type('BOARD GAME CLUB',466,1170,23,blue,550)
 return canvas.toDataURL('image/png')
}
