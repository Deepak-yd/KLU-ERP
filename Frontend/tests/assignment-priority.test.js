import test from 'node:test';
import assert from 'node:assert/strict';
import {assignmentPriority,prioritizeAssignments,isPending,isCompleted} from '../src/utils/assignmentPriority.js';
const now=Date.parse('2027-01-02T10:00:00Z');
const row=(id,hours,own)=>({id,title:id,deadlineAt:new Date(now+hours*3600000).toISOString(),own});
test('deadline urgency thresholds and precise boundary',()=>{
 assert.equal(assignmentPriority(row('a',0),now).key,'overdue');
 assert.equal(assignmentPriority(row('a',24),now).key,'urgent');
 assert.equal(assignmentPriority(row('a',24.01),now).key,'high');
 assert.equal(assignmentPriority(row('a',72.01),now).key,'upcoming');
 assert.equal(assignmentPriority({deadlineAt:'bad'},now).key,'undated');
});
test('submitted and graded assignments are never marked overdue',()=>{
 assert.equal(assignmentPriority(row('a',-1,{status:'SUBMITTED'}),now).key,'submitted');
 assert.equal(assignmentPriority(row('a',-1,{status:'GRADED'}),now).key,'graded');
});
test('ordering places actionable near deadlines first, then overdue and completed',()=>{
 const results=prioritizeAssignments([row('graded',-5,{status:'GRADED'}),row('future',100),row('late',-1),row('tomorrow',21),row('today',2),row('submitted',-10,{status:'SUBMITTED'}),{id:'undated'}],now);
 assert.deepEqual(results.map(x=>x.id),['today','tomorrow','future','undated','late','submitted','graded']);
 assert.equal(results.filter(isCompleted).length,2);
 assert.equal(results.filter(isPending).length,4);
});
