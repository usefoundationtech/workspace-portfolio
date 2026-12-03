export const stores = [
  {id:'northside', name:'Northside', space:'Retail', color:'#82bfc0'},
  {id:'parkview', name:'Parkview', space:'Retail', color:'#94b8e6'},
  {id:'harbor-point', name:'Harbor Point', space:'Retail', color:'#d8a3c0'},
  {id:'northside-wash', name:'Northside Wash', space:'Washers', color:'#9fb2db'},
  {id:'harbor-wash', name:'Harbor Wash', space:'Washers', color:'#b9a6d2'},
];

export const people = [
  ['avery','Avery Brooks','Manager','AB','Northside'],
  ['jordan','Jordan Lee','Keyholder','JL','Northside'],
  ['taylor','Taylor Reed','Associate','TR','Northside'],
  ['morgan','Morgan Reyes','Keyholder','MR','Northside'],
  ['casey','Casey Nguyen','Inventory Supervisor','CN','Northside'],
  ['riley','Riley Quinn','Associate','RQ','Northside'],
  ['sam','Sam Flores','Manager','SF','Parkview'],
  ['devon','Devon Shah','Keyholder','DS','Parkview'],
  ['jamie','Jamie Bell','Associate','JB','Parkview'],
  ['kira','Kira Ellis','Location Manager','KE','Harbor Point'],
  ['alex','Alex Parker','Adoption Coordinator','AP','Harbor Point'],
  ['noah','Noah Kim','Associate','NK','Harbor Point'],
  ['leah','Leah Novak','Manager','LN','Northside Wash'],
  ['micah','Micah Stone','Attendant','MS','Northside Wash'],
  ['robin','Robin James','Keyholder','RJ','Northside Wash'],
  ['quinn','Quinn Avery','Manager','QA','Harbor Wash'],
  ['blake','Blake Moore','Attendant','BM','Harbor Wash'],
  ['nina','Nina Ortiz','Associate','NO','Northside'],
  ['elliot','Elliot Park','Driver','EP','Northside'],
  ['imani','Imani Vale','Keyholder','IV','Parkview'],
  ['mae','Mae Bennett','Associate','MB','Parkview'],
  ['owen','Owen Chen','Associate','OC','Parkview'],
  ['drew','Drew Palmer','Inventory Supervisor','DP','Parkview'],
  ['mina','Mina Cole','Driver','MC','Parkview'],
  ['jules','Jules Warren','Keyholder','JW','Harbor Point'],
  ['eden','Eden Reed','Associate','ER','Harbor Point'],
  ['dani','Dani Shah','Associate','DS','Harbor Point'],
  ['ash','Ash Miller','Inventory Supervisor','AM','Harbor Point'],
  ['sol','Sol Webb','Driver','SW','Harbor Point'],
  ['mara','Mara Lane','Attendant','ML','Northside Wash'],
  ['ren','Ren Hayes','Attendant','RH','Northside Wash'],
  ['jalen','Jalen Ford','Attendant','JF','Northside Wash'],
  ['cory-d','Cory Dale','Keyholder','CD','Northside Wash'],
  ['sage','Sage Liu','Attendant','SL','Harbor Wash'],
  ['avery-t','Avery Taylor','Keyholder','AT','Harbor Wash'],
  ['jess','Jess Boone','Attendant','JB','Harbor Wash'],
  ['ian','Ian King','Attendant','IK','Harbor Wash'],
  ['olivia','Olivia Moss','Attendant','OM','Harbor Wash'],
].map(([id,name,role,initials,location])=>({id,name,role,initials,location}));

export const navGroups = [
  {name:'Daily operations',tone:'daily',items:[
    ['schedule','Schedule','Weekly shifts, coverage, and time off.','calendar'],
    ['roster','Daily Roster','Staff assignments and break tracking for the day.','roster'],
    ['checklist','Daily Checklist','Daily tasks and shift sign-off.','checklist'],
    ['tasks','Tasks','Assignments and follow-up across your locations.','tasks'],
    ['delivery-calendar','Delivery Calendar','Upcoming deliveries at each location.','calendar'],
    ['delivery-log','Delivery Log','Log deliveries and track receiving.','truck'],
    ['eod','EOD Reports','Daily reporting, sales targets, and store comparisons.','report'],
    ['time-off','Time Off','Time-off requests and recurring availability.','time'],
  ]},
  {name:'People & conversations',tone:'team',items:[
    ['inbox','Staff Inbox','Conversations, groups, and workspace notifications.','inbox'],
    ['employees','Employees','People, profiles, and team details.','people'],
    ['documents','Document Center','Documents, drafts, and records.','folder'],
    ['helpdesk','Helpdesk','Support requests and follow-up.','help'],
  ]},
  {name:'Forms & learning',tone:'learning',items:[
    ['forms','Forms','Forms and submissions.','file'],
    ['sops','SOPs','Procedures and required acknowledgements.','book'],
    ['training','Training Center','Courses and learning materials.','training'],
    ['whats-new',"What's New",'Recent updates to The Space.','info'],
  ]},
  {name:'Manage workspace',tone:'manage',items:[
    ['stores','Stores','Locations and workspace settings.','store'],
    ['roles','Roles & Permissions','Team roles and workspace access.','shield'],
    ['activity','Activity Log','Workspace changes and activity.','activity'],
  ]},
];

export const pageInfo = {
  home:{title:'Home',summary:'Your team and daily essentials in one place.',icon:'home',tone:'home'},
  settings:{title:'Settings',summary:'Account and workspace preferences.','icon':'settings',tone:'manage'},
};
for (const group of navGroups) {
  for (const [path,title,summary,icon] of group.items) pageInfo[path]={title,summary,icon,tone:group.tone};
}

export const showcaseSteps = [
  ['schedule','Schedule a change','Review a published week, stage a shift change, and publish the draft.'],
  ['roster','Read the daily roster','See the published assignments and try the break tracking controls.'],
  ['documents','Follow a document workflow','Turn the Privacy Filter off, try Drafted documents, and review a sample record.'],
  ['eod','Explore store performance','Open Analytics to compare results and inspect projected versus actual sales.'],
  ['inbox','See the staff handoff','Open an EOD group or a conversation and send a sample reply.'],
  ['roles','Try a different role','Switch between Manager, Keyholder, and Staff to explore access.'],
];
