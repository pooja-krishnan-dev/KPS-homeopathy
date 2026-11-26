import { NextRequest, NextResponse } from 'next/server';
import { createChatSession, addChatMessage, getMessagesBySession, getChatSessions, getAllMessages } from '@/lib/store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'create_session') {
      const { name, phone } = body;
      if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 });
      const session = createChatSession(name || 'Anonymous', phone || '');
      return NextResponse.json({ success: true, session_id: session.id }, { status: 201 });
    }

    if (action === 'send_message') {
      const { session_id, sender, message } = body;
      if (!session_id || !sender || !message) {
        return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
      }
      const msg = addChatMessage(session_id, sender, message);
      return NextResponse.json({ success: true, message: msg }, { status: 201 });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get('session_id');
  const cookie = req.cookies.get('kps-admin');
  const isAdmin = cookie?.value === 'authenticated';

  if (sessionId) {
    // Any user can fetch their own session messages
    const messages = getMessagesBySession(sessionId);
    return NextResponse.json({ messages });
  }

  // Admin: list all sessions + messages
  if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const sessions = getChatSessions();
  const messages = getAllMessages();
  return NextResponse.json({ sessions, messages });
}
