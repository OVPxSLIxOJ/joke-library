'use strict';

const $ = selector => document.querySelector(selector);
const query = $('#query');
const format = $('#format');
const cards = $('#cards');
const dialog = $('dialog');
const body = $('#dialog-body');
const paths = typeof folders === 'undefined' ? [...new Set(library.map(item=>item.subject))] : folders;
const folderArea = $('#folders');
let current = '', flat = false;

function folderLink(path) {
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
  const counts = new Map();
  for (const item of results) {
    const child = item.subject.slice(prefix.length).split('/')[0];
    counts.set(child,1+(counts.get(child)||0));
  }
  for (const path of paths) {
    if (!path.startsWith(prefix)) continue;
    const child = path.slice(prefix.length);
    if (child.includes('/')) continue;
    const link = add(folderArea,'a','');
    link.href = folderLink(path);
    link.append($('#folder-mark').content.cloneNode(true));
    add(link,'strong',child);
    add(link,'span',(counts.get(child)||0)+' 份');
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
  const results = library.filter(item => {
    if (favoritesOnly && !favorites.has(item.id)) return false;
    if (current && item.subject !== current && !item.subject.startsWith(current+'/')) return false;
    if (format.value && format.value !== item.format) return false;
    const text = [item.title, item.subject, item.format].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  }).sort((a, b) => b.date.localeCompare(a.date));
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
    const date = card.querySelector('time');
    date.dateTime = item.date;
    date.textContent = item.date.replaceAll('-', '.');
    const open = card.querySelector('.open');
    open.textContent = item.title;
    open.href = item.url;
    open.title = '从 GitHub 下载 ' + item.title;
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
  favoritesOnly = location.hash === '#favorites';
  flat = location.hash === '#files';
  current = '';
  if (location.hash.startsWith('#library/')) {
    try { current = decodeURIComponent(location.hash.slice(9)); } catch {}
    if (!paths.includes(current)) current = '';
  }
  $('#categories').hidden = favoritesOnly;
  $('#all-files').setAttribute('aria-current', flat ? 'page' : 'false');
  $('#by-folder').setAttribute('aria-current', flat ? 'false' : 'page');
  $('#share').setAttribute('aria-label', current ? '分享当前文件夹' : '分享本站');
  $('#share span').textContent = current ? '分享文件夹' : '分享本站';
  query.placeholder = current ? '搜索当前文件夹及子目录' : '搜索资料或文件夹';
  $('#heading').textContent = favoritesOnly ? '我的收藏' : '学习资料库';
  $('#home').setAttribute('aria-current', favoritesOnly ? 'false' : 'page');
  $('#saved-nav').setAttribute('aria-current', favoritesOnly ? 'page' : 'false');
  reset();
  window.scrollTo(0, 0);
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
  if (event.key === '/' && !dialog.open && document.activeElement !== query &&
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
  add(body, 'p', '进入文件夹后可搜索其中的所有子目录。切换到「全部文件」可按标题、目录或格式查找，点击标题下载原文件。按 / 可以直接搜索。');
  add(body, 'h3', '阅读和下载');
  add(body, 'p', '资料按更新时间排列。原文件保存在 GitHub Releases，下载后可用相应的阅读器或办公软件打开。');
  add(body, 'h3', '收藏与隐私');
  add(body, 'p', '收藏、视图和深色模式只保存在当前浏览器中，清除网站数据后会丢失。');
};
$('#share').onclick = () => {
  show(current ? '分享当前文件夹' : '分享本站', 'Joke Library');
  const url = new URL('./', location.href);
  if (url.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    add(body, 'p', '当前是本机预览，其他设备无法通过这个地址访问。');
    add(body, 'p', '发布到 GitHub Pages 后，这里就能复制网站链接。');
    return;
  }
  add(body, 'p', '复制链接，分享给同学。');
  const field = add(body, 'input', '');
  if (current) url.hash = folderLink(current);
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
layout(read('list',true));
theme(read('dark',false));
window.onhashchange = route;
route();
