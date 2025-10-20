import React, { useEffect } from "react";
import { initGA } from "./lib/analytics";
import { useAnalytics } from "./hooks/use-analytics";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CookieConsentBanner } from "@/components/CookieConsent";
import { ROUTES } from "@/lib/constants";
import { PerformanceMonitor } from "./lib/performance";
import AuthPage from "@/pages/auth-page";
import ReplitAuthLanding from "@/pages/replit-auth-landing";
import SelectRole from "@/pages/auth/select-role";
import ForgotPassword from "@/pages/auth/forgot-password";
import ResetPassword from "@/pages/auth/reset-password";
import EmailChangeConfirm from "@/pages/account/email-change-confirm";
import EmailChangeRollback from "@/pages/account/email-change-rollback";
import { ReplitProtectedRoute } from "@/components/replit-protected-route";

import NotFound from "@/pages/not-found";
import PublicLayout from "@/components/layout/public-layout";
import Login from "@/pages/auth/login";
import LoginSuccess from "@/pages/auth/login-success";
import Register from "@/pages/auth/register";
import DirectorRegistration from "@/pages/auth/register-director";
import PhotographerRegistration from "@/pages/auth/register-photographer";
import EditorRegistration from "@/pages/auth/register-editor";
import CreatorRegistration from "@/pages/auth/register-creator";
import RoleSelection from "@/pages/auth/role-selection";
import ClientRegistration from "@/pages/auth/register-client";
import { CreatorDashboard } from "@/pages/creator/Dashboard";
import { CreatorPortfolio } from "@/pages/creator/Portfolio";
import { CreatorPackages } from "@/pages/creator/Packages";
import { CreatorAnalytics } from "@/pages/creator/Analytics";
import { CreatorOnboarding } from "@/components/creator/CreatorOnboarding";
// Lazy load profile edit pages to avoid loading LocationPreferenceSelector at startup
const CreatorSettings = React.lazy(() => import("@/pages/creator/settings"));
const CreatorProfileEdit = React.lazy(() => import("@/pages/creator/profile-edit"));
const CreatorPortfolioEdit = React.lazy(() => import("@/pages/creator/portfolio-edit"));
const CreatorTagsPage = React.lazy(() => import("@/pages/creator/tags"));
const CreatorDiscovery = React.lazy(() => import("@/pages/projects/CreatorDiscovery"));
const ClientDashboard = React.lazy(() => import("@/pages/client/dashboard"));
const ClientProfile = React.lazy(() => import("@/pages/client/profile"));
const ClientSettings = React.lazy(() => import("@/pages/client/settings"));
const DirectorDiscovery = React.lazy(() => import("@/pages/director/discovery"));
const DirectorProfile = React.lazy(() => import("@/pages/director/profile"));
const DirectorAvailability = React.lazy(() => import("@/pages/director/availability"));
const DirectorPortfolio = React.lazy(() => import("@/pages/director/portfolio-enhanced"));
const DirectorsPortfolio = React.lazy(() => import("@/pages/directors/portfolio"));
const ProfileWizardPage = React.lazy(() => import("@/pages/director/profile-wizard"));
const DirectorSettings = React.lazy(() => import("@/pages/director/settings"));
const DirectorTagsPage = React.lazy(() => import("@/pages/director/tags"));
const PhotographerDashboard = React.lazy(() => import("@/pages/photographer/dashboard"));
const PhotographerSettings = React.lazy(() => import("@/pages/photographer/settings"));
const PhotographerProfileEdit = React.lazy(() => import("@/pages/photographer/profile-edit"));
const PhotographerPortfolioAdd = React.lazy(() => import("@/pages/photographer/portfolio-add"));
const PhotographerPortfolio = React.lazy(() => import("@/pages/photographer/portfolio"));
const PhotographerPortfolioEdit = React.lazy(() => import("@/pages/photographer/portfolio-edit"));
const PhotographerTagsPage = React.lazy(() => import("@/pages/photographer/tags"));
const PhotographerProjectsPage = React.lazy(() => import("@/pages/photographer/projects"));
const PhotographerAvailability = React.lazy(() => import("@/pages/photographer/availability"));
const EditorDashboard = React.lazy(() => import("@/pages/editor/dashboard"));
const EditorSettings = React.lazy(() => import("@/pages/editor/settings"));
const EditorProfileEdit = React.lazy(() => import("@/pages/editor/profile-edit"));
const EditorPortfolio = React.lazy(() => import("@/pages/editor/portfolio"));
const EditorPortfolioEdit = React.lazy(() => import("@/pages/editor/portfolio-edit"));
const EditorTagsPage = React.lazy(() => import("@/pages/editor/tags"));
const EditorProjectsPage = React.lazy(() => import("@/pages/editor/projects"));
const EditorAvailability = React.lazy(() => import("@/pages/editor/availability"));
const EditorSkills = React.lazy(() => import("@/pages/editor/skills"));
const EditorOnboarding = React.lazy(() => import("@/pages/editor/onboarding"));
const EditorProfileEditRedirect = React.lazy(() => import("@/components/editor/EditorProfileEditRedirect"));
const EditorProfileRedirect = React.lazy(() => import("@/components/editor/EditorProfileRedirect"));
const DirectorShowcase = React.lazy(() => import("@/pages/director-showcase"));
import DirectorDashboardMain from "@/pages/director-dashboard";
const DirectorProjects = React.lazy(() => import("@/pages/director/projects"));
const DirectorQuestionnairePage = React.lazy(() => import("@/pages/director-questionnaire-page"));
const DirectorProfileEdit = React.lazy(() => import("@/pages/director-profile-edit"));
import AdminAvailabilityChecks from "@/pages/AdminAvailabilityChecks";
const EditorQuestionnairePage = React.lazy(() => import("@/pages/editor-questionnaire-page"));
const PhotographerQuestionnairePage = React.lazy(() => import("@/pages/photographer-questionnaire-page"));
const CreatorQuestionnairePage = React.lazy(() => import("@/pages/creator-questionnaire-page"));
import Home from "@/pages/home";
import HowItWorks from "@/pages/how-it-works";
import Services from "./pages/services";
import Contact from "./pages/contact";
import Terms from "./pages/terms";
import PrivacyPolicy from "./pages/privacy-policy";
import CookiePolicy from "./pages/cookie-policy";
import AboutPage from "./pages/about";
import WhyPage from "./pages/why";
import DirectorAgreement from "./pages/director-agreement";

import FaqPage from "./pages/faq";
import { TagsDemo } from "@/pages/tags-demo";
import BulkUploadDemo from "@/pages/bulk-upload-demo";
const NotificationTest = React.lazy(() => import("@/pages/NotificationTest"));
const OneSignalTest = React.lazy(() => import("@/pages/test/onesignal-test"));
const EmailDebugTest = React.lazy(() => import("@/pages/debug/email-test-modern"));
const AvailabilityResponseForm = React.lazy(() => import("@/pages/AvailabilityResponseForm"));
import TalentMatchingDemo from "@/pages/talent-matching-demo";
import TikTokLogo from "@/pages/TikTokLogo";
import AdminBulkUpload from "@/pages/admin/bulk-upload";
import ThumbnailTest from "@/pages/thumbnail-test";
import { AuthProvider } from "@/lib/auth";
import ProjectsPage from "@/pages/projects";
import ProjectDetailsPage from "@/pages/project-details";
import ProjectHistoryPage from "@/pages/project-history";
import CreateProjectPage from "@/pages/create-project";
import ProjectDirectorsPage from "@/pages/projects/[id]/directors";
import ClientProfileCreate from "@/pages/client-profile-create";
import CompaniesPage from "@/pages/companies";
import { FloatingAssistant } from "@/components/help/floating-assistant";
import { RoleBasedRedirect } from "@/components/role-based-redirect";

// Admin Pages
import AdminDashboardPage from "@/pages/admin/index";
import AdminProjectsPage from "@/pages/admin/projects";
import AdminUsersPage from "@/pages/admin/users";
import AdminTagsPage from "@/pages/admin/tags";
import AdminSettingsPage from "@/pages/admin/settings";
import AgreementDemo from "@/pages/demo/agreement-demo";
import DirectorAgreementsPage from "@/pages/admin/director-agreements";
import AgreementsPage from "@/pages/admin/agreements";
import AdminMusicAnalysis from "@/pages/admin/music-analysis";
import AdminMusicPersonality from "@/pages/admin/music-personality";
import ProjectEditPage from "@/pages/admin/project-edit";
import AdminNotificationsManagement from "@/pages/admin/notifications-management";
import ProjectViewPage from "@/pages/admin/projects/[id]/view";
import ProjectMatchingPage from "@/pages/admin/projects/[id]/matching";
import AdminProjectReviewPage from "@/pages/admin/projects/review";
import AdminPendingProjectsPage from "@/pages/admin/projects/pending-review";
import AdminMatchingProjectsPage from "@/pages/admin/projects/matching";
import AdminCurationProjectsPage from "@/pages/admin/projects/curation";
import AdminProspectsProjectsPage from "@/pages/admin/projects/prospects";
import AdminClientSelectionProjectsPage from "@/pages/admin/projects/client-selection";
import AdminShortlistProjectsPage from "@/pages/admin/projects/shortlist";
import AdminFinalSelectionProjectsPage from "@/pages/admin/projects/final-selection";
import AdminMessagesPage from "@/pages/admin/messages";
import AdminSimpleMessagesPage from "@/pages/admin/simple-messages";
const OneSignalAnalyticsPage = React.lazy(() => import("@/pages/admin/onesignal-analytics-minimal"));
const VerifyIdentityPage = React.lazy(() => import("@/pages/verify-identity"));
const PersonaDebugPage = React.lazy(() => import("@/pages/persona-debug"));
import AdminEmailManagementPage from "@/pages/admin/email-management";
import AdminChangePasswordPage from "@/pages/admin/change-password";
import AdminPhotographersPage from "@/pages/admin/photographers";
import AdminPhotographerDetail from "@/pages/admin/photographers/[id]";
import AdminPhotographerEdit from "@/pages/admin/photographers/[id]/edit";
import AdminEditorsPage from "@/pages/admin/editors";
import AdminEditorDetail from "@/pages/admin/editors/[id]";
import AdminEditorEdit from "@/pages/admin/editors/[id]/edit";
import AdminDirectorsPage from "@/pages/admin/directors";
import AdminDirectorView from "@/pages/admin/directors/[id]/view";
import AdminDirectorEdit from "@/pages/admin/directors/[id]/edit";
import AdminCreatorsPage from "@/pages/admin/creators";
import AdminCreatorDetail from "@/pages/admin/creators/[id]";
import AdminUserDetail from "@/pages/admin/users/user-detail";
import AdminClientDetail from "@/pages/admin/clients/[id]";
import AdminClientEdit from "@/pages/admin/clients/[id]/edit";
import DirectorQuestionnaireAdminPage from "@/pages/admin/director-questionnaire-admin";
import ProjectCurationPage from "@/pages/admin/projects/[id]/curation";
import ProjectMatchAddAllPage from "@/pages/admin/projects/[id]/match-add-all";
import AdminProjectShortlistPage from "@/pages/admin/projects/[id]/shortlist";
import AdminProjectAvailabilityPage from "@/pages/admin/projects/[id]/availability";
import AdminAvailabilityCheckPage from "@/pages/admin/projects/availability";
import AdminProjectProspectsPage from "@/pages/admin/projects/[id]/prospects";
import AdminClientSelectionPage from "@/pages/admin/projects/[id]/client-selection";
import AdminFinalSelectionPage from "@/pages/admin/projects/[id]/final-selection";
import MessagesPage from "@/pages/messages";
import NotificationsPage from "@/pages/notifications";
import TeamDashboard from "@/pages/team-dashboard";
import SettingsPage from "@/pages/settings";
// REMOVED: EmailTest moved to old-test-files
import { ProtectedRoute } from "./lib/protected-route";
import { CreatorAgreementComplete } from "./pages/creator/agreement-complete";
import AgreementComplete from "./pages/agreement-complete";
import AILoadingDemo from "./pages/ai-loading-demo";
import PortfolioDemo from "./pages/PortfolioDemo";
import PublicDirectorPortfolio from "./pages/PublicDirectorPortfolio";
import PublicCreatorPortfolio from "./pages/PublicCreatorPortfolio";
import PublicTalentPortfolio from "./pages/PublicTalentPortfolio";
import PublicEditorPortfolio from "./pages/PublicEditorPortfolio";
import PublicPhotographerPortfolio from "./pages/PublicPhotographerPortfolio";
import PDFTestPage from "./pages/pdf-test";

function Router() {
  // Track page views when routes change
  useAnalytics();
  
  useEffect(() => {
    PerformanceMonitor.startMeasurement("App Initialization");
    
    // Clean up measurement after component mounts
    const cleanup = () => PerformanceMonitor.endMeasurement("App Initialization");
    setTimeout(cleanup, 0);
    
    return () => {
      // Optional cleanup on unmount
    };
  }, []);

  return (
    <React.Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
      <Switch>
      {/* Public routes with header and footer */}
      <Route path={ROUTES.HOME}>
        <PublicLayout
          title="Distinkt.co - Global Creative Talent Matching Platform"
          description="Connect with top creative talent worldwide. Distinkt.co matches clients with the perfect directors, photographers, editors, and creators for their commercial projects through our AI-powered platform."
          keywords={['creative talent matching', 'commercial directors', 'photographers', 'video editors', 'content creators', 'creative projects', 'video production', 'AI matching', 'commercial production platform', 'talent-brand matching service', 'creative talent marketplace']}
        >
          <Home />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.LOGIN}>
        <PublicLayout>
          <Login />
        </PublicLayout>
      </Route>
      <Route path="/login-success">
        <PublicLayout>
          <LoginSuccess />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.REGISTER}>
        <PublicLayout>
          <RoleSelection />
        </PublicLayout>
      </Route>
      <Route path="/forgot-password">
        <PublicLayout>
          <ForgotPassword />
        </PublicLayout>
      </Route>
      <Route path="/reset-password">
        <PublicLayout>
          <ResetPassword />
        </PublicLayout>
      </Route>
      <Route path="/account/email-change/confirm">
        <EmailChangeConfirm />
      </Route>
      <Route path="/account/email-change/rollback">
        <EmailChangeRollback />
      </Route>
      <Route path={ROUTES.ROLE_SELECTION}>
        <PublicLayout>
          <RoleSelection />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.REGISTER_DIRECTOR}>
        <PublicLayout>
          <DirectorRegistration />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.REGISTER_PHOTOGRAPHER}>
        <PublicLayout>
          <PhotographerRegistration />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.REGISTER_EDITOR}>
        <PublicLayout>
          <EditorRegistration />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.REGISTER_CREATOR}>
        <PublicLayout>
          <CreatorRegistration />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.REGISTER_CLIENT}>
        <PublicLayout>
          <ClientRegistration />
        </PublicLayout>
      </Route>
      <Route path="/d/:id">
        <PublicLayout>
          <DirectorShowcase />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.HOW_IT_WORKS}>
        <PublicLayout
          title="How It Works | Distinkt.co"
          description="Learn how our AI-powered platform connects clients with the perfect creative talent for their projects. Discover our streamlined process for matching directors, photographers, editors, and creators."
          keywords={['how it works', 'director matching process', 'creative matchmaking', 'find commercial directors', 'AI platform']}
        >
          <HowItWorks />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.SERVICES}>
        <PublicLayout>
          <Services />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.CONTACT}>
        <PublicLayout
          title="Contact Us | Distinkt.co"
          description="Get in touch with the Distinkt.co team. Whether you have questions about our creative talent matching platform, need support, or want to join our network."
          keywords={['contact distinkt', 'talent platform support', 'creative talent assistance', 'creative matchmaking help']}
        >
          <Contact />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.ABOUT}>
        <PublicLayout
          title="About Distinkt.co | Global Creative Talent Matching"
          description="Learn about Distinkt.co, the AI-powered platform connecting clients with creative talent worldwide. Discover our mission, values, and the team behind our innovative talent matching service."
          keywords={['about distinkt', 'creative talent matching company', 'creative industry platform', 'creative talent network']}
        >
          <AboutPage />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.WHY}>
        <PublicLayout
          title="Why Distinkt | The Future of Creative Talent Matching"
          description="Discover why Distinkt is revolutionizing the creative industry. Learn how we're using AI to amplify human creativity, not replace it, while breaking down geographic barriers for global talent discovery."
          keywords={['why distinkt', 'creative industry platform', 'AI creative matching', 'global talent discovery', 'creative collaboration platform', 'talent platform benefits']}
        >
          <WhyPage />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.FAQ}>
        <PublicLayout>
          <FaqPage />
        </PublicLayout>
      </Route>

      <Route path={ROUTES.TERMS}>
        <PublicLayout>
          <Terms />
        </PublicLayout>
      </Route>
      <Route path="/cookie-policy">
        <PublicLayout>
          <CookiePolicy />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.PRIVACY_POLICY}>
        <PublicLayout>
          <PrivacyPolicy />
        </PublicLayout>
      </Route>
      <Route path={ROUTES.DIRECTOR_AGREEMENT}>
        <PublicLayout>
          <DirectorAgreement />
        </PublicLayout>
      </Route>
      <Route path="/tags-demo">
        <PublicLayout>
          <TagsDemo />
        </PublicLayout>
      </Route>
      <Route path="/unsubscribe">
        <React.Suspense fallback={<div>Loading...</div>}>
          {React.createElement(React.lazy(() => import("@/pages/unsubscribe")))}
        </React.Suspense>
      </Route>
      <Route path="/manage-preferences">
        <React.Suspense fallback={<div>Loading...</div>}>
          {React.createElement(React.lazy(() => import("@/pages/manage-preferences")))}
        </React.Suspense>
      </Route>

      <ProtectedRoute path="/persona-debug" component={() => (
        <React.Suspense fallback={<div>Loading...</div>}>
          <PersonaDebugPage />
        </React.Suspense>
      )} />
      <ProtectedRoute path="/verify-identity" component={() => (
        <React.Suspense fallback={<div>Loading...</div>}>
          <VerifyIdentityPage />
        </React.Suspense>
      )} />

      <Route path="/demo/talent-matching">
        <PublicLayout>
          <TalentMatchingDemo />
        </PublicLayout>
      </Route>
      
      <Route path="/demo/agreement">
        <PublicLayout>
          <AgreementDemo />
        </PublicLayout>
      </Route>

      <Route path="/tiktok-logo">
        <PublicLayout>
          <TikTokLogo />
        </PublicLayout>
      </Route>
      
      <Route path="/auth/select-role">
        <PublicLayout>
          <SelectRole />
        </PublicLayout>
      </Route>
      
      <Route path="/auth/replit-callback">
        <PublicLayout>
          <ReplitAuthLanding />
        </PublicLayout>
      </Route>
      
      {/* Protected routes with their own navigation */}
      {/* Role-based dashboard redirect */}
      <Route path={ROUTES.DASHBOARD}>
        <RoleBasedRedirect />
      </Route>
      <ProtectedRoute path={ROUTES.CLIENT_DASHBOARD} component={() => <ClientDashboard />} clientOnly={true} />
      <ProtectedRoute path="/client" component={() => <ClientDashboard />} clientOnly={true} />
      <ProtectedRoute path="/client/settings" component={() => <ClientSettings />} clientOnly={true} />
      <ProtectedRoute path={ROUTES.DIRECTOR_DASHBOARD} component={() => <DirectorDashboardMain />} />
      <ProtectedRoute path="/director/dashboard" component={() => <DirectorDashboardMain />} />
      <ProtectedRoute path="/director/projects" component={() => <DirectorProjects />} directorOnly={true} />
      <ProtectedRoute path="/director/portfolio" component={() => <DirectorPortfolio />} directorOnly={true} />
      <ProtectedRoute path="/director/profile" component={() => <DirectorProfile />} directorOnly={true} />
      <ProtectedRoute path="/director/wizard" component={() => <ProfileWizardPage />} directorOnly={true} />
      <ProtectedRoute path="/directors/:id" component={() => <DirectorProfile />} />
      <ProtectedRoute path="/directors/:id/portfolio" component={() => <DirectorsPortfolio />} />
      <ProtectedRoute path="/directors/:id/availability" component={() => <DirectorAvailability />} />
      <ProtectedRoute path="/directors/:id/wizard" component={() => <ProfileWizardPage />} />
      <ProtectedRoute path="/directors/wizard" component={() => <ProfileWizardPage />} />
      <ProtectedRoute path="/director/settings" component={() => <DirectorSettings />} directorOnly={true} />
      <ProtectedRoute path="/photographer/settings" component={() => <PhotographerSettings />} photographerOnly={true} />
      <ProtectedRoute path="/editor/settings" component={() => <EditorSettings />} editorOnly={true} />
      <ProtectedRoute path="/creator/settings" component={() => <CreatorSettings />} creatorOnly={true} />
      
      {/* Photographer Routes - protected and photographer only */}
      <ProtectedRoute path={ROUTES.PHOTOGRAPHER_QUESTIONNAIRE} component={() => <PhotographerQuestionnairePage />} photographerOnly={true} />
      <ProtectedRoute path={ROUTES.PHOTOGRAPHER_PROFILE_EDIT} component={() => <PhotographerProfileEdit />} photographerOnly={true} />
      <ProtectedRoute path="/photographer/profile-edit" component={() => <PhotographerProfileEdit />} photographerOnly={true} />
      <ProtectedRoute path="/photographer/portfolio/add" component={() => <PhotographerPortfolioAdd />} photographerOnly={true} />
      <ProtectedRoute path="/photographer/portfolio/:id/add" component={() => <PhotographerPortfolioAdd />} photographerOnly={true} />
      <ProtectedRoute path="/photographer/portfolio/edit/:id" component={() => <PhotographerPortfolioEdit />} photographerOnly={true} />
      <ProtectedRoute path="/photographer/portfolio" component={() => <PhotographerPortfolio />} photographerOnly={true} />
      <ProtectedRoute path="/photographer/projects" component={() => <PhotographerProjectsPage />} photographerOnly={true} />
      <ProtectedRoute path="/photographer/availability" component={() => <PhotographerAvailability />} photographerOnly={true} />
      <ProtectedRoute path="/photographer/tags" component={() => <PhotographerTagsPage />} photographerOnly={true} />
      <ProtectedRoute path="/photographer/dashboard" component={() => <PhotographerDashboard />} photographerOnly={true} />
      <ProtectedRoute path="/photographer" component={() => <PhotographerDashboard />} photographerOnly={true} />
      
      {/* Editor Routes - protected and editor only */}
      <ProtectedRoute path={ROUTES.EDITOR_QUESTIONNAIRE} component={() => <EditorQuestionnairePage />} editorOnly={true} />
      <ProtectedRoute path="/editor/onboarding" component={() => <EditorOnboarding />} editorOnly={true} />
      <ProtectedRoute path={ROUTES.EDITOR_PROFILE_EDIT} component={() => <EditorProfileEditRedirect />} editorOnly={true} />
      <ProtectedRoute path="/editor/profile-edit" component={() => <EditorProfileEditRedirect />} editorOnly={true} />
      <ProtectedRoute path="/editor/profile/:id" component={() => <EditorProfileRedirect />} editorOnly={true} />
      <ProtectedRoute path="/editor/profile/:id/edit" component={() => <EditorProfileEdit />} editorOnly={true} />
      <ProtectedRoute path="/editor/portfolio/edit/:id" component={() => <EditorPortfolioEdit />} editorOnly={true} />
      <ProtectedRoute path="/editor/portfolio" component={() => <EditorPortfolio />} editorOnly={true} />
      <ProtectedRoute path="/editor/projects" component={() => <EditorProjectsPage />} editorOnly={true} />
      <ProtectedRoute path="/editor/availability" component={() => <EditorAvailability />} editorOnly={true} />
      <ProtectedRoute path="/editor/skills" component={() => <EditorSkills />} editorOnly={true} />
      <ProtectedRoute path="/editor/tags" component={() => <EditorTagsPage />} editorOnly={true} />
      <ProtectedRoute path="/editor/dashboard" component={() => <EditorDashboard />} editorOnly={true} />
      <ProtectedRoute path="/editor" component={() => <EditorDashboard />} editorOnly={true} />
      
      {/* Creator Routes - protected and creator only */}
      <ProtectedRoute path={ROUTES.CREATOR_QUESTIONNAIRE} component={() => <CreatorQuestionnairePage />} creatorOnly={true} />
      <ProtectedRoute path="/creator-questionnaire-page" component={() => <CreatorQuestionnairePage />} creatorOnly={true} />
      <ProtectedRoute path={ROUTES.CREATOR_PROFILE_EDIT} component={() => <CreatorProfileEdit />} creatorOnly={true} />
      <ProtectedRoute path="/creator/profile/:id/edit" component={() => <CreatorProfileEdit />} creatorOnly={true} />
      <ProtectedRoute path="/creator/dashboard" component={() => <CreatorDashboard />} creatorOnly={true} />
      <ProtectedRoute path="/creator/portfolio/edit/:id" component={() => <CreatorPortfolioEdit />} creatorOnly={true} />
      <ProtectedRoute path="/creator/portfolio" component={() => <CreatorPortfolio />} creatorOnly={true} />
      <ProtectedRoute path="/creator/packages" component={() => <CreatorPackages />} creatorOnly={true} />
      <ProtectedRoute path="/creator/analytics" component={() => <CreatorAnalytics />} creatorOnly={true} />
      <ProtectedRoute path="/creator/tags" component={() => <CreatorTagsPage />} creatorOnly={true} />
      <Route path="/creator/agreement-complete">
        <CreatorAgreementComplete />
      </Route>
      <Route path="/agreement-complete">
        <AgreementComplete />
      </Route>
      <ProtectedRoute path="/creator" component={() => <CreatorDashboard />} creatorOnly={true} />
      <ProtectedRoute path="/creator/onboarding" component={() => <CreatorOnboarding onComplete={() => {}} />} creatorOnly={true} />
      
      {/* Admin Routes - protected and admin only */}
      <ProtectedRoute path={ROUTES.ADMIN} component={() => <AdminDashboardPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/users/:id" component={() => <AdminUserDetail />} adminOnly={true} />
      <ProtectedRoute path={ROUTES.ADMIN_USERS} component={() => <AdminUsersPage />} adminOnly={true} />
      <ProtectedRoute path={ROUTES.ADMIN_TAGS} component={() => <AdminTagsPage />} adminOnly={true} />
      <ProtectedRoute path={ROUTES.ADMIN_SETTINGS} component={() => <AdminSettingsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/change-password" component={() => <AdminChangePasswordPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/bulk-upload" component={() => <AdminBulkUpload />} adminOnly={true} />
      <ProtectedRoute path="/admin/music-analysis" component={() => <AdminMusicAnalysis />} adminOnly={true} />
      <ProtectedRoute path="/admin/availability-checks" component={() => <AdminAvailabilityChecks />} adminOnly={true} />
      <ProtectedRoute path="/admin/notifications" component={() => <AdminNotificationsManagement />} adminOnly={true} />
      <ProtectedRoute path="/admin/music-personality" component={() => <AdminMusicPersonality />} adminOnly={true} />
      <ProtectedRoute path={ROUTES.ADMIN_DIRECTOR_AGREEMENTS} component={() => <DirectorAgreementsPage />} adminOnly={true} />
      <ProtectedRoute path={ROUTES.ADMIN_AGREEMENTS} component={() => <AgreementsPage />} adminOnly={true} />
      {/* E-signature debug page removed */}
      <ProtectedRoute path="/admin/projects/review" component={() => <AdminProjectReviewPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/pending" component={() => <AdminPendingProjectsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/matching" component={() => <AdminMatchingProjectsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/curation" component={() => <AdminCurationProjectsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/availability" component={() => <AdminAvailabilityCheckPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/prospects" component={() => <AdminProspectsProjectsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/client-selection" component={() => <AdminClientSelectionProjectsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/shortlist" component={() => <AdminShortlistProjectsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/final-selection" component={() => <AdminFinalSelectionProjectsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/new" component={() => <ProjectEditPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/availability" component={() => <AdminProjectAvailabilityPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/match-add-all" component={() => <ProjectMatchAddAllPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/matching" component={() => <ProjectMatchingPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/curation" component={() => <ProjectCurationPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/prospects" component={() => <AdminProjectProspectsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/client-selection" component={() => <AdminClientSelectionPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/final-selection" component={() => <AdminFinalSelectionPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/shortlist" component={() => <AdminProjectShortlistPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/view" component={() => <ProjectViewPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id/edit" component={() => <ProjectEditPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/projects/:id" component={() => <ProjectViewPage />} adminOnly={true} />
      <ProtectedRoute path={ROUTES.ADMIN_PROJECTS} component={() => <AdminProjectsPage />} adminOnly={true} />
      <ProtectedRoute path={ROUTES.ADMIN_MESSAGES} component={() => <AdminMessagesPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/simple-messages" component={() => <AdminSimpleMessagesPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/onesignal-analytics" component={() => <OneSignalAnalyticsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/email-management" component={() => <AdminEmailManagementPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/directors/:id/edit" component={() => <AdminDirectorEdit />} adminOnly={true} />
      <ProtectedRoute path="/admin/directors/:id/view" component={() => <AdminDirectorView />} adminOnly={true} />
      <ProtectedRoute path="/admin/directors" component={() => <AdminDirectorsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/creators/:id" component={() => <AdminCreatorDetail />} adminOnly={true} />
      <ProtectedRoute path="/admin/creators" component={() => <AdminCreatorsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/photographers/:id/edit" component={() => <AdminPhotographerEdit />} adminOnly={true} />
      <ProtectedRoute path="/admin/photographers/:id" component={() => <AdminPhotographerDetail />} adminOnly={true} />
      <ProtectedRoute path="/admin/photographers" component={() => <AdminPhotographersPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/editors/:id/edit" component={() => <AdminEditorEdit />} adminOnly={true} />
      <ProtectedRoute path="/admin/editors/:id" component={() => <AdminEditorDetail />} adminOnly={true} />
      <ProtectedRoute path="/admin/editors" component={() => <AdminEditorsPage />} adminOnly={true} />
      <ProtectedRoute path="/admin/clients/:id/edit" component={() => <AdminClientEdit />} adminOnly={true} />
      <ProtectedRoute path="/admin/clients/:id" component={() => <AdminClientDetail />} adminOnly={true} />
      <ProtectedRoute path="/admin/director-questionnaire/:id?" component={() => <DirectorQuestionnaireAdminPage />} adminOnly={true} />
      
      {/* Director Routes - protected and director only */}
      <ProtectedRoute path={ROUTES.DIRECTOR_QUESTIONNAIRE} component={() => <DirectorQuestionnairePage />} directorOnly={true} />
      <ProtectedRoute path={ROUTES.DIRECTOR_PROFILE_EDIT} component={() => <DirectorProfileEdit />} directorOnly={true} />
      <ProtectedRoute path="/directors/:id/edit" component={() => <DirectorProfileEdit />} directorOnly={true} />
      <ProtectedRoute path="/director/tags" component={() => <DirectorTagsPage />} directorOnly={true} />
      
      {/* User messaging */}
      <ProtectedRoute path={ROUTES.MESSAGES} component={() => <MessagesPage />} />
      
      {/* User notifications */}
      <ProtectedRoute path="/notifications" component={() => <NotificationsPage />} />
      
      {/* User settings */}
      <ProtectedRoute path="/settings" component={() => <SettingsPage />} />
      
      {/* Team collaboration */}
      <ProtectedRoute path={ROUTES.TEAM_DASHBOARD} component={() => <TeamDashboard />} />
      
      {/* Client profile */}
      <ProtectedRoute path={ROUTES.CLIENT_PROFILE_CREATE} component={() => <ClientProfileCreate />} />
      <ProtectedRoute path={ROUTES.CLIENT_PROFILE} component={() => <ClientProfile />} />
      <ProtectedRoute path="/client/settings" component={() => <ClientSettings />} />
      
      {/* Projects management */}
      <ProtectedRoute path="/projects" component={() => <ProjectsPage />} requiresClientProfile={true} />
      <ProtectedRoute path="/projects/history" component={() => <ProjectHistoryPage />} requiresClientProfile={true} />
      <ProtectedRoute path="/projects/creator-discovery" component={() => <CreatorDiscovery />} requiresClientProfile={true} />
      <ProtectedRoute path="/projects/new" component={() => <CreateProjectPage />} requiresClientProfile={true} />
      <ProtectedRoute path="/create-project" component={() => <CreateProjectPage />} requiresClientProfile={true} />
      <ProtectedRoute path="/projects/:id/edit" component={() => <CreateProjectPage />} requiresClientProfile={true} />
      <ProtectedRoute path="/projects/:id/directors" component={() => <ProjectDirectorsPage />} requiresClientProfile={true} />
      <ProtectedRoute path="/projects/:id" component={() => <ProjectDetailsPage />} requiresClientProfile={true} />
      
      {/* Companies management */}
      <ProtectedRoute path={ROUTES.COMPANIES} component={() => <CompaniesPage />} />
      
      {/* Email Test Page - Admin access */}
      {/* REMOVED: EmailTest route moved to old-test-files */}
      
      {/* Demo Pages */}
      <Route path="/test/pdf-thumbnail">
        <PublicLayout>
          <PDFTestPage />
        </PublicLayout>
      </Route>
      <Route path="/demo/ai-loading">
        <PublicLayout>
          <AILoadingDemo />
        </PublicLayout>
      </Route>
      <Route path="/demo/notifications">
        <PublicLayout>
          <React.Suspense fallback={<div>Loading...</div>}>
            <NotificationTest />
          </React.Suspense>
        </PublicLayout>
      </Route>
      {/* Admin-only OneSignal testing routes */}
      <ProtectedRoute path="/test/onesignal" component={() => <OneSignalTest />} adminOnly={true} />
      
      {/* Public availability response form - no authentication required */}
      <Route path="/availability-response/:token">
        <React.Suspense fallback={<div>Loading...</div>}>
          <AvailabilityResponseForm />
        </React.Suspense>
      </Route>
      <ProtectedRoute path="/debug/email-test" component={() => <EmailDebugTest />} adminOnly={true} />
      <ProtectedRoute path="/debug/onesignal-advanced" component={() => {
        const LazyComponent = React.lazy(() => import('@/pages/debug/onesignal-advanced-features'));
        return <LazyComponent />;
      }} adminOnly={true} />
      <Route path="/demo/agreement">
        <PublicLayout>
          <React.Suspense fallback={<div>Loading...</div>}>
            {React.createElement(React.lazy(() => import('./pages/demo/agreement-demo')))}
          </React.Suspense>
        </PublicLayout>
      </Route>
      <ProtectedRoute path="/demo/portfolio" component={() => <PortfolioDemo />} />
      
      {/* Public Portfolio Showcase Routes - Friendly URLs */}
      <Route path="/portfolio/:slug">
        <PublicLayout>
          <PublicTalentPortfolio />
        </PublicLayout>
      </Route>
      
      {/* Legacy Portfolio Routes (for backward compatibility) */}
      <Route path="/portfolio/director/:id">
        <PublicLayout>
          <PublicDirectorPortfolio />
        </PublicLayout>
      </Route>
      <Route path="/portfolio/creator/:id">
        <PublicLayout>
          <PublicCreatorPortfolio />
        </PublicLayout>
      </Route>
      
      {/* Alternative URL patterns for public portfolios */}
      <Route path="/creators/:id/public-portfolio">
        <PublicLayout>
          <PublicCreatorPortfolio />
        </PublicLayout>
      </Route>
      <Route path="/portfolio/editor/:id">
        <PublicLayout>
          <PublicEditorPortfolio />
        </PublicLayout>
      </Route>
      <Route path="/portfolio/photographer/:id">
        <PublicLayout>
          <PublicPhotographerPortfolio />
        </PublicLayout>
      </Route>
      
      {/* Replit Auth Routes */}
      <Route path="/auth">
        <AuthPage />
      </Route>
      
      <Route path="/replit-auth">
        <ReplitAuthLanding />
      </Route>
      
      {/* Thumbnail Test Route */}
      <Route path="/thumbnail-test">
        <ThumbnailTest />
      </Route>
      
      {/* Replit Auth Test Route */}
      <ReplitProtectedRoute path="/replit-protected" component={() => (
        <div className="p-8">
          <h1 className="text-3xl font-bold mb-4">Protected Page</h1>
          <p className="mb-4">This page is protected by Replit Authentication.</p>
          <p>If you can see this, you are successfully authenticated!</p>
        </div>
      )} />
      
      {/* Not Found Page - catch all route */}
      <Route path="/:rest*">
        <PublicLayout>
          <NotFound />
        </PublicLayout>
      </Route>
    </Switch>
    </React.Suspense>
  );
}

function App() {
  // Initialize Google Analytics when app loads
  useEffect(() => {
    // Verify required environment variable is present
    if (!import.meta.env.VITE_GA_MEASUREMENT_ID) {
      console.warn('Missing required Google Analytics key: VITE_GA_MEASUREMENT_ID');
    } else {
      initGA();
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <div className="flex flex-col min-h-screen">
            <Router />
            <FloatingAssistant />
            <CookieConsentBanner />
          </div>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
