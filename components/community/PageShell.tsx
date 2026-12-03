import { UtilityBar } from '../UtilityBar'
import { Nav } from '../Nav'
import { Footer } from '../Footer'

export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="app font-shoulders">
      <UtilityBar />
      <Nav />
      {children}
      <Footer />
    </div>
  )
}
