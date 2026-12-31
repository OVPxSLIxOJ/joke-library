# 协作者指南 · 从上传到分享

[返回首页](README.md)　·　[新建一批资料](https://github.com/OVPxSLIxOJ/joke-library/releases/new)　·　[查看发行版与草稿](https://github.com/OVPxSLIxOJ/joke-library/releases)

先用自己的 GitHub 账号接受站长发来的仓库邀请。电脑上可以用本机管理页，手机或临时借用的电脑可以按下面的说明用 GitHub 网页上传。

## 在自己的电脑上使用管理页

1. 向站长索取 `Joke-Library-Manager.zip`，核对来源后完整解压。先安装 [Node.js 24](https://nodejs.org/zh-cn/download)。无需安装其他依赖。
2. Windows 双击「打开资料管理.cmd」。macOS 或 Linux 在解压目录的终端运行 `node manager/server.mjs`。如果网页没有自动打开，复制窗口显示的完整本机地址到浏览器。
3. 点「使用 GitHub 登录」，在 [GitHub 验证页](https://github.com/login/device)输入自己电脑刚生成的设备码，核对应用名和账号。无需把应用安装到自己的仓库，不要向任何人发送设备码。
4. 返回管理页，核对页顶的用户名和「协作者」身份。选择目录或点「新建文件夹」，拖入资料，核对后点「公开发布 → 确认发布」。管理页上传可使用原始中文文件名。
5. 等待「已公开发布」，[检查网站](#上传后怎么检查)，最后点「退出登录」并关闭命令窗口。中断时先看[断线恢复](MAINTAINERS.md#上传中断了)，不要急着重传。

多人共用同一份目录。请向站长索取新版管理包，关闭旧程序、重新解压后启动。整理前点「刷新」，若提示目录已变更，刷新后核对其他人的改动。

勾选资料即可批量下载、移动或移入回收站。「全选」和「反选」只影响当前搜索结果，包含子目录。要保留目录层级，请用「移动文件夹」。在「回收站」勾选后点「恢复」，网站会重新显示这些资料。

移入回收站只从网站目录下架，GitHub 原件和旧链接仍然公开。永久删除请联系站长。请勿自行从 GitHub 删除附件，以免绕过备份。

## 用 GitHub 网页上传

假设你要把一份高数试卷和一份答案放进 **大一上 → 高数上 → 真题**。

### 1. 选好位置，准备文件

先在[资料库](https://ovpxslixoj.github.io/joke-library/)里看一眼已有的文件夹名称，搜索一下有没有同一份资料。每一批只放进一个目录。如果试卷和课件要分开放，就分两次上传。

- 支持 `.pdf`、`.ppt`、`.pptx`、`.doc`、`.docx`。每份非空且小于 2 GiB，每批最多 1000 份。如有压缩包，请先解压。
- GitHub 网页可能把不同的中文名都改成 `default.pdf`。建议先复制文件，再给副本取不同的英文名，例如 `math-2025-paper.pdf`、`math-2025-answers.pdf`，保留扩展名。
- 确认可以公开原件，并检查封面、批注、作者信息和个人隐私。存疑时先私下和站长确认。

### 2. 填写发布页

打开[新建发行版](https://github.com/OVPxSLIxOJ/joke-library/releases/new)，照下表填写。按钮名称可能随界面语言略有不同。

| 页面上的英文 | 这次怎么填 |
| --- | --- |
| **Choose a tag / Tag**（标签） | 输入一个没用过的批次编号，例如 `math-2025-01`，再点 **Create new tag** 创建。已用过就换成 `math-2025-02` |
| **Target**（目标） | 保持 `main` |
| **Release title**（发行版标题） | 填 `大一上/高数上/真题`，决定网站上放在哪个文件夹 |
| **Release description**（说明） | 可以留空。写在这里的文字会公开，不会成为资料标题 |
| **Assets**（附件） | 在说明框下方的附件区选择或拖入两个文件，等文件名和大小都显示出来 |

**批次编号每次换，放进同一文件夹时标题照旧。** 目录之间用半角斜线 `/`，不要粘贴电脑路径或网址。新目录会随资料一起出现。最多 8 级，每级最多 60 字，整条路径最多 180 字。

### 3. 确认并发布

核对附件数量、文件大小和目录。选择正式发布，别选 **Pre-release**，再点 **Publish release**。如果想稍后再发，点 **Save draft**，下次从[发行版与草稿](https://github.com/OVPxSLIxOJ/joke-library/releases)找到原批次继续。

网站不收录草稿和预发布。**预发布附件仍可能公开**，请勿用它存放私人资料。

## 上传后怎么检查

1. 打开[网站更新进度](https://github.com/OVPxSLIxOJ/joke-library/actions/workflows/pages.yml)，按时间找发布后新出现的 **Sync and publish** 记录。黄色表示还在等待或运行，红叉表示失败。
2. 点进记录，等 **build**（生成目录）和 **deploy**（发布网站）都显示绿色对勾。回到[资料库](https://ovpxslixoj.github.io/joke-library/)刷新，打开目标目录，点一次标题，确认下载的是正确文件。
3. 在文件夹内点 **分享文件夹 → 复制链接**。想保留中文展示名，可私下把批次编号、英文文件名和中文标题发给站长。

## 遇到问题怎么办

| 情况 | 先这样处理 |
| --- | --- |
| 上传页打不开或看不到发布按钮 | 核对当前账号、邀请是否已接受。仍打不开，请站长检查协作者名单，不要借用站长账号 |
| 上传中断或不确定是否发布成功 | 在[发行版列表](https://github.com/OVPxSLIxOJ/joke-library/releases)按批次编号找原记录，检查草稿和附件，避免再发一份 |
| 已发布却找不到文件 | 切到 **全部文件**，选 **全部格式**，按英文文件名的一部分搜索。再检查附件区、扩展名、正式发布状态和目录拼写 |
| 没有新记录，或记录出现红叉 | [按站长手册检查同步](MAINTAINERS.md#网站没有更新)。把失败记录的网址发给站长即可，无需重新上传 |
| 传错位置或需要换新版 | 把文件名、原目录和目标位置发给站长。改发行版标题可能影响同一批的其他资料 |
| 误传了隐私文件 | 立即停止转发，私下通知站长并尽快[下架原件](MAINTAINERS.md#替换或下架资料)。不要把文件或个人信息贴进公开的 Issue |

[GitHub 官方发布说明](https://docs.github.com/zh/repositories/releasing-projects-on-github/managing-releases-in-a-repository) · [附件数量与大小限制](https://docs.github.com/zh/repositories/releasing-projects-on-github/about-releases)
