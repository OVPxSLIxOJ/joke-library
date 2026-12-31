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
  if (layout.trash !== undefined && (!layout.trash || Array.isArray(layout.trash) ||
      typeof layout.trash!=='object' || Object.entries(layout.trash).some(([id,time])=>
        !/^github-\d+$/.test(id) || typeof time!=='string' || !Number.isFinite(Date.parse(time))))) {
    throw Error('回收站记录异常，已停止同步。');
  }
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

export function selection(layout,docs,ids,trashed) {
  if(!Array.isArray(ids) || !ids.length || new Set(ids).size!==ids.length) throw Error('请选择不重复的资料。');
  const byId=new Map(docs.map(d=>[d.id,d]));
  return ids.map(id=>{
    if(!byId.has(id) || !/^github-\d+$/.test(id) || Boolean(layout.trash?.[id])!==trashed)
      throw Error('资料已变化，请刷新后重新选择。');
    return byId.get(id);
  });
}

export function changeLayout(layout, docs, {op, from, to, id, ids=[id]}) {
  let folders = folderList(layout,docs);
  const files = {...layout.files};
  if (op==='trash'||op==='restore') {
    const trash={...layout.trash};
    const stamp=new Date().toISOString();
    for(const item of selection(layout,docs,ids,op==='restore')){
      if(op==='restore')delete trash[item.id];
      else trash[item.id]=stamp;
    }
    return {...layout,folders,trash};
  }
  if (op==='relocate') {
    if (!folders.includes(from) || (to!=='' && !folders.includes(to)) || inside(to,from))
      throw Error('请选择其他上级文件夹，不能移入自身或子目录。');
    to=[to,from.split('/').at(-1)].filter(Boolean).join('/');
  }
  if (op !== 'remove') to = pathName(to);
  if (op === 'move') {
    if (!folders.includes(to)) throw Error('目标文件夹不存在。');
    for(const item of selection(layout,docs,ids,false))files[item.id]=to;
  } else if (op === 'create') {
    if (folders.includes(to)) throw Error('文件夹已存在。');
    folders.push(to);
  } else {
    if (!folders.includes(from)) throw Error('找不到原文件夹。');
    if (op === 'remove') {
      if (docs.some(d=>inside(d.subject,from)) || folders.some(p=>p.startsWith(from+'/'))) {
        throw Error('只能删除空文件夹，请检查子目录、资料和回收站内的资料。');
      }
      folders = folders.filter(p=>p!==from);
    } else if (op === 'rename'||op==='relocate') {
      if (folders.includes(to) || inside(to,from) || (op==='rename' && to.split('/').slice(0,-1).join('/') !== from.split('/').slice(0,-1).join('/'))) {
        throw Error('请选择同级中未使用的名称。');
      }
      const rename = p => pathName(to + p.slice(from.length));
      folders = folders.map(p=>inside(p,from) ? rename(p) : p);
      for (const doc of docs) if (inside(doc.subject,from)) files[doc.id] = rename(doc.subject);
    } else throw Error('无法识别该操作。');
  }
  return {...layout,folders:folderList({folders,files},[]),files};
}
