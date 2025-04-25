import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppHeader } from "@/components/layout/app-header";
import { Footer } from "@/components/layout/footer";
import Login from "@/pages/auth/login";
import Register from "@/pages/auth/register";
import ClientDashboard from "@/pages/client/dashboard";
import DirectorDiscovery from "@/pages/director/discovery";
import DirectorProfile from "@/pages/director/profile";
import Home from "@/pages/home";
import HowItWorks from "@/pages/how-it-works";
import { TagsDemo } from "@/pages/tags-demo";
import { AuthProvider } from "./lib/auth";

// Admin Pages
import AdminDashboardPage from "@/pages/admin";
import AdminUsersPage from "@/pages/admin/users";
import AdminTagsPage from "@/pages/admin/tags";
import AdminProjectsPage from "@/pages/admin/projects";
import AdminSettingsPage from "@/pages/admin/settings";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/dashboard" component={ClientDashboard} />
      <Route path="/directors" component={DirectorDiscovery} />
      <Route path="/directors/:id" component={DirectorProfile} />
      <Route path="/how-it-works" component={HowItWorks} />
      <Route path="/tags-demo" component={TagsDemo} />
      
      {/* Admin Routes */}
      <Route path="/admin" component={AdminDashboardPage} />
      <Route path="/admin/users" component={AdminUsersPage} />
      <Route path="/admin/tags" component={AdminTagsPage} />
      <Route path="/admin/projects" component={AdminProjectsPage} />
      <Route path="/admin/settings" component={AdminSettingsPage} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <div className="flex flex-col min-h-screen">
            <AppHeader />
            <main className="flex-grow">
              <Router />
            </main>
            <Footer />
          </div>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
