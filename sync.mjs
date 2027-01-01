import {readFileSync,writeFileSync} from 'node:fs';
import {folderList,pathName,ordered,folderLinks} from './folders.mjs';

export const repo = 'OVPxSLIxOJ/joke-library';
const formats = {pdf:'PDF', ppt:'PPT', pptx:'PPT', doc:'Word', docx:'Word'};

async function* list(path, token) {
  const headers = {Accept:'application/vnd.github+json', 'X-GitHub-Api-Version':'2026-03-10'};
  if (token) headers.Authorization = 'Bearer ' + token;
  for (let page = 1; ; page++) {
    const url = 'https://api.github.com/repos/' + repo + '/releases' + path + '?per_page=100&page=' + page;
    const response = await fetch(url, {headers, redirect:'error', signal:AbortSignal.timeout(30000)});
    if (!response.ok) throw Error('GitHub 请求失败，HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data)) throw Error('GitHub 列表格式异常');
    yield* data;
    if (data.length < 100) return;
  }
}

export async function catalog(token, details=false) {
  const files = new Map();
  for await (const release of list('', token)) {
    if (release.draft !== false || release.prerelease !== false || !release.published_at) continue;
    if (!Number.isSafeInteger(release.id)) throw Error('版本编号异常');
    let subject;
    try { subject = pathName(release.name?.trim() || release.tag_name); }
    catch { subject = '未分类'; }
    for await (const asset of list('/' + release.id + '/assets', token)) {
      const {id, name, state, browser_download_url} = asset;
      const ext = name.match(/\.(pdf|pptx?|docx?)$/i)?.[1].toLowerCase();
      if (state !== 'uploaded' || !ext || files.has(id)) continue;
      if (!Number.isSafeInteger(id)) throw Error('附件编号异常');
      const url = new URL(browser_download_url);
      if (!url.href.startsWith('https://github.com/' + repo + '/releases/download/') ||
          url.search || url.hash || !url.pathname.toLowerCase().endsWith('.' + ext)) {
        throw Error('附件链接不属于本仓库的发布文件');
      }
      const stamp = Date.parse(asset.updated_at || asset.created_at);
      if (!Number.isFinite(stamp)) throw Error('附件日期异常');
      const date = new Date(stamp + 8 * 3600000).toISOString().slice(0, 10);
      const title = (asset.label?.trim() || name).replace(/\.(pdf|pptx?|docx?)$/i,'') || name;
      files.set(id, {id:'github-' + id, title, subject, format:formats[ext], date, url:url.href,
        size:asset.size,updated:stamp,...(details ? {digest:asset.digest,ext} : {})});
    }
  }
  return [...files.values()];
}

export function publicIndex(layout,docs) {
  const folders=folderList(layout,docs);
  const items=docs.filter(d=>!layout.trash?.[d.id]).sort((a,b)=>b.updated-a.updated);
  return {items:ordered(items,layout.order?.files,d=>d.id),folders};
}

if (import.meta.main) {
  try {
    const docs = await catalog(process.env.GITHUB_TOKEN,true);
    const layout = JSON.parse(readFileSync(new URL('./folders.json', import.meta.url),'utf8'));
    const {items,folders} = publicIndex(layout,docs);
    const manifest=items.map(({id,size,url,digest})=>({id,size,url,digest}));
    writeFileSync('preview-input.json',JSON.stringify(manifest.sort((a,b)=>a.id.localeCompare(b.id))));
    for(const item of items){delete item.digest;delete item.ext}
    writeFileSync('site/library.js', 'const library = ' + JSON.stringify(items) +
      ';\nconst folders = ' + JSON.stringify(folders) +
      ';\nconst folderLinks = ' + JSON.stringify(folderLinks(layout,folders)) + ';\n');
    console.log('已生成公开资料目录，共 %d 份。', items.length);
  } catch (error) {
    console.error(error.constructor === Error ? error.message : '无法生成目录，请检查网络和版本信息。');
    process.exitCode = 1;
  }
}
