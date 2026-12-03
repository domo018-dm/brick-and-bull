import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Admin panel: password cookie
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    const expected = process.env.ADMIN_PASSWORD
    const cookie = req.cookies.get('bb_admin')?.value
    if (!expected || cookie !== expected) {
      return NextResponse.redirect(new URL('/admin/login', req.url))
    }
  }

  // Community sign-in: refresh the Supabase session cookie (only for visitors who have one)
  let res = NextResponse.next({ request: req })
  if (req.cookies.getAll().some(c => c.name.startsWith('sb-'))) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll: list => {
            list.forEach(({ name, value }) => req.cookies.set(name, value))
            res = NextResponse.next({ request: req })
            list.forEach(({ name, value, options }) => res.cookies.set(name, value, options))
          },
        },
      },
    )
    await supabase.auth.getUser()
  }
  return res
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|icon.svg|api/ingest|ingest/).*)'],
}
