// Payment instruments are collected exclusively by hosted Razorpay Checkout.
// ERP receives only the provider's order/payment IDs and signature.
let sdkPending;
export function checkoutMode(order) {
  return order?.devStubMode ? 'DEMO' : order?.keyId?.startsWith('rzp_test_') ? 'TEST' : 'LIVE';
}

export function loadRazorpayScript(browser = window, dom = document, timeoutMs = 15000) {
  if (typeof browser.Razorpay === 'function') return Promise.resolve();
  if (!sdkPending) {
    sdkPending = new Promise((resolve, reject) => {
      const script = dom.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      let timer;
      const fail = () => {
        browser.clearTimeout(timer);
        script.remove();
        reject(new Error('Unable to load secure Razorpay Checkout. Check your connection and try again.'));
      };
      script.onload = () => {
        if (typeof browser.Razorpay !== 'function') return fail();
        browser.clearTimeout(timer);
        resolve();
      };
      script.onerror = fail;
      timer = browser.setTimeout(fail, timeoutMs);
      dom.body.appendChild(script);
    }).finally(() => { sdkPending = undefined; });
  }
  return sdkPending;
}

export function providerVerificationPayload(order, result) {
  if (!result || result.razorpay_order_id !== order.orderId ||
      !result.razorpay_payment_id || !result.razorpay_signature) {
    throw new Error('The checkout result did not match this order. Contact finance before paying again.');
  }
  return {
    razorpayOrderId: order.orderId,
    razorpayPaymentId: result.razorpay_payment_id,
    razorpaySignature: result.razorpay_signature,
  };
}

export function assertConfirmedTransaction(order, tx) {
  const expectedStatus = checkoutMode(order) === 'TEST' ? 'TEST_CAPTURED' : 'CAPTURED';
  if (!tx || tx.razorpayOrderId !== order.orderId || tx.status !== expectedStatus) {
    throw new Error('Payment capture is not confirmed. Verify the existing payment instead of paying again.');
  }
  return tx;
}
