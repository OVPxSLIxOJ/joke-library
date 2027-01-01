# 站长手册 · 管理 Joke Library

[返回首页](README.md)　·　[手机上传](CONTRIBUTING.md)　·　[发行版与草稿](https://github.com/OVPxSLIxOJ/joke-library/releases)　·　[同步记录](https://github.com/OVPxSLIxOJ/joke-library/actions/workflows/pages.yml)

## 在电脑上发布一批资料

站长和有写入权限的协作者可以分别在自己的电脑上启动管理程序。协作者请先看[首次安装步骤](CONTRIBUTING.md#在自己的电脑上使用管理页)。手边只有手机时，可以直接用[GitHub 网页上传](CONTRIBUTING.md#用-github-网页上传)。

1. **启动。** 在原来的项目文件夹里双击 `打开资料管理.cmd`，保留弹出的命令窗口。浏览器没有自动打开时，复制窗口里以 `http://127.0.0.1:` 开头的完整网址，在同一台电脑上打开。每次启动的地址可能不同。
2. **登录。** 点「使用 GitHub 登录」，再点「打开 GitHub 验证」。只在 [GitHub 验证页](https://github.com/login/device) 输入本次管理页显示的设备码。核对账号和应用后确认，返回管理页。不要把设备码发给任何人。
3. **选目录。** 已有文件夹直接点选。要新建多级目录，先点「全部资料」，再点「新建文件夹」，输入 `大一下/大学物理/真题`。如果已选中「大学物理」，只填 `真题` 即可。空文件夹也会公开。
4. **选文件。** 把属于这个目录的原文件拖入右侧区域，或点选文件。每批最多 1000 份，每份小于 2 GiB。支持 PDF、PPT、PPTX、DOC、DOCX。管理页会保留原名作为展示标签，可以直接选中文文件名。
5. **发布。** 核对文件清单和公开范围，点「公开发布」，看清弹窗里的目录与份数，再点「确认发布」。等到「已公开发布」后，[检查网站更新结果](CONTRIBUTING.md#上传后怎么检查)。
6. **退出。** 点「退出登录」，再关掉命令窗口。关机后网站仍可访问。电脑里修改的文件不会自动替换网上的原件。

## 上传中断了

- 显示「正在等待 GitHub 确认」时，保留网页和命令窗口，保持电脑唤醒。进度表示管理程序读取文件的情况，最终以发布结果为准。
- **网络暂时中断**时，管理页最多自动重试两次。仍未完成，恢复网络后在原页面点「继续发布」。程序核对同一份草稿，跳过已确认的文件，未传完的单个文件从头重传。期间不要刷新浏览器、切换目录或清空列表。
- **已经关页、退出或登录失效**时，先到[发行版与草稿](https://github.com/OVPxSLIxOJ/joke-library/releases)核对时间、标题和附件。若已正式发布，直接检查网站。若是草稿，点铅笔编辑，核实已有文件，只补缺少的附件，确认整批内容后再发布。
- 如果提示目录或附件已变动，先和协作者核对。不要同时在网页和管理页编辑同一批资料。

## 移动和重命名

| 目标 | 操作 | 对同学有什么影响 |
| --- | --- | --- |
| 移动一批资料 | 勾选所需资料，再点「移动」选择目标目录 | 文件集中到同一目录，原下载地址不变 |
| 移动整个文件夹 | 选中文件夹，点「移动文件夹」，选择上级目录 | 子目录和资料一起移动，请重新分享文件夹链接 |
| 改文件夹名字 | 选中文件夹，点「重命名」，只填这一级的新名字 | 子目录跟着变，需重新分享文件夹链接，并告诉协作者以后用新路径 |
| 删除文件夹 | 选中文件夹后点「删除文件夹」，核对数量，再移入回收站 | 网站隐藏该目录和子目录，原下载链接仍然有效 |
| 批量移动或删除 | 点左侧「管理」，勾选文件夹，再点「移动」或「删除」 | 选中父目录会包含全部子目录，折叠不取消选择 |
| 恢复文件夹 | 在回收站上方勾选文件夹，点「恢复文件夹」 | 恢复目录和随其下架的资料，同名目录合并 |

每次登录后目录默认收起。点箭头逐级展开，点名称查看资料。请使用新版管理程序，旧版可能重新显示已删除的目录。

在管理页移动资料后，GitHub 上原来的发行版标题可能保持不变。以网站显示的目录为准。

## 替换或下架资料

**普通更新**时，先给新版取容易区分的名字，上传后下载核对，再下架旧版。重新上传会产生新的下载地址，原收藏不会自动指向新版。

**误传隐私文件**时，优先下架原件。改名或移动文件夹无法阻止旧链接下载。

1. 在新版管理页勾选资料，点「移入回收站」。同步完成后网站目录会隐藏这些资料，**原下载链接仍然公开**。站长和协作者都能在回收站中选择「恢复」。没有自动清空期限。
2. 确实要删除原件时，站长在配置好备份的电脑上打开「回收站」，勾选文件，点「永久删除」，核对清单并按提示输入确认文字。程序会先备份和校验，失败时停止。若执行中断，刷新核对剩余项目。从备份重新上传会产生新链接。
3. 紧急情况下也可以在 [GitHub 发行版](https://github.com/OVPxSLIxOJ/joke-library/releases) 直接编辑对应批次，只移除目标附件。这会绕过本机的备份和回收站保护。不要误点会删除整批文件的 **Delete release**。
3. 用原下载链接检查文件是否已无法下载，再确认网站条目消失。已经被别人下载的副本无法收回。

## 网站没有更新

1. 打开[发行版列表](https://github.com/OVPxSLIxOJ/joke-library/releases)，核对文件确实在正式发行版的附件区。草稿、预发布和压缩包不会收录。
2. 查看[同步记录](https://github.com/OVPxSLIxOJ/joke-library/actions/workflows/pages.yml)。**Release changed** 只负责通知，最终看 **Sync and publish** 的结果。只改附件时可能没有立即触发更新，系统另有约每 3 小时一次的定时检查。
3. 需要立即更新时，在上面的同步记录页点 **Run workflow**，选择 `main`，再点 **Run workflow**。等 **build** 和 **deploy** 都通过，刷新网站。电脑可按 `Ctrl + F5` 强制刷新。
4. 若仍是红叉，点进失败的那一步，记录失败步骤名和页面网址，方便排查。不要贴出验证码、令牌或未经检查的日志。

有仓库写入权限的协作者也可以[手动运行同步](https://docs.github.com/zh/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)。如果长期没有自动检查，请确认[定时任务](https://docs.github.com/zh/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)仍处于启用状态。

## 邀请协作者

只需要下载资料的同学，直接发[网站链接](https://ovpxslixoj.github.io/joke-library/)即可。

**个人仓库的协作者也能修改仓库文件和发行版。** 本机管理页把永久删除原件留给站长，但无法限制协作者直接在 GitHub 上的操作。请只邀请可信任、确实需要发布资料的人。

1. 用站长账号打开[仓库](https://github.com/OVPxSLIxOJ/joke-library)，依次点 **Settings（设置）→ Collaborators（协作者）→ Add people（添加人员）**。
2. 输入对方的 GitHub 用户名，核对账号后发出邀请。对方接受后，私下提供 `Joke-Library-Manager.zip` 和[协作者指南](CONTRIBUTING.md)。只发管理包，不要打包整个工作区。对方用自己的账号验证，不需要你的密码或设备码。
3. 合作结束后，在同一页移除协作者。管理程序会在下一次读取目录或修改资料时重新核验写入权限。已经下载的资料不会随权限撤销而消失。

[GitHub 协作者权限说明](https://docs.github.com/zh/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/permission-levels-for-a-personal-account-repository) · [邀请步骤](https://docs.github.com/zh/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository)

<details>
<summary>进阶维护 · 恢复中文标题和检查网站代码（日常上传可跳过）</summary>

### 给英文附件补上中文标题

1. 打开[线上目录数据](https://ovpxslixoj.github.io/joke-library/library.js)，按 `Ctrl + F` 搜索英文文件名。核对同一条记录里的文件夹和下载地址，记下这一条的 `id`，形如 `github-123456`。
2. 打开 [folders.json](folders.json)，点铅笔编辑。找到 `"titles"` 下的现有条目。已有该编号就只改右边的标题。新增时，在上一行末尾补一个英文逗号，再另起一行照下面的格式填写。请将示例编号换成真实编号，最后一行末尾不要加逗号。

   ```text
   "github-123456": "高等数学 2025 年试卷"
   ```

3. 只改目标条目，保留其他编号、双引号和大括号。检查差异后点 **Commit changes** 保存到 `main`。若提示文件已改变，重新打开最新版本再改。等同步完成，在站内用中文标题搜索验证。

这只会改变展示和搜索标题，下载文件名保持不变。`folders` 记录文件夹，`files` 记录移动后的位置。目录配置和修改历史均公开，不要写入隐私信息。

### 网站如何更新

[通知流程](.github/workflows/release.yml)接收发行版变更，[发布流程](.github/workflows/pages.yml)从 `main` 读取网站代码，运行测试并生成目录，再把 `site/` 发布到 GitHub Pages。原件保存在 Releases。请勿手动修改仓库中的 `site/library.js` 来添加资料，下次生成目录时会覆盖它。

本机已安装 Node.js 24 时，可在公开仓库根目录运行 `node --test`。如需预览，可在临时副本中运行 `node sync.mjs`，再打开 `site/index.html`，避免把生成的目录提交到仓库。

</details>
