# 桌游社 3.3.0 · 扫码组局

## 使用方式

选桌游，填写时间、人数、预设地点和本局昵称，点「生成邀请卡」。发起人自动占一席。网页可下载带码海报，小程序可选择「展示扫码邀请卡」截图或点「发到微信群」。接收人打开卡片或用微信扫码，核对场次，填写本局昵称并点「加入本局」。加入后可修改自己的昵称或退出，发起人可取消组局。席位每 12 秒刷新，也可手动刷新。建议发起人留存卡片，从原设备的同一端打开以管理组局。

下图使用编译后的模板和模拟数据展示加入、改名流程。

<img src="docs/room-join.jpg" width="320" alt="扫码加入"/> <img src="docs/room-rename.jpg" width="320" alt="编辑本局昵称"/>

## 开通匿名席位

1. 在腾讯云 CloudBase 环境 `insufficient-quail-d2c4637511257` 的「API Key 管理」获取**客户端 Publishable Key**。这是腾讯云设计用于前端公开访问的匿名凭证。与 [服务端 API Key](https://docs.cloudbase.net/api-reference/webv2/api-key) 不同。严禁填写管理员 API Key、SecretKey 或微信 AppSecret。
2. [GitHub → Settings → Secrets and variables → Actions](https://github.com/huzijian0622/boardgame-club/settings/secrets/actions) 新增仓库 Secret `TCB_PUBLISHABLE_KEY`。在 Actions 里重新运行 CloudBase H5。成功后前端会访问站点的 invitation-client.json 获取客户端配置。未设置时保留 3.2 的群聊邀请，无在线席位。
3. 腾讯云只需对函数 boardclubV2 的调用开放客户端匿名权限。原集合 boardclub_v2 请保持仅服务端可读写。保留函数已有的 CLOUDBASE_APIKEY，仅供云函数访问数据库。不得将它放进前端或 GitHub 的 TCB_PUBLISHABLE_KEY。
4. 在微信公众平台「开发管理 → 开发设置 → 服务器域名」的 request 合法域名中添加以下两项。若平台不允许默认托管域名，需给静态站绑定可用的 HTTPS 域名，并同步修改 src/entry.js、public/index.html 和测试配置。

```text
https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com
https://insufficient-quail-d2c4637511257.api.tcloudbasegateway.com
```

## 腾讯云拒绝匿名调用（403 ACCESS_DENIED）

先到[环境管理 → 安全管控 → OPA 策略鉴权](https://docs.cloudbase.net/envconfig/authz-opa/intro#console-entry)查看当前环境的「语法视图」。本项目使用 PostgreSQL 环境的客户端角色 `anon`，经 HTTP API 请求单个函数。无需开放数据库、修改 CAM 或重新生成 AppSecret。

**仅当自定义策略为空时**，可用下方配置。已有策略时请备份并保留原文，勿重复声明 package。若已存在命中该请求的 deny，新增 allow 不能覆盖，应由环境管理员核对该 deny 的用途，并仅在允许的范围内处理该接口的冲突。

```rego
package authz.user

allow if {
    input.cloudbase.entrypoint_type == "tcbopenapi"
    input.cloudbase.resource_type == "functions"
    input.request.method == "POST"
    input.request.path == "/v1/functions/boardclubV2"
    input.subject.auth_type == "anon"
}
```

保存后先运行 [CloudBase Runtime Configuration](https://github.com/huzijian0622/boardgame-club/actions/workflows/health.yml)，无需修改线上文件即可验证待发布的客户端配置。看到 `Room database ready` 后运行 [CloudBase H5](https://github.com/huzijian0622/boardgame-club/actions/workflows/deploy.yml)，选择 main 分支。发布会在更新云函数前检查调用权限，在上传网站前再次验证组局服务。

## 选用微信小程序码

建议使用官方小程序码。进入 CloudBase 的「云函数 → boardclubV2 → 函数配置」，保留原变量，新建 `WECHAT_APP_SECRET`，填写小程序 `wx062d164fec94d586` 的 AppSecret。不要发送到聊天、提交到仓库或填入客户端。云函数通过微信稳定令牌接口生成无限量小程序码。若微信限制来源 IP，需按平台要求使用已加入白名单的固定云函数出口。

- 体验阶段，设置 `WECHAT_CODE_VERSION=trial`（默认）。在微信开发者工具上传本版，公众平台「版本管理」中选为体验版。只有有权限的成员能扫码。预览码不能代替体验版。
- 版本审核通过并发布后，将该变量改为 `release`，保存并刷新场次，**重新生成正式码**。旧体验码不会自动变成正式码。请用非体验成员的微信号验证后再发群。
- 未配置 AppSecret 时显示普通二维码。若当前主体支持「扫普通链接二维码打开小程序」，在微信公众平台开发设置中添加规则 `https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com/join.html`，指向 `pages/club/index`。按平台要求将校验文件原样部署到指定位置，完成验证和规则发布。请确认平台接受域名与规则。规则未生效或未获支持时，普通二维码仅打开网页，可以改用小程序原生分享卡。
- 实际分享路径是 `/pages/club/index?i=场次编号`。微信码参数为 scene，普通码参数为 q。三者都只传递或指向同一场次编号，勿将座位凭证放进任何链接。

## 上传及验收

1. 在 GitHub Desktop 切到 main，Fetch origin → Pull origin。微信开发者工具打开仓库根目录，确认 miniprogramRoot 是 wechat/，清除编译缓存，重新编译。无需在开发工具中构建 npm。
2. 用 A 手机发起一局，用 B 手机在小程序完全关闭和已经打开两种状态下扫码或点击转发卡。确认昵称可改、加入仅占一席、退出后名额恢复、取消后原卡不可报名。确认实际网络环境开启了合法域名校验。
3. 测试账号项可选「无需登录账号即可使用」。本版收集用户输入的昵称、预约信息和席位，参与人能看到名单，不能沿用旧版「未采集」说明。按实际字段、平台检测及后台要求更新隐私指引，保留平台公示联系方式及联系社团负责人的说明。小程序不调用微信登录、用户资料、定位、相册或剪贴板。
4. 审核说明可写「桌游社用于浏览桌游、发起线下活动和通过邀请卡报名。无需注册登录，可用自选化名加入，持有邀请者能看到场次昵称。用户可在原设备改名、退出，发起人可取消活动。无交易。」请在组局服务可用后提交审核。
