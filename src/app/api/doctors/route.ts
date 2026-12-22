import { NextResponse } from 'next/server';
import { connection } from 'next/server';
import { getAllDoctors } from '@/lib/tokens';

export async function GET() {
  await connection();
  const doctors = getAllDoctors(false).map(d => ({
    id: d.id,
    name: d.name,
    nameML: d.nameML,
    qualifications: d.qualifications,
    experience: d.experience || (d.isLead ? 'Lead Consultant Specialist' : 'Consultant Homeopath'),
    photo_url: d.photo_url || '',
    isLead: d.isLead,
    active: d.active,
  }));
  return NextResponse.json(
    { doctors },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
