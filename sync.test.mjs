import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog, publicIndex} from './sync.mjs';
import {folderList, pathName, changeLayout, folderLinks} from './folders.mjs';

const hierarchy = {folders:['大一','大一/数学','大一/数学/课件','大二'], files:{}};
const docs = [{id:'github-1',subject:'大一/数学/课件'}, {id:'github-2',subject:'大一/数学分析'}];

test('目录编号在改名、移动、同名新建和回收站恢复后仍指向原目录',()=>{
  const apply=(l,input)=>changeLayout(l,structuredClone(docs),input);
  const links=l=>folderLinks(l,folderList(l,structuredClone(docs)));
  const initial=links(hierarchy);
  const key=Object.keys(initial).find(id=>initial[id]==='大一/数学/课件');
  assert.match(key,/^[a-f0-9]{20}$/);
  let l=apply(hierarchy,{op:'rename',from:'大一',to:'新'});
  assert.equal(links(l)[key],'新/数学/课件');
  l=apply(l,{op:'create',to:'大一/数学/课件'});
  assert.equal(links(l)[key],'新/数学/课件');
  l=apply(l,{op:'trashFolders',roots:['新/数学']});
  assert.ok(!links(l)[key]);
  l=apply(l,{op:'moveFolders',roots:['新'],to:'大二'});
  l=apply(l,{op:'restoreFolders',roots:[0]});
  assert.equal(links(l)[key],'大二/新/数学/课件');
  l=apply(l,{op:'trashFolders',roots:['大二/新']});
  l=apply(l,{op:'create',to:'大二/新/数学/课件'});
  assert.ok(!links(l)[key]);
  const second=Object.keys(links(l)).find(id=>links(l)[id]==='大二/新/数学/课件');
  assert.notEqual(second,key);
  l=apply(l,{op:'restoreFolders',roots:[0]});
  assert.equal(links(l)[key],'大二/新/数学/课件');
  assert.equal(links(l)[second],links(l)[key]);
});

test('公开顺序能同时整理目录和资料，保留新项目，不公开回收站',()=>{
  const input={op:'order',order:{files:['github-2','github-1'],folders:['大二','大一','大一/数学分析','大一/数学','大一/数学/课件']}};
  const saved=changeLayout(hierarchy,structuredClone(docs),input);
  const next=publicIndex(saved,structuredClone(docs));
  assert.deepEqual(next.items.map(i=>i.id),input.order.files);
  assert.deepEqual(next.folders,input.order.folders);
  const extra={id:'github-3',subject:'大三',updated:1};
  const more=publicIndex(saved,[...structuredClone(docs),extra]);
  assert.deepEqual(more.items.map(i=>i.id),[...input.order.files,extra.id]);
  assert.equal(more.folders.at(-1),'大三');
  assert.deepEqual(changeLayout(saved,structuredClone(docs),{op:'order',order:null}),hierarchy);
  for(const files of [[],['github-2','github-2'],['github-2','github-3']])
    assert.throws(()=>changeLayout(hierarchy,structuredClone(docs),{op:'order',order:{...input.order,files}}));
  const renamed=changeLayout(saved,structuredClone(docs),{op:'rename',from:'大一',to:'新'});
  assert.equal(publicIndex(renamed,structuredClone(docs)).folders[1],'新');
  const hidden=changeLayout(saved,structuredClone(docs),{op:'trash',ids:['github-2']});
  assert.deepEqual(publicIndex(hidden,structuredClone(docs)).items.map(i=>i.id),['github-1']);
});

test('多选移动保留子目录，父子去重，整批拒绝同名、循环、超深和过期路径',()=>{
  const paths=['大一/数学/课件','大一/数学','大一/数学分析'];
  const move=(to,roots=paths)=>changeLayout(hierarchy,structuredClone(docs),{op:'moveFolders',roots,to});
  const moved=move('大二');
  assert.deepEqual(Object.values(moved.files),['大二/数学/课件','大二/数学分析']);
  assert.ok(!moved.folders.includes('大一/数学'));
  for(const to of ['未知','大一/数学/课件','大一'])assert.throws(()=>move(to));
  for(const roots of [[],['大一','未知'],['大一','大一'],[''],null])assert.throws(()=>move('大二',roots));
  for(const [roots,to] of [[['甲/课','乙/课'],'大二'],[['甲/课'],'乙'],[['甲'],'1/2/3/4/5/6/7']])
    assert.throws(()=>changeLayout({folders:['甲/课','乙/课','大二','1/2/3/4/5/6/7'],files:{}},[],{op:'moveFolders',roots,to}));
});

test('批量删除文件夹隐藏整棵目录，恢复空目录，先前单独下架的资料仍留在回收站',()=>{
  const base={...hierarchy,folders:[...hierarchy.folders,'大一/空'],trash:{'github-2':'2026-01-01T00:00:00Z'}};
  const apply=(layout,op,roots)=>changeLayout(layout,structuredClone(docs),{op,roots});
  const deleted=apply(base,'trashFolders',['大一/数学','大二','大一']);
  assert.deepEqual(publicIndex(deleted,structuredClone(docs)),{folders:[],items:[]});
  assert.equal(deleted.folderTrash.length,2);
  assert.equal(deleted.trash['github-2'],base.trash['github-2']);
  for(const bad of [[],[2],[0,0],[-1],['0']])assert.throws(()=>apply(deleted,'restoreFolders',bad));
  const recovered=apply(deleted,'restoreFolders',[0,1]);
  assert.ok(recovered.folders.includes('大一/空')&&recovered.folders.includes('大二'));
  assert.deepEqual(recovered.trash,base.trash);
  assert.equal(recovered.folderTrash.length,0);
  assert.deepEqual(publicIndex(recovered,structuredClone(docs)).items.map(i=>i.id),['github-1']);
});

test('恢复旧文件夹不重新公开后来再次下架的文件',()=>{
  const change=(l,input)=>changeLayout(l,structuredClone(docs),input);
  let l=change(hierarchy,{op:'trashFolders',roots:['大一/数学']});
  l=change(l,{op:'restore',ids:['github-1']});
  assert.ok(publicIndex(l,structuredClone(docs)).folders.includes('大一/数学/课件'));
  l=change(l,{op:'trash',ids:['github-1']});
  l=change(l,{op:'restoreFolders',roots:[0]});
  assert.ok(l.trash['github-1']);
});

test('移动上级目录后仍可恢复删除的子目录及其内容',()=>{
  const change=(l,input)=>changeLayout(l,structuredClone(docs),input);
  let l=change(hierarchy,{op:'trashFolders',roots:['大一/数学']});
  l=change(l,{op:'moveFolders',roots:['大一'],to:'大二'});
  assert.equal(l.folderTrash[0].root,'大二/大一/数学');
  assert.ok(!publicIndex(l,structuredClone(docs)).folders.includes('大二/大一/数学'));
  l=change(l,{op:'restoreFolders',roots:[0]});
  assert.equal(publicIndex(l,structuredClone(docs)).items[0].subject,'大二/大一/数学/课件');
});

test('批量移动、下架、恢复不改变附件，公开索引完全排除回收站',()=>{
  const ids=docs.map(d=>d.id);
  const moved=changeLayout(hierarchy,structuredClone(docs),{op:'move',ids,to:'大二'});
  assert.deepEqual(Object.values(moved.files),['大二','大二']);
  const hidden=changeLayout(moved,structuredClone(docs),{op:'trash',ids});
  assert.deepEqual(publicIndex(hidden,structuredClone(docs)).items,[]);
  for(const op of ['move','trash']) assert.throws(()=>changeLayout(hidden,structuredClone(docs),{op,ids,to:'大一'}));
  const restored=changeLayout(hidden,structuredClone(docs),{op:'restore',ids:[ids[0]]});
  assert.deepEqual(publicIndex(restored,structuredClone(docs)).items,[{id:ids[0],subject:'大二'}]);
  for(const bad of [[],[ids[0],ids[0]],[ids[0],'github-404'],['__proto__']])
    assert.throws(()=>changeLayout(hierarchy,structuredClone(docs),{op:'trash',ids:bad}));
  assert.throws(()=>publicIndex({...hidden,trash:[]},structuredClone(docs)));
});

test('移动整棵目录，包括空文件夹和待恢复资料，拒绝循环与合并',()=>{
  const from='大一/数学', op='relocate';
  const layout={...hierarchy,folders:[...hierarchy.folders,from+'/空'],trash:{'github-1':'2026-12-01T00:00:00.000Z'}};
  for(const to of [from,from+'/空','未知','大一']) assert.throws(()=>changeLayout(layout,structuredClone(docs),{op,from,to}));
  const moved=changeLayout(layout,structuredClone(docs),{op,from,to:'大二'});
  assert.ok(moved.folders.includes('大二/数学/空'));
  assert.equal(moved.files['github-1'],'大二/数学/课件');
  assert.ok(!moved.files['github-2']);
  assert.deepEqual(moved.trash,layout.trash);
  assert.ok(changeLayout(moved,structuredClone(docs),{op,from:'大二/数学',to:''}).folders.includes('数学/空'));
});

test('多级路径包含每一级，不能穿越目录或合并同名文件夹', () => {
  assert.equal(pathName(' 大一 / 数学 / 课件 '),'大一/数学/课件');
  for (const path of ['a/../b','/x','a//b','a\\b','a/','x/\u202Ey']) assert.throws(()=>pathName(path));
  assert.deepEqual(folderList({folders:['大一/数学/课件'],files:{}},[]),['大一','大一/数学','大一/数学/课件']);
  assert.throws(()=> changeLayout(hierarchy,docs,{op:'create',to:'大一/数学'}));
  assert.throws(()=> changeLayout(hierarchy,docs,{op:'remove',from:'大一/数学'}));
  assert.throws(()=> changeLayout(hierarchy,docs,{op:'rename',from:'大一',to:'大二'}));
});

test('重命名与移动只影响目标子树，保留 ID 与空文件夹',()=>{
  const renamed = changeLayout(hierarchy,docs,{op:'rename',from:'大一/数学',to:'大一/高数'});
  assert.equal(renamed.files['github-1'],'大一/高数/课件');
  assert.ok(!renamed.files['github-2']);
  const moved = changeLayout(renamed,docs,{op:'move',id:'github-1',to:'大二'});
  assert.equal(moved.files['github-1'],'大二');
  assert.ok(moved.folders.includes('大一/高数/课件'));
  assert.throws(()=>changeLayout(moved,docs,{op:'move',id:'github-404',to:'大二'}));
  assert.throws(()=>changeLayout(moved,docs,{op:'move',id:'github-1',to:'未知'}));
  assert.ok(!changeLayout(moved,docs,{op:'remove',from:'大一/高数/课件'}).folders.includes('大一/高数/课件'));
});

test('移动资料保留按附件 ID 指定的中文标题，不影响同名文件',()=>{
  const titles = {'github-1':'高等数学 上册'};
  const items = docs.map(doc=>({...doc,title:'default'}));
  const moved = changeLayout({...hierarchy,titles},items,{op:'move',id:'github-1',to:'大二'});
  assert.deepEqual(moved.titles,titles);
  assert.deepEqual(items.map(item=>item.title),['高等数学 上册','default']);
});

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

test('大小和时间传给访客，管理信息不传给访客', async t=>{
  github(t,{'?per_page=100&page=1':[release],'/7/assets?per_page=100&page=1':[{...file(1,'test.pdf'),size:123,digest:'sha256:'+'a'.repeat(64)}]});
  const [d]=await catalog();
  assert.equal(d.size,123);
  assert.equal(d.updated,Date.parse(date));
  assert.ok(!d.digest&&!d.uploader);
});
