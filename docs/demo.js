import {stores,people,navGroups,pageInfo,showcaseSteps} from './data.js';
import {icon} from './icons.js';
import {lightMarkup,mascotMarkup,winterMarkup} from './holiday.js';
import {operationViews, operationAction} from './operations.js';
import {peopleViews, peopleAction} from './people.js';
import {reportingViews, reportingAction} from './reporting.js';

const storageKey='the-space-showcase-v4';
const baseState=()=>({
  space:'Retail',location:'Northside',persona:'Manager',
  team:{},report:{},prefs:{},
  contracted:{},timeline:[],locked:false,snow:false,tree:true,scarf:false,
});
function loadState(){
  try{
    const stored=JSON.parse(localStorage.getItem(storageKey));
    if (!stored || !['Retail','Washers','Both'].includes(stored.space)) return baseState();
    if (stored.ops && (!Number.isInteger(stored.ops.week) || typeof stored.ops.rosterDate!=='string')) delete stored.ops;
    return {...baseState(),...stored,locked:false};
  }catch{return baseState();}
}

let state=loadState();
let menuOpen=false;
let dialogFocus;
let toastTimer;
let baxterThread=[];
let baxterFlow=null;

const app=document.getElementById('app');
const pop=document.getElementById('dialog');
const toastBox=document.getElementById('toast');
const aliases={'daily-roster':'roster','daily-checklist':'checklist','staff-inbox':'inbox','messages':'inbox','document-center':'documents','eod-reports':'eod','roles-permissions':'roles'};
const page=()=>{
  const fragment=location.hash.replace(/^#\/?/,'').split(/[?#]/)[0]||'home';
  const route=aliases[fragment]||fragment;
  return pageInfo[route]?route:'home';
};
const esc=(value='')=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const matchesSpace=(store)=>state.space==='Both'||store.space===state.space;
const activeStores=()=>stores.filter(matchesSpace);
const activePeople=()=>people.filter(person=>activeStores().some(store=>store.name===person.location));
const allowed=(path)=>path!=='roles'||state.persona==='Manager';
const userLabel=()=>state.persona==='Manager'?'Avery Brooks':state.persona==='Keyholder'?'Jordan Lee':'Taylor Reed';
const identity=()=>state.persona==='Manager'?'AB':state.persona==='Keyholder'?'JL':'TR';
const activeLocation=()=>activeStores().find(store=>(store.name===state.location||store.id===state.location))||activeStores()[0];
const destination=(name)=>name==='home'?'#/':'#/'+name;

function persist(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{/* Private browsing can run the demo in memory. */}}
function toast(message){
  if(!message)return;
  toastBox.textContent=message;
  toastBox.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toastBox.classList.remove('show'),4600);
}
function log(action,detail){
  state.timeline.unshift({action,detail});
  state.timeline=state.timeline.slice(0,22);
}
function modal({title,body='',footer='',drawer=false,wide=false}){
  if(!pop.open)dialogFocus=document.activeElement;
  pop.dataset.drawer=drawer;
  pop.dataset.wide=wide;
  pop.innerHTML='<header class="dialog-top"><h2 id="dialog-title">'+esc(title)+'</h2><button class="icon-btn" type="button" data-action="shell:close" aria-label="Close">'+icon('close')+'</button></header><div class="dialog-body">'+body+'</div><footer class="dialog-footer">'+footer+'</footer>';
  if(!pop.open)pop.showModal();
}
function closeModal(){if(pop.open)pop.close();}
function navigate(path){
  const normalized=aliases[path]||path;
  closeModal();
  menuOpen=false;
  const hash=destination(normalized);
  if(location.hash===hash||normalized==='home'&&!location.hash){
    render();
  }else{
    history.pushState(null,'',hash);
    render();
  }
  window.scrollTo({top:0,left:0,behavior:'instant'});
}
function context(){
  return {state,icon,esc,people,stores,spaceStores:activeStores(),activePeople:activePeople(),
    navigate,toast,modal,closeModal,render,persist,log,allowed};
}
function link(path,title=pageInfo[path]?.title,classes='nav-link'){
  const data=pageInfo[path];
  return '<a class="'+classes+'" href="'+destination(path)+'" data-action="shell:navigate" data-path="'+path+'" '+(page()===path?'aria-current="page"':'')+' title="'+esc(title)+'">'+icon(data?.icon)+'<span class="side-label">'+esc(title)+'</span><i class="nav-active-dot" aria-hidden="true"></i></a>';
}
function button(label,action,glyph,classes='btn'){
  return '<button class="'+classes+'" type="button" data-action="'+action+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+icon(glyph)+(classes.includes('icon-btn')?'':'<span>'+esc(label)+'</span>')+'</button>';
}
function sidebar(){
  return '<button class="mobile-curtain '+(menuOpen?'open':'')+'" type="button" data-action="shell:mobile" aria-label="Close navigation"></button>'+
    '<aside class="side '+(menuOpen?'mobile-open':'')+'">'+
    '<a class="brand" data-action="shell:navigate" data-path="home" href="#/" aria-label="The Space home"><strong class="full-wordmark">The Space<span>.</span></strong><strong class="compact-wordmark">S<span>.</span></strong><small>Foundation Tech Workspace</small>'+mascotMarkup()+'<span class="pine" aria-hidden="true"><i></i><i></i><i></i><b class="tree-star">✦</b><b class="tree-ornaments"></b></span></a>'+
    '<div class="side-top"><div class="space-row"><span class="eyebrow">Spaces</span><div class="spaces" role="group" aria-label="Workspaces">'+
      ['Retail','Both','Washers'].map(space=>'<button type="button" data-action="shell:space" data-value="'+space+'" aria-pressed="'+(state.space===space)+'">'+space+'</button>').join('')+
    '</div></div><button class="btn side-search" type="button" data-action="shell:find" aria-label="Find a page">'+icon('search',15)+'<span class="side-label">Find a page</span><kbd class="side-label">⌘ K</kbd></button></div>'+
    '<nav aria-label="Main navigation">'+link('home')+navGroups.map(({name,tone,items})=>{
      const rows=items.filter(([id])=>allowed(id));
      return '<details class="nav-group" data-group="'+tone+'" '+(!state.contracted[tone]||state.sidebar?'open':'')+'><summary>'+esc(name)+icon('down',11)+'</summary>'+rows.map(([id])=>link(id)).join('')+'</details>';
    }).join('')+'</nav>'+
    '<div class="side-account"><div class="account-person"><span class="avatar">'+identity()+'</span><span class="side-label">'+userLabel()+'</span>'+button('Notifications','shell:notifications','bell','icon-btn account-bell')+'</div>'+
    '<div class="account-actions">'+button(state.sidebar?'Expand navigation':'Collapse navigation','shell:sidebar',state.sidebar?'right':'left','icon-btn')+
      button('Settings','shell:settings','settings','icon-btn')+
      button('Lock workspace','shell:lock','lock','icon-btn')+
      button('Preview sign-in','shell:signout','logout','icon-btn')+
    '</div><div class="account-role">'+state.persona+'</div></div></aside>';
}
function masthead(path){
  const data=pageInfo[path];
  const festive=path!=='schedule';
  return '<header class="masthead '+(festive?'festive':'')+'"><div class="head-main"><h1>'+
    button('Open navigation','shell:mobile','menu','icon-btn mobile-toggle')+
    icon(data.icon,20)+'<span>'+esc(data.title)+'</span></h1><p>'+esc(data.summary)+'</p></div>'+
    (festive?mascotMarkup()+lightMarkup(): '')+
    '<div class="head-tools">'+button('Ask Baxter','shell:baxter','sparkles','btn baxter-open')+
    button('Accessibility settings','shell:access','accessibility','icon-btn access')+
    button('Helpdesk','shell:help','help','icon-btn support')+'</div></header>';
}
function homeStatus(path,title,subtitle,glyph){
  return '<a class="panel home-status" href="'+destination(path)+'" data-action="shell:navigate" data-path="'+path+'"><span class="status-icon">'+icon(glyph,17)+'</span><span><strong>'+esc(title)+'</strong><small>'+esc(subtitle)+'</small></span></a>';
}
function home(){
  const quick={
    daily:['roster','checklist','delivery-calendar','eod','time-off'],
    team:['inbox','employees','documents','helpdesk'],
    learning:['forms','sops','training','whats-new'],
    manage:['stores','roles','activity','settings'],
  };
  return '<div class="home"><div class="home-welcome"><div><div class="eyebrow">Thursday, December 3</div>'+
    '<h2>Welcome back, '+esc(userLabel().split(' ')[0])+'.</h2><p>'+esc(state.persona)+' · '+esc(activeLocation().name)+'</p></div>'+
    '<div class="home-actions">'+button('Explore the demo','shell:guide','info')+
    '<a class="btn primary" data-action="shell:navigate" data-path="schedule" href="#/schedule">'+icon('calendar')+' Open schedule '+icon('arrow',13)+'</a></div></div>'+
    '<div class="home-overview">'+homeStatus('schedule','This week’s schedule','Published · Nov 29–Dec 5','calendar')+
    homeStatus('roster','Today’s roster',esc(activeLocation().name)+' · Thursday','roster')+
    homeStatus('eod','EOD Reports','Sales, goals, and handoffs','report')+'</div>'+
    '<div class="home-grid">'+navGroups.map(({name,tone})=>
      '<section class="panel home-card" data-group="'+tone+'"><h3 class="serif">'+esc(name)+'</h3>'+
      quick[tone].filter(allowed).map(path=>{
        const info=pageInfo[path];
        return '<a class="quick-link" data-action="shell:navigate" data-path="'+path+'" href="'+destination(path)+'"><span class="quick-icon">'+icon(info.icon,16)+'</span><span class="quick-title"><strong>'+esc(info.title)+'</strong><small>'+esc(info.summary)+'</small></span>'+icon('right',13)+'</a>';
      }).join('')+'</section>').join('')+'</div></div>';
}

function entry(){
  const isPin=state.locked==='pin';
  return '<main class="entry-page"><div class="entry-card"><div class="entry-brand">The Space<span>.</span></div><div class="eyebrow">Foundation Tech Workspace</div>'+
    '<h2>'+ (isPin?'Workspace locked':'Sign in')+'</h2><p>'+ (isPin?'Unlock the fictional workspace to continue.':'Explore the workspace with a sample account.')+'</p>'+
    button(isPin?'Unlock demo':'Enter demo','shell:unlock',isPin?'unlock':'arrow','btn primary')+
    (isPin?'': '<p class="small" style="margin:14px 0 0">This showcase uses fictional workspace data.</p>')+'</div></main>';
}
function settingRows(){
  return '<div class="panel prefs" style="padding:12px"><label class="pref-row"><span><strong>Sample role</strong><small>Preview a different level of access.</small></span><select data-action="shell:persona" aria-label="Sample role">'+
    ['Manager','Keyholder','Staff'].map(name=>'<option '+(state.persona===name?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'+
    '<div class="pref-row"><span><strong>Account</strong><small>'+esc(userLabel())+' · '+esc(activeLocation().name)+'</small></span><span class="pill">'+esc(state.persona)+'</span></div>'+
    '<div class="pref-row"><span><strong>Display preferences</strong><small>Contrast, text size, and motion.</small></span>'+button('Accessibility','shell:access','accessibility')+'</div>'+
    '<div class="pref-row"><span><strong>Demo data</strong><small>Clear changes made in this browser.</small></span>'+button('Reset demo','shell:reset','refresh','btn danger')+'</div>'+
    '</div>';
}
function storesView(){
  return '<div class="grid-cards">'+activeStores().map(store=>'<section class="panel" style="padding:15px;border-top:3px solid '+store.color+'"><h2 class="section-title">'+esc(store.name)+'</h2><p class="muted" style="margin-bottom:12px">'+esc(store.space)+' · '+people.filter(person=>person.location===store.name).length+' team members</p><button class="btn" type="button" data-action="shell:store" data-value="'+esc(store.name)+'">'+icon('store')+' View roster</button></section>').join('')+'</div>';
}
const seedActivity=[
  {action:'Published weekly schedule',detail:'Avery Brooks · Northside · Dec 3, 9:12 AM'},
  {action:'Saved an EOD report',detail:'Sam Flores · Parkview · Dec 2, 8:48 PM'},
  {action:'Approved a time-off request',detail:'Avery Brooks · Northside · Dec 2, 2:18 PM'},
  {action:'Added a schedule event',detail:'Alex Parker · Harbor Point · Dec 2, 11:36 AM'},
];
function activity(){
  return '<section class="panel"><div class="toolbar" style="margin:0;border-bottom:1px solid var(--line)"><strong>Recent activity</strong><span class="spacer"></span><span class="pill">'+(state.timeline.length+seedActivity.length)+' entries</span></div><table class="table"><thead><tr><th>Action</th><th>Details</th></tr></thead><tbody>'+
    [...state.timeline,...seedActivity].map(row=>'<tr><td><strong>'+esc(row.action)+'</strong></td><td>'+esc(row.detail)+'</td></tr>').join('')+'</tbody></table></section>';
}
function helpdesk(){
  return '<div class="panel" style="padding:18px"><h2 class="section-title">Helpdesk</h2><div class="pref-row"><span><strong>Find a page or workflow</strong><small>Ask Baxter or open the workspace guide.</small></span>'+button('Explore the demo','shell:guide','info')+'</div><div class="pref-row" style="margin-top:8px"><span><strong>Try a sample request</strong><small>Submit a demo ticket into this workspace.</small></span>'+button('New request','shell:ticket','plus')+'</div>'+
    (state.ticket?'<div class="pref-row" style="margin-top:8px"><span><strong>'+esc(state.ticket)+'</strong><small>Created in the demo workspace.</small></span><span class="pill blue">Open</span></div>':'')+'</div>';
}
const shellViews={home,settings:settingRows,stores:storesView,activity,helpdesk};
const allViews={...shellViews,...operationViews,...peopleViews,...reportingViews};

function render(){
  const path=page();
  // Keep the same mobile/desktop shell while modules update or save rows.
  const scroll=app.querySelector('nav')?.scrollTop||0;
  const active=document.activeElement;
  const focusId=active?.id;
  document.body.classList.toggle('high-contrast',!!state.prefs.contrast);
  document.body.classList.toggle('large-type',!!state.prefs.large);
  document.body.classList.toggle('reduced',!!state.prefs.motion);
  if(state.locked){app.innerHTML=entry();return;}
  const view=allowed(path)?allViews[path]:null;
  app.innerHTML='<div class="workspace '+(state.sidebar&&!menuOpen?'collapse':'')+'" style="--active-ink:'+({team:'#794669',learning:'#5a4687',manage:'#35665b',daily:'#21666e',home:'#4b528b'}[pageInfo[path].tone])+'">'+
    sidebar()+'<main id="main-content" tabindex="-1" class="stage" data-tone="'+pageInfo[path].tone+'" data-page="'+path+'">'+
    masthead(path)+'<div class="content" data-page="'+path+'" data-width="'+(['home','roster','settings'].includes(path)?'narrow':'full')+'">'+
    (view?view(context()):'<div class="panel empty"><h2 class="section-title">Restricted workspace page</h2><p>Switch to a Manager role in Settings to open this area.</p></div>')+
    '</div>'+(path==='schedule'?'':winterMarkup(state))+
    '<footer class="showcase-foot"><span>Portfolio workspace · Fictional data</span><a href="https://github.com/usefoundationtech/workspace-portfolio">Case study</a>'+
    button('Explore the demo','shell:guide','info')+'</footer></main></div>';
  const nav=app.querySelector('nav');
  if(nav)nav.scrollTop=scroll;
  if(focusId && !pop.open)document.getElementById(focusId)?.focus?.({preventScroll:true});
}

function showGuide(){
  modal({title:'Explore The Space',body:'<p class="muted">Try a workflow in this sample workspace.</p><div class="guide-rows">'+showcaseSteps.map(([route,title,summary])=>
    '<button type="button" class="guide-card" data-action="shell:navigate" data-path="'+route+'"><span><strong>'+esc(title)+'</strong><small>'+esc(summary)+'</small></span>'+icon('arrow')+'</button>').join('')+'</div>'});
}
function showFind(){
  modal({title:'Find a page',body:'<label class="label">Search the workspace<input id="search-pages" placeholder="Search pages" autocomplete="off"></label><div class="find-list" id="find-results">'+Object.entries(pageInfo).filter(([path])=>allowed(path)).map(([path,data])=>
    '<a href="'+destination(path)+'" data-path="'+path+'" data-action="shell:navigate">'+icon(data.icon,15)+esc(data.title)+'</a>').join('')+'</div>'});
  document.getElementById('search-pages').focus();
}
function showAccess(){
  const options=[
    ['contrast','Higher contrast','Stronger text and outlines.'],
    ['large','Larger text','Increase the workspace reading size.'],
    ['motion','Reduce motion','Pause twinkling lights and snowfall.'],
  ];
  modal({title:'Accessibility settings',body:'<div class="prefs">'+options.map(([setting,title,detail])=>
    '<label class="pref-row"><span><strong>'+title+'</strong><small>'+detail+'</small></span><input type="checkbox" data-action="shell:pref" data-value="'+setting+'" '+(state.prefs[setting]?'checked':'')+'></label>').join('')+'</div>',
    footer:button('Done','shell:close','check','btn primary')});
}
function showNotifications(){
  modal({title:'Notifications',body:'<div class="guide-rows">'+[
    ['schedule','This week’s schedule is published','Northside · Today'],
    ['eod','New end-of-day report','Parkview · Yesterday'],
    ['inbox','Coverage update','Staff Inbox · Yesterday'],
  ].map(([path,title,detail])=>'<button class="guide-card" type="button" data-action="shell:navigate" data-path="'+path+'"><span><strong>'+title+'</strong><small>'+detail+'</small></span>'+icon('right')+'</button>').join('')+'</div>'});
}
const baxterStarters=[
  'How do I change the schedule?',
  'What shifts do I work this week?',
  'Can you help start a callout?',
  'Where are the sales projections?',
];
function showBaxter(){
  modal({title:'Ask Baxter',drawer:true,body:'<p class="muted">Find SOPs, forms, and app guidance.</p><div class="baxter-intro"><span class="pill green">'+esc(state.space)+'</span><span class="pill">Sample workspace</span></div>'+
    (baxterThread.length?'':'<div class="baxter-intro">'+baxterStarters.slice(0,state.persona==='Manager'?4:2).map(q=>'<button class="btn small" type="button" data-action="shell:baxter-starter" data-value="'+esc(q)+'">'+esc(q)+'</button>').join('')+'</div>')+
    '<div class="baxter-thread" aria-live="polite">'+baxterThread.map(turn=>'<div class="baxter-user">'+esc(turn.q)+'</div><div class="baxter-answer"><strong>'+icon('sparkles',14)+' Baxter</strong>'+esc(turn.text)+(turn.path?'<div style="margin-top:8px"><a class="btn" data-path="'+turn.path+'" data-action="shell:navigate" href="'+destination(turn.path)+'">'+esc(pageInfo[turn.path].title)+' '+icon('external',12)+'</a></div>':'')+'</div>').join('')+'</div>'+
    '<form data-action="shell:baxter-ask" class="baxter-form"><label class="label">Your question<textarea name="question" rows="3" maxlength="300" required></textarea></label><button class="btn primary" type="submit">'+icon('send')+' Ask</button></form>'});
  const thread=pop.querySelector('.baxter-thread');
  if(thread)thread.scrollTop=thread.scrollHeight;
}
function baxterAnswer(question){
  const lower=question.toLowerCase().trim();
  if(baxterFlow){
    if(baxterFlow.step==='who'){
      const match=activePeople().find(p=>p.name.toLowerCase().includes(lower)||lower.includes(p.name.toLowerCase()));
      if(!match)return {text:'Which sample employee? Try a name from the employee directory.'};
      baxterFlow={step:'when',employee:match.name};
      return {text:'Which shift did '+match.name.split(' ')[0]+' miss?'};
    }
    const employee=baxterFlow.employee;
    baxterFlow=null;
    return {text:'Open Document Center and choose Callout. Select '+employee+' and the scheduled shift, then review the details before you submit.',path:'documents'};
  }
  if(/callout|call out|prepare a document|start a document/.test(lower)){
    if(state.persona!=='Manager')return {text:'A manager can file a Callout from Document Center. You can view the published shift in Schedule.',path:'schedule'};
    baxterFlow={step:'who'};
    return {text:'Who is this callout for?'};
  }
  if(/forecast|projection|sales|eod/.test(lower))return {text:'Open EOD Reports, then Analytics. Choose a store and open Projections to see the next seven days, or Flagged projections to compare them with actual results.',path:'eod'};
  if(/my shifts|i work|shifts do i|when do i/.test(lower))return {text:'Open Schedule, select your location, and choose View my schedule. The demo uses published shifts for '+userLabel()+'.',path:'schedule'};
  if(/schedule|shift|publish/.test(lower))return {text:state.persona==='Manager'?'Open Schedule and choose the store and week. Edit a shift in the draft, review the changes, then publish to make them visible to staff.':'Open Schedule and choose the store and week. This role sees published shifts.',path:'schedule'};
  if(/sop|procedur|train/.test(lower))return {text:'Open SOPs to read procedures and acknowledge the ones assigned to your role.',path:'sops'};
  if(/time off|vacation/.test(lower))return {text:'Open Time Off and choose Request Time Off. Enter the dates and review the request before saving it.',path:'time-off'};
  return {text:'Try asking about the schedule, a callout, sales projections, or time off. I can show you the relevant page.'};
}
function acceptQuestion(question){
  const trimmed=String(question||'').trim().slice(0,300);
  if(!trimmed)return;
  baxterThread.push({q:trimmed,...baxterAnswer(trimmed)});
  showBaxter();
}
function showReset(){
  modal({title:'Reset sample workspace?',body:'<p>This clears changes you made in this browser and reloads the original fictional records.</p>',
    footer:button('Cancel','shell:close','close')+button('Reset demo','shell:reset-confirm','refresh','btn danger')});
}

function shellAction(action, element){
  const value=element.dataset.value??element.value;
  switch(action){
    case 'navigate': navigate(element.dataset.path);break;
    case 'settings': navigate('settings');break;
    case 'help': navigate('helpdesk');break;
    case 'mobile': menuOpen=!menuOpen;break;
    case 'sidebar': state.sidebar=!state.sidebar;break;
    case 'space':
      state.space=value;
      state.location=activeLocation().name;
      baxterFlow=null;
      break;
    case 'persona':
      state.persona=value;
      baxterFlow=null;
      log('Changed demo role',value);
      toast('Now viewing as '+value);
      break;
    case 'store': state.location=value;navigate('roster');break;
    case 'pref': state.prefs[value]=element.checked;break;
    case 'access': showAccess();break;
    case 'guide': showGuide();break;
    case 'find': showFind();break;
    case 'notifications': showNotifications();break;
    case 'lock': state.locked='pin';break;
    case 'signout': state.locked='signin';break;
    case 'unlock': state.locked=false;navigate('home');break;
    case 'baxter': showBaxter();break;
    case 'baxter-starter': acceptQuestion(value);break;
    case 'baxter-ask': acceptQuestion(new FormData(element).get('question'));break;
    case 'close': closeModal();break;
    case 'tree': state.tree=!state.tree;break;
    case 'scarf': state.scarf=!state.scarf;break;
    case 'snow': state.snow=!state.snow;break;
    case 'reset': showReset();break;
    case 'reset-confirm': state=baseState();navigate('home');toast('Sample workspace reset.');break;
    case 'ticket':
      modal({title:'New sample request',body:'<form id="sample-ticket" data-action="shell:ticket-submit"><label class="label">Subject<input name="subject" required maxlength="80" placeholder="What can we help with?"></label></form>',footer:'<button type="submit" form="sample-ticket" class="btn primary">Create request</button>'});
      break;
    case 'ticket-submit': {
      state.ticket=String(new FormData(element).get('subject')).trim().slice(0,80);
      if(state.ticket){log('Created helpdesk request',userLabel()+' · '+activeLocation().name);closeModal();toast('Sample request created.');}
      break;
    }
    default: return;
  }
}
const actionHandlers={ops:operationAction,people:peopleAction,reporting:reportingAction,shell:shellAction};
function dispatch(element){
  const name=element.dataset.action;
  const separator=name.indexOf(':');
  if(separator<0)return;
  const section=name.slice(0,separator);
  const action=name.slice(separator+1);
  const handler=actionHandlers[section];
  if(!handler)return;
  try{
    handler(action,element,context());
    state.location=activeLocation().name;
    persist();
    render();
  }catch(error){
    console.error('Unable to complete sample action',section,action,error);
    toast('This demo action could not finish. Your earlier changes are kept.');
  }
}

document.addEventListener('click',event=>{
  if(event.target.closest('a.skip')){
    event.preventDefault();
    document.getElementById('main-content')?.focus();
    return;
  }
  const target=event.target.closest('[data-action]');
  if(!target||target.disabled||target.matches('form, select, input, textarea')||(target.matches('button[type=submit]')&&target.form))return;
  if(target.matches('a,button'))event.preventDefault();
  dispatch(target);
});
document.addEventListener('submit',event=>{
  if(!event.target.matches('form[data-action]'))return;
  event.preventDefault();
  dispatch(event.target);
});
document.addEventListener('change',event=>{
  if(event.target.matches('input[data-action], select[data-action], textarea[data-action]'))dispatch(event.target);
});
document.addEventListener('input',event=>{
  if(event.target.id!=='search-pages')return;
  const q=event.target.value.toLowerCase().trim();
  for(const item of document.querySelectorAll('#find-results a'))item.hidden=!item.textContent.toLowerCase().includes(q);
});
document.addEventListener('keydown',event=>{
  if((event.metaKey||event.ctrlKey)&&event.key?.toLowerCase()==='k'&&!state.locked){
    event.preventDefault();
    showFind();
  }
});
document.addEventListener('toggle',event=>{
  const element=event.target;
  if(!element.matches?.('details.nav-group')||state.sidebar)return;
  state.contracted[element.dataset.group]=!element.open;
  persist();
},true);
pop.addEventListener('close',()=>{
  const hadBaxter=pop.dataset.drawer==='true';
  if(hadBaxter){baxterThread=[];baxterFlow=null;}
  const previous = dialogFocus;
  dialogFocus = null;
  queueMicrotask(() => {
    if(pop.open)return;
    if(previous?.isConnected){previous.focus({preventScroll:true});return;}
    if(!previous?.matches('[data-action]'))return;
    const replacement = Array.from(app.querySelectorAll('[data-action]')).find(element =>
      ['action','value','path'].every(key => element.dataset[key] === previous.dataset[key]));
    replacement?.focus({preventScroll:true});
  });
});
pop.addEventListener('click',event=>{if(event.target===pop)closeModal();});
window.addEventListener('popstate',render);
window.addEventListener('hashchange',render);

render();
