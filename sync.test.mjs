import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from './sync.mjs';

const repo = 'OVPxSLIxOJ/joke-library';
const date = '2026-01-01T16:30:00Z';
const release = {id:7, name:'物理', tag_name:'physics-1', draft:false, prerelease:false, published_at:date};
const file = (id, name) => ({id, name, state:'uploaded', updated_at:date,
  browser_download_url:'https://github.com/' + repo + '/releases/download/physics-1/' + encodeURIComponent(name)});

function github(t, responses) {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.redirect, 'error');
    const key = url.replace('https://api.github.com/repos/' + repo + '/releases', '');
    assert.ok(Object.hasOwn(responses, key), '未预期的请求 ' + key);
    const data = responses[key];
    return data instanceof Response ? data : Response.json(data);
  });
}

test('公开正式版本按课程收录 PDF、PPT 和 Word，忽略草稿、预发布和未完成附件', async t => {
  github(t, {
    '?per_page=100&page=1':[release, {...release,id:8,draft:true}, {...release,id:9,prerelease:true},
      {...release,id:10,published_at:null}],
    '/7/assets?per_page=100&page=1':[
      file(1,'讲义.PDF'), {...file(2,'slides.pptx'),label:'第一讲'}, file(3,'模板.doc'),
      file(4,'其他.zip'), {...file(5,'未完成.docx'),state:'starter'}, file(6,'补充.ppt'),file(7,'复习.docx')]
  });
  const items = await catalog();
  assert.deepEqual(items.map(i=>[i.title,i.format]), [
    ['讲义','PDF'],['第一讲','PPT'],['模板','Word'],['补充','PPT'],['复习','Word']]);
  assert.equal(items[0].url, file(1,'讲义.PDF').browser_download_url);
  assert.equal(items[0].id,'github-1');
  assert.equal(items[0].date,'2026-01-02');
  assert.ok(items.every(i=>i.subject==='物理'));
});

test('版本和附件都支持翻页，重叠页按附件 ID 去重', async t => {
  github(t, {
    '?per_page=100&page=1':Array.from({length:100},(_,id)=>({...release,id:id+10,draft:true})),
    '?per_page=100&page=2':[{...release,name:null}],
    '/7/assets?per_page=100&page=1':Array.from({length:100},(_,i)=>file(i+1,i+'.pdf')),
    '/7/assets?per_page=100&page=2':[file(100,'99.pdf'),file(101,'末页.ppt')]
  });
  const items = await catalog();
  assert.equal(items.length,101);
  assert.equal(items.at(-1).subject,'physics-1');
  assert.equal(items.at(-1).title,'末页');
});

test('禁止链接跳出本仓库及错误响应覆盖站点', async t => {
  const pages = {'?per_page=100&page=1':[release]};
  const key = '/7/assets?per_page=100&page=1';
  github(t,pages);
  for (const url of ['https://github.com.example.org/foo.pdf','https://github.com/elsewhere/files/releases/download/tag/a.pdf','javascript:alert(1)']) {
    pages[key] = [{...file(1,'a.pdf'),browser_download_url:url}];
    await assert.rejects(catalog(), /附件链接/);
  }
  pages[key] = new Response('private detail',{status:403});
  await assert.rejects(catalog(), {message:'GitHub 请求失败，HTTP 403'});
  pages[key] = {};
  await assert.rejects(catalog(), /列表格式/);
});

test('未发布资料时生成空目录', async t => {
  github(t,{'?per_page=100&page=1':[]});
  assert.deepEqual(await catalog(),[]);
});
