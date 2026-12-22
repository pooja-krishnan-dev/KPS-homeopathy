import { NextRequest, NextResponse } from 'next/server';
import {
  createChatSession,
  addChatMessage,
  getMessagesBySession,
  getChatSessions,
  getAllMessages,
} from '@/lib/store';
import { requireAdminSession } from '@/lib/auth';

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
      if (sender === 'doctor') {
        const auth = await requireAdminSession(req, ['owner', 'receptionist', 'doctor']);
        if ('errorResponse' in auth) return auth.errorResponse;
        const msg = addChatMessage(session_id, 'doctor', message, auth.session.name);
        return NextResponse.json({ success: true, message: msg }, { status: 201 });
      }
      const msg = addChatMessage(session_id, 'visitor', message);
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

  if (sessionId) {
    const messages = getMessagesBySession(sessionId);
    return NextResponse.json({ messages });
  }

  const auth = await requireAdminSession(req, ['owner', 'receptionist', 'doctor']);
  if ('errorResponse' in auth) return auth.errorResponse;

  const sessions = getChatSessions();
  const messages = getAllMessages();
  return NextResponse.json({ sessions, messages });
}
