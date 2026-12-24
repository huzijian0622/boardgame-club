export const cats=['全部','策略','聚会','推理','休闲','合作']
export const levels=['入门','进阶','硬核']
export const hero={title:'今天，',accent:'玩点啥？',invitation:'发起一局，邀请社友一起上桌。'}
export const day=86400000
export const prizes=[
 {id:'coffee',kind:'折扣券',name:'森林咖啡 8 折券',cost:20,stock:8,desc:'到店点单时出示兑换记录。演示券不会产生真实优惠。'},
 {id:'seat',kind:'折扣券',name:'组局位费立减券',cost:30,stock:6,desc:'下一场组局位费减 10 元，仅供演示。'},
 {id:'late',kind:'折扣券',name:'迟到免责券',cost:15,stock:10,desc:'迟到 15 分钟内不记缺席。'},
 {id:'badge',kind:'周边',name:'桌游社金属徽章',cost:40,stock:4,desc:'限定徽章，到店领取。演示库存。'},
 {id:'g0',kind:'桌游',name:'《卡坦岛》奖品',cost:80,stock:2,gid:'g0',desc:'用 rc 兑换一盒社内流转的卡坦岛。'}
]
export const dateKey=t=>new Date(t+28800000).toISOString().slice(0,10)
export const timeAt=(date,time)=>Date.parse(date+'T'+time+':00+08:00')
// Persistent IDs and filenames must not depend on display order.
const list=[
 [0,'卡坦岛','Catan',1,3,4,90,0,'在富饶的海岛上拓荒，收集资源、修路建村。试着用一只羊换到你最需要的那块砖。'],
 [1,'阿瓦隆','The Resistance: Avalon',3,5,10,60,0,'圆桌之上，忠诚与背叛只隔着一次投票。观察发言和组队记录，找出藏在骑士中的爪牙。'],
 [12,'猎巫镇','Salem 1692',3,4,12,30,1,'1692 年的塞勒姆，谁才是真正的女巫？积累指控，翻开嫌疑人的身份牌。阴谋牌一出，连刚刚洗清嫌疑的同伴都可能变成女巫。'],
 [13,'狼人杀','Werewolf',3,6,18,45,0,'夜晚闭眼，天亮发言。村民从发言和投票中寻找破绽，狼人则要让自己的故事经得起推敲。组局时可以在说明里写明角色配置和主持方式。'],
 [14,'箱庭喵喵','',null,null,null,null,null,'想玩这款桌游？先订阅，有人开局时就能收到通知。组局前请和发起人确认人数和时长。'],
 [15,'富饶之城','Citadels',1,null,null,null,null,'每轮秘密选择角色，利用不同的能力收集金币、建造城区。猜猜谁选了国王，又有谁正盯着你的钱袋？',['荣耀之城','富饒之城']],
 [16,'我是大老板',"I'm the Boss!",2,3,6,60,1,'谈成一笔生意，需要几位投资人点头。你打算怎么分红？小心，坐在对面的伙伴随时可能抢走老板的位子。']
]
export const library=list.map(([id,name,en,category,min,max,minutes,level,desc,aliases])=>({
 id:'g'+id,name,en,category,min,max,minutes,level,desc,art:'/'+id+'.webp',
 ...(aliases?{aliases}:{}),...(minutes==null?{pending:true}:{})
}))
export const catalogVersion=1
export const gameKey=name=>String(name).normalize('NFKC').replace(/\s+/g,'').toLowerCase()
export const gameMatches=(game,name)=>[game.name,...(game.aliases||[])].some(n=>gameKey(n)===gameKey(name))
export const nicknames=['橘子汽水','阿北','林小雨','小鹿','豆包','茶茶','七喜','海盐','小熊','小满','三文鱼','阿布']
export function seed(owner, now=Date.now()){
 const members={}
 nicknames.forEach((name,i)=>members['s'+i]={name,av:i,subs:[],notes:[]})
 const dates=[
 [0,1,'19:00','积木桌游馆 · A01 桌',3,4,120,'第一次来玩也欢迎！开局前会带大家熟悉交易和建设规则。'],
 [1,2,'19:30','圆桌俱乐部 · 2 号包间',6,8,120,'经典八人配置，友好发言，玩两到三轮。'],
 [12,3,'14:00','森林咖啡 · 靠窗长桌',5,8,90,'开局前一起熟悉身份牌和指控规则。'],
 [13,4,'18:30','积木桌游馆 · B02 桌',8,10,120,'轻松十人局，欢迎第一次玩狼人杀的朋友。'],
 [16,5,'13:30','圆桌俱乐部 · 3 号包间',4,6,90,'谈判桌上各凭本事，开局前会先试谈一轮。']]
 const events=dates.map(([n,d,t,place,total,cap,duration,note],i)=>({id:'demo'+i,gid:'g'+n,start:timeAt(dateKey(now+d*day),t),place,cap,duration,note,demo:true,players:Array.from({length:total},(_,j)=>'s'+((1+i*3+j)%12))}))
 return {owner,members,catalogVersion,games:library.slice(),events}
}
