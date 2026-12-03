import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/auth'
import { getAdminClient } from '@/lib/admin-supabase'

// Landing point for the emailed sign-in link
export async function GET(req: NextRequest) {
  const url = req.nextUrl
  const code = url.searchParams.get('code')
  const nextParam = url.searchParams.get('next') ?? '/community'
  // Only allow same-site relative paths
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/community'

  if (!code) return NextResponse.redirect(new URL('/account?error=link', url.origin))

  const supabase = await getServerSupabase()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !data.user) {
    return NextResponse.redirect(new URL('/account?error=link', url.origin))
  }

  // Make sure a profile row exists; new members pick a display name first
  const admin = getAdminClient()
  await admin.from('profiles').upsert({ id: data.user.id }, { onConflict: 'id', ignoreDuplicates: true })
  const { data: profile } = await admin.from('profiles').select('display_name').eq('id', data.user.id).maybeSingle()

  const dest = profile?.display_name ? next : `/account?welcome=1&next=${encodeURIComponent(next)}`
  return NextResponse.redirect(new URL(dest, url.origin))
}
