export type BoardId = 'tech' | 'buying' | 'show' | 'parts' | 'general'

export interface Profile {
  id: string
  display_name: string | null
  state: string | null
  bio: string | null
  banned: boolean
  created_at: string
}

export interface Author {
  id: string
  display_name: string
}

export interface MemberTruck {
  id: string
  user_id: string
  year: number
  model: string
  engine: string | null
  drive: string | null
  nickname: string | null
  story: string | null
  photo_url: string | null
  hidden: boolean
  created_at: string
  profiles?: Author | null
}

export interface Thread {
  id: string
  board: BoardId
  user_id: string
  title: string
  body: string
  photo_url: string | null
  pinned: boolean
  hidden: boolean
  reply_count: number
  last_reply_at: string
  created_at: string
  profiles?: Author | null
}

export interface Post {
  id: string
  thread_id: string
  user_id: string
  body: string
  hidden: boolean
  created_at: string
  profiles?: Author | null
}

export interface ListingComment {
  id: string
  listing_id: string
  user_id: string
  body: string
  hidden: boolean
  created_at: string
  profiles?: Author | null
}

export type ReportTarget = 'thread' | 'post' | 'listing_comment' | 'member_truck'
