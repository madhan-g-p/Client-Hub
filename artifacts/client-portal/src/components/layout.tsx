import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  Settings,
  CreditCard,
  User,
  FolderOpen,
  LogOut,
  Kanban,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function NavLink({
  href,
  label,
  icon: Icon,
  testId,
}: {
  href: string;
  label: string;
  icon: React.ElementType;
  testId?: string;
}) {
  const [location] = useLocation();
  const isActive =
    location === href || (href !== "/" && location.startsWith(href));
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
        isActive
          ? "bg-primary/10 text-primary"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
      }`}
      data-testid={testId ?? `link-nav-${label.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? "text-primary" : ""}`} />
      {label}
    </Link>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const logout = useLogout();

  const adminNav = [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/kanban", label: "Kanban", icon: Kanban },
    { href: "/admin/projects", label: "Projects", icon: FolderOpen },
    { href: "/admin/clients", label: "Clients", icon: Users },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  const clientNav = [
    { href: "/client/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/client/projects", label: "My Projects", icon: FolderKanban },
    { href: "/client/payments", label: "Payments", icon: CreditCard },
    { href: "/client/profile", label: "Profile", icon: User },
  ];

  const nav = isAdmin ? adminNav : clientNav;

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        // Set to null (not undefined) so staleTime keeps it fresh — no refetch triggered,
        // just immediate isAuthenticated=false which redirects to /login instantly.
        queryClient.setQueryData(getGetMeQueryKey(), null);
        toast({ title: "Logged out successfully" });
      },
    });
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "??";

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="w-60 border-r bg-sidebar flex-shrink-0 flex flex-col">
        <div className="px-5 py-5">
          <Link
            href={isAdmin ? "/admin/dashboard" : "/client/dashboard"}
            className="flex items-center gap-2 font-serif text-xl font-bold tracking-tight text-primary"
          >
            <span className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-base font-bold">
              S
            </span>
            Studio
          </Link>
        </div>

        <nav className="flex-1 px-3 space-y-0.5">
          {nav.map((item) => (
            <NavLink key={item.href} {...item} />
          ))}
        </nav>

        <div className="p-3 border-t mt-2">
          <div className="flex items-center gap-3 px-2 py-2 mb-1">
            {user?.profilePictureUrl ? (
              <img
                src={user.profilePictureUrl}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary">
                {initials}
              </div>
            )}
            <div className="text-sm min-w-0">
              <p className="font-medium truncate">{user?.name}</p>
              <p className="text-xs text-muted-foreground capitalize">
                {user?.role}
                {user?.isVerified && (
                  <span className="ml-1 text-green-600">✓</span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            disabled={logout.isPending}
            className="flex w-full items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-destructive transition-colors"
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4" />
            {logout.isPending ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto">{children}</div>
      </main>
    </div>
  );
}
