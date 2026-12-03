'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
  hideContentAction, banUserAction, resolveReportAction, pinThreadAction, featureTruckAction,
} from '@/lib/actions'

type Result = { error: string } | { success: true }
type Target = 'thread' | 'post' | 'listing_comment' | 'member_truck'

function useRun() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [err, setErr] = useState<string | null>(null)
  const run = (fn: () => Promise<Result>) => {
    setErr(null)
    startTransition(async () => {
      const r = await fn()
      if ('error' in r) setErr(r.error)
      else router.refresh()
    })
  }
  return { isPending, err, run }
}

function Wrap({ isPending, err, children }: { isPending: boolean; err: string | null; children: React.ReactNode }) {
  return (
    <div style={{ opacity: isPending ? 0.5 : 1 }}>
      <div className="admin-status-btns">{children}</div>
      {err && <p className="mono" style={{ color: 'var(--accent-deep)', fontSize: 11, marginTop: 4 }}>{err}</p>}
    </div>
  )
}

export function ModerateButtons({
  type, id, hidden, userId, banned, reportId, pinned,
}: {
  type: Target; id: string; hidden: boolean; userId?: string; banned?: boolean; reportId?: string; pinned?: boolean
}) {
  const { isPending, err, run } = useRun()
  return (
    <Wrap isPending={isPending} err={err}>
      <button className={`admin-status-btn${hidden ? ' admin-status-btn--sold is-active' : ''}`}
        onClick={() => run(() => hideContentAction(type, id, !hidden))}>
        {hidden ? 'Hidden · unhide' : 'Hide'}
      </button>
      {type === 'thread' && pinned !== undefined && (
        <button className={`admin-status-btn${pinned ? ' admin-status-btn--available is-active' : ''}`}
          onClick={() => run(() => pinThreadAction(id, !pinned))}>
          {pinned ? 'Pinned · unpin' : 'Pin'}
        </button>
      )}
      {userId && (
        <button className={`admin-status-btn${banned ? ' admin-status-btn--pending is-active' : ''}`}
          onClick={() => {
            if (!banned && !window.confirm('Ban this member from posting?')) return
            run(() => banUserAction(userId, !banned))
          }}>
          {banned ? 'Banned · unban' : 'Ban author'}
        </button>
      )}
      {reportId && (
        <button className="admin-status-btn" onClick={() => run(() => resolveReportAction(reportId))}>Dismiss report</button>
      )}
    </Wrap>
  )
}

export function FeatureButton({ type, id }: { type: 'member_truck' | 'listing'; id: string }) {
  const { isPending, err, run } = useRun()
  return (
    <Wrap isPending={isPending} err={err}>
      <button className="admin-status-btn" onClick={() => {
        const blurb = window.prompt('Truck of the Week — a line or two about why (optional):')
        if (blurb === null) return
        run(() => featureTruckAction(type, id, blurb))
      }}>
        Make Truck of the Week
      </button>
    </Wrap>
  )
}
