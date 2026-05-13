import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FileText, Users, User, LogOut, Wrench, ClipboardList } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/',            icon: LayoutDashboard, label: 'Dashboard',  adminOnly: false },
  { path: '/orcamentos',  icon: ClipboardList,   label: 'Orçamentos', adminOnly: false },
  { path: '/os',          icon: FileText,        label: 'OS',         adminOnly: false },
  { path: '/clientes',    icon: Users,           label: 'Clientes',   adminOnly: false },
  { path: '/mecanicos',   icon: Wrench,          label: 'Mecânicos',  adminOnly: true  },
  { path: '/perfil',      icon: User,            label: 'Perfil',     adminOnly: false },
];

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const visibleNavItems = navItems.filter(item => !item.adminOnly || isAdmin);

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0 md:pl-64">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-64 flex-col bg-primary z-50">
        <div className="p-6 border-b border-primary-foreground/10">
          <h1 className="font-heading text-xl font-bold text-primary-foreground tracking-tight">
            AutoFlow<span className="text-accent">OS</span>
          </h1>
          <p className="text-xs text-primary-foreground/50 mt-1">Gestão de Oficina Mecânica</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {visibleNavItems.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                pathname === item.path
                  ? "bg-accent text-accent-foreground"
                  : "text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-primary-foreground/10">
          <div className="flex items-center gap-3 px-4 py-2">
            <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-accent-foreground font-bold text-sm">
              {profile?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-primary-foreground truncate">{profile?.name}</p>
              <p className="text-xs text-primary-foreground/50 capitalize">{profile?.role}</p>
            </div>
            <button onClick={signOut} className="text-primary-foreground/50 hover:text-primary-foreground">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 left-0 right-0 bg-primary z-50 px-4 py-3 flex items-center justify-between">
        <h1 className="font-heading text-lg font-bold text-primary-foreground tracking-tight">
          AutoFlow<span className="text-accent">OS</span>
        </h1>
        <button onClick={signOut} className="text-primary-foreground/70">
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      {/* Content */}
      <main className="pt-14 md:pt-0">
        <div className="container max-w-4xl py-4 md:py-8 animate-fade-in">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 flex">
        {visibleNavItems.map(item => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={cn(
              "flex-1 flex flex-col items-center py-2 gap-0.5 text-xs font-medium transition-colors",
              pathname === item.path ? "text-accent" : "text-muted-foreground"
            )}
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
