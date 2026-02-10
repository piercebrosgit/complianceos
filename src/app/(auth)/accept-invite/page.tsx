'use client';

import { Suspense } from 'react';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FileText, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { createBrowserClient } from '@/lib/supabase/client';

function AcceptInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Invalid invitation link. No token provided.');
      return;
    }

    acceptInvite(token);
  }, [token]);

  async function acceptInvite(inviteToken: string) {
    const supabase = createBrowserClient();

    // Check if user is authenticated
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      // Redirect to signup with token
      router.push(`/signup?invite=${inviteToken}`);
      return;
    }

    // Look up invitation
    const { data: invite, error: inviteError } = await supabase
      .from('invitations')
      .select('*')
      .eq('token', inviteToken)
      .is('accepted_at', null)
      .single();

    if (inviteError || !invite) {
      setStatus('error');
      setMessage('This invitation is invalid or has already been used.');
      return;
    }

    // Check if expired
    if (new Date(invite.expires_at) < new Date()) {
      setStatus('error');
      setMessage('This invitation has expired. Please ask for a new one.');
      return;
    }

    // Add user to org
    const { error: memberError } = await supabase.from('org_members').insert({
      org_id: invite.org_id,
      user_id: user.id,
      role: invite.role as 'owner' | 'admin' | 'editor' | 'viewer',
    });

    if (memberError) {
      if (memberError.code === '23505') {
        setStatus('error');
        setMessage('You are already a member of this organization.');
      } else {
        setStatus('error');
        setMessage('Failed to join organization. Please try again.');
      }
      return;
    }

    // Mark invitation as accepted
    await supabase
      .from('invitations')
      .update({ accepted_at: new Date().toISOString() })
      .eq('id', invite.id);

    setStatus('success');
    setMessage('You have successfully joined the organization!');
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <div className="flex justify-center mb-2">
          <FileText className="h-10 w-10 text-blue-600" />
        </div>
        <CardTitle className="text-2xl">
          {status === 'loading' && 'Accepting Invitation...'}
          {status === 'success' && 'Welcome!'}
          {status === 'error' && 'Invitation Error'}
        </CardTitle>
        <CardDescription>{message}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {status === 'loading' && (
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        )}
        {status === 'success' && (
          <>
            <CheckCircle className="h-12 w-12 text-green-600" />
            <Button
              onClick={() => router.push('/dashboard')}
              className="min-h-[48px]"
            >
              Go to Dashboard
            </Button>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="h-12 w-12 text-destructive" />
            <Button
              variant="outline"
              onClick={() => router.push('/login')}
              className="min-h-[48px]"
            >
              Go to Sign In
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <Card>
          <CardContent className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
