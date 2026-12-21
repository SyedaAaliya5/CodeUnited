import { Footer } from './Footer.jsx';
import { Navbar } from './Navbar.jsx';

export function LandingLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
