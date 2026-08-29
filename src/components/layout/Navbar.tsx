import { Link, useNavigate, useLocation } from 'react-router';
import { Plane, Sun, Moon, LayoutDashboard, LogOut, UserRound, CalendarCheck, Radar, ShieldCheck, Menu } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { NotificationBell } from '@/components/NotificationBell';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/search', label: 'Book a Flight' },
  { to: '/check-in', label: 'Check-in' },
  { to: '/flight-status', label: 'Flight Status' },
];

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const dashboardLink = user?.role === 'admin' ? '/admin' : user?.role === 'staff' ? '/staff' : '/dashboard';

  const links = (
    <>
      {NAV_LINKS.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          className={`text-sm font-medium transition-colors hover:text-sky-400 ${
            location.pathname === l.to ? 'text-sky-400' : 'text-muted-foreground'
          }`}
        >
          {l.label}
        </Link>
      ))}
    </>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 glass">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 shadow-lg shadow-sky-500/25">
            <Plane className="h-5 w-5 text-white" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Aero<span className="text-sky-400">Reserve</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">{links}</nav>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost" size="icon" aria-label="Toggle theme"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {user ? (
            <>
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 px-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/20 text-sky-400 text-sm font-bold">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden text-sm font-medium sm:block max-w-[120px] truncate">{user.name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col">
                      <span>{user.name}</span>
                      <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
                      <span className="mt-1 inline-flex w-fit items-center rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-400">
                        {user.role} · {user.tier}
                      </span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate(dashboardLink)}>
                    {user.role === 'admin' ? <ShieldCheck className="mr-2 h-4 w-4" /> : user.role === 'staff' ? <Radar className="mr-2 h-4 w-4" /> : <LayoutDashboard className="mr-2 h-4 w-4" />}
                    {user.role === 'admin' ? 'Admin Dashboard' : user.role === 'staff' ? 'Staff Dashboard' : 'My Dashboard'}
                  </DropdownMenuItem>
                  {user.role === 'passenger' && (
                    <>
                      <DropdownMenuItem onClick={() => navigate('/dashboard?tab=trips')}>
                        <CalendarCheck className="mr-2 h-4 w-4" /> My Trips
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/dashboard?tab=profile')}>
                        <UserRound className="mr-2 h-4 w-4" /> Profile
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-rose-400 focus:text-rose-400"
                    onClick={() => { logout(); navigate('/'); }}
                  >
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" onClick={() => navigate('/auth')}>Sign in</Button>
              <Button className="bg-sky-500 text-white hover:bg-sky-600" onClick={() => navigate('/auth?mode=register')}>
                Create account
              </Button>
            </div>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden"><Menu className="h-5 w-5" /></Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-64 flex-col gap-4 pt-10">
              {links}
              {!user && (
                <>
                  <Button variant="outline" onClick={() => navigate('/auth')}>Sign in</Button>
                  <Button className="bg-sky-500 text-white" onClick={() => navigate('/auth?mode=register')}>Create account</Button>
                </>
              )}
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
