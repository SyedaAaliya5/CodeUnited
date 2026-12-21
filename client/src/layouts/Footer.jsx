import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/index.js';
import { BRAND, NAV_LINKS } from '../data/landingContent.js';

export function Footer() {
  const location = useLocation();
  const navigate = useNavigate();
  const year = new Date().getFullYear();

  const handleAnchor = (event, href) => {
    event.preventDefault();
    if (location.pathname !== '/') {
      navigate(`/${href}`);
      return;
    }
    const element = document.getElementById(href.slice(1));
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <footer className="border-t border-forest-800 bg-forest-950 text-white">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo inverted showTagline />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
              {BRAND.description} Built for freelancers and small development teams who want clear
              requirements, fewer surprises, and dependable project plans.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-emerald-border uppercase">
                Navigation
              </h3>
              <ul className="mt-4 space-y-2.5">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(e) => handleAnchor(e, link.href)}
                      className="text-sm text-white/70 transition-colors hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-emerald-border uppercase">
                Workspace
              </h3>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <Link
                    to="/login"
                    className="text-sm text-white/70 transition-colors hover:text-white"
                  >
                    Login
                  </Link>
                </li>
                <li>
                  <Link
                    to="/get-started"
                    className="text-sm text-white/70 transition-colors hover:text-white"
                  >
                    Get Started
                  </Link>
                </li>
                <li>
                  <Link
                    to="/status"
                    className="text-sm text-white/70 transition-colors hover:text-white"
                  >
                    System Status
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-xs font-semibold tracking-wider text-emerald-border uppercase">
                Capabilities
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/65">
                <li>Assumption Simulation</li>
                <li>Readiness Scoring</li>
                <li>Smart Questions</li>
                <li>Scope Protection</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row sm:items-center">
          <p>
            &copy; {year} {BRAND.name}. All rights reserved.
          </p>
          <p>{BRAND.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
