import type { Metadata } from 'next'
import { SavedProvider } from '@/context/SavedContext'
import './globals.css'

export const metadata: Metadata = {
  title: 'Brick & Bull — 1980–1997 Ford F-Series Specialists',
  description: 'We find, fix, and sell 1980–1997 Ford F-Series trucks. Barn finds welcome. Bullnose, Bricknose, and the ’92–’97 trucks that followed.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SavedProvider>
          {children}
        </SavedProvider>
      </body>
    </html>
  )
}
