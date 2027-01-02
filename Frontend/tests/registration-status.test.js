import test from 'node:test';
import assert from 'node:assert/strict';
import { getRegistrationStatus } from '../src/utils/registrationStatus.js';
const term='2026-27 EVEN';
test('no configured term is not cleared even if old backend returns zero',()=>{
  const s=getRegistrationStatus({semester:'',availableSemesters:[],feesCleared:true,outstandingFeeDue:0,lockReasons:['No academic term has been configured by the university.']});
  assert.equal(s.termConfigured,false); assert.equal(s.feesCleared,false); assert.equal(s.demandGenerated,false);
});
test('configured term with missing fee demand is not cleared on old backend',()=>{
  const s=getRegistrationStatus({semester:term,availableSemesters:[term],feesCleared:true,outstandingFeeDue:0,lockReasons:['Finance has not generated a fee demand for this term.','University registration window is closed.']});
  assert.equal(s.demandGenerated,false);assert.equal(s.registrationOpen,false);assert.equal(s.feesCleared,false);
});
test('explicit backend status wins and balance is never invented',()=>{
  const s=getRegistrationStatus({semester:term,availableSemesters:[term],termConfigured:true,feeDemandGenerated:true,registrationWindowOpen:true,feesCleared:true});
  assert.equal(s.dueKnown,false);assert.equal(s.feesCleared,false);
  assert.equal(getRegistrationStatus({semester:term,availableSemesters:[term],termConfigured:true,feeDemandGenerated:true,registrationWindowOpen:true,feesCleared:true,outstandingFeeDue:0}).feesCleared,true);
});
test('unknown URL term cannot be treated as configured',()=>{
  const s=getRegistrationStatus({semester:'2099-00 EVEN',availableSemesters:[term],feesCleared:true,outstandingFeeDue:0});
  assert.equal(s.termConfigured,false);assert.equal(s.feesCleared,false);
});
