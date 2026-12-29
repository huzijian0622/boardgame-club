export const cats=['全部','策略','聚会','推理','休闲','合作']
export const levels=['入门','进阶','硬核']
export const hero={title:'今天，',accent:'玩点啥？',invitation:'发起一局，邀请社友一起上桌。'}
export const day=86400000
// Persistent IDs and filenames must not depend on display order.
const list=[
 [0,'卡坦岛','Catan',1,3,4,90,0,'在富饶的海岛上拓荒，收集资源、修路建村。试着用一只羊换到你最需要的那块砖。'],
 [1,'阿瓦隆','The Resistance: Avalon',3,5,10,60,0,'圆桌之上，忠诚与背叛只隔着一次投票。观察发言和组队记录，找出藏在骑士中的爪牙。'],
 [12,'猎巫镇','Salem 1692',3,4,12,30,1,'1692 年的塞勒姆，谁才是真正的女巫？积累指控，翻开嫌疑人的身份牌。阴谋牌一出，连刚刚洗清嫌疑的同伴都可能变成女巫。'],
 [13,'狼人杀','Werewolf',3,6,18,45,0,'夜晚闭眼，天亮发言。村民从发言和投票中寻找破绽，狼人则要让自己的故事经得起推敲。组局时可以在说明里写明角色配置和主持方式。'],
 [14,'箱庭喵喵','',null,null,null,null,null,'开局前请根据手边的游戏盒确认人数和时长，生成邀请卡时可以自己填写。'],
 [15,'富饶之城','Citadels',1,null,null,null,null,'每轮秘密选择角色，利用不同的能力收集金币、建造城区。猜猜谁选了国王，又有谁正盯着你的钱袋？',['荣耀之城','富饒之城']],
 [16,'我是大老板',"I'm the Boss!",2,3,6,60,1,'谈成一笔生意，需要几位投资人点头。你打算怎么分红？小心，坐在对面的伙伴随时可能抢走老板的位子。']
]
export const library=list.map(([id,name,en,category,min,max,minutes,level,desc,aliases])=>({
 id:'g'+id,name,en,category,min,max,minutes,level,desc,art:'/'+id+'.webp',
 ...(aliases?{aliases}:{}),...(minutes==null?{pending:true}:{})
}))
