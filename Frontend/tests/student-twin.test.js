import test from 'node:test';
import assert from 'node:assert/strict';
import {attendanceScenario,cgpaScenario,availableTerms,buildTwin,canonicalTerm} from '../src/utils/studentTwin.js';
import {routeAllowed} from '../src/utils/routeAccess.js';
const semester='2026-27 ODD',term=canonicalTerm(semester);
test('attendance scenario uses exact integer boundary and impossible targets',()=>{
 assert.equal(attendanceScenario(6,10,75,10).needed,9);
 assert.equal(attendanceScenario(6,10,75,3).possible,false);
 assert.equal(attendanceScenario(6,10,75,10).consecutive,6);
 assert.equal(attendanceScenario(9,10,100,10).consecutive,null);
 assert.equal(attendanceScenario(0,0,75,10),null);
 assert.equal(attendanceScenario(9,10,75.1,10),null);
});
test('uses separate terms, excludes excused, deduplicates and derives coursework',()=>{
 const other='2026-27 EVEN';
 const data={term,registrations:[{semester,courseCode:'CS101',status:'CONFIRMED',courseName:'Computing'},{semester,courseCode:'NO',status:'REJECTED'}],attendance:[{id:1,semester,courseCode:'CS101',status:'PRESENT'},{id:1,semester,courseCode:'CS101',status:'PRESENT'},{id:2,semester,courseCode:'CS101',status:'LATE'},{id:3,semester,courseCode:'CS101',status:'EXCUSED'},{id:4,semester,courseCode:'CS101',status:'ABSENT'},{id:5,semester:other,courseCode:'CS101',status:'PRESENT'}], assignments:[{id:1,semester,courseCode:'CS101',status:'ACTIVE',maxMarks:20,own:{status:'GRADED',score:15}},{id:2,semester,courseCode:'CS101',status:'ACTIVE',deadline:'2000-01-01T00:00:00'},{id:3,semester,courseCode:'CS101',status:'DRAFT'}],marks:[{id:1,semester,courseCode:'CS101',marks:75,grade:'A'}]};
 const out=buildTwin(data);
 assert.equal(out.registered,1);assert.equal(out.courses.length,1);assert.equal(out.present,2);assert.equal(out.total,3);assert.equal(out.courses[0].attendance.excused,1);assert.equal(out.submitted,1);assert.equal(out.overdue,1);assert.equal(out.courseworkRate,75);assert.equal(out.publishedMarks,1);
 assert.equal(availableTerms(data.attendance).length,2);
});
test('empty, unknown and unavailable data never become fabricated attendance or grades',()=>{
 const r=buildTwin({term,attendance:[{semester,courseCode:'A',status:'UNKNOWN'}]});assert.equal(r.attendanceRate,null);assert.equal(r.courseworkRate,null);assert.equal(r.publishedMarks,0);
});
test('Digital Twin route allows only students with authorized source modules',()=>{
 const p='/portal/student/digital-twin';assert.equal(routeAllowed(p,{role:'STUDENT',permissions:{ATTENDANCE:{actions:['VIEW']}}}),true);assert.equal(routeAllowed(p,{role:'STUDENT',permissions:{}}),false);assert.equal(routeAllowed(p,{role:'FACULTY',permissions:{ATTENDANCE:{actions:['VIEW']}}}),false);assert.equal(routeAllowed(p,null),false);
});

test('CGPA scenario calculates weighted hypothetical credit points, rejects missing or invalid inputs',()=>{
 assert.equal(cgpaScenario(80,10,10,10),9);
 assert.equal(cgpaScenario(80,10,10,0),4);
 assert.equal(cgpaScenario(0,0,10,9),null);
 assert.equal(cgpaScenario(80,10,0,9),null);
 assert.equal(cgpaScenario(80,10,10,11),null);
});
