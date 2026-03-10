import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useFCM } from '@/hooks/useFCM';
import Button from './Button';
import { useState } from 'react';
import { cn } from '@/utils/cn';
import { Menu, X, Droplet } from 'lucide-react';

export default function Layout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useFCM();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'Request Blood', path: '/request-blood' },
    { name: 'Map', path: '/map' },
    ...(profile?.role === 'admin' ? [{ name: 'Admin', path: '/admin' }] : []),
    { name: 'Profile', path: '/profile' }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-4 focus:bg-white focus:text-primary">
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 w-full bg-white border-b border-gray-200 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2 group" aria-label="Home">
            <div className="bg-primary text-white p-1.5 rounded-lg group-hover:bg-primary-hover transition-colors">
              <Droplet className="w-6 h-6 fill-current" />
            </div>
            <span className="font-bold text-xl tracking-tight text-gray-900 group-hover:text-primary transition-colors">
              Blood SOS
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Main">
            {navLinks.map(link => (
              <Link
                key={link.path}
                to={link.path}
                className={cn(
                  "text-sm font-semibold transition-colors hover:text-primary",
                  location.pathname === link.path ? "text-primary" : "text-gray-500"
                )}
              >
                {link.name}
              </Link>
            ))}
            {user && (
              <Button variant="secondary" size="small" onClick={handleSignOut} className="ml-2 font-semibold">
                Sign out
              </Button>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button
            type="button"
            className="md:hidden p-2 text-gray-600 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Nav */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 bg-white">
            <div className="px-4 pt-2 pb-4 space-y-1">
              {navLinks.map(link => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    "block px-3 py-2 rounded-md text-base font-semibold transition-colors",
                    location.pathname === link.path
                      ? "bg-red-50 text-primary"
                      : "text-gray-700 hover:bg-gray-50 hover:text-primary"
                  )}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {link.name}
                </Link>
              ))}
              {user && (
                <button
                  onClick={() => {
                    handleSignOut();
                    setIsMobileMenuOpen(false);
                  }}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-semibold text-gray-700 hover:bg-gray-50 hover:text-primary transition-colors"
                >
                  Sign out
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" role="main">
        <Outlet />
      </main>
    </div>
  );
}
