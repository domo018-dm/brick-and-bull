import type { Metadata } from 'next'
import { SavedProvider } from '@/context/SavedContext'
import './globals.css'

export const metadata: Metadata = {
  title: 'Brick & Bull — 1980–1997 Ford F-Series Trucks, Found Daily',
  description: 'A daily roundup of 1980–1997 Ford F-150, F-250 and F-350 trucks for sale on Facebook Marketplace. Filter by diesel or gas, 4×4, price, year and state.',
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
