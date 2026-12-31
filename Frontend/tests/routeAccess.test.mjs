import {test} from 'node:test';
import assert from 'node:assert/strict';
import {routeAllowed} from '../src/utils/routeAccess.js';
test('direct admin routes require admin role and view permission',()=>{
 assert.equal(routeAllowed('/portal/admin/users',{role:'STUDENT',permissions:{USER_CONFIG:{actions:['VIEW']}}}),false);
 assert.equal(routeAllowed('/portal/admin/users',{role:'ADMIN',permissions:{USER_CONFIG:{actions:['VIEW']}}}),true);
 assert.equal(routeAllowed('/portal/admin/users',{role:'ADMIN',permissions:{}}),false);
 assert.equal(routeAllowed('/portal/klerp/academic_registration',{role:'STUDENT',permissions:{CURRICULUM:{actions:['VIEW']}}}),true);
 assert.equal(routeAllowed('/portal/overview',null),false);
});
import {filterRoleMenu,activeNavigationDestination} from '../src/utils/routeAccess.js';
const moduleNames=['USER_CONFIG','ADMISSION','ANALYTICS','STUDENT_RECORDS','CURRICULUM','LMS','FEES','HOSTEL','ATTENDANCE','EXAMINATION','TIMETABLE','STUDENT_SERVICES','TRANSPORT','LIBRARY','INFRASTRUCTURE'];
const allView=Object.fromEntries(moduleNames.map(m=>[m,{actions:['VIEW']}]));
const profile=role=>({role,permissions:allView});
test('role and nested-route policies deny unrelated content even if package mistakenly grants VIEW',()=>{
 for(const role of ['STUDENT','FACULTY','WARDEN','ADMISSION']){
  assert.equal(routeAllowed('/portal/admin/rbac',profile(role)),false,role);
 }
 for(const role of ['FACULTY','WARDEN','ADMISSION','ADMIN']){
  assert.equal(routeAllowed('/portal/klerp/psychometric',profile(role)),false,role);
 }
 assert.equal(routeAllowed('/portal/admissions?tab=verification',profile('ADMISSION')),true);
 assert.equal(routeAllowed('/portal/admissions?tab=unexpected',profile('ADMISSION')),false);
 assert.equal(routeAllowed('/portal/finance/fees?tab=ledger',profile('ADMISSION')),false);
 assert.equal(routeAllowed('/portal/finance/fees?tab=structure',profile('ADMIN')),false);
 assert.equal(routeAllowed('/portal/klerp/nodue?tab=My+Dues%2FFines',profile('WARDEN')),false);
 assert.equal(routeAllowed('/portal/klerp/nodue?tab=Clearance+Queue',profile('WARDEN')),true);
 assert.equal(routeAllowed('/portal/klerp/quiz',profile('STUDENT')),true);
 assert.equal(routeAllowed('/portal/klerp/unknown',profile('ADMIN')),false);
 assert.equal(routeAllowed('/portal/student-records?section=list',profile('FACULTY')),true);
 assert.equal(routeAllowed('/portal/student-records?section=cgpa',profile('FACULTY')),false);
});
test('navigation removes empty groups and unauthorized children, and replaces stale parent URL',()=>{
 const mixed=[{group:'Test',items:[{path:'/portal/admin/users',label:'Admin'},{path:'/portal/admissions?tab=new',label:'Admissions',subItems:[{path:'/portal/admissions?tab=new',label:'New'},{path:'/portal/finance/fees',label:'Unrelated finance'}]}]}];
 const filtered=filterRoleMenu(mixed,profile('ADMISSION'));
 assert.equal(filtered[0].items.length,1);
 assert.equal(filtered[0].items[0].label,'New');
 assert.equal(filtered[0].items[0].path,'/portal/admissions?tab=new');
 assert.deepEqual(filterRoleMenu(mixed,profile('STUDENT')),[]);
});

test('Workflows is admin-only regardless of package permissions',()=>{
  for (const role of ['ADMIN','STUDENT','FACULTY','WARDEN','ADMISSION']) {
    assert.equal(routeAllowed('/portal/workflows',profile(role)),role==='ADMIN');
    const menu=[{group:'Core Portal',items:[{path:'/portal/workflows',label:'Workflows'}]}];
    assert.equal(filterRoleMenu(menu,profile(role)).length,role==='ADMIN'?1:0);
  }
});

test('navbar eliminates duplicate destinations but preserves distinct workflow tabs',()=>{
 const groups=[{group:'Core',items:[{path:'/portal/dashboard',label:'Dashboard'},{path:'/portal/analytics',label:'Duplicate analytics'}]},{group:'Finance',items:[{path:'/portal/finance/fees?tab=quickpay&head=TUITION',label:'Pay tuition'},{path:'/portal/finance/fees?head=HOSTEL&tab=quickpay',label:'Pay hostel'},{path:'/portal/finance/fees?tab=receipts',label:'Receipts'},{path:'/portal/finance/fees?verify=1&tab=receipts',label:'Verify receipts'},{path:'/portal/finance/fees?tab=structure',label:'Fee structure'}]},{group:'LMS',items:[{path:'/portal/lms/student/courses',label:'Materials'},{path:'/portal/lms/student/courses?type=handouts',label:'Handouts'},{path:'/portal/lms/student/assignments',label:'Assignments'}]}];
 const filtered=filterRoleMenu(groups,profile('STUDENT'));
 assert.deepEqual(filtered.flatMap(g=>g.items.map(i=>i.label)),['Pay tuition','Receipts','Fee structure','Materials','Assignments']);
});

test('a selected admissions tab highlights exactly one destination, with default and query alias handling',()=>{
 const menu=[{group:'Admissions',items:[{label:'Admissions Desk',path:'/portal/admissions?tab=new',subItems:[{path:'/portal/admissions?tab=new'},{path:'/portal/admissions?tab=verification'}]},{path:'/portal/admissions?tab=payments'},{path:'/portal/admissions?tab=enrollment'}]}];
 assert.equal(activeNavigationDestination(menu,'/portal/admissions?tab=payments'),'/portal/admissions?tab=payments');
 assert.equal(activeNavigationDestination(menu,'/portal/admissions?tab=enrollment'),'/portal/admissions?tab=enrollment');
 assert.equal(activeNavigationDestination(menu,'/portal/admissions?tab=verification'),'/portal/admissions?tab=verification');
 assert.equal(activeNavigationDestination(menu,'/portal/admissions'),'/portal/admissions?tab=new');
 assert.equal(activeNavigationDestination(menu,'/portal/admissions?tab=unknown'),null);
});

test('account-request review queue excludes applicants and unauthorized roles',()=>{
 assert.equal(routeAllowed('/portal/account-requests',profile('ADMIN')),true);
 assert.equal(routeAllowed('/portal/account-requests',profile('ADMISSION')),true);
 assert.equal(routeAllowed('/portal/account-requests',profile('STUDENT')),false);
 assert.equal(routeAllowed('/portal/account-requests',profile('FACULTY')),false);
 assert.equal(routeAllowed('/portal/account-requests',profile('WARDEN')),false);
 assert.equal(routeAllowed('/portal/account-requests',{role:'ADMISSION',permissions:{}}),false);
});

test('infrastructure pages require role and permission and have unique active navigation',()=>{
 const student=profile('STUDENT');
 const a='/portal/klerp/infra_software?tab=Infra+Software+List', b='/portal/klerp/infra_software?tab=Submit+Feedback';
 assert.equal(routeAllowed(a,student),true);
 assert.equal(routeAllowed(b,profile('WARDEN')),true);
 assert.equal(routeAllowed(b,profile('FACULTY')),false);
 assert.equal(routeAllowed(a,{role:'STUDENT',permissions:{}}),false);
 assert.equal(routeAllowed('/portal/klerp/infra_software?tab=unknown',student),false);
 const groups=[{group:'Infrastructure',items:[{path:a,subItems:[{path:a},{path:b}]}]}];
 assert.equal(activeNavigationDestination(groups,b),b.replaceAll('+','%20').replaceAll('%20','+'));
 assert.equal(routeAllowed('/portal/student/results?tab=internals',student),true);
 assert.equal(routeAllowed('/portal/student/results?tab=unknown',student),false);
});

test('Messaging routes only expose campus communication to students and faculty',()=>{
 for(const role of ['ADMIN','STUDENT','FACULTY','WARDEN','ADMISSION']) {
  assert.equal(routeAllowed('/portal/messages',{role,permissions:{}}),['STUDENT','FACULTY'].includes(role));
 }
 assert.equal(routeAllowed('/portal/messages',null),false);
});

 test('all roles cannot access a removed dashboard or discover it in navigation',()=>{
   for(const role of ['ADMIN','ADMISSION','FACULTY','WARDEN','STUDENT']){
     for(const path of ['/portal/dashboard','/portal/analytics','/portal/admin/dashboard','/portal/admissions?tab=dashboard']) assert.equal(routeAllowed(path,profile(role)),false,role+' '+path);
     assert.equal(routeAllowed('/portal/overview',profile(role)),true);
   }
 });
