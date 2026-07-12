'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import type { Content } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import {
  ShieldIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  InboxIcon,
  NewsIcon,
  ComedyIcon,
  MovieIcon,
  MusicIcon,
} from '@/components/icons';

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; bg: string; text: string }> = {
    Approved: { label: 'Approved', bg: '#dcfce7', text: '#166534' },
    Pending_Review: { label: 'Pending Review', bg: '#fef9c3', text: '#854d0e' },
    Rejected: { label: 'Rejected', bg: '#fee2e2', text: '#991b1b' },
  };
  const s = map[status] || { label: status, bg: '#f3f4f6', text: '#374151' };
  return (
    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: s.bg, color: s.text }}>
      {s.label}
    </span>
  );
}

function CategoryIcon({ category, className }: { category: string; className?: string }) {
  if (category === 'News') return <NewsIcon className={className} />;
  if (category === 'Comedy') return <ComedyIcon className={className} />;
  if (category === 'Movies') return <MovieIcon className={className} />;
  return <MusicIcon className={className} />;
}

export default function AdminDashboardPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [pendingItems, setPendingItems] = useState<Content[]>([]);
  const [allItems, setAllItems] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'pending' | 'all'>('pending');
  const [processing, setProcessing] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const fetchContent = async () => {
    const { data: pending } = await supabase
      .from('content')
      .select('*')
      .eq('status', 'Pending_Review')
      .order('upload_date', { ascending: true });

    const { data: all } = await supabase
      .from('content')
      .select('*')
      .order('upload_date', { ascending: false });

    if (pending) setPendingItems(pending as Content[]);
    if (all) setAllItems(all as Content[]);
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount is intentional, gated on admin profile
    if (profile?.is_admin) fetchContent();
  }, [profile?.is_admin]);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [authLoading, user, router]);

  const moderate = async (contentId: string, newStatus: 'Approved' | 'Rejected') => {
    setProcessing(contentId);
    setMessage('');
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch('/api/admin/moderate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token ?? ''}`,
      },
      body: JSON.stringify({ contentId, newStatus }),
    });
    const data = await res.json();
    if (data.success) {
      setMessage(`Content ${newStatus === 'Approved' ? 'approved' : 'rejected'} successfully.`);
      fetchContent();
    } else {
      setMessage(`Error: ${data.error}`);
    }
    setProcessing(null);
  };

  const displayItems = tab === 'pending' ? pendingItems : allItems;

  if (authLoading || !user) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!profile?.is_admin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl p-10 shadow-sm border border-gray-100 text-center max-w-sm w-full">
          <ShieldIcon className="w-10 h-10 text-gray-300 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900 mt-4 mb-2">Admins Only</h2>
          <p className="text-gray-500 text-sm">
            This account doesn&apos;t have administrator access. Ask an existing
            admin to grant it from the Supabase dashboard.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white" style={{ backgroundColor: '#008751' }}>
              <ShieldIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-gray-900">Content Moderation</h1>
              <p className="text-xs text-gray-500">Review and moderate CAMCON submissions</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-8">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-5">
            <ClockIcon className="w-5 h-5 text-amber-500 mb-1.5" />
            <p className="text-xl sm:text-2xl font-bold text-amber-600">{pendingItems.length}</p>
            <p className="text-xs text-gray-500 mt-1">Pending Review</p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-5">
            <CheckCircleIcon className="w-5 h-5 mb-1.5" style={{ color: '#008751' }} />
            <p className="text-xl sm:text-2xl font-bold" style={{ color: '#008751' }}>
              {allItems.filter((i) => i.status === 'Approved').length}
            </p>
            <p className="text-xs text-gray-500 mt-1">Approved</p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-5">
            <XCircleIcon className="w-5 h-5 text-red-500 mb-1.5" />
            <p className="text-xl sm:text-2xl font-bold text-red-500">
              {allItems.filter((i) => i.status === 'Rejected').length}
            </p>
            <p className="text-xs text-gray-500 mt-1">Rejected</p>
          </div>
        </div>

        {message && (
          <div className="bg-green-50 border border-green-100 rounded-xl px-4 py-3 mb-6">
            <p className="text-sm text-green-700">{message}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-6">
          {([['pending', 'Pending Review'], ['all', 'All Content']] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === key ? 'text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
              style={tab === key ? { backgroundColor: '#008751' } : {}}
            >
              {label} {key === 'pending' && pendingItems.length > 0 && (
                <span className="ml-1.5 bg-amber-100 text-amber-700 text-xs px-1.5 py-0.5 rounded-full">
                  {pendingItems.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content List */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full mx-auto" />
            </div>
          ) : displayItems.length === 0 ? (
            <div className="text-center py-16">
              {tab === 'pending' ? (
                <CheckCircleIcon className="w-12 h-12 text-gray-300 mx-auto" style={{ color: '#008751' }} />
              ) : (
                <InboxIcon className="w-12 h-12 text-gray-300 mx-auto" />
              )}
              <h3 className="text-base font-semibold text-gray-700 mt-3">
                {tab === 'pending' ? 'No pending content — review queue is clear!' : 'No content found'}
              </h3>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {displayItems.map((item) => (
                <div key={item.id} className="px-4 sm:px-6 py-4 flex items-center gap-3 sm:gap-4 flex-wrap">
                  <div className="w-16 h-12 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {item.thumbnail_url || item.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbnail_url || item.image_url || ''} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
                    ) : (
                      <CategoryIcon category={item.category} className="w-5 h-5 text-gray-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{item.title}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-xs text-gray-500">{item.user_name}</span>
                      <span className="text-gray-200">&bull;</span>
                      <span className="text-xs text-gray-400">{item.category}</span>
                      <span className="text-gray-200">&bull;</span>
                      <span className="text-xs text-gray-400">{new Date(item.upload_date).toLocaleDateString()}</span>
                    </div>
                    {item.description && (
                      <p className="text-xs text-gray-400 mt-1 line-clamp-1">{item.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <StatusBadge status={item.status} />
                    {item.status === 'Pending_Review' && (
                      <>
                        <button
                          onClick={() => moderate(item.id, 'Approved')}
                          disabled={processing === item.id}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
                          style={{ backgroundColor: '#008751' }}
                        >
                          {processing === item.id ? '...' : 'Approve'}
                        </button>
                        <button
                          onClick={() => moderate(item.id, 'Rejected')}
                          disabled={processing === item.id}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-500 hover:bg-red-600 disabled:opacity-50 transition-colors"
                        >
                          {processing === item.id ? '...' : 'Reject'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
