import { spawn, execSync } from 'child_process';

function assert(cond, msg) {
  if (!cond) {
    console.error(`❌ FAILED: ${msg}`);
    process.exit(1);
  }
  console.log(`✓ ${msg}`);
}

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }
  store(res) {
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const raw of setCookies) {
      const [pair] = raw.split(';');
      const eq = pair.indexOf('=');
      if (eq > 0) {
        const k = pair.slice(0, eq).trim();
        const v = pair.slice(eq + 1).trim();
        if (!v || raw.toLowerCase().includes('max-age=0')) {
          this.cookies.delete(k);
        } else {
          this.cookies.set(k, v);
        }
      }
    }
  }
  header() {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }
  csrf() {
    return decodeURIComponent(this.cookies.get('kps-csrf-token') || '');
  }
}

async function req(url, options = {}, jar = null) {
  const headers = { ...(options.headers || {}) };
  if (jar && jar.header()) {
    headers['Cookie'] = jar.header();
  }
  if (jar && options.method && options.method !== 'GET' && !options.skipCsrf) {
    const csrf = jar.csrf();
    if (csrf) headers['x-csrf-token'] = csrf;
  }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, {
    ...options,
    headers,
    redirect: options.redirect || 'manual',
  });
  if (jar) jar.store(res);
  return res;
}

async function wait(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function main() {
  const port = 3108;
  const base = `http://127.0.0.1:${port}`;
  console.log(`Starting Next.js production server on ${base}...`);

  const server = spawn('npx.cmd', ['next', 'start', '-p', String(port)], {
    shell: true,
    stdio: 'pipe',
  });

  let ready = false;
  for (let i = 0; i < 30; i++) {
    await wait(800);
    try {
      const r = await fetch(`${base}/`);
      if (r.status === 200) {
        ready = true;
        break;
      }
    } catch {}
  }
  assert(ready, 'Production server started and serving public site (HTTP 200)');

  try {
    // 1. Unauthenticated checks
    const unauthApi = await req(`${base}/api/admin/dashboard`);
    assert(unauthApi.status === 401, 'Unauthenticated /api/admin/dashboard blocked (401)');

    const unauthPage = await req(`${base}/admin/settings`);
    assert(unauthPage.status === 307 || unauthPage.status === 401, 'Unauthenticated /admin/settings redirects to /admin');

    // 2. Wrong password lockout
    for (let i = 1; i <= 4; i++) {
      const bad = await req(`${base}/api/admin/auth`, {
        method: 'POST',
        body: JSON.stringify({ email: 'locktest@kpsclinic.com', password: 'wrong' }),
      });
      assert(bad.status === 401, `Failed login #${i} returns 401`);
    }
    const locked = await req(`${base}/api/admin/auth`, {
      method: 'POST',
      body: JSON.stringify({ email: 'locktest@kpsclinic.com', password: 'wrong' }),
    });
    assert(locked.status === 429, '5th failed login triggers 429 temporary lockout');

    // 3. Owner login
    const ownerJar = new CookieJar();
    const loginRes = await req(
      `${base}/api/admin/auth`,
      {
        method: 'POST',
        body: JSON.stringify({ email: 'owner@kpsclinic.com', password: 'kps-admin-2024' }),
      },
      ownerJar
    );
    assert(loginRes.status === 200, 'Owner logged in successfully');
    assert(Boolean(ownerJar.csrf()), 'CSRF token cookie issued');

    // 4. CSRF check
    const noCsrf = await req(
      `${base}/api/admin/staff`,
      {
        method: 'POST',
        skipCsrf: true,
        body: JSON.stringify({ action: 'create_staff', email: 'x@y.com', name: 'X', role: 'receptionist', password: 'Password123' }),
      },
      ownerJar
    );
    assert(noCsrf.status === 403, 'Mutation without x-csrf-token blocked with 403');

    // 5. Owner creates Receptionist & Doctor
    const recCreate = await req(
      `${base}/api/admin/staff`,
      {
        method: 'POST',
        body: JSON.stringify({
          action: 'create_staff',
          email: 'reception@kpsclinic.com',
          name: 'Anjali Reception',
          role: 'receptionist',
          password: 'ReceptionPass123',
        }),
      },
      ownerJar
    );
    assert(recCreate.status === 201, 'Owner created Receptionist account');

    const docCreate = await req(
      `${base}/api/admin/staff`,
      {
        method: 'POST',
        body: JSON.stringify({
          action: 'create_staff',
          email: 'sandiptha@kpsclinic.com',
          name: 'Dr. Sandiptha Rag P',
          role: 'doctor',
          doctorId: 'dr-sandiptha',
          password: 'DoctorPass123',
        }),
      },
      ownerJar
    );
    assert(docCreate.status === 201, 'Owner created Doctor account');

    // 6. Pick a valid future non-Sunday date and test public booking, symptom & chat
    const datesRes = await req(`${base}/api/tokens?dates=1`);
    const { dates } = await datesRes.json();
    const validDate = dates.find(d => !d.isHoliday && !d.isToday).dateString;

    const publicBook = await req(`${base}/api/tokens`, {
      method: 'POST',
      body: JSON.stringify({
        doctorId: 'dr-vivek',
        date: validDate,
        session: 'morning',
        patientName: 'Meera Menon',
        phone: '9847001122',
        age: 35,
        patientType: 'new',
        reason: 'Allergic rhinitis',
      }),
    });
    assert(publicBook.status === 201, 'Public online token booked');
    const { booking: meeraToken } = await publicBook.json();

    const symRes = await req(`${base}/api/symptoms`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Meera Menon',
        age: 35,
        phone: '9847001122',
        condition: 'Respiratory & Allergies',
        symptoms: '<script>alert(1)</script>Morning sneezing & nasal block',
        duration: '2 weeks',
        preferred_doctor: 'Dr. Vivek Sudhakaran',
        consent: true,
      }),
    });
    assert(symRes.status === 201, 'Public symptom inquiry submitted');
    const { id: symId } = await symRes.json();

    const chatSess = await req(`${base}/api/chat`, {
      method: 'POST',
      body: JSON.stringify({ action: 'create_session', name: 'Meera Menon', phone: '9847001122' }),
    });
    const { session_id: chatId } = await chatSess.json();
    await req(`${base}/api/chat`, {
      method: 'POST',
      body: JSON.stringify({ action: 'send_message', session_id: chatId, sender: 'visitor', message: 'Are evening tokens open?' }),
    });

    // 7. Receptionist login & role boundary verification
    const recJar = new CookieJar();
    const recLogin = await req(
      `${base}/api/admin/auth`,
      {
        method: 'POST',
        body: JSON.stringify({ email: 'reception@kpsclinic.com', password: 'ReceptionPass123' }),
      },
      recJar
    );
    assert(recLogin.status === 200, 'Receptionist logged in');

    const recForbiddenPage = await req(`${base}/admin/settings`, {}, recJar);
    const recForbiddenBody = await recForbiddenPage.text();
    assert(
      recForbiddenPage.status === 403 || recForbiddenBody.includes('Access Restricted'),
      `Receptionist blocked from /admin/settings URL (status=${recForbiddenPage.status})`
    );

    const recForbiddenApi = await req(`${base}/api/admin/staff`, {}, recJar);
    assert(recForbiddenApi.status === 403, 'Receptionist blocked from /api/admin/staff (403)');

    // 8. Receptionist queue flow: Walk-in, Call Next -> Live Queue update, Skip -> Re-add
    const walkinRes = await req(
      `${base}/api/admin/tokens`,
      {
        method: 'POST',
        body: JSON.stringify({
          action: 'add_walkin',
          doctorId: 'dr-vivek',
          date: validDate,
          session: 'morning',
          patientName: 'Ramesh Nair',
          phone: '9447998877',
          age: 64,
          patientType: 'followup',
          bookingSource: 'walkin',
        }),
      },
      recJar
    );
    assert(walkinRes.status === 200, 'Receptionist added walk-in token');
    const { booking: walkinToken } = await walkinRes.json();

    const callNextRes = await req(
      `${base}/api/admin/tokens`,
      {
        method: 'POST',
        body: JSON.stringify({ action: 'call_next', doctorId: 'dr-vivek', date: validDate, session: 'morning' }),
      },
      recJar
    );
    assert(callNextRes.status === 200, 'Receptionist pressed Call Next');

    const liveTrackerRes = await req(`${base}/api/tokens/${meeraToken.id}`);
    const liveData = await liveTrackerRes.json();
    assert(liveData.token.status === 'serving', 'Live /token/[id] updated to serving after Call Next');
    assert(liveData.queue.nowServing === meeraToken.token_number, 'Live queue nowServing matches called token');

    // Skip & Re-add walkin
    await req(`${base}/api/admin/tokens`, { method: 'POST', body: JSON.stringify({ action: 'skip', tokenId: walkinToken.id }) }, recJar);
    const readd = await req(`${base}/api/admin/tokens`, { method: 'POST', body: JSON.stringify({ action: 'readd_skipped', tokenId: walkinToken.id }) }, recJar);
    const readdData = await readd.json();
    assert(readdData.token.status === 'booked', 'Skipped token re-added to queue');

    // Receptionist updates symptom status & verifies XSS script stripped
    const symUpdate = await req(
      `${base}/api/admin/symptoms`,
      {
        method: 'PATCH',
        body: JSON.stringify({ id: symId, status: 'booked', assigned_doctor_id: 'dr-vivek', internal_notes: 'Token assigned' }),
      },
      recJar
    );
    const symUpdated = await symUpdate.json();
    assert(symUpdated.submission.status === 'booked', 'Symptom entry status updated to booked');
    assert(!symUpdated.submission.symptoms.includes('<script>'), 'Script tag stripped by server sanitization');

    // Receptionist replies in chat
    const chatReply = await req(
      `${base}/api/admin/chat`,
      {
        method: 'POST',
        body: JSON.stringify({ action: 'reply', session_id: chatId, message: 'Please call 0467 2201129 for a token' }),
      },
      recJar
    );
    assert(chatReply.status === 200, 'Staff chat reply sent');

    // 9. Doctor role scope & clinical note confidentiality
    const docJar = new CookieJar();
    await req(`${base}/api/admin/auth`, { method: 'POST', body: JSON.stringify({ email: 'sandiptha@kpsclinic.com', password: 'DoctorPass123' }) }, docJar);

    const docCrossQueue = await req(
      `${base}/api/admin/tokens`,
      { method: 'POST', body: JSON.stringify({ action: 'call_next', doctorId: 'dr-vivek', date: validDate, session: 'morning' }) },
      docJar
    );
    assert(docCrossQueue.status === 403, 'Doctor blocked from managing another doctor queue (403)');

    // Owner/doctor adds clinical note for Meera
    const noteRes = await req(
      `${base}/api/admin/patients`,
      {
        method: 'POST',
        body: JSON.stringify({
          patientPhone: '9847001122',
          patientName: 'Meera Menon',
          note: 'Allium Cepa 200C prescribed.',
          followupDate: validDate,
        }),
      },
      ownerJar
    );
    assert(noteRes.status === 201, 'Clinical note saved by Owner');

    // Verify Receptionist cannot view clinical note content
    const recPatientsRes = await req(`${base}/api/admin/patients?q=Meera`, {}, recJar);
    const recPatients = await recPatientsRes.json();
    assert(recPatients.canViewClinicalNotes === false, 'Receptionist flag canViewClinicalNotes=false');
    assert(recPatients.patients[0].notes.length === 0, 'Doctor clinical notes hidden from Receptionist');

    // 10. Doctor on leave hides slots & blocks booking
    const leaveRes = await req(
      `${base}/api/admin/settings`,
      {
        method: 'POST',
        body: JSON.stringify({
          action: 'add_leave_range',
          doctorId: 'dr-goutham',
          start: validDate,
          end: validDate,
          reason: 'CME Workshop',
        }),
      },
      ownerJar
    );
    assert(leaveRes.status === 200, 'Owner added Doctor leave range');

    const slotOnLeave = await req(`${base}/api/tokens?doctor_id=dr-goutham&date=${validDate}&session=morning`);
    const slotOnLeaveData = await slotOnLeave.json();
    assert(slotOnLeaveData.isClosed === true && slotOnLeaveData.remaining === 0, 'Doctor on leave hides/closes public slots');

    // 11. CSV Export & Audit Log check by Owner
    const csvRes = await req(`${base}/api/admin/reports?period=weekly&format=csv`, {}, ownerJar);
    const csvText = await csvRes.text();
    assert(csvRes.status === 200 && csvText.includes('Date,Booked,Done,Skipped,Cancelled'), 'CSV report exported');

    const staffLogRes = await req(`${base}/api/admin/staff`, {}, ownerJar);
    const staffLogData = await staffLogRes.json();
    assert(staffLogData.auditLogs.length >= 5, 'Audit log recorded staff actions');

    // 12. Logout invalidates session
    await req(`${base}/api/admin/auth`, { method: 'DELETE' }, ownerJar);
    const afterLogout = await req(`${base}/api/admin/dashboard`, {}, ownerJar);
    assert(afterLogout.status === 401, 'Session invalidated after logout');

    console.log('\n=======================================================');
    console.log('✓ ALL SECURITY, ROLE-BASED ACCESS & ADMIN E2E TESTS PASS');
    console.log('=======================================================');
  } finally {
    server.kill();
    try {
      execSync(`taskkill /pid ${server.pid} /f /t`, { stdio: 'ignore' });
    } catch {}
  }
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
