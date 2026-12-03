'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { deleteOwnAction, reportAction } from '@/lib/community-actions'
import type { ReportTarget } from '@/types/community'

// "Report" for everyone signed in, "Delete" for the author
export function PostActions({
  type, id, isOwner, canReport, afterDelete,
}: {
  type: ReportTarget
  id: string
  isOwner: boolean
  canReport: boolean
  afterDelete?: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [msg, setMsg] = useState<string | null>(null)

  function report() {
    const reason = window.prompt('What’s wrong with this post? (optional)')
    if (reason === null) return
    startTransition(async () => {
      const r = await reportAction(type, id, reason)
      setMsg('error' in r ? r.error : 'Reported — thanks.')
    })
  }

  function remove() {
    if (!window.confirm('Delete this? It can’t be undone.')) return
    startTransition(async () => {
      const r = await deleteOwnAction(type, id)
      if ('error' in r) setMsg(r.error)
      else if (afterDelete) router.push(afterDelete)
      else router.refresh()
    })
  }

  if (!isOwner && !canReport) return null
  return (
    <div className="cm-actions mono" style={{ opacity: isPending ? 0.5 : 1 }}>
      {isOwner && <button onClick={remove}>Delete</button>}
      {!isOwner && canReport && <button onClick={report}>Report</button>}
      {msg && <span>{msg}</span>}
    </div>
  )
}
