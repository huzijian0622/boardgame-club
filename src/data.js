export const cats=['全部','策略','聚会','推理','休闲','合作']
export const levels=['入门','进阶','硬核']
export const day=86400000
export const playReward=20
export const winReward=40
export const prizes=[
 {id:'coffee',kind:'折扣券',name:'森林咖啡 8 折券',cost:20,stock:8,desc:'到店点单时出示兑换记录。演示券不会产生真实优惠。'},
 {id:'seat',kind:'折扣券',name:'组局位费立减券',cost:30,stock:6,desc:'下一场组局位费减 10 元，仅在本机演示。'},
 {id:'late',kind:'折扣券',name:'迟到免责券',cost:15,stock:10,desc:'迟到 15 分钟内不记缺席。'},
 {id:'badge',kind:'周边',name:'桌游社金属徽章',cost:40,stock:4,desc:'限定徽章，到店领取。演示库存。'},
 {id:'g0',kind:'桌游',name:'《卡坦岛》奖品',cost:80,stock:2,gid:'g0',desc:'用铜币兑换社内流转的一盒卡坦岛，不是从仓库购买。'},
 {id:'g2',kind:'桌游',name:'《展翅翱翔》奖品',cost:120,stock:1,gid:'g2',desc:'参与奖励兑换，到店核销后领取。'},
 {id:'g4',kind:'桌游',name:'《璀璨宝石》奖品',cost:60,stock:2,gid:'g4',desc:'奖品桌游，与仓库里的可预约副本无关。'},
 {id:'g10',kind:'桌游',name:'《车票之旅》奖品',cost:70,stock:2,gid:'g10',desc:'铜币兑奖，不进入购物车。'}
]
export const dateKey=t=>new Date(t+28800000).toISOString().slice(0,10)
export const timeAt=(date,time)=>Date.parse(date+'T'+time+':00+08:00')
const list=[
 ['卡坦岛','Catan',1,3,4,90,0,'在富饶的海岛上拓荒，收集资源、修路建村。试着用一只羊换到你最需要的那块砖。'],
 ['阿瓦隆','The Resistance: Avalon',3,5,10,60,0,'圆桌之上，忠诚与背叛只隔着一次投票。观察发言和组队记录，找出藏在骑士中的爪牙。'],
 ['展翅翱翔','Wingspan',1,1,5,75,1,'吸引鸟儿栖息在不同生境，觅食、产卵，再让鸟类能力彼此配合，打造自己的自然保护区。'],
 ['妙语说书人','Dixit',2,3,6,45,0,'用一句话、一段旋律或一个动作描述梦境般的插画。让一部分朋友猜中你的牌，看看谁和你最有默契。'],
 ['璀璨宝石','Splendor',4,2,4,30,0,'收集宝石，购入矿场与商铺，建立能让贵族登门拜访的商业网络。'],
 ['方舟动物园','Ark Nova',1,1,4,150,2,'规划园区、引入动物、参与保育计划。在五种行动中巧妙安排节奏，建造兼顾吸引力和保护价值的动物园。'],
 ['羊驼牌','LAMA',2,2,6,20,0,'在跟牌、摸牌和退出之间做决定。尽快打光手牌，小心别让羊驼留到最后。'],
 ['福尔摩斯探案集','Sherlock Holmes Consulting Detective',5,1,8,120,1,'组队走进伦敦街巷，通过报纸、地图和访问记录拼出真相，用尽量少的线索破解谜案。'],
 ['殖民火星','Terraforming Mars',1,1,5,150,2,'经营企业、建设城市、改造气候，让红色星球逐渐适宜人类生活。'],
 ['花火','Hanabi',5,2,5,30,0,'你只能看见队友手中的牌。通过有限的提示与大家合作，让五色烟花依次绽放。'],
 ['车票之旅','Ticket to Ride',4,2,5,60,0,'收集彩色车厢牌，抢先铺设铁路线，串起任务票上的城市，体验横跨大陆的旅行。'],
 ['仙境幽谷','Everdell',1,1,4,90,1,'追随四季变化派出森林居民，收集枝条、浆果和树脂，在古树下建造繁荣的林间小镇。'],
 ['猎巫镇','Salem 1692',3,4,12,30,1,'1692 年的塞勒姆，谁才是真正的女巫？积累指控，翻开嫌疑人的身份牌。阴谋牌一出，连刚刚洗清嫌疑的同伴都可能变成女巫。'],
 ['狼人杀','Werewolf',3,6,18,45,0,'夜晚闭眼，天亮发言。村民从发言和投票中寻找破绽，狼人则要让自己的故事经得起推敲。组局时可以在说明里写明角色配置和主持方式。']
]
export const library=list.map(([name,en,category,min,max,minutes,level,desc],i)=>({id:'g'+i,name,en,category,min,max,minutes,level,desc,art:'/'+i+'.webp'}))
// Only backfill these additions. A club may have recorded its own copy under
// another ID, already referenced by bookings and subscriptions.
const additions=library.filter(g=>g.id==='g12'||g.id==='g13')
export function addMissingGames(games){
 const key=name=>String(name).normalize('NFKC').replace(/\s+/g,'').toLowerCase()
 const missing=additions.filter(g=>!games.some(item=>item.id===g.id||key(item.name)===key(g.name)))
 games.push(...missing)
 return missing.length
}
export const nicknames=['橘子汽水','阿北','林小雨','小鹿','豆包','茶茶','七喜','海盐','小熊','小满','三文鱼','阿布']
export function seed(owner, now=Date.now()){
 const members={}
 nicknames.forEach((name,i)=>members['s'+i]={name,av:i,subs:[],notes:[]})
 const dates=[
 [0,1,'19:00','积木桌游馆 · A01 桌',3,4,120,'第一次来玩也欢迎！开局前会带大家熟悉交易和建设规则。'],
 [1,2,'19:30','圆桌俱乐部 · 2 号包间',6,8,120,'经典八人配置，友好发言，玩两到三轮。'],
 [2,3,'14:00','森林咖啡 · 靠窗长桌',2,5,90,'基础版，边喝咖啡边观鸟。新朋友可以提前十分钟来听讲解。'],
 [3,4,'18:30','积木桌游馆 · B02 桌',4,6,60,'准备好你的脑洞，带上喜欢的故事。'],
 [5,5,'13:30','圆桌俱乐部 · 3 号包间',4,4,180,'请提前了解基础规则，预留三个小时。'],
 [4,5,'16:00','森林咖啡 · 露台',2,4,60,'新手友好，会讲规则，欢迎来玩。'],
 [7,6,'14:30','积木桌游馆 · A03 桌',3,6,150,'初次调查，大家一起来解开谜题。'],
 [6,6,'19:30','圆桌俱乐部 · 1 号包间',3,6,60,'轻松聚会，快乐至上。'],
 [10,7,'15:00','森林咖啡 · 靠窗长桌',2,5,90,'一起开启一场铁路旅行。']]
 const events=dates.map(([n,d,t,place,total,cap,duration,note],i)=>({id:'demo'+i,gid:'g'+n,start:timeAt(dateKey(now+d*day),t),place,cap,duration,note,demo:true,players:Array.from({length:total},(_,j)=>'s'+((1+i*3+j)%12))}))
 return {owner,members,games:library.slice(),events}
}
