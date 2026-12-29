<p align="center">
  <a href="https://seeuui.cn/" target="_blank" rel="noopener noreferrer">
    <img width="180" src="https://raw.githubusercontent.com/GmhLovEDM/bolgImage/main/seeui.png" alt="SeeYouUI logo">
  </a>
</p>
<br/>
<p align="center">
  <a href="https://www.npmjs.com/package/see-u-ui"><img src="https://img.shields.io/npm/v/see-u-ui.svg" alt="npm package"></a>
  <!-- <a href="https://nodejs.org/en/about/previous-releases"><img src="https://img.shields.io/node/v/vite.svg" alt="node compatibility"></a> -->
  <a href="https://github.com/seeyouui/see-u-ui"><img src="https://img.shields.io/badge/github-seeui-s" alt="build status"></a>
    <br />
  <a href="https://twitter.com/GmhLovEDM"><img src="https://img.shields.io/badge/Twitter-GmhLovEDM-blue" alt="discord chat"></a>
</p>

# SeeYouUI CLI

> 这是 SeeYouUI 的CLI模式，SeeYouUI 源码请查看 [SeeYouUI](https://github.com/seeyouui/see-u-ui)

## [官方文档：(https://www.seeuui.cn/)](https://seeuui.cn/)

## 开发和构建

推荐使用 Git、Node.js 26 和 `package.json` 指定的 pnpm 12.31.0。首次安装时会通过 `prepare` 初始化固定版本的 [主库](https://github.com/seeyouui/see-u-ui)。

```sh
git clone --recurse-submodules https://github.com/seeyouui/see-u-ui-cli.git
cd see-u-ui-cli
pnpm install --frozen-lockfile
pnpm dev:h5
```

`pnpm type-check` 使用 TypeScript 6.0.3、`vue-tsc` 3.4.5 和 `@vue/tsconfig` 0.9.1，同时检查应用和依赖声明（`skipLibCheck: false`）。升级后请让编辑器使用工作区的 TypeScript 版本。当前 `vue-tsc` 依赖 TypeScript 7 已移除的 `typescript/lib/tsc` 接口。

应用使用 Vue 3.5.48。所有 uni-app 编译器和平台包统一使用 Vue 3 正式版 `3.0.0-5030920261208003`。升级时请一起核对以下约束。

- `@dcloudio/uni-app` 需要 `@dcloudio/types` 3.4.31。为修复 [Vite 开发服务器安全问题](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)，仅对当前版本的 `@dcloudio/vite-plugin-uni` 将 Vite 的 peer 从 5.2.8 调整到 6.4.6，并配套更新 legacy 和 Vue JSX 插件。保留 Sass 1.x 和 Vite 6 所用的 esbuild 0.25.x。`pnpm dev:h5:ssr` 的 HTTP 和热更新服务仍仅监听本机。
- [Vue 服务端渲染器](https://github.com/advisories/GHSA-g2v6-rqmx-r4w6) 与项目 Vue 使用相同的 3.5.48 版本。`vite.config.ts` 让单文件组件和 uni-app 入口加载同一个渲染器。`patches/uni-h5-*.patch` 让它复用 uni-app 的组件实例、作用域和动态样式换算，并避免服务端导入浏览器专有的单位转换函数。
- App 和小程序使用项目自带的 Vue I18n 11 运行时，避免旧适配器引用已经移除的接口。升级 uni-app 时请复查别名是否仍匹配，核对中英文切换，并检查 App 端 Markdown 示例中的日志代码仍以文本显示。
- `patches/jimp-core-0.10.3.patch` 让截图工具使用新版 phin 的回调接口与重定向处理。所有补丁都绑定到指定版本。升级相关包时请检查上游是否已经包含等效修复。

更新依赖后运行以下检查。`check:tools` 使用本机临时端口验证图片读取、重定向和代理请求。`check:i18n` 在微信小程序和 App 上编译直接使用 Vue I18n 的独立示例。

`check:ssr` 按 uni-app 的服务端启动顺序验证动态样式换算并渲染所有页面。自定义 Node 服务需要在加载 `entry-server.js` 前初始化 uni-app 的 Vue 运行时，具体见 [check-ssr.mjs](scripts/check-ssr.mjs) 中的环境变量和 `rewriteSsrVue()` 调用。该初始化会注册进程级别的模块别名，建议使用独立的服务进程。

```sh
pnpm install --frozen-lockfile --strict-peer-dependencies
pnpm peers check
pnpm audit
pnpm audit --prod
pnpm check:tools
pnpm check:i18n
pnpm build:h5:ssr
pnpm check:ssr
```

运行 `pnpm type-check`、`pnpm build:h5` 和 `pnpm build:mp-weixin` 验证应用。微信构建完成后，运行 `pnpm check:mp` 核对页面、组件路径和平台样式，并检查模板实际用到的 `see-*` 标签是否已在小程序配置中注册。产物分别在 `dist/build/h5` 和 `dist/build/mp-weixin`。

`src/` 是主库的 Git 子模块。GitHub 的 ZIP 不包含子模块内容。普通克隆或拉取后可运行 `pnpm run prepare`，也可使用 `git pull --recurse-submodules`。首次初始化需要访问 GitHub，已检出的版本可离线使用。组件和示例页的变更请提交到主库，主库同步流程会更新这里固定的提交。

H5 演示页使用 `pages.json` 中的 easycom 规则按页引入组件。新增演示页时请在模板中直接使用组件标签，并避免让脚本里的变量与标签同名。业务项目仍可使用 `app.use(SeeYouUI)` 全量注册。

可以在对应平台构建完成后一次检查多个目标。支持微信、支付宝、百度、抖音、飞书、QQ、快手、京东、小红书和鸿蒙小程序，以及 `quickapp-webview`、`quickapp-webview-huawei` 和 `quickapp-webview-union`。

```sh
pnpm build:mp-alipay
pnpm build:mp-toutiao
pnpm check:mp mp-alipay mp-toutiao
```

### 从旧版升级

拉取前请备份 `src/` 内的本地改动和忽略文件。首次迁移后如果 `src/` 仍非空且没有 `src/.git`，把残留目录移到仓库外，再运行 `pnpm run prepare`。升级已初始化的子模块时，脚本也会在切换版本前检查本地文件。

### 浏览器交互对照

要复现虚拟表格的 5,000 行全选测量，先取回旧提交，再构建独立 H5 页面。需要本机有 `tar`。

```sh
git -C src fetch --depth 1 origin e15cf60c4899a926af28e4902c05ea9321b9f5c6
pnpm perf:h5
```

按输出提示用静态服务器打开该目录，在前台标签页点击 **Run comparison**。页面交替执行两版组件，跳过两轮预热，显示其后七轮的中位数。两列时间分别计到 Vue DOM 更新、强制同步布局完成。每轮还会校验全部选中键和行顺序、清空后的事件及表头状态。测量不包含浏览器绘制时间。此命令只读取 Git 中保存的两版源码，产物目录独立于普通构建。

使用同一个旧提交，执行 `pnpm run perf:h5 sku` 后打开新生成的目录，点击 **Run SKU comparison**。页面对比 120 和 576 个库存组合下加减数量、切换颜色的耗时。新旧版各挂载两次，第二轮交换顺序。每次预热 3 次、采样 9 次，按每版 18 个样本取中位数。每次操作都核对数量、选中的 SKU 和颜色的库存状态。计时范围与表格相同。原生输入框会异步更新，基准在计时结束后额外核对输入值和 `aria-valuenow`。

执行 `pnpm run perf:h5 area`，打开输出目录后点击 **Run area comparison**。页面用 34 个省、340 个市和 2,850 个区县的模拟响应式数据，交替挂载两版地区选择器。每版预热 2 次、采样 7 次，显示从创建组件到同步布局完成的中位数。每轮都核对初选内容、可聚焦项数量、切换省份后的联动值和确认事件。计时不含数据生成、页面加载、动画或绘制。

### 大数据交互对照

```sh
git -C src fetch --depth 1 origin 6d0c4aba48cef4e85aa18a5135fe68ae387fbe41
pnpm run perf:h5 scale
```

用命令输出的地址启动静态服务器，核对页首的基线和当前提交，在前台标签页点击 **Run comparison**。如果当前 CLI 固定的主库提交与基线相同，构建会停止。请先更新 CLI 并执行 `pnpm run prepare`。

对照页会在同一个生产版 H5 应用中执行 29 组测试。下载的 JSON 包含两个完整提交哈希、浏览器标识、预热次数和各组的原始样本。每组 `timings[0]` 对应基线，`timings[1]` 对应当前提交，交换执行顺序不会改变这两个位置。

- 在已展开的虚拟树勾选一个节点，最多 101,000 个节点。
- 在虚拟表格选择一行，检查受控键、半选状态和事件中的行顺序，最多 100,000 行。`table` 使用稳定的 `id`，`table-index` 使用默认下标。两组都保持数据顺序不变，涉及排序或跨页时应使用稳定的唯一键。
- 修改虚拟索引列表中一位联系人的姓名，检查显示内容、无障碍名称和吸顶标题，最多 100,000 条记录。
- 在包含最多 5,000 条订单明细的表单中编辑一个输入框，检查双向绑定、校验次数和错误提示。明细是模型数据，页面上只有一个表单项。
- 在分组多选中切换一个选项。用 2 组共 40 个结果模拟远程搜索，已选数组另含当前结果之外的值。数字表示操作前预置的已选数量，最多 50,000 个。每次核对绑定数组、事件内容、选中行和折叠标签数量，计时不含网络请求。
- 在筛选面板中切换一个多选项，预选 80% 的选项，最多显示 1,000 项。每次核对选中状态与无障碍标记。最后一次切换后再确认，校验绑定值和事件顺序，确认操作不计时。
- 在级联选择器收起时，父组件切换已选地区路径。每个地区含 100 个城市，数字为两层选项总数，最多 40,400 项。核对回显文本，并确保外部赋值不会触发用户选择事件。

每版每组预热 4 次，再交替采样 11 次。页面显示同步布局完成时的中位数，**Download samples** 提供逐次的 DOM 更新时间和含布局时间，单位均为毫秒。再运行一次会交换挂载和采样顺序。输入节流等待、数据创建、首次挂载和浏览器绘制均不计入交互耗时。不同数据量、设备和浏览器的结果会有差异。

## 特性

- 🧩 200+ 个组件（主库），希望让你少写点代码。
- 🔍 支持 TypeScript，提供完整的类型定义文件。
- 🔧 全链路开发和设计工具体系。
- 🔨 深入每个细节的主题定制能力。
- 🔑 完善的文档和示例，帮助您快速上手。

## 关于 PR

我们 **真诚、迫切、由衷地欢迎** 你提交任何形式的 [Pull Request](https://github.com/seeyouui/see-u-ui/pulls) 来一起完善 SeeYouUI 组件库。

无论是修个 typo、补一句注释、提个小优化，还是提交一个超棒的新功能——**都对我们来说无比重要**。
你的每一次贡献，真的都会让这个项目变得更好。

更多说明请参阅我们的 [贡献指南](https://www.seeuui.cn/contributing.html) 🙏❤️

## 社区

- QQ 一群：[792613113](https://qun.qq.com/universal-share/share?ac=1&authKey=P2tlNsOAS4mvQS0Q8V%2BdjBtgYusIkYXU7c63TgJab8l8%2BxZvwwga1kbJozS2gQC6&busi_data=eyJncm91cENvZGUiOiI3OTI2MTMxMTMiLCJ0b2tlbiI6IjVPK3pHUStkZVBNck5QMVFYRnRSZmlMeUlsZkVuVnZZemkxS25sOWFBT2pmeXFERFBQazUvTVZPRU5hbU0xT1YiLCJ1aW4iOiIxMjY1OTAzMTU5In0%3D&data=BIQGz4XNkPWHqdHMLLCiD-S9ZXFGmy1bACPq32ZzaJ8tWNRRXn5Mmw5ki6rR1ID-R7Azxu4wNHLl6eaLdeS7_w&svctype=4&tempid=h5_group_info)
- 钉钉一群：[160655009037](https://qr.dingtalk.com/action/joingroup?code=v1,k1,nVryX8WJ3cP/UkIbFU2KwhIdefjMJ5j1SEi6Y5bAC6k=&_dt_no_comment=1&origin=11)
- Discord 大群：[点击进入](https://discord.gg/c3KdbBZS)

## 许可

SeeYouUI 组件库 基于 [MIT 协议](https://opensource.org/license/MIT) 开源协议，意味着您无需支付任何费用，也无需授权，即可将 SeeYouUI 应用到您的产品中。

注意：这并不意味着您可以将 SeeYouUI 应用到非法的领域，比如涉及赌博，暴力等方面。如因此产生纠纷或法律问题，SeeYouUI 相关方不承担任何责任。
