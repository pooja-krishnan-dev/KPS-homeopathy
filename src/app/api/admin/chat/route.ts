import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, logAuditEvent, requireAdminSession } from '@/lib/auth';
import {
  addChatMessage,
  getAllMessages,
  getChatSessions,
  markChatSessionRead,
  updateChatSessionStatus,
} from '@/lib/store';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'receptionist', 'doctor']);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const markReadId = searchParams.get('mark_read');
  if (markReadId) {
    markChatSessionRead(markReadId);
  }

  const sessions = getChatSessions();
  const messages = getAllMessages();
  const unreadTotal = sessions.reduce((sum, s) => sum + (s.unread_count || 0), 0);

  return NextResponse.json({ sessions, messages, unreadTotal });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'receptionist', 'doctor']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;
  const ip = getClientIp(req);

  try {
    const body = await req.json();
    const { action, session_id, message, status } = body;

    if (action === 'reply') {
      if (!session_id || !message || !String(message).trim()) {
        return NextResponse.json({ error: 'Session ID and reply message are required.' }, { status: 400 });
      }
      const msg = addChatMessage(session_id, 'doctor', String(message), session.name);
      logAuditEvent({
        session,
        action: 'CHAT_REPLY',
        targetType: 'chat',
        targetId: session_id,
        details: `Replied in chat session ${session_id}`,
        ip,
      });
      return NextResponse.json({ success: true, message: msg });
    }

    if (action === 'set_status') {
      if (!session_id || !['active', 'resolved', 'closed'].includes(status)) {
        return NextResponse.json({ error: 'Valid session ID and status required.' }, { status: 400 });
      }
      const updated = updateChatSessionStatus(session_id, status);
      if (!updated) return NextResponse.json({ error: 'Chat session not found.' }, { status: 404 });

      logAuditEvent({
        session,
        action: 'CHAT_STATUS',
        targetType: 'chat',
        targetId: session_id,
        details: `Marked chat ${session_id} as ${status}`,
        ip,
      });
      return NextResponse.json({ success: true, session: updated });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Chat action failed.' },
      { status: 400 }
    );
  }
}
