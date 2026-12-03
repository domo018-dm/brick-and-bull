import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { getAdminClient } from './admin-supabase'
import type { Profile } from '@/types/community'

// Supabase client bound to the visitor's auth cookies (server components,
// server actions and route handlers).
export async function getServerSupabase() {
  const jar = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: list => {
          try {
            list.forEach(({ name, value, options }) => jar.set(name, value, options))
          } catch {
            // Server components can't set cookies; middleware refreshes the session instead
          }
        },
      },
    },
  )
}

export interface Viewer {
  id: string
  email: string | null
  profile: Profile | null
}

// The signed-in visitor and their profile, or null
export async function getViewer(): Promise<Viewer | null> {
  const supabase = await getServerSupabase()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return null
  const { data: profile } = await getAdminClient()
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle()
  return { id: data.user.id, email: data.user.email ?? null, profile: (profile as Profile) ?? null }
}

// For actions that post content: signed in, has a display name, not banned
export async function requireMember(): Promise<Viewer & { profile: Profile & { display_name: string } }> {
  const viewer = await getViewer()
  if (!viewer) throw new Error('Sign in to post.')
  if (!viewer.profile?.display_name) throw new Error('Pick a display name on your account page first.')
  if (viewer.profile.banned) throw new Error('Your account can no longer post.')
  return viewer as Viewer & { profile: Profile & { display_name: string } }
}
