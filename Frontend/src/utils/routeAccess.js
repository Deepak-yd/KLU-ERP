// A single allowlist for navigation and direct URL access. APIs must independently
// enforce role, permissions, record scope and mutation prerequisites.
const rules=[
  [/^\/portal\/?$/,null,null],
  [/^\/portal\/(overview|profile)\/?$/,null,null], [/^\/portal\/workflows\/?$/,['ADMIN'],null],
  [/^\/portal\/(dashboard|analytics)\/?$/,null,'ANALYTICS'],
  [/^\/portal\/admin\/dashboard\/?$/,['ADMIN'],'ANALYTICS'],
  [/^\/portal\/admin\/(users|rbac|services)\/?$/,['ADMIN'],'USER_CONFIG'],
  [/^\/portal\/admin\/(academic-terms|courses)\/?$/,['ADMIN'],'CURRICULUM'],
  [/^\/portal\/admissions\/?$/,['ADMIN','ADMISSION'],'ADMISSION'],
  [/^\/portal\/student-records\/?$/,['ADMIN','FACULTY'],'STUDENT_RECORDS'],
  [/^\/portal\/faculty\/(attendance|attendance-roster)\/?$/,['ADMIN','FACULTY'],'ATTENDANCE'],
  [/^\/portal\/faculty\/(marks|marks-view)\/?$/,['ADMIN','FACULTY'],'EXAMINATION'],
  [/^\/portal\/klerp\/academic_registration\/?$/,['STUDENT'],'CURRICULUM'],
  [/^\/portal\/student\/academic\/?$/,['STUDENT'],'CURRICULUM'],
  [/^\/portal\/student\/attendance\/?$/,['STUDENT'],'ATTENDANCE'],
  [/^\/portal\/student\/results\/?$/,['STUDENT'],'EXAMINATION'],
  [/^\/portal\/student\/hostel\/?$/,['STUDENT'],'HOSTEL'],
  [/^\/portal\/(exams|klerp\/exam_section)\/?$/,['STUDENT'],'EXAMINATION'],
  [/^\/portal\/finance\/fees\/?$/,['ADMIN','STUDENT'],'FEES'],
  [/^\/portal\/services\/hostel\/?$/,['ADMIN','WARDEN'],'HOSTEL'],
  [/^\/portal\/services\/library\/?$/,['ADMIN','FACULTY','STUDENT'],'LIBRARY'],
  [/^\/portal\/lms\/admin\/reports\/?$/,['ADMIN'],'LMS'],
  [/^\/portal\/lms\/instructor\/(assignments|courses)\/?$/,['ADMIN','FACULTY'],'LMS'],
  [/^\/portal\/lms\/student\/(assignments|courses)\/?$/,['STUDENT'],'LMS'],
  [/^\/portal\/lms\/(courses|global\/courses)\/?$/,['ADMIN','FACULTY','STUDENT'],'CURRICULUM'],
  [/^\/portal\/lms\/materials\/?$/,['ADMIN','FACULTY','STUDENT'],'LMS'],
  [/^\/portal\/lms\/(module|assignment|player|quiz)\/[^/]+\/?$/,['ADMIN','FACULTY','STUDENT'],'LMS'],
  [/^\/portal\/klerp\/quiz\/?$/,['ADMIN','FACULTY','STUDENT'],'LMS'],
  [/^\/portal\/klerp\/timetable\/?$/,['ADMIN','FACULTY','STUDENT'],'TIMETABLE'],
  [/^\/portal\/klerp\/ticketing\/?$/,['ADMIN','FACULTY','WARDEN','STUDENT'],'INFRASTRUCTURE'],
  [/^\/portal\/klerp\/transport\/?$/,['ADMIN','STUDENT'],'TRANSPORT'],
  [/^\/portal\/klerp\/nodue\/?$/,['ADMIN','FACULTY','WARDEN','STUDENT'],'STUDENT_SERVICES'],
  [/^\/portal\/klerp\/registrar_office\/?$/,['ADMIN','STUDENT'],'STUDENT_SERVICES'],
  [/^\/portal\/klerp\/counselling_diary\/?$/,['FACULTY','STUDENT'],'STUDENT_SERVICES'],
  [/^\/portal\/klerp\/(clubs|crt|career_choice|psychometric|feedback|phd_exit_survey)\/?$/,['STUDENT'],'STUDENT_SERVICES'],
  [/^\/portal\/(operations|services|specialized)\/?$/,['ADMIN'],'USER_CONFIG'],
];
export const studentInfoModules={
  list:'STUDENT_RECORDS',profile:'STUDENT_RECORDS',
  'end-exam':'EXAMINATION',internals:'EXAMINATION',
  attendance:'ATTENDANCE','attendance-download':'ATTENDANCE',
  fees:'FEES','fee-verification':'STUDENT_RECORDS',hostel:'HOSTEL',
  timetable:'TIMETABLE',awards:'STUDENT_RECORDS',discipline:'STUDENT_RECORDS'
};
const commonProfileTabs=['personal','address','contact','identity','package','security'];
export function profileTabsForRole(role){
  if(role==='STUDENT')return [...commonProfileTabs,'date','dependents','qualification','activities','awards','advisors','courses','discipline','hall'];
  if(role==='FACULTY')return [...commonProfileTabs,'date','qualification','publications','patents','awards','courses','discipline'];
  return [...commonProfileTabs,'qualification'];
}
export const admissionTabs=['dashboard','new','applications','verification','payments','enrollment'];
export function hasView(rbac,module){return Boolean(rbac?.permissions?.[module]?.actions?.includes('VIEW'));}
export function routeAllowed(path,rbac){
  if(!rbac || !['ADMIN','FACULTY','STUDENT','WARDEN','ADMISSION'].includes(rbac.role))return false;
  const [base,query='']=path.split('?');
  const params=new URLSearchParams(query);
  if(base==='/portal/institution')return rbac.role==='ADMIN'||Boolean(rbac.scopedResponsibilities?.length);
  const rule=rules.find(([pattern])=>pattern.test(base));
  if(!rule)return false;
  const [,roles,module]=rule;
  if((roles&&!roles.includes(rbac.role))||(module&&!hasView(rbac,module)))return false;
  if(base==='/portal/profile'){const tab=params.get('tab');return !tab||tab==='overview'||profileTabsForRole(rbac.role).includes(tab);}
  if(base==='/portal/admissions'){
    const section=params.get('tab');
    return !section||admissionTabs.includes(section);
  }
  if(base==='/portal/student-records'){
    const section=params.get('section')||'list';
    return Boolean(studentInfoModules[section]&&hasView(rbac,studentInfoModules[section]));
  }
  if(base==='/portal/finance/fees'){
    const tab=params.get('tab')||'';
    return !tab||(rbac.role==='STUDENT'?['ledger','structure','quickpay','receipts','waivers']:['ledger','receipts','waivers']).includes(tab);
  }
  // No personal or generic placeholder panels under unrelated staff menus.
  if(base==='/portal/klerp/nodue'&&rbac.role!=='STUDENT')return !params.get('tab')||params.get('tab')==='Clearance Queue';
  if(base==='/portal/services/library'&&rbac.role==='ADMIN')return !params.get('tab')||params.get('tab')==='Titles List';
  if(base==='/portal/klerp/transport'&&rbac.role==='ADMIN')return !params.get('tab')||['Bus Timings & Stops','Route Pass'].includes(params.get('tab'));
  return true;
}
// Prune empty groups and parents whose children are all denied. The same rule
// gates navigation, search and direct links; parent always targets first eligible child.
export function filterRoleMenu(groups,rbac){
  if(!rbac)return [];
  return groups.map(group=>({...group,items:group.items.flatMap(item=>{
    if(item.subItems?.length){
      if(!routeAllowed(item.path.split("?")[0],rbac))return [];
      const subItems=item.subItems.filter(sub=>routeAllowed(sub.path,rbac));
      return subItems.length?[{...item,path:subItems[0].path,subItems}]:[];
    }
    return routeAllowed(item.path,rbac)?[item]:[];
  })})).filter(group=>group.items.length);
}
