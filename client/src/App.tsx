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
import DirectorRegistration from "@/pages/auth/register-director";
import ClientRegistration from "@/pages/auth/register-client";
import ClientDashboard from "@/pages/client/dashboard";
import DirectorDiscovery from "@/pages/director/discovery";
import DirectorProfile from "@/pages/director/profile";
import DirectorDashboard from "@/pages/director-dashboard";
import DirectorQuestionnairePage from "@/pages/director-questionnaire-page";
import DirectorProfileEdit from "@/pages/director-profile-edit";
import Home from "@/pages/home";
import HowItWorks from "@/pages/how-it-works";
import Services from "./pages/services";
import Contact from "./pages/contact";
import Terms from "./pages/terms";
import PrivacyPolicy from "./pages/privacy-policy";
import AboutPage from "./pages/about";
import DirectorAgreement from "./pages/director-agreement";
import Pricing from "./pages/pricing";
import { TagsDemo } from "@/pages/tags-demo";
import { AuthProvider } from "./lib/auth";

// Admin Pages
import AdminDashboardPage from "@/pages/admin/index";
import AdminProjectsPage from "@/pages/admin/projects";
import AdminUsersPage from "@/pages/admin/users";
import AdminTagsPage from "@/pages/admin/tags";
import AdminSettingsPage from "@/pages/admin/settings";
import DirectorAgreementsPage from "@/pages/admin/director-agreements";
import ProjectEditPage from "@/pages/admin/project-edit";
import ProjectViewPage from "@/pages/admin/projects/[id]/view";
import AdminMessagesPage from "@/pages/admin/messages";
import DirectorQuestionnaireAdminPage from "@/pages/admin/director-questionnaire-admin";
import MessagesPage from "@/pages/messages";
import TeamDashboard from "@/pages/team-dashboard";
import { ProtectedRoute } from "./lib/protected-route";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/register/director" component={DirectorRegistration} />
      <Route path="/register/client" component={ClientRegistration} />
      <ProtectedRoute path="/dashboard" component={ClientDashboard} />
      <ProtectedRoute path="/director-dashboard" component={DirectorDashboard} />
      <ProtectedRoute path="/directors/:id" component={DirectorProfile} />
      <Route path="/how-it-works" component={HowItWorks} />
      <Route path="/services" component={Services} />
      <Route path="/contact" component={Contact} />
      <Route path="/about" component={AboutPage} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/terms" component={Terms} />
      <Route path="/privacy-policy" component={PrivacyPolicy} />
      <Route path="/director-agreement" component={DirectorAgreement} />
      <Route path="/tags-demo" component={TagsDemo} />
      
      {/* Admin Routes - protected and admin only */}
      <ProtectedRoute path="/admin" component={AdminDashboardPage} adminOnly={true} />
      <ProtectedRoute path="/admin/users" component={AdminUsersPage} adminOnly={true} />
      <ProtectedRoute path="/admin/tags" component={AdminTagsPage} adminOnly={true} />
      <ProtectedRoute path="/admin/settings" component={AdminSettingsPage} adminOnly={true} />
      <ProtectedRoute path="/admin/director-agreements" component={DirectorAgreementsPage} adminOnly={true} />
      <ProtectedRoute path="/admin/projects" component={AdminProjectsPage} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/new" component={ProjectEditPage} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/view" component={ProjectViewPage} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id" component={ProjectEditPage} adminOnly={true} />
      <ProtectedRoute path="/admin/messages" component={AdminMessagesPage} adminOnly={true} />
      <ProtectedRoute path="/admin/director-questionnaire/:id?" component={DirectorQuestionnaireAdminPage} adminOnly={true} />
      
      {/* Director Routes - protected and director only */}
      <ProtectedRoute path="/director-questionnaire" component={DirectorQuestionnairePage} directorOnly={true} />
      <ProtectedRoute path="/director-profile-edit" component={DirectorProfileEdit} directorOnly={true} />
      
      {/* User messaging */}
      <ProtectedRoute path="/messages" component={MessagesPage} />
      
      {/* Team collaboration */}
      <ProtectedRoute path="/team-dashboard" component={TeamDashboard} />
      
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
