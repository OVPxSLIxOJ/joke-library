'use strict';

// Both clients supply their own save handler. Only the manager can write to GitHub.
function editOrder(items, paths, shared, save) {
  const files = items.slice(), dirs = paths.slice();
  const box = add(document.body,'dialog','');
  box.className = 'sort-box';
  box.setAttribute('aria-label','自定义排序');
  box.onclose = () => box.remove();
  add(box,'h2',shared ? '网站默认顺序' : '自定义排序');
  add(box,'p',(shared ? '保存后将更新所有访客的默认顺序。' : '只保存在当前浏览器。')+'拖动或按箭头调整。');
  const filters = add(box,'div','');
  const kind = add(filters,'select','');
  kind.className = 'sort-kind';
  kind.setAttribute('aria-label','排序对象');
  kind.add(new Option('资料','files'));
  kind.add(new Option('文件夹','folders'));
  const scope = add(filters,'select','');
  scope.setAttribute('aria-label','所在目录');
  const list = add(box,'section','');
  const actions = add(box,'div','');
  const reset = add(actions,'button','恢复默认');
  const cancel = add(actions,'button','取消');
  const submit = add(actions,'button','保存');
  submit.className = 'sort-save';
  cancel.onclick = () => box.close();
  let resetting = false;
  reset.onclick = () => {
    resetting = !resetting;
    reset.textContent = resetting ? '撤销重置' : '恢复默认';
    filters.hidden = resetting;
    draw();
  };
  submit.onclick = () => {
    box.close();
    save(resetting ? null : {files:files.map(i=>i.id),folders:dirs});
  };
  function draw() {
    list.replaceChildren();
    if (resetting) {
      add(list,'p',shared ? '保存后，资料按最新优先、文件夹按名称排列。' : '保存后清除个人顺序，跟随网站默认顺序。');
      return;
    }
    const folder = kind.value === 'folders';
    const all = folder ? dirs : files;
    const indices = [];
    all.forEach((value,i) => {
      const parent = folder ? value.split('/').slice(0,-1).join('/') : value.subject;
      if (scope.value === parent || (!folder && !scope.value)) indices.push(i);
    });
    if (!indices.length) add(list,'p','此处暂无可排序的内容。');
    let dragging;
    function move(from,to) {
      if (from === to || from == null) return;
      const values = indices.map(i=>all[i]);
      values.splice(to,0,values.splice(from,1)[0]);
      indices.forEach((i,k)=>all[i]=values[k]);
      draw();
      const target = list.children[to];
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest'});
    }
    indices.forEach((index,i) => {
      const value = all[index];
      const row = add(list,'div','');
      row.className = 'sort-row';
      row.draggable = true;
      row.tabIndex = -1;
      const name = add(row,'span',folder ? value.split('/').at(-1) : value.title);
      if (!folder) add(name,'small',value.subject+' · '+value.format);
      for (const dir of [-1,1]) {
        const b = add(row,'button',dir<0?'↑':'↓');
        b.className = dir<0?'up':'down';
        b.setAttribute('aria-label',(dir<0?'上移 ':'下移 ')+name.firstChild.textContent);
        b.disabled = indices[i+dir] === undefined;
        b.onclick = () => move(i,i+dir);
      }
      row.ondragstart = e => { dragging=i; e.dataTransfer.setData('text/plain',String(i)); };
      row.ondragend = () => { dragging=undefined; };
      row.ondragover = e => { if (dragging!=null) e.preventDefault(); };
      row.ondrop = e => { e.preventDefault(); move(dragging,i); };
    });
  }
  kind.onchange = () => {
    scope.replaceChildren(new Option(kind.value==='folders'?'顶层目录':'全部资料',''));
    for (const path of paths) scope.add(new Option(path,path));
    draw();
  };
  scope.onchange = draw;
  kind.onchange();
  box.showModal();
}
