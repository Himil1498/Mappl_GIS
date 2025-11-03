import React, { useState, useEffect } from "react";
import { useAppSelector } from "../store";
import { ModeIndicator } from "../components/common/ModeIndicator";
import PageContainer from "../components/common/PageContainer";
import Footer from "../components/common/Footer";
import InfrastructureKPICards from "../components/dashboard/InfrastructureKPICards";
import { apiService } from "../services/apiService";

interface RecentActivity {
  id: string;
  user: string;
  userRole: string;
  action: string;
  details: string;
  region: string;
  timestamp: string;
  type: string;
}

interface SystemOverviewData {
  networkHealth: number;
  coverage: number;
  utilization: number;
  details: {
    totalInfrastructure: number;
    activeInfrastructure: number;
    inactiveInfrastructure: number;
    totalRegions: number;
    coveredRegions: number;
    maintenanceDue: number;
  };
}

const Dashboard: React.FC = () => {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const { appMode } = useAppSelector((state) => state.ui);

  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>(
    []
  );
  const [activitiesLoading, setActivitiesLoading] = useState(true);

  const [systemOverview, setSystemOverview] =
    useState<SystemOverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  // Fetch user's recent activities
  useEffect(() => {
    const fetchRecentActivities = async () => {
      try {
        setActivitiesLoading(true);
        const response = await apiService.get(
          "/analytics/recent-activity?limit=10"
        );

        if (response.data && response.data.success) {
          // Filter to show only logged user's activities
          const userActivities = response.data.data.activities.filter(
            (activity: RecentActivity) => activity.user === user?.name
          );
          setRecentActivities(userActivities);
        }
      } catch (error) {
        console.error("Error fetching recent activities:", error);
        setRecentActivities([]);
      } finally {
        setActivitiesLoading(false);
      }
    };

    if (isAuthenticated && user) {
      fetchRecentActivities();
      // Auto-refresh every 60 seconds
      const interval = setInterval(fetchRecentActivities, 60000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, user]);

  // Fetch system overview data
  useEffect(() => {
    const fetchSystemOverview = async () => {
      try {
        setOverviewLoading(true);
        const response = await apiService.get("/analytics/system-overview");

        if (response.data && response.data.success) {
          setSystemOverview(response.data.data);
        }
      } catch (error) {
        console.error("Error fetching system overview:", error);
        setSystemOverview(null);
      } finally {
        setOverviewLoading(false);
      }
    };

    if (isAuthenticated) {
      fetchSystemOverview();
      // Auto-refresh every 60 seconds
      const interval = setInterval(fetchSystemOverview, 60000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  // Helper function to format relative time
  const getRelativeTime = (timestamp: string): string => {
    const now = new Date();
    const activityTime = new Date(timestamp);
    const diffMs = now.getTime() - activityTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60)
      return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
    if (diffHours < 24)
      return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    return activityTime.toLocaleDateString();
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Please log in to access the dashboard
          </h1>
        </div>
      </div>
    );
  }

  return (
    <PageContainer className="bg-gray-50 dark:bg-gray-900">
      {/* Professional Header */}
      <div className="bg-white dark:bg-gray-800 shadow-md border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center py-6 gap-4">
            {/* Left Section */}
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="h-14 w-14 rounded-lg bg-blue-600 dark:bg-blue-500 flex items-center justify-center shadow-lg">
                  <svg
                    className="h-8 w-8 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                    />
                  </svg>
                </div>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                  OptiConnect GIS Platform
                </h1>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Welcome back,{" "}
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {user?.name || "User"}
                    </span>
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    {user?.role}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Section - Company Info */}
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {user?.company || "N/A"}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {user?.assignedRegions?.length || 0} Regions Assigned
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Infrastructure Overview - Real Data from Backend */}
        <div className="mb-8">
          <InfrastructureKPICards />
        </div>

        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-1/5">
          {/* Recent Activity */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <h3 className="text-lg leading-6 font-bold text-gray-900 dark:text-white flex items-center">
                  <svg
                    className="h-5 w-5 mr-2 text-blue-600 dark:text-blue-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  Recent Activity
                  {!activitiesLoading && recentActivities.length > 0 && (
                    <span className="ml-2 text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2.5 py-1 rounded-full">
                      Last {recentActivities.length}
                    </span>
                  )}
                </h3>
                <div className="mt-6 flow-root">
                  {activitiesLoading ? (
                    <div className="animate-pulse space-y-3">
                      {[...Array(5)].map((_, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                        >
                          <div className="w-2 h-2 bg-gray-300 dark:bg-gray-600 rounded-full mt-2"></div>
                          <div className="flex-1 space-y-2">
                            <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-3/4"></div>
                            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : recentActivities.length === 0 ? (
                    <div className="text-center py-12">
                      <svg
                        className="mx-auto h-12 w-12 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                        />
                      </svg>
                      <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                        No recent activity
                      </h3>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Your activities will appear here
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {recentActivities.map((activity) => {
                        const activityColors: Record<string, string> = {
                          measurement: "bg-blue-500",
                          polygon: "bg-purple-500",
                          infrastructure: "bg-green-500",
                          circle: "bg-yellow-500",
                          sector: "bg-orange-500"
                        };
                        const dotColor =
                          activityColors[activity.type] || "bg-blue-500";

                        return (
                          <div
                            key={activity.id}
                            className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors border border-transparent hover:border-gray-200 dark:hover:border-gray-600"
                          >
                            <div
                              className={`w-2 h-2 ${dotColor} rounded-full mt-2 flex-shrink-0`}
                            ></div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-gray-900 dark:text-white">
                                <span className="text-gray-600 dark:text-gray-400">
                                  {activity.action.toLowerCase()}
                                </span>
                              </p>
                              <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 font-medium">
                                {activity.details}
                              </p>
                              <div className="flex items-center gap-2 mt-1.5">
                                <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">
                                  {activity.region}
                                </span>
                                <span className="text-xs text-gray-400">•</span>
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {getRelativeTime(activity.timestamp)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* System Overview */}
          <div>
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <h3 className="text-lg leading-6 font-bold text-gray-900 dark:text-white flex items-center">
                  <svg
                    className="h-5 w-5 mr-2 text-purple-600 dark:text-purple-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                  System Overview
                </h3>
                <div className="mt-6 space-y-4">
                  {overviewLoading ? (
                    <div className="animate-pulse space-y-4">
                      {[...Array(3)].map((_, i) => (
                        <div key={i}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-1/3"></div>
                            <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-1/6"></div>
                          </div>
                          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5"></div>
                        </div>
                      ))}
                    </div>
                  ) : systemOverview ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Network Health
                        </span>
                        <span
                          className={`text-sm font-bold ${
                            systemOverview.networkHealth >= 90
                              ? "text-green-600 dark:text-green-400"
                              : systemOverview.networkHealth >= 70
                              ? "text-yellow-600 dark:text-yellow-400"
                              : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          {systemOverview.networkHealth}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 shadow-inner">
                        <div
                          className={`h-2.5 rounded-full shadow-sm transition-all duration-500 ${
                            systemOverview.networkHealth >= 90
                              ? "bg-gradient-to-r from-green-500 to-green-600"
                              : systemOverview.networkHealth >= 70
                              ? "bg-gradient-to-r from-yellow-500 to-orange-500"
                              : "bg-gradient-to-r from-red-500 to-red-600"
                          }`}
                          style={{ width: `${systemOverview.networkHealth}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {systemOverview.details.activeInfrastructure} of{" "}
                        {systemOverview.details.totalInfrastructure}{" "}
                        infrastructure active
                      </p>

                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Coverage
                        </span>
                        <span
                          className={`text-sm font-bold ${
                            systemOverview.coverage >= 80
                              ? "text-blue-600 dark:text-blue-400"
                              : systemOverview.coverage >= 50
                              ? "text-cyan-600 dark:text-cyan-400"
                              : "text-orange-600 dark:text-orange-400"
                          }`}
                        >
                          {systemOverview.coverage}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 shadow-inner">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-blue-600 h-2.5 rounded-full shadow-sm transition-all duration-500"
                          style={{ width: `${systemOverview.coverage}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {systemOverview.details.coveredRegions} of{" "}
                        {systemOverview.details.totalRegions} regions covered
                      </p>

                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Utilization
                        </span>
                        <span
                          className={`text-sm font-bold ${
                            systemOverview.utilization >= 80
                              ? "text-green-600 dark:text-green-400"
                              : systemOverview.utilization >= 60
                              ? "text-yellow-600 dark:text-yellow-400"
                              : "text-orange-600 dark:text-orange-400"
                          }`}
                        >
                          {systemOverview.utilization}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 shadow-inner">
                        <div
                          className="bg-gradient-to-r from-yellow-500 to-orange-500 h-2.5 rounded-full shadow-sm transition-all duration-500"
                          style={{ width: `${systemOverview.utilization}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Based on UPS availability and power source quality
                      </p>

                      {systemOverview.details.maintenanceDue > 0 && (
                        <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                          <div className="flex items-center gap-2">
                            <svg
                              className="w-4 h-4 text-yellow-600 dark:text-yellow-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                              />
                            </svg>
                            <span className="text-xs font-medium text-yellow-800 dark:text-yellow-300">
                              {systemOverview.details.maintenanceDue} item
                              {systemOverview.details.maintenanceDue > 1
                                ? "s"
                                : ""}{" "}
                              due for maintenance
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center py-6">
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Unable to load system overview
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Development Mode Indicator */}
        {/* <ModeIndicator /> */}
      </div>

      {/* Footer */}
      <Footer showDetails={true} />
    </PageContainer>
  );
};

export default Dashboard;
