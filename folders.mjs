export function pathName(value) {
  if (typeof value !== 'string') throw Error('请选择文件夹。');
  const parts = value.split('/').map(s=>s.trim().normalize());
  if (parts.length > 8 || value.length > 180 || parts.some(s=>
    !s || s === '.' || s === '..' || s.length > 60 || /[\\\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(s))) {
    throw Error('文件夹名不能为空，单级最多 60 字，路径最多 8 级、180 字。请用 / 分隔。');
  }
  return parts.join('/');
}

export function inside(path, folder) {
  return path === folder || path.startsWith(folder + '/');
}

export function folderList(layout, docs) {
  const paths = new Set();
  for (const item of docs) {
    item.subject = pathName(layout.files[item.id] ?? item.subject);
    const title = layout.titles?.[item.id]?.trim();
    if (title) item.title = title;
  }
  for (const path of [...layout.folders, ...docs.map(item=>item.subject)]) {
    const levels = pathName(path).split('/');
    for (let i=1; i<=levels.length; i++) paths.add(levels.slice(0,i).join('/'));
  }
  return [...paths].sort((a,b)=>a.localeCompare(b,'zh-CN',{numeric:true}));
}

export function changeLayout(layout, docs, {op, from, to, id}) {
  let folders = folderList(layout,docs);
  const files = {...layout.files};
  if (op !== 'remove') to = pathName(to);
  if (op === 'move') {
    if (!folders.includes(to) || !docs.some(d=>d.id === id)) throw Error('资料或目标文件夹不存在。');
    files[id] = to;
  } else if (op === 'create') {
    if (folders.includes(to)) throw Error('文件夹已存在。');
    folders.push(to);
  } else {
    if (!folders.includes(from)) throw Error('找不到原文件夹。');
    if (op === 'remove') {
      if (docs.some(d=>inside(d.subject,from)) || folders.some(p=>p.startsWith(from+'/'))) {
        throw Error('只能删除空文件夹，请先移出资料和子文件夹。');
      }
      folders = folders.filter(p=>p!==from);
    } else if (op === 'rename') {
      if (folders.includes(to) || inside(to,from) || to.split('/').slice(0,-1).join('/') !== from.split('/').slice(0,-1).join('/')) {
        throw Error('请选择同级中未使用的名称。');
      }
      const rename = p => pathName(to + p.slice(from.length));
      folders = folders.map(p=>inside(p,from) ? rename(p) : p);
      for (const doc of docs) if (inside(doc.subject,from)) files[doc.id] = rename(doc.subject);
    } else throw Error('无法识别该操作。');
  }
  return {...layout,folders:folderList({folders,files},[]),files};
}
