import {
  getBookingDates,
  createTokenBooking,
  getTokenById,
  getPatientQueuePosition,
  getQueueStatus,
  receptionCallNext,
  receptionMarkDone,
  cancelTokenBooking,
  updateDoctorLeave,
  getAllDoctors,
  getAvailableTokensCount
} from '../src/lib/tokens';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`FAILED: ${msg}`);
    process.exit(1);
  }
  console.log(`✓ ${msg}`);
}

console.log('=== Starting Token Engine & Business Logic Test Suite ===\n');

// 1. Date calculation & Sunday Holiday check
const dates = getBookingDates();
assert(dates.length === 8, 'Generates 8 booking dates starting from today');
const sundays = dates.filter(d => d.isSunday);
for (const s of sundays) {
  assert(s.dayName === 'Sunday', `Sunday holiday correctly flagged for ${s.dateString}`);
}

// Pick a non-Sunday future date for testing
const testDateObj = dates.find(d => !d.isSunday && !d.isToday) || dates.find(d => !d.isSunday)!;
const testDate = testDateObj.dateString;
console.log(`Using test date: ${testDate} (${testDateObj.dayName})`);

// 2. Doctor Availability
const initialAvail = getAvailableTokensCount('dr-vivek', testDate, 'morning');
assert(initialAvail.total === 21, 'Online quota is 21 tokens (30 max - 30% walkin reserve)');
assert(initialAvail.remaining === 21, 'Initial remaining tokens is 21');

// 3. Create Token 1
const t1 = createTokenBooking({
  doctorId: 'dr-vivek',
  date: testDate,
  session: 'morning',
  patientName: 'Anand Kumar',
  phone: '9847112233',
  age: 42,
  patientType: 'new',
  reason: 'Joint pain and arthritis'
});
assert(t1.token_number === 1, 'First token assigned #1 atomically');
assert(t1.patient_name === 'Anand Kumar', 'Patient name matches');
assert(t1.doctor_id === 'dr-vivek', 'Doctor matches');
assert(t1.status === 'booked', 'Initial status is booked');

// Check slot decreased
const afterT1Avail = getAvailableTokensCount('dr-vivek', testDate, 'morning');
assert(afterT1Avail.remaining === 20, 'Remaining tokens decremented to 20');

// 4. Create Token 2 with "Any Doctor"
const t2 = createTokenBooking({
  doctorId: 'any',
  date: testDate,
  session: 'morning',
  patientName: 'Priya Rajan',
  phone: '9447556677',
  age: 28,
  patientType: 'followup'
});
assert(t2.token_number >= 1, 'Any doctor assigns valid token number');
assert(t2.doctor_id !== '', 'Any doctor selects an active doctor');

// 5. Max 2 active bookings per phone check
const t1Phone = '9847112233';
const t3 = createTokenBooking({
  doctorId: 'dr-vivek',
  date: testDate,
  session: 'morning',
  patientName: 'Anand Kumar (Follow-up)',
  phone: t1Phone,
  age: 42,
  patientType: 'followup'
});
assert(t3.token_number === 2, 'Second token for same doctor assigned #2');

// Third booking for same phone should throw error
let phoneBlocked = false;
try {
  createTokenBooking({
    doctorId: 'dr-vivek',
    date: testDate,
    session: 'morning',
    patientName: 'Anand Kumar (3rd)',
    phone: t1Phone,
    age: 42,
    patientType: 'new'
  });
} catch (e: any) {
  phoneBlocked = true;
  assert(e.message.includes('already have 2 active token bookings'), 'Third booking blocked by max 2 rule');
}
assert(phoneBlocked, 'Max 2 active bookings per phone enforced');

// 6. Test Queue Position & Ahead
const posT1 = getPatientQueuePosition(t1);
assert(posT1.patientsAhead === 0, 'Token #1 has 0 patients ahead');
const posT3 = getPatientQueuePosition(t3);
assert(posT3.patientsAhead === 1, 'Token #2 has 1 patient ahead (Token #1)');

// 7. Reception Admin Queue Actions
console.log('\n--- Testing Reception Console Actions ---');
const serving = receptionCallNext('dr-vivek', testDate, 'morning');
assert(serving !== null && serving.token_number === 1, 'Reception Call Next calls Token #1');
assert(serving?.status === 'serving', 'Token #1 status updated to serving');

// Check queue status now
const qStatus = getQueueStatus('dr-vivek', testDate, 'morning');
assert(qStatus.now_serving === 1, 'Queue now_serving is 1');

// Call next again - Token 1 should be marked 'done' and Token 2 should be 'serving'
const nextServing = receptionCallNext('dr-vivek', testDate, 'morning');
assert(nextServing !== null && nextServing.token_number === 2, 'Reception Call Next moves to Token #2');
assert(getTokenById(t1.id)?.status === 'done', 'Token #1 is marked done automatically');

// Reception marks Token #2 done
receptionMarkDone(t3.id);
assert(getTokenById(t3.id)?.status === 'done', 'Token #2 marked done');

// 8. Cancellation test
const tCancel = createTokenBooking({
  doctorId: 'dr-sandiptha',
  date: testDate,
  session: 'evening',
  patientName: 'Suresh Babu',
  phone: '9447123456',
  age: 50,
  patientType: 'new'
});
assert(tCancel.status === 'booked', 'Token booked before cancellation');
cancelTokenBooking(tCancel.id);
assert(getTokenById(tCancel.id)?.status === 'cancelled', 'Token status changed to cancelled');

// 9. Doctor Leave toggle test
updateDoctorLeave('dr-goutham', testDate, true);
const docs = getAllDoctors();
const drGoutham = docs.find(d => d.id === 'dr-goutham');
assert(drGoutham?.on_leave_dates.includes(testDate) === true, 'Doctor leave marked on date');

let leaveBlocked = false;
try {
  createTokenBooking({
    doctorId: 'dr-goutham',
    date: testDate,
    session: 'morning',
    patientName: 'Test Patient',
    phone: '9988776655',
    age: 30,
    patientType: 'new'
  });
} catch (e: any) {
  leaveBlocked = true;
  assert(e.message.includes('Selected doctor is on leave'), 'Booking for doctor on leave is rejected');
}
assert(leaveBlocked, 'Doctor leave constraint enforced');

console.log('\n======================================================');
console.log('✓ ALL TOKEN ENGINE & BUSINESS RULES VERIFIED 100% PASS');
console.log('======================================================\n');
