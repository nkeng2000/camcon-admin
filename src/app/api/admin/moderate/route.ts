import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. ' +
      'The moderation route needs the service role key (server-only, never NEXT_PUBLIC_) ' +
      'to bypass RLS. Add it to .env.local (see .env.local.example).'
  );
}

// Service-role client: full DB access, bypasses RLS. Server-side only — never
// import this file from client code and never expose SUPABASE_SERVICE_ROLE_KEY
// with a NEXT_PUBLIC_ prefix.
const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

export async function POST(req: NextRequest) {
  // 1. Require a valid Supabase session token from the caller.
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) {
    return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 });
  }

  // 2. Require that the caller's profile is flagged as an admin.
  const { data: callerProfile, error: profileErr } = await supabaseAdmin
    .from('profiles')
    .select('is_admin')
    .eq('id', userData.user.id)
    .single();

  if (profileErr || !callerProfile?.is_admin) {
    return NextResponse.json({ error: 'Forbidden: admin access required' }, { status: 403 });
  }

  const { contentId, newStatus } = await req.json();

  if (!contentId || !['Approved', 'Rejected'].includes(newStatus)) {
    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
  }

  // Fetch the content item
  const { data: content, error: fetchErr } = await supabaseAdmin
    .from('content')
    .select('*')
    .eq('id', contentId)
    .single();

  if (fetchErr || !content) {
    return NextResponse.json({ error: 'Content not found' }, { status: 404 });
  }

  const wasPending = content.status === 'Pending_Review';

  // Update content status
  const { error: updateErr } = await supabaseAdmin
    .from('content')
    .update({ status: newStatus })
    .eq('id', contentId);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  // FR-3.3: If approved, increment trust counter and potentially promote user
  if (newStatus === 'Approved' && wasPending) {
    const userId = content.user_id;

    // Fetch current profile
    const { data: profileData } = await supabaseAdmin
      .from('profiles')
      .select('approved_video_count, trust_status')
      .eq('id', userId)
      .single();

    if (profileData) {
      const newCount = (profileData.approved_video_count || 0) + 1;
      // FR-3.4: Auto-promote at 5 approvals
      const newTrustStatus = newCount >= 5 ? 'Trusted' : profileData.trust_status;

      const { error: promoteErr } = await supabaseAdmin
        .from('profiles')
        .update({
          approved_video_count: newCount,
          trust_status: newTrustStatus,
        })
        .eq('id', userId);
      if (promoteErr) {
        console.error('Failed to update profile trust counters:', promoteErr.message);
      }

      // FR-3.3 Step 3: Create notification
      const notificationTitle = newTrustStatus === 'Trusted' && profileData.trust_status !== 'Trusted'
        ? '🎉 You are now a Trusted Creator!'
        : '✅ Your content has been approved!';

      const notificationMessage = newTrustStatus === 'Trusted' && profileData.trust_status !== 'Trusted'
        ? `"${content.title}" was approved and you've reached 5 approvals! You are now a Trusted Creator — future uploads publish instantly.`
        : `"${content.title}" has been approved and is now live on CAMCON. (${newCount}/5 approvals)`;

      const { error: notifyErr } = await supabaseAdmin.from('notifications').insert({
        user_id: userId,
        title: notificationTitle,
        message: notificationMessage,
      });
      if (notifyErr) {
        console.error('Failed to create approval notification:', notifyErr.message);
      }
    }
  }

  // If rejected, also notify
  if (newStatus === 'Rejected' && wasPending) {
    const { error: notifyErr } = await supabaseAdmin.from('notifications').insert({
      user_id: content.user_id,
      title: '⚠️ Content Review Update',
      message: `"${content.title}" did not pass our content guidelines and has been rejected. Please review our guidelines and try again.`,
    });
    if (notifyErr) {
      console.error('Failed to create rejection notification:', notifyErr.message);
    }
  }

  return NextResponse.json({ success: true, newStatus });
}
