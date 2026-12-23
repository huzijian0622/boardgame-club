// The sheet is a 3 x 2 atlas. Use stable IDs for the shared collection.
export const ranks=[
 {name:'稀有',color:'#69ccff',shade:'#188de2',glint:'#c0f7ff'},
 {name:'史诗',color:'#d2a1ff',shade:'#9b49e8',glint:'#ffe0ff'},
 {name:'传说',color:'#ffbc55',shade:'#e47127',glint:'#fff4ae'},
 {name:'神话',color:'#ff98ce',shade:'#9e62f9',glint:'#8cfcff'}
]
export const originalSpirits=[
 {id:'ice-die',name:'极寒骰魔',tile:0,rank:0,cost:40,desc:'每次被扔出窗外，它都能掷出六点。'},
 {id:'jelly',name:'果冻小卒',tile:1,rank:0,cost:40,desc:'走一步，抖三下。将军只是顺便。'},
 {id:'trickster',name:'黑桃诡猫',tile:2,rank:1,cost:80,desc:'它藏起一张王牌，等你主动揭穿。'},
 {id:'raven',name:'暮影先知',tile:3,rank:1,cost:80,desc:'下一回合的秘密，藏在它的羽毛里。'},
 {id:'sun-king',name:'焰冕狮王',tile:4,rank:2,cost:160,desc:'王座只留给敢押上最后一枚筹码的人。'},
 {id:'star-fox',name:'星蚀灵狐',tile:5,rank:3,cost:300,desc:'它记得每一条你没走过的时间线。'}
].map(p=>({...p,kind:'珍藏头像',stock:1}))
export const christmasSpirit={
 id:'nailong-christmas',name:'奶龙 · 圣诞版',art:'/nailong-christmas.webp',rank:2,cost:160,
 desc:'把今晚的第一个六点，偷偷塞进你的圣诞袜。',kind:'珍藏头像',stock:1
}
export const spirits=[...originalSpirits,christmasSpirit]
export const spiritById=id=>spirits.find(p=>p.id===id)
export function spiritStyle(item){
 if(item.id===christmasSpirit.id)return {
  '--art':'url("'+clubAsset(item.art)+'")','--xy':'center','--size':'cover',
  '--jewel':'#ffdc8e','--shade':'#12745a','--glint':'#fff0bd'
 }
 const {color,shade,glint}=ranks[item.rank]
 if(item.art)return {'--art':'url("'+clubAsset(item.art)+'")','--xy':'center','--size':'cover','--jewel':color,'--shade':shade,'--glint':glint}
 return {'--art':'url("'+clubAsset('/night-spirits.webp')+'")','--xy':(item.tile%3)*50+'% '+Math.floor(item.tile/3)*100+'%',
  '--jewel':color,'--shade':shade,'--glint':glint}
}
