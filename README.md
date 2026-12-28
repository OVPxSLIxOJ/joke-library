# Joke Library

[学习资料库](https://ovpxslixoj.github.io/joke-library/) · [同步记录](https://github.com/OVPxSLIxOJ/joke-library/actions/workflows/pages.yml)

本网站仅发布指定飞书文件夹中可公开阅读的资料索引。点击标题前往飞书。文件下载受飞书权限控制，收藏保存在读者当前浏览器。

## 站点所有者首次配置

1. 进入 [Pages 设置](https://github.com/OVPxSLIxOJ/joke-library/settings/pages)，在 Build and deployment 的 Source 选择 **GitHub Actions**。首次可先手动运行工作流，发布空目录。
2. 在[飞书开放平台](https://open.feishu.cn/app)创建企业自建应用，添加「机器人」能力。在「权限管理」开通应用身份的 `drive:drive:readonly`，用于[列出文件](https://open.feishu.cn/document/server-docs/docs/drive-v1/folder/list)和[核对分享权限](https://open.feishu.cn/document/server-docs/docs/permission/permission-public/get)。创建版本并发布，可用范围涵盖资料所有者。部分组织需要管理员审核。
3. 在应用所在团队建专用群，将应用作为群机器人加入。新建独立的资料文件夹，只将这个文件夹以可阅读权限分享给该群。[飞书文件夹授权说明](https://open.feishu.cn/document/uAjLw4CM/ugTN1YjL4UTN24CO1UjN/trouble-shooting/how-to-add-permissions-to-app?lang=zh-CN)
4. 在 [Actions secrets](https://github.com/OVPxSLIxOJ/joke-library/settings/secrets/actions) 依次用 **New repository secret** 保存下表三项。不要把值写入源代码、提交记录、Issue 或聊天消息。
5. 在[同步记录](https://github.com/OVPxSLIxOJ/joke-library/actions/workflows/pages.yml)点 **Run workflow**，选择 main。首次用一份可公开的文件测试，以退出登录的浏览器检查首页和原文。

| Secret | 获取位置 |
| --- | --- |
| `FEISHU_APP_ID` | 应用「凭证与基础信息」中的 App ID |
| `FEISHU_APP_SECRET` | 同一页面的 App Secret |
| `FEISHU_FOLDER_TOKEN` | 打开飞书云盘原始文件夹，复制地址 `/drive/folder/` 后、问号前的一段字符，勿填整个分享链接 |

## 日常上传与下架

上传原格式 PDF、PPT、PPTX、DOC 或 DOCX，使用一级子文件夹名作为课程名。根目录的文件归入「通用资料」。将准备公开的文件设为「互联网获得链接的人可阅读」。只应对完全用于公开分享的目录批量设定此权限，子文件夹和文件通常会继承。私有、组织内可见、可编辑的文件及快捷方式不进入目录。请勿将姓名、学号等个人信息写在公开文件名和课程名中。

默认每 3 小时检查一次，可手动触发。工作流通过应用身份查询文件名、更新时间、分享权限与原文链接，生成站点目录，原文件留在飞书。目录不写回 Git。每次全量检查消耗飞书 API 调用额度。GitHub 可能延迟执行，[公开仓库连续 60 天没有活动会停用定时工作流](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)。

下架时先在飞书关闭公开分享，再手动同步。同步失败时旧目录可能继续展示，需在 Actions 检查运行记录。若飞书有外部分享限制，不要绕开组织策略。仅将允许完全公开的资料放入专用目录。

## 本地检查

使用 Node.js 24 运行 `node --test sync.test.mjs`。未配置凭据时，仓库中只有空目录，直接打开 `site/index.html` 可查看界面。
