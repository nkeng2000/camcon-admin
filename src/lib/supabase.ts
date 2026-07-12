import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Add them to .env.local (see .env.local.example). This admin app must point ' +
      'at the SAME Supabase project as the CAMCON user app.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ─── Type Definitions ───────────────────────────────────────────────────────

export type TrustStatus = 'Evaluating' | 'Trusted';
export type ContentStatus = 'Pending_Review' | 'Approved' | 'Rejected';
export type ContentCategory = 'News' | 'Movies' | 'Comedy' | 'Music';
export type ContentType = 'video' | 'news';

export interface Profile {
  id: string;
  email: string | null;
  name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
  trust_status: TrustStatus;
  approved_video_count: number;
  is_admin: boolean;
}

export interface Content {
  id: string;
  title: string;
  description: string;
  category: ContentCategory;
  content_type: ContentType;
  video_url: string | null;
  thumbnail_url: string | null;
  image_url: string | null;
  user_id: string;
  user_name: string;
  user_avatar: string;
  duration: number;
  view_count: number;
  upload_date: string;
  is_published: boolean;
  status: ContentStatus;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  timestamp: string;
  is_read: boolean;
}
