// Generated from src/room-client.js
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/room-client.js
var room_client_exports = {};
__export(room_client_exports, {
  client: () => client
});
module.exports = __toCommonJS(room_client_exports);

// src/entry.js
var home = "https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com/";
var scanBase = home + "join.html";
var functionURL = "https://insufficient-quail-d2c4637511257.api.tcloudbasegateway.com/v1/functions/boardclubV2";
var configURL = home + "invitation-client.json";
function isRoom(key) {
  return typeof key === "string" && /^r1[A-Za-z0-9_-]{22}$/.test(key);
}
function roomTitle(card) {
  return card.when + " " + card.form.time + "｜《" + card.game.name + "》" + card.form.cap + " 人局，来占座";
}
function seatView(state) {
  const mine = state.seats.find((s) => s.mine);
  const remaining = state.capacity - state.seats.length;
  return {
    mine: (mine == null ? void 0 : mine.name) || "",
    host: !!(mine == null ? void 0 : mine.host),
    remaining,
    full: remaining === 0,
    label: state.cancelled ? "本局已取消" : state.closed ? "报名已截止" : remaining === 0 ? "已满员" : remaining + " 个空位",
    slots: state.seats.concat(Array.from({ length: remaining }, () => ({ name: "" }))).map((s, i) => ({ ...s, no: i + 1 }))
  };
}

// src/data.js
var cats = ["全部", "策略", "聚会", "推理", "休闲", "合作"];
var levels = ["入门", "进阶", "硬核"];
var day = 864e5;
var list = [
  [0, "卡坦岛", "Catan", 1, 3, 4, 90, 0, "在富饶的海岛上拓荒，收集资源、修路建村。试着用一只羊换到你最需要的那块砖。"],
  [1, "阿瓦隆", "The Resistance: Avalon", 3, 5, 10, 60, 0, "圆桌之上，忠诚与背叛只隔着一次投票。观察发言和组队记录，找出藏在骑士中的爪牙。"],
  [12, "猎巫镇", "Salem 1692", 3, 4, 12, 30, 1, "1692 年的塞勒姆，谁才是真正的女巫？积累指控，翻开嫌疑人的身份牌。阴谋牌一出，连刚刚洗清嫌疑的同伴都可能变成女巫。"],
  [13, "狼人杀", "Werewolf", 3, 6, 18, 45, 0, "夜晚闭眼，天亮发言。村民从发言和投票中寻找破绽，狼人则要让自己的故事经得起推敲。组局时可以在说明里写明角色配置和主持方式。"],
  [14, "箱庭喵喵", "", null, null, null, null, null, "开局前请根据手边的游戏盒确认人数和时长，生成邀请卡时可以自己填写。"],
  [15, "富饶之城", "Citadels", 1, null, null, null, null, "每轮秘密选择角色，利用不同的能力收集金币、建造城区。猜猜谁选了国王，又有谁正盯着你的钱袋？", ["荣耀之城", "富饒之城"]],
  [16, "我是大老板", "I'm the Boss!", 2, 3, 6, 60, 1, "谈成一笔生意，需要几位投资人点头。你打算怎么分红？小心，坐在对面的伙伴随时可能抢走老板的位子。"]
];
var library = list.map(([id, name, en, category, min, max, minutes, level, desc, aliases]) => ({
  id: "g" + id,
  name,
  en,
  category,
  min,
  max,
  minutes,
  level,
  desc,
  art: "/" + id + ".webp",
  ...aliases ? { aliases } : {},
  ...minutes == null ? { pending: true } : {}
}));

// src/invite.js
var places = ["群内确认", "社团活动室", "桌游馆", "咖啡馆"];
var games = library.map((g) => ({
  ...g,
  tag: cats[g.category] || "待确认",
  difficulty: levels[g.level] || "待确认",
  players: g.pending ? "人数待确认" : g.min + "–" + g.max + " 人",
  length: g.pending ? "时长待确认" : g.minutes + " 分钟",
  image: "/assets/" + g.art.slice(1, -5) + ".jpg"
}));
var categories = ["全部", ...[...cats.slice(1), "待确认"].filter((c) => games.some((g) => g.tag === c))];
var durations = [30, 45, 60, 90, 120, 150, 180, 210, 240, 300, 360];
var week = "日一二三四五六";
var offset = 8 * 36e5;
var dateOf = (ms) => new Date(ms + offset).toISOString().slice(0, 10);
var clockOf = (ms) => new Date(ms + offset).toISOString().slice(11, 16);
function seats(game) {
  const min = game.min || 2;
  return Array.from({ length: (game.max || 30) - min + 1 }, (_, i) => min + i);
}
function check(form, now, received) {
  const { gid, date, time, cap, minutes, place } = form;
  const game = games.find((g) => g.id === gid);
  if (!game) return { error: "请选择桌游" };
  if (!/^20\d\d-\d\d-\d\d$/.test(date) || !/^\d\d:\d\d$/.test(time)) return { error: "请填写日期和开局时间" };
  const [y, m, d] = date.split("-").map(Number), [h, t] = time.split(":").map(Number);
  const start = Date.UTC(y, m - 1, d, h, t) - offset;
  if (dateOf(start) !== date || clockOf(start) !== time) return { error: "日期或时间无效" };
  if (!received && start <= now) return { error: "请选择未来的开局时间" };
  if (date > dateOf(now + 366 * day)) return { error: "请选择一年以内的时间" };
  if (!seats(game).includes(cap)) return { error: "请选择包含发起人在内的总人数" };
  if (!durations.includes(minutes)) return { error: "请选择预计时长" };
  if (!Number.isInteger(place) || !places[place]) return { error: "请选择集合地点" };
  const end = start + minutes * 6e4;
  const when = m + "月" + d + "日 周" + week[new Date(start + offset).getUTCDay()];
  const span = time + " – " + (dateOf(end) !== date ? "次日 " : "") + clockOf(end);
  const token = ["v1", gid, date.replace(/-/g, ""), time.replace(":", ""), cap, minutes, place].join(".");
  return {
    token,
    form: { gid, date, time, cap, minutes, place },
    game,
    start,
    end,
    when,
    dateLabel: y + "年" + when,
    span,
    venue: places[place],
    title: when + " " + time + "｜《" + game.name + "》" + cap + " 人局，回群接龙",
    expired: start <= now,
    ended: end <= now
  };
}
function readInvite(token, now = Date.now()) {
  const invalid = { error: "邀请卡无效，请向发起人索取完整的邀请。" };
  if (typeof token !== "string" || token.length > 48) return invalid;
  const parts = /^v1\.(g\d{1,3})\.(\d{4})(\d\d)(\d\d)\.(\d\d)(\d\d)\.(\d{1,2})\.(\d{2,3})\.(\d)$/.exec(token);
  if (!parts) return invalid;
  const [, gid, y, m, d, h, t, cap, minutes, place] = parts;
  const card = check({ gid, date: [y, m, d].join("-"), time: h + ":" + t, cap: +cap, minutes: +minutes, place: +place }, now, true);
  return card.token === token ? card : invalid;
}

// src/room-client.js
var noAccess = "组局服务尚未配置好。可以先生成群聊邀请，群内接龙。";
var offline = "连接失败，请检查网络并刷新。";
function client(transport, storage) {
  let publicKey;
  async function available() {
    if (publicKey) return true;
    const settings = await transport(configURL);
    publicKey = settings == null ? void 0 : settings.key;
    return !!publicKey;
  }
  async function call(params) {
    if (!await available()) throw Error(noAccess);
    const response = await transport(functionURL, { channel: "club-room-1", ...params }, publicKey);
    if ((response == null ? void 0 : response.code) === "RULE_ONLY") return response;
    if ((response == null ? void 0 : response.error) && typeof response.error === "string" && /[\u3400-\u9fff]/.test(response.error)) {
      throw Object.assign(Error(response.error), { code: response.code });
    }
    if (!response || response.code) throw Error("暂时无法连接组局服务，请稍后刷新。");
    return response;
  }
  const prefix = "club.seat.";
  const get = (key) => storage.get(prefix + key) || "";
  function save(key, value) {
    try {
      storage.set(prefix + key, value);
      if (get(key) !== value) throw Error();
    } catch (e) {
      throw Error("无法保存本机席位，请允许设备存储后重试。");
    }
  }
  async function ticket() {
    const { secret } = await call({ op: "ticket" });
    if (!/^[a-f0-9]{48}$/.test(secret)) throw Error(offline);
    return secret;
  }
  function view(result) {
    const card = readInvite(result.token);
    if (!isRoom(result.key) || card.error || !Array.isArray(result.seats)) throw Error(offline);
    return { ...result, ...seatView(result), card: { ...card, title: roomTitle(card) } };
  }
  return {
    available,
    async create(token, name) {
      const pending = "draft." + token;
      const secret = get(pending) || await ticket();
      save(pending, secret);
      const state = view(await call({ op: "create", token, secret, name }));
      save(state.key, secret);
      storage.remove(prefix + pending);
      return state;
    },
    async update(key, op = "read", name) {
      if (!isRoom(key)) throw Error("邀请卡无效");
      let secret = get(key);
      if (op === "join" && !secret) {
        secret = await ticket();
        save(key, secret);
      }
      const state = view(await call({ op, key, secret, name }));
      if (state.key !== key) throw Error(offline);
      if (op === "leave" || state.closed) storage.remove(prefix + key);
      return state;
    },
    async code(key) {
      const result = await call({ op: "code", key });
      if (result.code === "RULE_ONLY") return null;
      if (!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(result.image)) throw Error(offline);
      return result;
    }
  };
}
