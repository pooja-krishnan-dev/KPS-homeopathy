import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, logAuditEvent, requireAdminSession } from '@/lib/auth';
import { generateClinicReports } from '@/lib/admin-store';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  const { searchParams } = new URL(req.url);
  const periodParam = searchParams.get('period');
  const period =
    periodParam === 'daily' || periodParam === 'monthly' ? periodParam : 'weekly';
  const format = searchParams.get('format');

  const report = generateClinicReports(period);

  if (format === 'csv') {
    logAuditEvent({
      session,
      action: 'EXPORT_REPORT_CSV',
      targetType: 'report',
      details: `Exported ${period} CSV report (${report.startDate} to ${report.endDate})`,
      ip: getClientIp(req),
    });

    const lines = [
      'Date,Booked,Done,Skipped,Cancelled',
      ...report.dailyRows.map(r => `${r.date},${r.booked},${r.done},${r.skipped},${r.cancelled}`),
      '',
      'Doctor,Booked,Done,Skipped,Cancelled',
      ...report.byDoctor.map(
        d => `"${d.doctorName.replace(/"/g, '""')}",${d.booked},${d.done},${d.skipped},${d.cancelled}`
      ),
    ];

    return new NextResponse(lines.join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="kps-clinic-report-${period}-${report.endDate}.csv"`,
      },
    });
  }

  return NextResponse.json(report);
}
