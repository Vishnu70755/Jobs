import React from "react";
 
 
import { useEffect, useRef } from "react";
import { lazy, Suspense } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { Shield } from "lucide-react";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect, Link }  from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient }  from "@tanstack/react-query";
import { ThemeProvider }  from "./components/theme-provider";
import { setBaseUrl } from "@workspace/api-client-react";
import { useAuth }  from "@clerk/react";
import { setAuthTokenGetter }  from "@workspace/api-client-react";
import { Toaster }  from "@/components/ui/toaster";
import { TooltipProvider }  from "@/components/ui/tooltip";
import { Layout }  from "@/components/layout";
import NotFound  from "@/pages/not-found";

// Lazy load pages
const Dashboard = lazy(() => import("@/pages/dashboard"));
const Jobs = lazy(() => import("@/pages/jobs"));
const JobDetail = lazy(() => import("@/pages/job-detail"));
const Tracker = lazy(() => import("@/pages/tracker"));
const TrackerDetail = lazy(() => import("@/pages/tracker-detail"));
const Resumes = lazy(() => import("@/pages/resumes"));
const AtsAnalyzer = lazy(() => import("@/pages/ats"));
const Analytics = lazy(() => import("@/pages/analytics"));
const AiAssistant = lazy(() => import("@/pages/ai"));
const Notifications = lazy(() => import("@/pages/notifications"));
const AtsBuilder = lazy(() => import("@/pages/ats-builder"));
const Profile = lazy(() => import("@/pages/profile"));

// Admin pages (lazy loaded)
const AdminDashboard = lazy(() => import("@/pages/admin/admin-dashboard"));
const AdminUsers = lazy(() => import("@/pages/admin/admin-users"));
const AdminActivity = lazy(() => import("@/pages/admin/admin-activity"));
const AdminTempAdmins = lazy(() => import("@/pages/admin/admin-temp-admins"));
const AdminAudit = lazy(() => import("@/pages/admin/admin-audit"));
const AdminSecurity = lazy(() => import("@/pages/admin/admin-security"));
const AdminReports = lazy(() => import("@/pages/admin/admin-reports"));
const AdminSystemHealth = lazy(() => import("@/pages/admin/admin-system-health"));
const AdminSettings = lazy(() => import("@/pages/admin/admin-settings"));

const queryClient = new QueryClient();

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

setBaseUrl(import.meta.env.VITE_API_URL);

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center relative bg-background px-4">
      <Link
        href="/admin"
        className="absolute top-6 right-6 z-50 flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium text-muted-foreground shadow-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors"
      >
        <Shield className="w-4 h-4" />
        Admin
      </Link>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center relative bg-background px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function Home() {
  return (
    <>
      {/* Skip to main content link */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="relative min-h-screen w-full flex items-center justify-center bg-background text-foreground">
        <div className="absolute top-5 right-6 flex items-center gap-3">
          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium text-muted-foreground shadow-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors"
          >
            <Shield className="w-4 h-4" />
            Admin
          </Link>
          <a
            href="/sign-in"
            className="text-sm text-muted-foreground hover:text-foreground hover:text-foreground transition-colors"
          >
            Sign In
          </a>
        </div>
        <div className="text-center space-y-6 max-w-2xl px-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border text-xs text-muted-foreground mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            AI-Powered Job Search Platform
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter">JobQuest</h1>
          <p className="text-xl text-muted-foreground">
            The command center for serious job seekers. Track, analyze, and win your next role
            with precision.
          </p>
          <div className="flex justify-center gap-4 pt-4">
            <a
              href="/sign-up"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors bg-primary text-primary-foreground shadow hover:bg-primary/90 h-10 px-8 py-2"
            >
              Get Started Free
            </a>
            <a
              href="/sign-in"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-10 px-8 py-2"
            >
              Sign In
            </a>
          </div>

          <div className="grid grid-cols-3 gap-6 pt-8 text-center">
            {[
              { n: "20+", label: "Live Jobs" },
              { n: "AI", label: "Career Assistant" },
              { n: "ATS", label: "Resume Scorer" },
            ].map((item) => (
              <div key={item.n} className="space-y-1">
                <p className="text-2xl font-bold text-primary">{item.n}</p>
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <Home />
      </Show>
    </>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Show when="signed-in">
        <Layout>{children}</Layout>
      </Show>
      <Show when="signed-out">
        <Redirect to="/sign-in" />
      </Show>
    </>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

// Registers Clerk's getToken() with the API client so every request to the
// backend carries an `Authorization: Bearer <token>` header. This is required
// because the frontend (Vercel) and backend (Render) live on different
// domains, so Clerk's session cookie set on the frontend domain never reaches
// the backend on its own — without this, every authenticated API call
// fails with 401 Unauthorized.
function AuthTokenBridge() {
  const { getToken } = useAuth();

  useEffect(() => {
    setAuthTokenGetter(() => getToken());
  }, [getToken]);

  return null;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <AuthTokenBridge />
        <Switch>
          <Route path="/" component={HomeRedirect} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />

          <Route path="/dashboard"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><Dashboard /></Suspense></ProtectedRoute></Route>
          <Route path="/jobs"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><Jobs /></Suspense></ProtectedRoute></Route>
          <Route path="/jobs/:id"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><JobDetail /></Suspense></ProtectedRoute></Route>
          <Route path="/tracker"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><Tracker /></Suspense></ProtectedRoute></Route>
          <Route path="/tracker/:id"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><TrackerDetail /></Suspense></ProtectedRoute></Route>
          <Route path="/resumes"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><Resumes /></Suspense></ProtectedRoute></Route>
          <Route path="/ats"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AtsAnalyzer /></Suspense></ProtectedRoute></Route>
          <Route path="/analytics"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><Analytics /></Suspense></ProtectedRoute></Route>
          <Route path="/ai"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AiAssistant /></Suspense></ProtectedRoute></Route>
          <Route path="/notifications"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><Notifications /></Suspense></ProtectedRoute></Route>
          <Route path="/profile"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><Profile /></Suspense></ProtectedRoute></Route>
          <Route path="/ats-builder"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AtsBuilder /></Suspense></ProtectedRoute></Route>

          {/* Admin routes — server enforces permissions; frontend hides entry from non-admins */}
          <Route path="/admin"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AdminDashboard /></Suspense></ProtectedRoute></Route>
          <Route path="/admin/users"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AdminUsers /></Suspense></ProtectedRoute></Route>
          <Route path="/admin/activity"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AdminActivity /></Suspense></ProtectedRoute></Route>
          <Route path="/admin/admins"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AdminTempAdmins /></Suspense></ProtectedRoute></Route>
          <Route path="/admin/audit-logs"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AdminAudit /></Suspense></ProtectedRoute></Route>
          <Route path="/admin/security"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AdminSecurity /></Suspense></ProtectedRoute></Route>
          <Route path="/admin/reports"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AdminReports /></Suspense></ProtectedRoute></Route>
          <Route path="/admin/system-health"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AdminSystemHealth /></Suspense></ProtectedRoute></Route>
          <Route path="/admin/settings"><ProtectedRoute><Suspense fallback={<div>Loading...</div>}><AdminSettings /></Suspense></ProtectedRoute></Route>

          <Route component={NotFound} />
        </Switch>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="jobquest-theme">
      <TooltipProvider>
        <WouterRouter base={basePath}>
          <ClerkProviderWithRoutes />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </ThemeProvider>
  );
}

export default App;
