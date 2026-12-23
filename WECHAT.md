# 桌游社 · 微信一键登录

已绑定的社员打开「大厅」，点「微信一键登录」。首次绑定只需在小程序内完成一次确认，原来的网页绑定码也能继续使用。

## 首次绑定

1. 新社员先在[网页版桌游社](https://insufficient-quail-d2c4637511257-1559374724.tcloudbaseapp.com/#lobby)完成注册。老社员直接在小程序点「邮箱验证码登录」，使用和网页相同的邮箱。
2. 打开「我的」，核对昵称、头像、rc 和预约记录。点「绑定当前微信」，核对弹窗中显示的社员名称后确认。看到「微信已绑定」即成功。
3. 点「退出登录」，然后点「微信一键登录」。确认进入原社员账号。使用其他微信或未绑定的微信时不会显示原社员资料。
4. 要换微信，请在网页端「个人设置 → 微信小程序」解除原绑定。解绑保留原账号与数据。退出登录只清除当前会话。
5. 如需使用网页绑定码，在网页头像菜单点「微信小程序 → 生成绑定码」。小程序选择「微信一键登录」，在关联页面输入 16 位绑定码。两端显示的 6 位号码一致且操作由本人发起时，在网页确认。绑定码有效期 5 分钟，重新生成会作废旧码。

## 管理员联调

小程序 AppID 为 `wx062d164fec94d586`，环境为 `insufficient-quail-d2c4637511257`，云函数为 `boardclubV2`。保留现有云环境、已关联账号和数据库。

1. 在[微信公众平台](https://mp.weixin.qq.com/)选择本小程序，进入「开发管理 → 开发设置 → 服务器域名 → 修改」，在 **request 合法域名** 追加以下域名。已有配置可跳过。

   `https://insufficient-quail-d2c4637511257.api.tcloudbasegateway.com`

2. 在[腾讯云身份认证 → 登录方式](https://tcb.cloud.tencent.com/dev?envId=insufficient-quail-d2c4637511257#/identity/login-manage)中启用该 AppID 的微信小程序 OpenID 登录，允许首次微信登录。保留邮箱验证码登录，无需打开按邮箱自动合并。所需密钥仅在官方控制台配置。微信首次登录可能创建 CloudBase 认证用户，桌游社只会关联已有社员。
3. 从 GitHub [下载代码 ZIP](https://github.com/huzijian0622/boardgame-club/archive/refs/heads/main.zip)，解压并导入完整的 `wechat` 文件夹。确认「详情 → 域名信息」中的域名，保留域名校验。无需构建 npm。重新编译并扫码预览。
4. 微信一键登录使用 `wx.login` 和 [CloudBase OpenID 的 HTTPS 模式](https://docs.cloudbase.net/api-reference/webv3/authentication#signinwithopenid)，通过云函数 HTTP API 访问原社团。原生云调用只在旧环境缺少微信登录方式时兼容使用。微信凭证仅在内存中保存，下一次打开使用新的微信临时登录码。支持加密存储的微信客户端可恢复邮箱会话。
5. 小程序提供组局、预约、候补、订阅和通知。商城及管理员发放 rc 继续使用网页版。

## 常见提示

- `WX_SETUP` 或 `WX_FIRST_LOGIN` 需要核对上面第 2 步的 AppID、登录方式和首次登录选项。账号关联检查 `MATCH` 只能确认关联关系。
- `WX_LOGIN` 表示未获得微信临时登录码。请检查项目使用的 AppID 和体验权限。
- `WX_GRANT`、`WX_SIGNIN` 或 `WX_SESSION` 表示微信授权或登录未完成。请核对身份源配置。
- `WX_PROVIDER` 表示服务端无法确认该 AppID 的微信身份，绑定不会写入。可暂用邮箱登录。
- 排查时只提供错误码和时间。不要转发验证码、绑定码、临时登录码、令牌或密钥。

## 数据与权限

- 云函数从 CloudBase 验证后的微信身份源或云函数可信运行环境获取身份，只认配置的 AppID。客户端传入的 OpenID、UID 和管理员标记均不作为凭据。直接绑定同时核验原社员邮箱会话和本次微信凭据。每个微信限绑一个社员，每个社员限绑一个微信。
- 现有私有集合 `boardclub_v2` 的社员记录新增可选绑定字段。绑定码以摘要存放，认领后仅保留待确认信息，确认后只保留 AppID 与 OpenID 的组合摘要。未确认的过期请求不再有效，重新生成或取消会替换或清除。原始 OpenID 不对社员返回。
- 未绑定微信看不到社员名单和场次。小程序不能发放 rc。解除绑定后服务端在下一次请求时拒绝原身份。每次写入遇到并发修改都会重新校验绑定。
- 已用模拟身份和隔离数据验证关键流程。微信授权和真机表现需由管理员在微信开发者工具中验证。

## 开发与上线

- 在仓库根目录使用 Node.js 22 或更新版本，依次运行 `npm ci`、`npm run build`、`node scripts/function-build.mjs`、`node scripts/wechat-http-test.mjs`、`node scripts/shared-test.mjs`。
- 如需更换 AppID，在仓库根目录执行 `node scripts/wechat-config.mjs '新的小程序AppID'`，同时更新小程序与服务端。更换 AppID 需重新处理旧账号的绑定。调试纯本地体验可在单独的工作副本运行 `node scripts/wechat-config.mjs demo`，不要将该体验配置发布到正式站。
- GitHub 主分支同步网页和云函数。微信小程序需要在微信开发者工具中独立预览与上传。发布前按平台要求检查备案、服务类目、隐私保护、用户内容安全以及头像和封面授权。体验版与正式版需要分别在微信后台操作。
