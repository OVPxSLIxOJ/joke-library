import {writeFileSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';

const formats = {pdf:'PDF', ppt:'PPT', pptx:'PPT', doc:'Word', docx:'Word'};

async function api(path, headers) {
  const response = await fetch('https://open.feishu.cn/open-apis/' + path, {
    headers, redirect: 'error', signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw Error('飞书请求失败，HTTP ' + response.status);
  const result = await response.json();
  if (result.code !== 0) throw Error('飞书接口错误，代码 ' + Number(result.code));
  return result;
}

export async function catalog(root, get) {
  if (!/^[a-zA-Z0-9_-]+$/.test(root)) throw Error('请检查文件夹 token。');
  const folders = new Map([[root, '通用资料']]);
  const files = new Map();
  for (const [folder, subject] of folders) {
    const params = new URLSearchParams({folder_token: folder, page_size:'100'});
    const pages = new Set();
    while (true) {
      const page = await get('drive/v1/files?' + params);
      if (!Array.isArray(page.files)) throw Error('文件列表格式异常');
      for (const item of page.files) {
        const {type, token, name} = item;
        if (!token || !name || !/^[a-zA-Z0-9_-]+$/.test(token)) continue;
        if (type === 'folder' && !folders.has(token)) {
          folders.set(token, folder === root ? name : subject);
          continue;
        }
        const ext = name.match(/\.(pdf|pptx?|docx?)$/i)?.[1].toLowerCase();
        if (type !== 'file' || !ext || files.has(token)) continue;
        const permissions = await get('drive/v1/permissions/' + token + '/public?type=file');
        const policy = permissions.permission_public;
        if (!policy) throw Error('无法确认文件分享权限。');
        if (policy.external_access !== true || policy.link_share_entity !== 'anyone_readable') continue;
        const url = new URL(item.url);
        if (url.protocol !== 'https:' || url.username || url.password || url.port ||
            !/^(?:[a-z0-9-]+\.)*feishu\.cn$/.test(url.hostname)) throw Error('文件链接不是飞书地址。');
        const stamp = Number(item.modified_time || item.created_time);
        if (!Number.isFinite(stamp) || stamp <= 0) throw Error('文件日期无效。');
        const date = new Date(stamp * 1000 + 8 * 3600000).toISOString().slice(0, 10);
        files.set(token, {id:token, title:name.slice(0, -ext.length - 1) || name,
          subject, format:formats[ext], date, url:url.origin + url.pathname});
      }
      if (!page.has_more) break;
      if (!page.next_page_token || pages.has(page.next_page_token)) throw Error('飞书分页异常。');
      pages.add(page.next_page_token);
      params.set('page_token', page.next_page_token);
    }
  }
  return [...files.values()];
}

export async function accessToken(client_id, client_secret) {
  const response = await fetch('https://accounts.feishu.cn/oauth/v3/token', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(20000),
    body:new URLSearchParams({grant_type:'client_credentials', client_id, client_secret, scope:'drive:drive:readonly'})
  });
  const auth = await response.json();
  if (!response.ok || auth.error || typeof auth.access_token !== 'string' || !auth.access_token) {
    const reason = Number.isInteger(auth.code) ? '代码 ' + auth.code : 'HTTP ' + response.status;
    throw Error('飞书应用认证失败，' + reason);
  }
  return auth.access_token;
}

async function sync() {
  const {FEISHU_APP_ID:app_id, FEISHU_APP_SECRET:app_secret, FEISHU_FOLDER_TOKEN:folder} = process.env;
  if (!app_id && !app_secret && !folder) {
    console.log('未配置飞书，使用空目录。');
    return;
  }
  if (!app_id || !app_secret || !folder) throw Error('请补齐三个飞书 Secrets。');
  const headers = {Authorization:'Bearer ' + await accessToken(app_id, app_secret)};
  const items = await catalog(folder.trim(), async path => {
    await sleep(220);
    return (await api(path, headers)).data;
  });
  writeFileSync('site/library.js', 'const library = ' + JSON.stringify(items) + ';\n');
  console.log('已生成公开资料目录，共 %d 份。', items.length);
}

if (import.meta.main) {
  try { await sync(); }
  catch (error) {
    // 公开运行日志不能包含飞书返回的正文、链接或访问令牌。
    console.error(error.constructor === Error ? error.message : '同步失败，请检查网络、权限和飞书配置。');
    process.exitCode = 1;
  }
}
