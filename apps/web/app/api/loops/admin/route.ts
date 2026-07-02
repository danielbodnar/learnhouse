import { NextRequest, NextResponse } from 'next/server'
import { isSaaSMode } from '@lib/saas'
import { getServerSession } from '@lib/auth/server'
import { recordOrgAdminInLoops } from '@services/emails/loops'

// POST /api/loops/admin
// Add the authenticated user to the marketing audience (Loops) as an ORG ADMIN
// — called when a user becomes an admin, e.g. right after creating an org.
//
// SaaS-only and fire-and-forget. The email is taken from the VERIFIED session
// (never the request body), so this can't be used to inject arbitrary contacts.
// The body only carries the org slug as metadata.
export async function POST(request: NextRequest) {
  if (!(await isSaaSMode())) {
    return NextResponse.json({ ok: false }, { status: 404 })
  }

  const session = await getServerSession()
  const email = session?.user?.email
  if (!email) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }

  let orgSlug: string | undefined
  try {
    const body = await request.json()
    if (typeof body?.orgSlug === 'string') orgSlug = body.orgSlug
  } catch {
    // body is optional
  }

  void recordOrgAdminInLoops(email, {
    orgSlug,
    firstName: session?.user?.first_name || undefined,
    lastName: session?.user?.last_name || undefined,
  }).catch(() => {})

  return NextResponse.json({ ok: true })
}
