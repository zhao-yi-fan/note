# 依赖安全修复记录

核对日期：2026-12-11。范围为 QQ 邮箱按 UID 从新到旧取出的最近 40 封 GitHub security advisory 邮件，覆盖 `note` 的 npm 与 playground pnpm 两套依赖。邮件缺少日期头时不能用日期过滤判断其时间。本次不包含其他仓库的历史流水线失败通知。

34 项公告对应的依赖已升级到不在公告影响范围内的版本；另 6 项公告通过下述补丁处理旧依赖中的对应代码路径。GitHub 按版本范围检测，**局部补丁不保证自动关闭这 6 项公告**，后续升级旧工程、移除旧包后才能消除对应版本命中。未提交、推送时，远端其余告警也不会更新。

## 旧接口补丁

pnpm 10 的 `patchedDependencies` 会在安装时应用补丁；只使用 npm 单独安装历史子项目不会应用它们。请从 playground 工作区安装。

- `html-minifier@3.5.21`：按 [上游修复](https://github.com/j9t/html-minifier-next/commit/28417322a9b0291de8b0d1c0694e09855d925545) 回移自定义片段首尾空白拆分，保留 Webpack 旧插件需要的同步 CommonJS API。3.5.21 不含新版公告提到的 `RE_LAST_HTML_TAG` 路径。
- `image-size@1.2.1`：校验 ICNS 项长度及 ISO box 最小头长度，阻止零长度项使 ICNS/JXL/HEIF 循环无法推进；保留 Metro 使用的函数导出、Buffer 和同步文件路径 API。[公告](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr)
- `svgo@1.3.2`：将 [SVGO 2.8.4 插件](https://github.com/svg/svgo/blob/v2.8.4/plugins/removeScriptElement.js) 的命名空间、事件属性和可执行 URL 检查适配到旧 JSAPI。保持插件默认关闭，只在启用 `removeScriptElement` 时生效；危险链接移除属性并保留节点。SVGO 仍不是通用 SVG 安全清洗工具。
- `http-proxy-middleware@0.19.1 / 1.3.1`：参考 [2.0.12](https://github.com/chimurai/http-proxy-middleware/tree/v2.0.12) 的 upgrade socket 错误保护，为未匹配路径也注册错误监听，关闭时清理。0.19.1 在 debounce 之前保护每一个 socket，保留旧调用接口。

## 验证

在仓库根目录执行：

```sh
npm ci --ignore-scripts --no-audit
npm run docs:build
pnpm --dir playground --filter @note/security-checks install --frozen-lockfile --ignore-scripts
pnpm --dir playground --filter @note/security-checks test
```

要求 Node.js >=22.13、pnpm 10。回归覆盖恶意 HTML 大片段、零长度图片项、SVG 可执行内容、未匹配 upgrade 及并发 socket 错误、Babel 6 / Browserslist 4、旧 selfsigned / node-forge 和聊天示例的 Mongoose 模型/查询 API。未连接 MongoDB 或逐一运行全部历史示例；既有 peer dependency 警告不等于这些示例已通过端到端验证。

Waline 3.16.3 超出邮件公告的受影响范围 `<=3.16.2`，上游公告暂未填写 patched version。Reco rc.22 使用的 Waline 2 导入路径通过 VuePress alias 适配；主题的 SSR 配置分别打包 Valine/Waline 使用的 marked 版本，避免旧顶层 marked 被错误解析。

## 邮件公告逐项对应

| 公告 | npm 包 | 本次处理 |
| --- | --- | --- |
| [GHSA-9hmx-4f52-v64x](https://github.com/advisories/GHSA-9hmx-4f52-v64x) | tar | 版本升级 |
| [GHSA-xm6h-2993-3ch9](https://github.com/advisories/GHSA-xm6h-2993-3ch9) | tar | 版本升级 |
| [GHSA-gvrf-jx37-rjv5](https://github.com/advisories/GHSA-gvrf-jx37-rjv5) | tar | 版本升级 |
| [GHSA-ffhw-4r4q-5cwv](https://github.com/advisories/GHSA-ffhw-4r4q-5cwv) | tar | 版本升级 |
| [GHSA-wpwg-r92p-fjjh](https://github.com/advisories/GHSA-wpwg-r92p-fjjh) | tar | 版本升级 |
| [GHSA-j7r2-xppq-m353](https://github.com/advisories/GHSA-j7r2-xppq-m353) | websocket-driver | 版本升级 |
| [GHSA-7c32-79xj-j3jp](https://github.com/advisories/GHSA-7c32-79xj-j3jp) | tar | 版本升级 |
| [GHSA-mhqm-9wj8-w7r4](https://github.com/advisories/GHSA-mhqm-9wj8-w7r4) | tar | 版本升级 |
| [GHSA-mpg7-vg3p-wc3m](https://github.com/advisories/GHSA-mpg7-vg3p-wc3m) | tar | 版本升级 |
| [GHSA-qv2w-fc3h-pm27](https://github.com/advisories/GHSA-qv2w-fc3h-pm27) | tar | 版本升级 |
| [GHSA-hqgx-p3r3-2cfg](https://github.com/advisories/GHSA-hqgx-p3r3-2cfg) | tar | 版本升级 |
| [GHSA-v674-7268-hvqh](https://github.com/advisories/GHSA-v674-7268-hvqh) | websocket-driver | 版本升级 |
| [GHSA-c4gv-fww2-jp3r](https://github.com/advisories/GHSA-c4gv-fww2-jp3r) | websocket-driver | 版本升级 |
| [GHSA-v36f-rjg3-3v46](https://github.com/advisories/GHSA-v36f-rjg3-3v46) | websocket-driver | 版本升级 |
| [GHSA-2g46-22mc-6gwp](https://github.com/advisories/GHSA-2g46-22mc-6gwp) | node-forge | 版本升级 |
| [GHSA-9g4r-f5gq-qjrr](https://github.com/advisories/GHSA-9g4r-f5gq-qjrr) | websocket-driver | 版本升级 |
| [GHSA-7487-9gcw-9w8w](https://github.com/advisories/GHSA-7487-9gcw-9w8w) | websocket-driver | 版本升级 |
| [GHSA-hvp5-3mrg-q5hg](https://github.com/advisories/GHSA-hvp5-3mrg-q5hg) | http-proxy-middleware | 局部补丁；维护中的版本同时升级 |
| [GHSA-9wmg-23wv-h297](https://github.com/advisories/GHSA-9wmg-23wv-h297) | html-minifier-next, html-minifier | 局部补丁；维护中的版本同时升级 |
| [GHSA-crj3-q72p-ggqm](https://github.com/advisories/GHSA-crj3-q72p-ggqm) | @waline/client | 版本升级 |
| [GHSA-8332-j7wj-wjw4](https://github.com/advisories/GHSA-8332-j7wj-wjw4) | mongoose | 版本升级 |
| [GHSA-pcrw-h46h-c93h](https://github.com/advisories/GHSA-pcrw-h46h-c93h) | mongoose | 版本升级 |
| [GHSA-q3jh-wrc6-jgq8](https://github.com/advisories/GHSA-q3jh-wrc6-jgq8) | follow-redirects | 版本升级 |
| [GHSA-8r9p-f939-6h3c](https://github.com/advisories/GHSA-8r9p-f939-6h3c) | follow-redirects | 版本升级 |
| [GHSA-r7fv-28h4-cvq7](https://github.com/advisories/GHSA-r7fv-28h4-cvq7) | markdown-it | 版本升级 |
| [GHSA-gfr2-rv44-r23c](https://github.com/advisories/GHSA-gfr2-rv44-r23c) | markdown-it | 版本升级 |
| [GHSA-6h2x-m376-mqjq](https://github.com/advisories/GHSA-6h2x-m376-mqjq) | joi | 版本升级 |
| [GHSA-w3rx-r6r6-pgpr](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr) | image-size | 局部补丁；维护中的版本同时升级 |
| [GHSA-5p2g-fcmc-qvqq](https://github.com/advisories/GHSA-5p2g-fcmc-qvqq) | image-size | 局部补丁；维护中的版本同时升级 |
| [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh) | js-yaml | 版本升级 |
| [GHSA-w27v-7q3p-w38r](https://github.com/advisories/GHSA-w27v-7q3p-w38r) | svgo | 局部补丁；维护中的版本同时升级 |
| [GHSA-73wf-gq98-2v4g](https://github.com/advisories/GHSA-73wf-gq98-2v4g) | browserslist | 版本升级 |
| [GHSA-c83g-rgw3-j3cx](https://github.com/advisories/GHSA-c83g-rgw3-j3cx) | browserslist | 版本升级 |
| [GHSA-jqff-g426-hqxp](https://github.com/advisories/GHSA-jqff-g426-hqxp) | fast-uri | 版本升级 |
| [GHSA-f65p-4m7j-42xc](https://github.com/advisories/GHSA-f65p-4m7j-42xc) | fast-uri | 版本升级 |
| [GHSA-fph4-wmhf-6fwf](https://github.com/advisories/GHSA-fph4-wmhf-6fwf) | fast-uri | 版本升级 |
| [GHSA-5p4m-2wfm-xmqj](https://github.com/advisories/GHSA-5p4m-2wfm-xmqj) | js-yaml | 版本升级 |
| [GHSA-3jxr-9vmj-r5cp](https://github.com/advisories/GHSA-3jxr-9vmj-r5cp) | brace-expansion | 版本升级 |
| [GHSA-28wg-ghj8-5hjv](https://github.com/advisories/GHSA-28wg-ghj8-5hjv) | nanoid | 版本升级 |
| [GHSA-2p49-hgcm-8545](https://github.com/advisories/GHSA-2p49-hgcm-8545) | svgo | 局部补丁；维护中的版本同时升级 |
