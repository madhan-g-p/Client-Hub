import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { Spinner } from "@/components/ui/spinner";

// Public pages
import Login from "@/pages/login";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import NotFound from "@/pages/not-found";

// Admin pages
import AdminDashboard from "@/pages/admin/dashboard";
import AdminKanban from "@/pages/admin/kanban";
import AdminProjects from "@/pages/admin/projects/index";
import AdminNewProject from "@/pages/admin/projects/new";
import AdminProjectDetail from "@/pages/admin/projects/[id]";
import AdminClients from "@/pages/admin/clients/index";
import AdminClientDetail from "@/pages/admin/clients/[id]";
import AdminSettings from "@/pages/admin/settings";

// Client pages
import ClientDashboard from "@/pages/client/dashboard";
import ClientProjects from "@/pages/client/projects/index";
import ClientProjectDetail from "@/pages/client/projects/[id]";
import ClientPayments from "@/pages/client/payments/index";
import ClientProfile from "@/pages/client/profile";

const queryClient = new QueryClient();

function ProtectedRoutes() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Spinner className="text-primary h-8 w-8" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/forgot-password" component={ForgotPassword} />
        <Route path="/reset-password" component={ResetPassword} />
        <Route path="*">
          <Redirect to="/login" />
        </Route>
      </Switch>
    );
  }

  const isAdmin = user?.role === "admin";

  const dashboardPath = isAdmin ? "/admin/dashboard" : "/client/dashboard";

  return (
    <Layout>
      <Switch>
        {/* Redirect public paths to dashboard when already authenticated */}
        <Route path="/login"><Redirect to={dashboardPath} /></Route>
        <Route path="/forgot-password"><Redirect to={dashboardPath} /></Route>
        <Route path="/reset-password"><Redirect to={dashboardPath} /></Route>

        {isAdmin ? (
          <>
            <Route path="/admin/dashboard" component={AdminDashboard} />
            <Route path="/admin/kanban" component={AdminKanban} />
            <Route path="/admin/projects" component={AdminProjects} />
            <Route path="/admin/projects/new" component={AdminNewProject} />
            <Route path="/admin/projects/:id" component={AdminProjectDetail} />
            <Route path="/admin/clients" component={AdminClients} />
            <Route path="/admin/clients/:id" component={AdminClientDetail} />
            <Route path="/admin/settings" component={AdminSettings} />
            <Route path="/"><Redirect to="/admin/dashboard" /></Route>
          </>
        ) : (
          <>
            <Route path="/client/dashboard" component={ClientDashboard} />
            <Route path="/client/projects" component={ClientProjects} />
            <Route path="/client/projects/:id" component={ClientProjectDetail} />
            <Route path="/client/payments" component={ClientPayments} />
            <Route path="/client/profile" component={ClientProfile} />
            <Route path="/"><Redirect to="/client/dashboard" /></Route>
          </>
        )}
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <ProtectedRoutes />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
