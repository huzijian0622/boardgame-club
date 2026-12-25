# boardgame-club
桌游社 · 桌游管理与组局预约平台
## 原生微信小程序

先读 [微信小程序接入指南](WECHAT.md)，了解独立测试账号、隐私授权与提审步骤。用 GitHub Desktop 克隆本仓库，在微信开发者工具导入仓库根目录一次。根目录的 `project.config.json` 会自动指向 `wechat/`。原生版 3.1.3 登录后会随网站部署更新共享目录和图片。已有社员可直接使用网页邮箱验证码登录。首次绑定可在邮箱登录后的「我的 → 绑定当前微信」完成，之后点「微信一键登录」即可。

[查看小程序界面预览和商城说明](WECHAT.md#更新和预览)。小程序同步网页的社员、组局、头像、订阅、商城与 rc。管理员发放须使用指定邮箱验证。

## 桌游社 H5

访客数据只保存在本机，已登录社员使用共享数据库。使用独立 CloudBase 静态托管环境，根目录的同名文件会被覆盖，未清理历史文件。

## 初次设置
1. 在 https://console.cloud.tencent.com/tcb 选择环境，开通静态网站托管，记录环境 ID、地域和静态托管桶名。注意不要选成云存储桶。
2. 打开 https://console.cloud.tencent.com/cam ，进入用户列表，新建自定义子用户 boardgame-deploy，仅开启编程访问。不要给管理员权限。
3. 在策略中新建自定义策略，通过策略生成器选择云开发环境查询及静态托管查询（DescribeEnvInfo、DescribeStaticStore），按控制台支持范围限定到目标环境；再为该环境的静态托管桶对象配置 COS PutObject 上传权限。实际所需权限会随托管类型变化，若某项操作无法限定资源，先核实后再授权。将策略关联给子用户。
4. 在子用户的安全凭证中创建 API 密钥，仅保存到 GitHub 仓库的 Actions Secrets，勿提交到 Git。填写 TCB_ENV_ID、TENCENTCLOUD_SECRET_ID、TENCENTCLOUD_SECRET_KEY。可在 Actions Variables 填写 TCB_REGION，如 ap-shanghai。
5. 将本目录内容（含 .github/workflows/deploy.yml）合并到仓库根目录，避免覆盖已有改动。main 推送后会自动部署；也可在 Actions → CloudBase H5 → Run workflow 选择 main。未配置完整时仅检查构建，日志有跳过提示。
6. 发布后用 HTTPS 域名在手机验收，页尾可生成分享二维码。访问失败检查域名、备案、HTTPS 和托管配置。上传失败时核对授权目标和具体拒绝的操作，不要直接授予全局管理权限。
## 本地验证和回退
使用 Node.js 22，依次运行 npm ci、npm run build、node scripts/check.mjs。回退时在 GitHub 上还原相应合并提交，检查变更再合并到 main。
