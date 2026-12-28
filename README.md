# Joke Library

[学习资料库](https://ovpxslixoj.github.io/joke-library/) · [上传资料](https://github.com/OVPxSLIxOJ/joke-library/releases/new) · [管理资料](https://github.com/OVPxSLIxOJ/joke-library/releases) · [同步记录](https://github.com/OVPxSLIxOJ/joke-library/actions/workflows/pages.yml)

这是一个公开的学习资料库。手机和电脑都可以用网址访问，按课程、标题和格式查找资料，点击标题下载原件。收藏和显示偏好保存在当前浏览器。

## 上传一批资料

1. 登录有仓库写入权限的 GitHub 账号，点击上方「上传资料」。
2. 点击 **Choose a tag**，输入一个没用过的简短标签，例如 `physics-01`，选择创建新标签。目标分支保持 **main**。
3. 在 **Release title** 填写课程名，例如「大学物理」。同一门课分多次发布时，可以用不同标签、相同标题。留空时会用标签名作为分类。
4. 将 PDF、PPT、PPTX、DOC、DOCX 原文件拖入附件区，等上传完成。检查文件名和扩展名。GitHub 可能调整文件名，若需指定展示标题，可以在附件旁编辑显示标签（Label）。每份资料单独上传，压缩包不会被收录。
5. 确认文件、文件名和版本说明都适合公开，点击 **Publish release**。**Save draft** 仅保存草稿。预发布的附件仍可能被公开访问，本站不收录预发布和草稿。

发布、修改或删除正式版本会触发同步。仅增删附件时，若未触发工作流，每 3 小时的定时检查也会更新目录。需要立即更新时，在[同步记录](https://github.com/OVPxSLIxOJ/joke-library/actions/workflows/pages.yml)点 **Run workflow**，选择 **main**。等待 build 和 deploy 都成功后刷新网站。

## 下架与隐私

在「管理资料」中编辑对应版本并删除附件，保存后检查原下载链接和同步结果。同步失败时保留上次成功发布的目录。删除附件无法收回他人已经保存的副本。重新上传会生成新的附件 ID，原收藏不会指向新文件。

网站与原件均公开，无需邀请码。只上传有权公开的文件，先移除姓名、学号、批注和文档属性中的隐私信息。不要把资料、访问令牌或个人信息写进仓库代码或 Issue。

## 运行方式

GitHub Actions 使用运行时的只读仓库令牌分页读取正式版本和附件信息，按附件 ID 去重。每次从 main 构建，只将网页和生成的目录部署到 GitHub Pages，原文件留在 Releases。网页不需要 API 密钥，也不会为每位访客单独请求 GitHub API。

定时任务可能延迟，[公开仓库连续 60 天没有活动时 GitHub 会暂停定时工作流](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)。可在 Actions 页面重新启用。使用 Node.js 24 在仓库根目录运行 `node --test` 检查同步规则，运行 `node sync.mjs` 读取公开资料并生成本地目录，再打开 `site/index.html` 预览。
