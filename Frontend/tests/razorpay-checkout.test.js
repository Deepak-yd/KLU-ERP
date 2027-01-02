import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutMode, providerVerificationPayload, assertConfirmedTransaction, loadRazorpayScript } from '../src/utils/razorpayCheckout.js';

test('checkout modes distinguish local simulation from genuine test and live provider keys', () => {
  assert.equal(checkoutMode({devStubMode: true}), 'DEMO');
  assert.equal(checkoutMode({keyId: 'rzp_test_fixture'}), 'TEST');
  assert.equal(checkoutMode({keyId: 'rzp_live_fixture'}), 'LIVE');
});
test('verify payload uses the ERP order and rejects a mismatched or missing callback', () => {
  const order = {orderId: 'order_1'};
  const callback = {razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig'};
  assert.deepEqual(providerVerificationPayload(order, callback), {razorpayOrderId:'order_1', razorpayPaymentId:'pay_1', razorpaySignature:'sig'});
  assert.throws(() => providerVerificationPayload(order, {...callback, razorpay_order_id:'order_2'}));
  assert.throws(() => providerVerificationPayload(order, {...callback, razorpay_signature:null}));
});
test('a successful callback must not display a paid receipt before the server confirms captured', () => {
  const order = {orderId:'order_1', keyId:'rzp_live_fixture'};
  assert.throws(() => assertConfirmedTransaction(order, {status:'AUTHORIZED', razorpayOrderId:'order_1'}));
  assert.throws(() => assertConfirmedTransaction(order, {status:'CAPTURED', razorpayOrderId:'order_2'}));
  assert.equal(assertConfirmedTransaction(order, {status:'CAPTURED', razorpayOrderId:'order_1'}).status, 'CAPTURED');
  assert.throws(() => assertConfirmedTransaction({...order, keyId:'rzp_test_fixture'}, {status:'CAPTURED',razorpayOrderId:'order_1'}));
  assert.equal(assertConfirmedTransaction({...order, keyId:'rzp_test_fixture'}, {status:'TEST_CAPTURED',razorpayOrderId:'order_1'}).status,'TEST_CAPTURED');
});
test('SDK loading resolves only after hosted checkout is actually available and can retry after failure', async () => {
  const browser = {setTimeout, clearTimeout};
  const scripts = [];
  const dom = {createElement: () => ({remove(){}}), body:{appendChild(s){scripts.push(s);}}};
  const first = loadRazorpayScript(browser, dom, 100);
  const concurrent = loadRazorpayScript(browser, dom, 100);
  assert.equal(first, concurrent);
  scripts[0].onerror();
  await assert.rejects(first);
  const retry = loadRazorpayScript(browser, dom, 100);
  browser.Razorpay = function() {};
  scripts[1].onload();
  await retry;
  assert.equal(scripts.length, 2);
});
