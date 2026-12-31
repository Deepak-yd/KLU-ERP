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
import {filterRoleMenu} from '../src/utils/routeAccess.js';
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
 assert.deepEqual(filtered[0].items[0].subItems.map(s=>s.label),['New']);
 assert.deepEqual(filterRoleMenu(mixed,profile('STUDENT')),[]);
});
