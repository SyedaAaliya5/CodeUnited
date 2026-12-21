import { Loader2, Menu, PlayCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo, Button } from '../components/common/index.js';
import { NAV_LINKS } from '../data/landingContent.js';
import { useAuth } from '../hooks/useAuth.js';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { demoLogin } = useAuth();

  const handleDemoClick = async () => {
    if (demoLoading) return;
    setDemoLoading(true);
    setMobileOpen(false);
    try {
      await demoLogin();
      navigate('/dashboard', { replace: true });
    } catch {
      navigate('/login');
    } finally {
      setDemoLoading(false);
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleNavClick = (event, href) => {
    if (!href.startsWith('#')) return;

    event.preventDefault();
    setMobileOpen(false);

    if (location.pathname !== '/') {
      navigate(`/${href}`);
      return;
    }

    const targetId = href.slice(1);
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (targetId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-200 ${
        scrolled
          ? 'border-border-subtle bg-surface/92 backdrop-blur-md shadow-[0_1px_12px_rgba(11,46,34,0.05)]'
          : 'border-transparent bg-canvas/85 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link
          to="/#home"
          onClick={(e) => handleNavClick(e, '#home')}
          className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-brand/40"
          aria-label="BriefReady AI Home"
        >
          <BrandLogo />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-forest-900"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2 md:flex">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={demoLoading}
            onClick={handleDemoClick}
            className="text-emerald-hover hover:bg-emerald-soft"
          >
            {demoLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <PlayCircle className="h-3.5 w-3.5" />
            )}
            Demo User
          </Button>
          <Button to="/login" variant="ghost" size="sm">
            Login
          </Button>
          <Button to="/signup" variant="primary" size="sm">
            Sign Up
          </Button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface text-forest-900 transition-colors hover:bg-surface-muted md:hidden cursor-pointer"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-border-subtle bg-surface px-5 py-4 shadow-lg md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-forest-900"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-border-subtle pt-4">
            <Button
              type="button"
              variant="accent"
              size="md"
              disabled={demoLoading}
              onClick={handleDemoClick}
              className="w-full"
            >
              {demoLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PlayCircle className="h-4 w-4" />
              )}
              Continue as Demo User
            </Button>
            <Button to="/login" variant="secondary" size="md" className="w-full">
              Login
            </Button>
            <Button to="/signup" variant="primary" size="md" className="w-full">
              Sign Up
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
