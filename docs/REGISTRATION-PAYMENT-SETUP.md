# Academic registration and Razorpay setup

## Academic lifecycle
The student semester selector only lists terms saved by the university. A blank
list means the university has not configured a term, not that registration is
broken or that a student owes zero for the next term.

1. Sign in as an authorized administrator and open **Academics → Academic Lifecycle**.
2. Choose the academic year and semester (Odd, Even, Summer), enter the actual
   start/end and registration window dates, and credit limit. Create the draft.
3. Progress through the lifecycle, publish actual course offerings, allocate
   sections/faculty and assign eligible faculty advisors.
4. Finance must issue the assessed fee demands for the applicable term; approved
   fee clearance and faculty verification remain mandatory.
5. Open the registration window during its authorized dates. The student sees
   the configured semester and may select courses only when all gates pass.

Never seed invented terms, fee demands, students, or live payment results to
bypass these gates.

## Razorpay
The ERP must not collect card details, CVV or UPI credentials. The official
Razorpay Checkout window collects them. The backend creates orders for existing
fee demands, verifies the order/payment signature, then checks provider capture,
order identity, currency and amount before updating a live ERP ledger. A retry
of an already-confirmed payment must not increment the ledger again.

Configure the existing backend deployment's secret environment variables
`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` through
the hosting dashboard. Do not commit or send secret values in chat.
Set `APP_PAYMENT_STUB_ENABLED=false` on cloud deployments; the simulated local
stub is available only under the explicit local-preview profile. Use Razorpay
test credentials for integration testing: provider test payments are labelled
TEST_CAPTURED and do not clear ERP balances. Admission must not be enrolled from
test payments. Switching to live keys requires a separately authorized merchant
account, real assessment and confirmation of the full live workflow. Do not
make a real charge merely to test the integration.

The backend exposes an authenticated gateway status endpoint. The student can
select a configured term and a real outstanding finance-issued demand. If
credentials or demand are missing, the UI shows that blocker rather than offering
a fake payment simulation. The hosted Razorpay webhook endpoint must receive a
valid provider signature.
