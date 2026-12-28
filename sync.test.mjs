import {test} from 'node:test';
import assert from 'node:assert/strict';
import {accessToken, catalog} from './sync.mjs';

test('用飞书 OAuth 应用凭证申请云盘只读令牌，禁止重定向', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://accounts.feishu.cn/oauth/v3/token');
    assert.equal(options.redirect, 'error');
    assert.equal(options.method, 'POST');
    assert.deepEqual(Object.fromEntries(new URLSearchParams(options.body)), {
      client_id:'app', client_secret:'test+&', grant_type:'client_credentials', scope:'drive:drive:readonly'
    });
    return Response.json({access_token:'issued', token_type:'Bearer', expires_in:7200});
  });
  assert.equal(await accessToken('app','test+&'), 'issued');
});

test('平台拒绝认证时只报告阶段和错误码，不输出返回正文', async t => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({code:21001, error:'access_denied', error_description:'private detail'}, {status:403}));
  await assert.rejects(() => accessToken('app','test'), {message:'飞书应用认证失败，代码 21001'});
});

const file = (token, name) => ({token, type:'file', name, modified_time:'1767225600',
  url:'https://example.feishu.cn/file/' + token + '?from=share', owner_id:'not-for-publication'});
const readable = {permission_public:{external_access:true, link_share_entity:'anyone_readable'}};

test('分页和子目录只收录公开只读文件，跳过快捷方式、私有与可编辑文件', async () => {
  const items = await catalog('root', async path => {
    if (path.includes('folder_token=course')) return {files:[file('slides','第二讲.PPTX')]};
    if (path.includes('page_token=next')) return {files:[
      file('doc','模板.docx'), file('notes','讲义.pdf'), file('skip','other.zip'),
      {type:'shortcut', name:'shortcut.pdf',token:'link'}]};
    if (path.includes('folder_token=root')) return {files:[
      {type:'folder',name:'物理',token:'course'},file('notes','讲义.pdf'),
      file('internal','内部.pdf'),file('edit','编辑.doc')], has_more:true,next_page_token:'next'};
    if (path.includes('/internal/')) return {permission_public:{external_access:false,link_share_entity:'tenant_readable'}};
    if (path.includes('/edit/')) return {permission_public:{external_access:true,link_share_entity:'anyone_editable'}};
    assert.match(path,/^drive\/v1\/permissions\/(notes|doc|slides)\/public\?type=file$/);
    return readable;
  });
  assert.deepEqual(items.map(i=>[i.title,i.subject,i.format]),[
    ['讲义','通用资料','PDF'],['模板','通用资料','Word'],['第二讲','物理','PPT']]);
  assert.doesNotMatch(JSON.stringify(items), /not-for-publication|from=share/);
});
test('目录或权限异常时停止发布', async () => {
  const doc = file('item','文件.pdf');
  const run = () => catalog('root', async path => path.includes('files?') ? {files:[doc]} : readable);
  doc.url = 'https://example.feishu.cn.example.org/file/item';
  await assert.rejects(run, /飞书地址/);
  await assert.rejects(catalog('root', async () => ({files:[doc]})), /权限/);
  await assert.rejects(catalog('root', async () => ({files:[],has_more:true})), /分页/);
});
