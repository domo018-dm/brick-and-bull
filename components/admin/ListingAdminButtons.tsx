'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { setListingHiddenAction, resolveRequestAction, resolveLeadAction } from '@/lib/actions'

type Result = { error: string } | { success: true }

function useAction() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [err, setErr] = useState<string | null>(null)
  function run(fn: () => Promise<Result>) {
    setErr(null)
    startTransition(async () => {
      const result = await fn()
      if ('error' in result) setErr(result.error)
      else router.refresh()
    })
  }
  return { isPending, err, run }
}

export function HideListingButton({ sourceId, hidden }: { sourceId: string; hidden: boolean }) {
  const { isPending, err, run } = useAction()
  return (
    <div style={{ opacity: isPending ? 0.5 : 1 }}>
      <button
        className={`admin-status-btn${hidden ? ' admin-status-btn--sold is-active' : ''}`}
        onClick={() => run(() => setListingHiddenAction(sourceId, !hidden))}
      >
        {hidden ? 'Hidden · unhide' : 'Hide'}
      </button>
      {err && <p className="mono" style={{ color: 'var(--accent-deep)', fontSize: 11, marginTop: 4 }}>{err}</p>}
    </div>
  )
}

export function ResolveRequestButton({ id }: { id: string }) {
  const { isPending, err, run } = useAction()
  return (
    <div style={{ opacity: isPending ? 0.5 : 1 }}>
      <button className="admin-status-btn" onClick={() => run(() => resolveRequestAction(id))}>
        Mark done
      </button>
      {err && <p className="mono" style={{ color: 'var(--accent-deep)', fontSize: 11, marginTop: 4 }}>{err}</p>}
    </div>
  )
}

export function ResolveLeadButton({ id }: { id: string }) {
  const { isPending, err, run } = useAction()
  return (
    <div style={{ opacity: isPending ? 0.5 : 1 }}>
      <button className="admin-status-btn" onClick={() => run(() => resolveLeadAction(id))}>
        Mark done
      </button>
      {err && <p className="mono" style={{ color: 'var(--accent-deep)', fontSize: 11, marginTop: 4 }}>{err}</p>}
    </div>
  )
}
