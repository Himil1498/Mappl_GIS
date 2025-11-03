/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation
} from "react-router-dom";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { store, persistor } from "./store";
import { useAppSelector } from "./store";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./App.css";

// Components
import NavigationBar from "./components/common/NavigationBar";
import Dashboard from "./pages/Dashboard";
import MapPage from "./pages/MapPage";
import UsersPage from "./pages/UsersPage";
import GroupsManagement from "./pages/GroupsManagement";
import AdminPage from "./pages/AdminPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import LoginPage from "./pages/LoginPage";
import EmailVerificationPage from "./pages/EmailVerificationPage";
import ResendVerificationPage from "./pages/ResendVerificationPage";
import RegionRequestForm from "./components/user/RegionRequestForm";
import GISDataHub from "./pages/GISDataHub";
import UserProfile from "./pages/UserProfile";
import Settings from "./pages/Settings";
import PasswordResetRequests from "./pages/admin/PasswordResetRequests";
import NotificationsPage from "./pages/NotificationsPage";

// Context Providers
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { MapplsProvider } from "./contexts/MapplsContext";

// Custom Hooks
import { useTemporaryRegionMonitor } from "./hooks/useTemporaryRegionMonitor";

// Utils and Configuration
import { config, validateEnvironment, debugLog } from "./utils/environment";

// Error Boundary
import ErrorBoundary from "./components/common/ErrorBoundary";

// Protected Route Component with Role-Based Access Control (INDUSTRY STANDARD)
const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: string[];
}> = ({ children, allowedRoles }) => {
  // Use Redux selector to get real-time auth state
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If allowedRoles is specified, check if user has the required role
  if (allowedRoles && user?.role && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Component to handle temporary region monitoring
const TemporaryRegionMonitor: React.FC = () => {
  // Check every 30 seconds (adjust as needed)
  // For testing, you can use a shorter interval like 10000 (10 seconds)
  useTemporaryRegionMonitor(30000);
  return null;
};

// Component to ensure router respects browser URL for public routes
const PublicRouteGuard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check if we have a stored intended route (set before Router initialized)
    const intendedRoute = sessionStorage.getItem("intended_public_route");

    if (intendedRoute) {
      const routerFullUrl = location.pathname + location.search;

      if (intendedRoute !== routerFullUrl) {
        console.log("🔧 PublicRouteGuard: Restoring intended public route");
        console.log("   Intended:", intendedRoute);
        console.log("   Current Router:", routerFullUrl);
        console.log("   Navigating to intended route...");

        // Navigate to the intended route
        navigate(intendedRoute, { replace: true });

        // Clear the stored route after restoring
        sessionStorage.removeItem("intended_public_route");
      } else {
        // URLs match, clear the stored route
        sessionStorage.removeItem("intended_public_route");
      }
    } else {
      // No stored route, check if browser URL matches router
      const browserPath = window.location.pathname;
      const browserSearch = window.location.search;
      const routerPath = location.pathname;
      const routerSearch = location.search;

      const publicRoutes = ["/login", "/verify-email", "/resend-verification"];
      const isPublicRoute = publicRoutes.some((route) =>
        browserPath.startsWith(route)
      );

      if (
        isPublicRoute &&
        (browserPath !== routerPath || browserSearch !== routerSearch)
      ) {
        console.log("🔧 PublicRouteGuard: Syncing to browser URL");
        console.log("   Browser URL:", browserPath + browserSearch);
        console.log("   Router Location:", routerPath + routerSearch);

        navigate(browserPath + browserSearch, { replace: true });
      }
    }
  }, [navigate, location]);

  return null;
};

const App: React.FC = () => {
  useEffect(() => {
    // CRITICAL FIX: Ensure public routes (like email verification) are never overridden
    // by Redux persist state. If user navigated to a public route, that takes priority.
    const currentPath = window.location.pathname;
    const publicRoutes = ["/login", "/verify-email", "/resend-verification"];

    if (publicRoutes.includes(currentPath)) {
      // If we're on a public route but React Router might redirect us,
      // we need to make sure the actual URL in the browser is respected
      setTimeout(() => {
        if (window.location.pathname !== currentPath) {
          window.history.pushState(null, "", window.location.href);
        }
      }, 50);
    }

    // Validate environment configuration on startup
    const validation = validateEnvironment();

    if (!validation.valid) {
      console.error("Environment validation failed:", validation.errors);
      validation.errors.forEach((error) => {
        console.error(`❌ ${error}`);
      });
    }

    // Log application startup information
    debugLog("Application starting...", {
      mode: config.app.mode,
      environment: config.app.environment,
      version: config.app.version,
      debug: config.app.debug,
      buildDate: config.app.buildDate
    });
  }, []);

  // CRITICAL FIX: For public routes, force a hard redirect if URL doesn't match
  // This must happen BEFORE rendering to prevent Redux Persist from overriding the URL
  const currentPath = window.location.pathname;
  const currentSearch = window.location.search;
  const fullUrl = currentPath + currentSearch;

  const publicRoutes = ["/login", "/verify-email", "/resend-verification"];
  const isPublicRoute = publicRoutes.some((route) =>
    currentPath.startsWith(route)
  );

  if (isPublicRoute) {
    console.log("🔓 Public route access detected:", fullUrl);
    console.log("   Using browser URL as source of truth");

    // Store the intended URL so PublicRouteGuard can restore it if needed
    if (!sessionStorage.getItem("intended_public_route")) {
      sessionStorage.setItem("intended_public_route", fullUrl);
      console.log("   Stored intended route in sessionStorage:", fullUrl);
    }
  }

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        console.error(
          "React Error Boundary caught an error:",
          error,
          errorInfo
        );
      }}
    >
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <ThemeProvider>
            <MapplsProvider>
              <AuthProvider>
                <Router>
                  <div className="App min-h-screen bg-gray-50 dark:bg-gray-900">
                    {/* Toast Notifications Container */}
                    <ToastContainer
                      position="top-right"
                      autoClose={4000}
                      hideProgressBar={false}
                      newestOnTop
                      closeOnClick
                      rtl={false}
                      pauseOnFocusLoss
                      draggable
                      pauseOnHover
                      theme="light"
                      className="toast-container"
                    />
                    {/* Guard to ensure public routes respect browser URL */}
                    <PublicRouteGuard />
                    {/* Monitor temporary region access and auto-expire in real-time */}
                    <TemporaryRegionMonitor />
                    <NavigationBar />
                    <Routes>
                      <Route path="/login" element={<LoginPage />} />
                      <Route
                        path="/verify-email"
                        element={<EmailVerificationPage />}
                      />
                      <Route
                        path="/resend-verification"
                        element={<ResendVerificationPage />}
                      />
                      <Route
                        path="/dashboard"
                        element={
                          <ProtectedRoute
                            allowedRoles={[
                              "Admin",
                              "Manager",
                              "Technician",
                              "User"
                            ]}
                          >
                            <main className="pt-16">
                              <Dashboard />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/map"
                        element={
                          <ProtectedRoute
                            allowedRoles={[
                              "Admin",
                              "Manager",
                              "Technician",
                              "User"
                            ]}
                          >
                            <main className="pt-16">
                              <MapPage />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/users"
                        element={
                          <ProtectedRoute allowedRoles={["Admin", "Manager"]}>
                            <main className="pt-16">
                              <UsersPage />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/groups"
                        element={
                          <ProtectedRoute allowedRoles={["Admin", "Manager"]}>
                            <main className="pt-16">
                              <GroupsManagement />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin"
                        element={
                          <ProtectedRoute allowedRoles={["Admin"]}>
                            <main className="pt-16">
                              <AdminPage />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/password-reset-requests"
                        element={
                          <ProtectedRoute allowedRoles={["Admin"]}>
                            <main className="pt-16">
                              <PasswordResetRequests />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      {/* Notifications - Accessible to ALL authenticated users */}
                      <Route
                        path="/notifications"
                        element={
                          <ProtectedRoute>
                            <main className="pt-16">
                              <NotificationsPage />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      {/* Legacy admin route - redirect to new route */}
                      <Route
                        path="/admin/notifications"
                        element={<Navigate to="/notifications" replace />}
                      />
                      <Route
                        path="/analytics"
                        element={
                          <ProtectedRoute allowedRoles={["Admin", "Manager"]}>
                            <main className="pt-16">
                              <AnalyticsPage />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/gis-data-hub"
                        element={
                          <ProtectedRoute
                            allowedRoles={[
                              "Admin",
                              "Manager",
                              "Technician",
                              "User"
                            ]}
                          >
                            <main className="pt-16">
                              <GISDataHub />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/profile"
                        element={
                          <ProtectedRoute
                            allowedRoles={[
                              "Admin",
                              "Manager",
                              "Technician",
                              "User"
                            ]}
                          >
                            <main>
                              <UserProfile />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/request-region"
                        element={
                          <ProtectedRoute
                            allowedRoles={[
                              "Admin",
                              "Manager",
                              "Technician",
                              "User"
                            ]}
                          >
                            <main className="pt-16">
                              <RegionRequestForm />
                            </main>
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/settings"
                        element={
                          <ProtectedRoute
                            allowedRoles={[
                              "Admin",
                              "Manager",
                              "Engineer",
                              "Viewer"
                            ]}
                          >
                            <Settings />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/"
                        element={<Navigate to="/dashboard" replace />}
                      />
                      <Route
                        path="*"
                        element={
                          <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                            <div className="text-center">
                              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                                Page Not Found
                              </h1>
                              <p className="text-gray-600 dark:text-gray-400 mb-4">
                                The page you're looking for doesn't exist.
                              </p>
                              <Navigate to="/dashboard" replace />
                            </div>
                          </div>
                        }
                      />
                    </Routes>
                  </div>
                </Router>
              </AuthProvider>
            </MapplsProvider>
          </ThemeProvider>
        </PersistGate>
      </Provider>
    </ErrorBoundary>
  );
};

export default App;
