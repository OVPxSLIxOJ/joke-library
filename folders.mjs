import {createHash} from 'node:crypto';

// Release titles can introduce folders before anyone saves a layout.
// Keep retired IDs reserved so recreating an old path cannot take over a link.
export function folderLinks(layout, folders) {
  const saved=layout.folderLinks||{};
  const active=new Set(folders), known=new Set();
  const links={};
  for(const [id,path] of Object.entries(saved)){
    if(!/^[a-f0-9]{20}$/.test(id))throw Error('目录编号异常');
    if(active.has(path)){links[id]=path;known.add(path)}
  }
  for(const path of active){
    if(known.has(path))continue;
    let id, n=0;
    do {
      id=createHash('sha256').update(JSON.stringify([path,n++])).digest('hex').slice(0,20);
    } while(Object.hasOwn(saved,id)||Object.hasOwn(links,id));
    links[id]=path;
  }
  return links;
}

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

export function ordered(values, keys, key=x=>x) {
  if(!Array.isArray(keys))return values;
  const rank=new Map(keys.map((id,i)=>[id,i]));
  return values.sort((a,b)=>(rank.get(key(a))??rank.size)-(rank.get(key(b))??rank.size));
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
  for (const path of [...layout.folders, ...docs.filter(item=>!layout.trash?.[item.id]).map(item=>item.subject)]) {
    const levels = pathName(path).split('/');
    for (let i=1; i<=levels.length; i++) paths.add(levels.slice(0,i).join('/'));
  }
  return ordered([...paths].sort((a,b)=>a.localeCompare(b,'zh-CN',{numeric:true})),layout.order?.folders);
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

function selectedRoots(roots,folders) {
  if(!Array.isArray(roots)||!roots.length||new Set(roots).size!==roots.length||
      roots.some(root=>!folders.includes(root)))throw Error('请刷新后重新选择文件夹。');
  return roots.filter(root=>!roots.some(parent=>parent!==root && inside(root,parent)));
}

export function changeLayout(layout, docs, {op, from, to, id, ids=[id], roots,order}) {
  let folders = folderList(layout,docs);
  const files = {...layout.files};
  if(op==='order'){
    const next={...layout};
    if(order===null){delete next.order;return next}
    const complete=(list,items)=>Array.isArray(list)&&list.length===items.length&&new Set(list).size===items.length&&
      items.every(item=>list.includes(item));
    if(!complete(order?.folders,folders)||!complete(order?.files,docs.filter(d=>!layout.trash?.[d.id]).map(d=>d.id)))
      throw Error('排序清单与当前目录不一致，请刷新重试。');
    next.order={folders:order.folders,files:order.files};
    return next;
  }
  let folderTrash=layout.folderTrash||[];
  if(op==='trashFolders'){
    const selected=selectedRoots(roots,folders);
    const links={...layout.folderLinks,...folderLinks(layout,folders)};
    const trash={...layout.trash}, at=new Date().toISOString();
    const entries=selected.map(root=>{
      const paths=folders.filter(p=>inside(p,root));
      const ids=[];
      for(const item of docs){
        if(trash[item.id]||!inside(item.subject,root))continue;
        trash[item.id]=at;
        files[item.id]=item.subject;
        ids.push(item.id);
      }
      const keys=Object.keys(links).filter(id=>links[id] && paths.includes(links[id]));
      const folderIds=keys.map(id=>[id,paths.indexOf(links[id])]);
      for(const id of keys)links[id]=null;
      return {root,paths,ids,at,folderIds};
    });
    folders=folders.filter(p=>!selected.some(root=>inside(p,root)));
    return {...layout,files,folders,trash,folderLinks:links,folderTrash:[...entries,...folderTrash]};
  }
  if(op==='restoreFolders'){
    if(!Array.isArray(roots)||!roots.length||new Set(roots).size!==roots.length||
        roots.some(i=>!Number.isSafeInteger(i)||!folderTrash[i]))throw Error('请重新选择待恢复的文件夹。');
    const trash={...layout.trash};
    const known=new Set(docs.map(d=>d.id));
    const links={...layout.folderLinks,...folderLinks(layout,folders)};
    for(const i of roots){
      const entry=folderTrash[i];
      for(const [id,index] of entry.folderIds||[])links[id]=entry.paths[index];
      folders.push(...entry.paths);
      for(const id of entry.ids){
        if(known.has(id)&&trash[id]===entry.at)delete trash[id];
      }
    }
    folderTrash=folderTrash.filter((_,i)=>!roots.includes(i));
    const next={...layout,folders,trash,folderTrash,folderLinks:links};
    return {...next,folders:folderList(next,docs)};
  }
  if (op==='trash'||op==='restore') {
    const trash={...layout.trash};
    const stamp=new Date().toISOString();
    for(const item of selection(layout,docs,ids,op==='restore')){
      if(op==='restore')delete trash[item.id];
      else trash[item.id]=stamp;
    }
    const next={...layout,folders,trash};
    if(op==='restore'&&folderTrash.length){
      const restored=new Set(ids);
      next.folderTrash=folderTrash.map(entry=>({...entry,ids:entry.ids.filter(id=>!restored.has(id))}));
    }
    return {...next,folders:folderList(next,docs)};
  }
  if (op==='moveFolders'||op==='relocate'||op==='rename') {
    const selected=selectedRoots(op==='moveFolders'?roots:[from],folders);
    if(op==='rename'){
      to=pathName(to);
      if(from.split('/').slice(0,-1).join('/')!==to.split('/').slice(0,-1).join('/'))
        throw Error('重命名只能修改当前这一级。');
    }else if((to!==''&&!folders.includes(to))||selected.some(root=>inside(to,root))){
      throw Error('不能移入自身、子目录或不存在的目录。');
    }
    const destinations=selected.map(root=>op==='rename'?to:pathName([to,root.split('/').at(-1)].filter(Boolean).join('/')));
    if(new Set(destinations).size!==destinations.length || destinations.some(p=>folders.includes(p)))
      throw Error('目标位置有同名文件夹或已在原位置，请调整选择。');
    const rename=p=>{
      const i=selected.findIndex(root=>inside(p,root));
      return i<0?p:pathName(destinations[i]+p.slice(selected[i].length));
    };
    const links={...layout.folderLinks,...folderLinks(layout,folders)};
    for(const [id,path] of Object.entries(links))if(path)links[id]=rename(path);
    folders=folders.map(rename);
    for(const doc of docs){
      const target=rename(doc.subject);
      if(target!==doc.subject)files[doc.id]=target;
    }
    const next={...layout,folders:folderList({folders,files},[]),files,folderLinks:links};
    if(layout.order)next.order={...layout.order,folders:layout.order.folders.map(rename)};
    if(folderTrash.length)next.folderTrash=folderTrash.map(entry=>({...entry,root:rename(entry.root),paths:entry.paths.map(rename)}));
    return next;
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
      const links={...layout.folderLinks,...folderLinks(layout,folders)};
      for(const id of Object.keys(links))if(links[id]===from)links[id]=null;
      layout={...layout,folderLinks:links};
      folders = folders.filter(p=>p!==from);
    } else throw Error('无法识别该操作。');
  }
  return {...layout,folders:folderList({folders,files},[]),files};
}
