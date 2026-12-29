let studentDesign=null;
const originalDisplay=new WeakMap();
function displaySettings(item,edits,fields){
  if(!originalDisplay.has(item)) originalDisplay.set(item,Object.fromEntries(Object.keys(fields).map(k=>[k,item[k]])));
  for(const [key,prop] of Object.entries(fields)) item[key]=edits?.[prop]||originalDisplay.get(item)[key];
}
function applyStudentLayout(data){
  const layout=data?.layout;
  if(!layout||!Array.isArray(layout.sections))return;
  studentDesign=layout;
  const order=layout.batches.map(b=>b.id);
  BATCHES.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  for(const b of BATCHES){
    const edit=layout.batches.find(item=>item.id===b.id);
    b.unlisted=!!edit?.hidden;
    displaySettings(b,edit,{title:'title',sub:'subtitle',faculty:'faculty'});
  }
  for(const t of ALL_TESTS){
    const edit=layout.papers.find(item=>item.id===t.id);
    displaySettings(t,edit,{title:'title'});
    t.unlisted=!!edit?.hidden;
    t.featured=!!edit?.featured;
  }
  renderNav(activeTab);
}
function listedPapers(){
  return ALL_TESTS.filter(t=>!t.unlisted||t.id===savedMock?.testId).sort((a,b)=>Number(!!b.featured)-Number(!!a.featured));
}
function listedBatch(b){return !b.unlisted||b.enrolled;}
function designCards(page,before){
  return studentDesign.cards.filter(c=>c.page===page&&c.before===before&&(!c.exam||c.exam===selectedExam)).map(c=>{
    const node=document.createElement(c.action?'button':'section');
    node.className='soft-card design-card';
    const heading=document.createElement('h3');
    heading.textContent=c.title;
    node.append(heading);
    if(c.body){
      const p=document.createElement('p');
      p.className='sub-text';
      p.textContent=c.body;node.append(p);
    }
    if(c.action){
      const label=document.createElement('strong');
      label.textContent=(c.button||tr('Open','खोलें'))+' →';node.append(label);
      node.onclick=()=>{
        if(c.action==='library')return openStudyLibrary();
        if(c.action==='doubts'){practiceTab='doubts';return setTab('practice');}
        if(c.target&&c.action==='tests'){
          const paper=listedPapers().find(t=>t.id===c.target);
          if(paper)return selectPaper(ALL_TESTS.indexOf(paper));
        }
        if(c.target&&c.action==='batches'&&BATCHES.some(b=>b.id===c.target&&listedBatch(b)))return openStudyTools(c.target,'lectures');
        setTab(c.action);
      };
    }
    return node;
  });
}
function arrangeStudentPage(body,title,page){
  if(!studentDesign)return;
  const heading=studentDesign.tabs.find(t=>t.id===page)?.title;
  if(heading)title.textContent=heading;
  if(page!=='home'){
    body.prepend(...designCards(page,'top'));
    body.append(...designCards(page,'end'));return;
  }
  const grid=body.querySelector('.home-layout');
  const blocks=new Map([...grid.querySelectorAll('[data-section]')].map(node=>[node.dataset.section,node]));
  const shortcuts=blocks.get('shortcuts');
  const buttons=[...shortcuts.children];
  for(const item of studentDesign.shortcuts){
    const b=buttons[['mocks','dpp','doubts','library'].indexOf(item.id)];
    if(!b)continue;
    if(item.label)b.replaceChildren(b.firstElementChild,document.createTextNode(item.label));
    shortcuts.append(b);
  }
  const items=[];
  for(const row of studentDesign.sections){
    items.push(...designCards(page,row.id));
    const node=blocks.get(row.id);
    if(!node||row.hidden)continue;
    if(row.title){
      const existing=node.querySelector('[data-heading],h3');
      if(existing)existing.textContent=row.title;
      else if(row.id==='notice'){
        const heading=document.createElement('b');heading.textContent=row.title;node.prepend(heading);
      }
    }
    items.push(node);
  }
  grid.style.gap=({compact:14,regular:22,airy:32})[studentDesign.spacing]+'px';
  grid.replaceChildren(...items,...designCards(page,'end'));
}
