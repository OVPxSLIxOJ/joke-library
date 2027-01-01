'use strict';

const $ = selector => document.querySelector(selector);
const query = $('#query');
const format = $('#format');
const cards = $('#cards');
const dialog = $('dialog');
const body = $('#dialog-body');
const paths = typeof folders === 'undefined' ? [...new Set(library.map(item=>item.subject))] : folders;
const folderArea = $('#folders');
const links = new Map(Object.entries(typeof folderLinks==='undefined'?{}:folderLinks));
const pathIds = new Map([...links].map(([id,path])=>[path,id]));
let current = '', flat = false, recent = false;
const sort = $('#sort');
let custom = read('custom',null);
sort.value = read('sort','default');
if (!sort.value || (sort.value==='custom' && !custom)) sort.value='default';
let mode = sort.value;
function arrange(list, folder=false, stats) {
  if (mode==='custom') {
    const keys = folder ? custom?.folders : custom?.files;
    if (!Array.isArray(keys)) return list;
    const rank = new Map(keys.map((key,i)=>[key,i]));
    const pos = x=> (folder ? rank.get(pathIds.get(x))??rank.get(x) : rank.get(x.id)) ?? rank.size;
    return list.sort((a,b)=>pos(a)-pos(b));
  }
  if (mode==='name' || mode==='reverse') {
    const name = x=>folder ? x.split('/').at(-1) : x.title;
    return list.sort((a,b)=>name(a).localeCompare(name(b),'zh-CN',{numeric:true})*(mode==='name'?1:-1));
  }
  if ((!folder || stats) && mode!=='default') {
    const value = x=>{
      const item=folder ? stats.get(x) : x;
      return ['big','small'].includes(mode) ? item.size||0 : item.updated??Date.parse(item.date);
    };
    list.sort((a,b)=>(value(b)-value(a))*(['old','small'].includes(mode)?-1:1));
  }
  return list;
}
function changeMode(value) {
  mode = sort.value = value;
  render();
  write('sort',mode);
}
$('#editOrder').onclick = () => editOrder(arrange([...library]),arrange([...paths],true),false,order=>{
  if(order)order.folders=order.folders.map(p=>pathIds.get(p)||p);
  custom=order;
  changeMode(order?'custom':'default');
  write('custom',order);
});
sort.onchange = () => {
  if (sort.value==='custom' && !custom) {
    sort.value=mode;
    $('#editOrder').click();
  } else changeMode(sort.value);
};
function sizeText(n) {
  if (!Number.isFinite(n)) return '';
  const unit = Math.min(3,Math.max(0,Math.floor(Math.log2(n||1)/10)));
  return Number((n/1024**unit).toFixed(1))+' '+['B','KB','MB','GB'][unit];
}

function folderLink(path) {
  if(pathIds.has(path))return '#folder/'+pathIds.get(path);
  return '#library' + (path ? '/' + path.split('/').map(encodeURIComponent).join('/') : '');
}
function renderFolders(results, searching) {
  const crumbs = $('#crumbs');
  crumbs.replaceChildren();
  crumbs.hidden = flat || favoritesOnly || !current;
  if (!crumbs.hidden) {
    add(crumbs,'a','全部目录').href = folderLink('');
    let path = '';
    for (const part of current.split('/')) {
      path += (path ? '/' : '') + part;
      add(crumbs,'span','/').ariaHidden = 'true';
      if (current === path) add(crumbs,'strong',part);
      else add(crumbs,'a',part).href = folderLink(path);
    }
  }
  folderArea.replaceChildren();
  if (flat || favoritesOnly || searching) return;
  const prefix = current ? current+'/' : '';
  const stats = new Map(paths.filter(p=>p.startsWith(prefix) && !p.slice(prefix.length).includes('/'))
    .map(p=>[p,{count:0,size:0,updated:0}]));
  for (const item of results) {
    if (item.subject===current) continue;
    const entry=stats.get(prefix+item.subject.slice(prefix.length).split('/')[0]);
    if (!entry) continue;
    entry.count++;
    entry.size+=item.size||0;
    entry.updated=Math.max(entry.updated,item.updated||Date.parse(item.date));
  }
  const children=arrange([...stats.keys()],true,stats);
  if (mode==='old') children.sort((a,b)=>Number(!stats.get(a).count)-Number(!stats.get(b).count));
  for (const path of children) {
    const child = path.slice(prefix.length);
    const link = add(folderArea,'a','');
    link.href = folderLink(path);
    link.append($('#folder-mark').content.cloneNode(true));
    add(link,'strong',child);
    const info=stats.get(path);
    add(link,'span',['big','small'].includes(mode)?sizeText(info.size):info.count+' 份');
  }
}

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('joke.' + key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem('joke.' + key, JSON.stringify(value)); }
  catch { $('#status').textContent = '此浏览器无法保存偏好，更改仅在本次浏览生效。'; }
}
const saved = read('favorites', []);
const favorites = new Set(Array.isArray(saved) ? saved : []);

let favoritesOnly = false;

function add(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}

function show(title, caption) {
  body.replaceChildren();
  add(body, 'small', caption);
  add(body, 'h2', title).id = 'dialog-title';
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function render() {
  const searching = Boolean(query.value.trim() || format.value);
  const terms = query.value.toLowerCase().trim().split(/\s+/);
  const source = recent ? [...library].sort((a,b)=>(b.updated||Date.parse(b.date))-(a.updated||Date.parse(a.date))).slice(0,20) : library;
  const results = source.filter(item => {
    if (favoritesOnly && !favorites.has(item.id)) return false;
    if (current && item.subject !== current && !item.subject.startsWith(current+'/')) return false;
    if (format.value && format.value !== item.format) return false;
    const text = [item.title, item.subject, item.format].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  if (!recent) arrange(results);
  renderFolders(results,searching);
  const visible = flat || favoritesOnly || searching ? results : results.filter(item=>item.subject===current);
  $('#status').textContent = '';
  $('#count').textContent = results.length;
  $('#count').setAttribute('aria-label', '共 ' + results.length + ' 份资料');
  $('.empty').hidden = visible.length > 0 || folderArea.childElementCount > 0;
  const noFavorites = favoritesOnly && !library.some(item => favorites.has(item.id));
  $('.empty h2').textContent = noFavorites ? '还没有收藏' : '没有找到相关资料';
  $('.empty p').textContent = noFavorites ? '点击资料旁的书签，即可收藏到当前浏览器。' : '试试其他关键词，或清除当前的筛选条件。';
  $('#reset').textContent = noFavorites ? '去资料库看看' : '重置筛选';
  $('#reset').hidden = library.length === 0 || (!favoritesOnly && !searching && !results.length);
  if (!favoritesOnly && !searching && !results.length) {
    $('.empty h2').textContent = current ? '文件夹为空' : '暂无公开资料';
    $('.empty p').textContent = '新资料发布后会显示在这里。';
  }
  cards.replaceChildren();
  for (const item of visible) {
    const card = $('#card').content.firstElementChild.cloneNode(true);
    card.querySelector('b').textContent = item.format === 'Word' ? 'DOC' : item.format;
    card.querySelector('.meta span').textContent = item.subject.replaceAll('/', ' / ');
    card.querySelector('.meta small').textContent = sizeText(item.size);
    const date = card.querySelector('time');
    date.dateTime = item.date;
    date.textContent = item.date.replaceAll('-', '.');
    const open = card.querySelector('.open');
    open.textContent = item.title;
    const download = card.querySelector('.outbound');
    download.href = item.url;
    download.title = download.ariaLabel = '下载原件 '+item.title;
    open.href = '#file/'+item.id;
    open.title = (canRead(item)?'预览 ':'查看资料 ')+item.title;
    open.onclick = e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      viewFile(item);
    };
    const send = card.querySelector('.file-share');
    send.ariaLabel = '分享 '+item.title;
    send.onclick = () => share(item);
    const save = card.querySelector('.save');
    function mark() {
      const active = favorites.has(item.id);
      save.setAttribute('aria-pressed', active);
      save.setAttribute('aria-label', (active ? '取消收藏 ' : '收藏 ') + item.title);
    }
    mark();
    save.onclick = () => {
      if (favorites.has(item.id)) favorites.delete(item.id);
      else favorites.add(item.id);
      mark();
      if (favoritesOnly) render();
      write('favorites', [...favorites]);
    };
    cards.append(card);
  }
}

function reset() {
  query.value = format.value = '';
  render();
}
function route() {
  if (reader.open) reader.close();
  if (dialog.open) dialog.close();
  favoritesOnly = location.hash === '#favorites';
  recent = location.hash==='#recent';
  flat = location.hash === '#files' || recent;
  $('#sorting').hidden = recent;
  current = '';
  if (location.hash.startsWith('#folder/')) {
    current=links.get(location.hash.slice(8))||'';
    if (!paths.includes(current)) current='';
  } else if (location.hash.startsWith('#library/')) {
    try { current = decodeURIComponent(location.hash.slice(9)); } catch {}
    if (!paths.includes(current)) current = '';
  }
  $('#categories').hidden = favoritesOnly;
  $('#all-files').setAttribute('aria-current', flat && !recent ? 'page' : 'false');
  $('#recent').setAttribute('aria-current',recent?'page':'false');
  $('#by-folder').setAttribute('aria-current', flat ? 'false' : 'page');
  $('#share').setAttribute('aria-label', current ? '分享当前文件夹' : '分享本站');
  $('#share span').textContent = current ? '分享文件夹' : '分享本站';
  query.placeholder = current ? '搜索当前文件夹及子目录' : '搜索资料或文件夹';
  $('#heading').textContent = favoritesOnly ? '我的收藏' : recent ? '最近更新' : '学习资料库';
  if (recent) query.placeholder='搜索最近更新的 20 份资料';
  $('#home').setAttribute('aria-current', favoritesOnly ? 'false' : 'page');
  $('#saved-nav').setAttribute('aria-current', favoritesOnly ? 'page' : 'false');
  reset();
  window.scrollTo(0, 0);
  if(!current && /^#(folder|library)\//.test(location.hash)){
    $('#status').textContent='这个文件夹已下架或链接无效，请向分享者确认。';
    if(location.hash.startsWith('#library/')&&window.crypto?.subtle){
      const old=location.hash;
      let path;
      try { path=decodeURIComponent(old.slice(9)); } catch { return; }
      const bytes=new TextEncoder().encode(JSON.stringify([path,0]));
      crypto.subtle.digest('SHA-256',bytes).then(hash=>{
        const id=Array.from(new Uint8Array(hash,0,10),n=>n.toString(16).padStart(2,'0')).join('');
        if(location.hash===old && links.has(id))location.replace('#folder/'+id);
      });
    }
  }
  if (location.hash.startsWith('#file/')) {
    const item = library.find(i=>i.id===location.hash.slice(6));
    if (item) viewFile(item);
    else $('#status').textContent = '分享的资料已下架或链接无效。';
  }
}
function theme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('#theme use').setAttribute('href', dark ? '#sun' : '#moon');
  $('#theme').setAttribute('aria-label', dark ? '切换到浅色模式' : '切换到深色模式');
}
function layout(list) {
  cards.classList.toggle('list', list);
  $('#tiles').setAttribute('aria-pressed', !list);
  $('#rows').setAttribute('aria-pressed', list);
}

query.oninput = format.onchange = render;
document.addEventListener('keydown', event => {
  if (event.key === '/' && !$('dialog[open]') && document.activeElement !== query &&
      !event.ctrlKey && !event.altKey && !event.metaKey && !event.isComposing) {
    event.preventDefault();
    query.focus();
  }
});
$('form').onsubmit = event => {
  event.preventDefault();
  query.blur();
  render();
};
$('#reset').onclick = () => {
  if (favoritesOnly && !library.some(item => favorites.has(item.id))) location.hash = 'library';
  else reset();
};
$('#theme').onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  theme(dark);
  write('dark', dark);
};
for (const id of ['tiles', 'rows']) {
  $('#' + id).onclick = () => {
    layout(id === 'rows');
    write('list', id === 'rows');
  };
}
$('#close-dialog').onclick = () => dialog.close();
$('#back-top').onclick = () => window.scrollTo(0, 0);
dialog.onclick = e => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  }
};
$('#about').onclick = () => {
  show('关于本站', 'Joke Library');
  add(body, 'p', '进入文件夹可搜索所有子目录。「最近更新」显示最新的 20 份资料。按 / 直接搜索。');
  add(body, 'h3', '阅读和下载');
  add(body, 'p', '点击标题逐页预览 PDF，点下载图标获取原件。GitHub 下载不稳定时，可在部分资料的预览页选择备用下载，解压 ZIP 后使用。');
  add(body, 'h3', '收藏与隐私');
  add(body, 'p', '点击排序旁的双箭头可调整资料和文件夹顺序。个人排序、收藏、视图和深色模式只保存在当前浏览器中。');
};
$('#share').onclick = () => share();
function share(item) {
  show(item ? '分享资料' : current ? '分享当前文件夹' : '分享本站', 'Joke Library');
  const url = new URL('./', location.href);
  if (url.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    add(body, 'p', '当前是本机预览，其他设备无法通过这个地址访问。');
    add(body, 'p', '发布到 GitHub Pages 后，这里就能复制网站链接。');
    return;
  }
  add(body, 'p', item ? item.title : '复制链接，分享给同学。');
  const field = add(body, 'input', '');
  if (item) url.hash='file/'+item.id;
  else if (current) url.hash = folderLink(current);
  field.value = url.href;
  field.readOnly = true;
  field.setAttribute('aria-label', '网站链接');
  field.onclick = () => field.select();
  const copy = add(body, 'button', '复制链接');
  copy.className = 'primary';
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(url.href); copy.textContent = '链接已复制'; }
    catch { field.select(); copy.textContent = '请手动复制选中的链接'; }
  };
};
const reader = $('#reader');
const sheet = $('#sheet');
const image = $('#sheet img');
const pageNum = $('#pageNum');
const canRead = item=>item.format==='PDF' && /^[a-f0-9]{64}$/.test(item.preview) &&
  Number.isInteger(item.pages) && item.pages>0 && item.pages<=1200;
function viewFile(item) {
  const ready = canRead(item);
  $('#fileTitle').textContent = item.title;
  $('#fileInfo').textContent = [item.subject,item.format,sizeText(item.size)].filter(Boolean).join(' · ');
  $('#original').href = item.url;
  const alternate=$('#alternate');
  alternate.hidden=!/^[a-f0-9]{64}$/.test(item.alternate);
  alternate.removeAttribute('href');
  if(!alternate.hidden){
    alternate.href='downloads/'+item.alternate+'.zip';
    alternate.download=item.title.replace(/[\\/:*?"<>|]/g,'_').slice(0,100)+'.zip';
  }
  $('#readerShare').onclick = ()=>share(item);
  $('#readerClose').onclick = ()=>reader.close();
  $('#pages').hidden = !ready;
  const note = $('#sheet p');
  note.textContent = '这份资料暂不支持预览，请下载原件查看。';
  image.hidden = true;
  let page=1, scale=100, compact=false;
  function go(n,full=false) {
    if (!Number.isInteger(n)||n<1||n>item.pages) { pageNum.value=page; return; }
    pageNum.value=page=n;
    $('#prev').disabled=n===1;
    $('#next').disabled=n===item.pages;
    image.hidden=true;
    note.textContent='正在加载第 '+n+' 页…';
    image.alt=item.title+' 第 '+n+' 页';
    image.onload=()=>{ note.textContent=''; image.hidden=false; sheet.scrollTo(0,0); };
    compact=!full && item.mobile===true && scale<=100 && matchMedia('(max-width:520px)').matches;
    image.onerror=()=>{
      if(compact)return go(n,true);
      note.textContent='此页加载失败。';
      add(note,'button','重试本页').onclick=()=>go(n);
    };
    image.src='preview/'+item.preview+'/'+(compact?'small/':'')+n+'.jpg';
  }
  function zoom(value) {
    scale=Math.max(50,Math.min(value,300));
    $('#zoom').textContent=scale+'%';
    $('#zoomOut').disabled=scale===50;
    $('#zoomIn').disabled=scale===300;
    image.style.width=scale+'%';
    if(compact && scale>100)go(page,true);
  }
  if (ready) {
    pageNum.max=item.pages;
    $('#total').textContent='/ '+item.pages;
    pageNum.onchange=()=>go(pageNum.valueAsNumber);
    pageNum.onkeydown=e=>{if(e.key==='Enter')pageNum.blur()};
    $('#prev').onclick=()=>go(page-1);
    $('#next').onclick=()=>go(page+1);
    $('#zoomOut').onclick=()=>zoom(scale-25);
    $('#zoomIn').onclick=()=>zoom(scale+25);
    $('#zoom').onclick=()=>zoom(100);
    zoom(100);
    go(1);
  }
  reader.onkeydown=e=>{
    if (!ready || e.target===pageNum) return;
    if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();
      go(page+(e.key==='ArrowRight'?1:-1));
    }
  };
  reader.showModal();
}
reader.onclose=()=>{
  if (reader.open) return;
  image.onload=image.onerror=null;
  image.removeAttribute('src');
  if (location.hash.startsWith('#file/')) history.replaceState(null,'','#library');
};
layout(read('list',true));
theme(read('dark',false));
window.onhashchange = route;
route();
