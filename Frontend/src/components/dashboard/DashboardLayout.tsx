import React, { useState, useEffect } from "react";
import { useAppSelector } from "../../store";
import { DashboardMetrics } from "../../types/dashboard.types";
import { getDashboardMetrics } from "../../services/metricsService";
import {
  getToolUsageStats,
  getUserStatistics,
  initializeAnalyticsSession
} from "../../services/analyticsService";
import { getAllUsers } from "../../services/userService";
import { apiService } from "../../services/apiService";
import { useSessionValidator } from "../../hooks/useSessionValidator";
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
  BarChart, // ADD THIS
  Bar, // ADD THIS
  ComposedChart, // ADD THIS
  ReferenceLine, // ADD THIS
  PieChart, // ADD THIS
  Pie, // ADD THIS
  Cell // ADD THIS
} from "recharts";

// Components
import InfrastructureKPICards from "./InfrastructureKPICards";
import UserStatsPanel from "./UserStatsPanel";
import SystemHealthMonitor from "./SystemHealthMonitor";
import PageContainer from "../common/PageContainer";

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

interface LatencyDataPoint {
  time_bucket: string;
  avg_latency: number;
  min_latency: number;
  max_latency: number;
  request_count: number;
}

interface PerformanceData {
  timeRange: string;
  latencyOverTime: LatencyDataPoint[];
  topEndpoints: any[];
  statusCodeDistribution: any[];
  overall: {
    total_requests: number;
    avg_latency: number;
    min_latency: number;
    max_latency: number;
    successful_requests: number;
    failed_requests: number;
  };
}

interface TrendDataPoint {
  date: string;
  distance: number;
  polygon: number;
  elevation: number;
  circle: number;
  sector_rf: number;
  infrastructure: number;
}

interface UsageTrendsData {
  timeRange: string;
  trends: TrendDataPoint[];
}

// Enhanced Custom Tooltip Component
const CustomTooltip = ({ active, payload, label, type = "default" }: any) => {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-lg shadow-xl p-4 min-w-[200px]">
      <p className="text-sm font-bold text-gray-900 dark:text-white mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
        {label}
      </p>
      <div className="space-y-2">
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {entry.name}:
              </span>
            </div>
            <span className="text-sm font-bold text-gray-900 dark:text-white">
              {type === "latency"
                ? `${entry.value.toFixed(2)}ms`
                : type === "percentage"
                ? `${entry.value.toFixed(1)}%`
                : entry.value.toLocaleString()}
            </span>
          </div>
        ))}
        {type === "performance" && payload[0]?.payload?.requests && (
          <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-600 dark:text-gray-400">
                Total Requests:
              </span>
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                {payload[0].payload.requests}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Enhanced Performance Chart Component
const EnhancedPerformanceChart = ({ data, timeRange }: any) => {
  const [activeMetric, setActiveMetric] = useState("all");

  const metrics = [
    { key: "all", label: "All Metrics", color: "#3b82f6" },
    { key: "avg", label: "Average Only", color: "#3b82f6" },
    { key: "minMax", label: "Min/Max Range", color: "#10b981" }
  ];

  const avgLatency =
    data.length > 0
      ? data.reduce((sum: number, point: any) => sum + point.avgLatency, 0) /
        data.length
      : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {metrics.map((metric) => (
            <button
              key={metric.key}
              onClick={() => setActiveMetric(metric.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                activeMetric === metric.key
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              {metric.label}
            </button>
          ))}
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          Avg:{" "}
          <span className="font-bold text-blue-600">
            {avgLatency.toFixed(2)}ms
          </span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={350}>
        <ComposedChart data={data}>
          <defs>
            <linearGradient id="colorAvgGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05} />
            </linearGradient>
            <linearGradient id="colorMinGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.5} />
          <XAxis
            dataKey="time"
            stroke="#6b7280"
            style={{ fontSize: "11px" }}
            tick={{ fill: "#6b7280" }}
          />
          <YAxis
            stroke="#6b7280"
            style={{ fontSize: "11px" }}
            tick={{ fill: "#6b7280" }}
            label={{
              value: "Latency (ms)",
              angle: -90,
              position: "insideLeft",
              style: { fontSize: "12px", fill: "#6b7280" }
            }}
          />
          <Tooltip content={<CustomTooltip type="performance" />} />
          <Legend wrapperStyle={{ fontSize: "12px" }} />

          {avgLatency > 0 && (
            <ReferenceLine
              y={avgLatency}
              stroke="#ef4444"
              strokeDasharray="5 5"
              label={{
                value: "Average",
                position: "right",
                style: { fontSize: "11px", fill: "#ef4444" }
              }}
            />
          )}

          {(activeMetric === "all" || activeMetric === "minMax") && (
            <Area
              type="monotone"
              dataKey="minLatency"
              stroke="#10b981"
              strokeWidth={1.5}
              fill="url(#colorMinGradient)"
              name="Min Latency"
              dot={false}
            />
          )}

          {(activeMetric === "all" || activeMetric === "avg") && (
            <Area
              type="monotone"
              dataKey="avgLatency"
              stroke="#3b82f6"
              strokeWidth={2.5}
              fill="url(#colorAvgGradient)"
              name="Avg Latency"
              dot={{ fill: "#3b82f6", r: 4 }}
              activeDot={{ r: 6, fill: "#3b82f6" }}
            />
          )}

          {(activeMetric === "all" || activeMetric === "minMax") && (
            <Line
              type="monotone"
              dataKey="maxLatency"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={{ fill: "#f59e0b", r: 3 }}
              name="Max Latency"
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>

      {data.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mt-4">
          {[
            {
              label: "Min Latency",
              value: Math.min(...data.map((d: any) => d.minLatency)),
              color: "text-green-600"
            },
            {
              label: "Avg Latency",
              value: avgLatency,
              color: "text-blue-600"
            },
            {
              label: "Max Latency",
              value: Math.max(...data.map((d: any) => d.maxLatency)),
              color: "text-orange-600"
            }
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-center"
            >
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                {stat.label}
              </p>
              <p className={`text-xl font-bold ${stat.color}`}>
                {stat.value.toFixed(2)}ms
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Enhanced Usage Trends Chart Component
const EnhancedUsageTrendsChart = ({ data }: any) => {
  const [viewType, setViewType] = useState("line");
  const [showTotal, setShowTotal] = useState(true);

  const colors: Record<string, string> = {
    distance: "#3b82f6",
    polygon: "#a855f7",
    elevation: "#06b6d4",
    circle: "#eab308",
    sector_rf: "#f97316",
    infrastructure: "#10b981"
  };

  const totals =
    data && data.length > 0
      ? data.reduce(
          (acc: any, point: any) => ({
            distance: acc.distance + point.distance,
            polygon: acc.polygon + point.polygon,
            elevation: acc.elevation + point.elevation,
            circle: acc.circle + point.circle,
            sector_rf: acc.sector_rf + point.sector_rf,
            infrastructure: acc.infrastructure + point.infrastructure
          }),
          {
            distance: 0,
            polygon: 0,
            elevation: 0,
            circle: 0,
            sector_rf: 0,
            infrastructure: 0
          }
        )
      : {
          distance: 0,
          polygon: 0,
          elevation: 0,
          circle: 0,
          sector_rf: 0,
          infrastructure: 0
        };

  const totalSum = Object.values(totals).reduce(
    (a: any, b: any) => a + b,
    0
  ) as number;
  const pieData = Object.entries(totals).map(([key, value]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1).replace("_", " "),
    value: value as number,
    percentage:
      totalSum > 0 ? (((value as number) / totalSum) * 100).toFixed(1) : "0"
  }));

  if (!data || data.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setViewType("line")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              viewType === "line"
                ? "bg-green-600 text-white shadow-md"
                : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            }`}
          >
            Line Chart
          </button>
          <button
            onClick={() => setViewType("area")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              viewType === "area"
                ? "bg-green-600 text-white shadow-md"
                : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            }`}
          >
            Stacked Area
          </button>
          <button
            onClick={() => setViewType("bar")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              viewType === "bar"
                ? "bg-green-600 text-white shadow-md"
                : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            }`}
          >
            Stacked Bar
          </button>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showTotal}
            onChange={(e) => setShowTotal(e.target.checked)}
            className="w-4 h-4 text-green-600 rounded"
          />
          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
            Show Total Line
          </span>
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={350}>
            {viewType === "line" ? (
              <ComposedChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  stroke="#6b7280"
                  style={{ fontSize: "11px" }}
                />
                <YAxis stroke="#6b7280" style={{ fontSize: "11px" }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />

                {Object.entries(colors).map(([key, color]) => (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={color}
                    strokeWidth={2}
                    dot={{ r: 3, fill: color }}
                    activeDot={{ r: 5 }}
                    name={
                      key.charAt(0).toUpperCase() +
                      key.slice(1).replace("_", " ")
                    }
                  />
                ))}

                {showTotal && (
                  <Line
                    type="monotone"
                    dataKey={(data: any) =>
                      data.distance +
                      data.polygon +
                      data.elevation +
                      data.circle +
                      data.sector_rf +
                      data.infrastructure
                    }
                    stroke="#000000"
                    strokeWidth={2.5}
                    strokeDasharray="5 5"
                    dot={{ r: 4 }}
                    name="Total"
                  />
                )}
              </ComposedChart>
            ) : viewType === "area" ? (
              <AreaChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  stroke="#6b7280"
                  style={{ fontSize: "11px" }}
                />
                <YAxis stroke="#6b7280" style={{ fontSize: "11px" }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />

                {Object.entries(colors).map(([key, color]) => (
                  <Area
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stackId="1"
                    stroke={color}
                    fill={color}
                    fillOpacity={0.6}
                    name={
                      key.charAt(0).toUpperCase() +
                      key.slice(1).replace("_", " ")
                    }
                  />
                ))}
              </AreaChart>
            ) : (
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  stroke="#6b7280"
                  style={{ fontSize: "11px" }}
                />
                <YAxis stroke="#6b7280" style={{ fontSize: "11px" }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />

                {Object.entries(colors).map(([key, color]) => (
                  <Bar
                    key={key}
                    dataKey={key}
                    stackId="1"
                    fill={color}
                    name={
                      key.charAt(0).toUpperCase() +
                      key.slice(1).replace("_", " ")
                    }
                  />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-1 bg-gray-50 dark:bg-gray-700/30 rounded-lg p-4">
          <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-3">
            Distribution
          </h4>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ percentage }) => `${percentage}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={Object.values(colors)[index]}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>

          <div className="space-y-2 mt-4">
            {pieData.map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded"
                    style={{ backgroundColor: Object.values(colors)[i] }}
                  />
                  <span className="text-gray-700 dark:text-gray-300 font-medium">
                    {item.name}
                  </span>
                </div>
                <span className="font-bold text-gray-900 dark:text-white">
                  {item.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const DashboardLayout: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [realUsers, setRealUsers] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>(
    []
  );
  const [activitiesLoading, setActivitiesLoading] = useState(true);

  // Real user statistics states
  const [realUserStats, setRealUserStats] = useState<any>(null);
  const [userStatsLoading, setUserStatsLoading] = useState(true);

  // API Performance states
  const [performanceData, setPerformanceData] =
    useState<PerformanceData | null>(null);
  const [performanceLoading, setPerformanceLoading] = useState(true);
  const [performanceError, setPerformanceError] = useState<string | null>(null);
  const [selectedPerfTimeRange, setSelectedPerfTimeRange] = useState<
    "1h" | "24h" | "7d" | "30d"
  >("24h");

  // Usage Trends states
  const [usageTrendsData, setUsageTrendsData] =
    useState<UsageTrendsData | null>(null);
  const [usageTrendsLoading, setUsageTrendsLoading] = useState(true);
  const [usageTrendsError, setUsageTrendsError] = useState<string | null>(null);
  const [selectedUsageTimeRange, setSelectedUsageTimeRange] = useState<
    "7d" | "30d" | "90d"
  >("30d");

  // Initialize analytics session
  useEffect(() => {
    initializeAnalyticsSession();
  }, []);

  // Monitor session validity - automatically logs out if session is terminated
  useSessionValidator({
    interval: 10000, // Check every 10 seconds
    enabled: !!user // Only check if user is logged in
  });

  // Fetch recent activities from backend
  const fetchRecentActivities = async () => {
    try {
      setActivitiesLoading(true);
      const response = await apiService.get(
        "/analytics/recent-activity?limit=10"
      );

      if (response.data && response.data.success) {
        setRecentActivities(response.data.data.activities);
      }
    } catch (error) {
      console.error("Error fetching recent activities:", error);
      setRecentActivities([]);
    } finally {
      setActivitiesLoading(false);
    }
  };

  // Fetch real user statistics from backend
  const fetchUserStats = async () => {
    try {
      setUserStatsLoading(true);
      const response = await apiService.get("/analytics/user-stats");

      if (response.data && response.data.success) {
        const data = response.data.data;

        console.log("📊 User Stats API Response:", data);
        console.log("👥 Online Users from API:", data.onlineUsers);

        // Transform backend data to match frontend UserStatistics interface
        const transformedStats = {
          total: data.total,
          active: data.active,
          inactive: data.total - data.active,
          newThisWeek: data.newThisWeek,
          loggedIn: data.onlineUsers || [], // List of currently online users from backend
          trend: {
            daily: data.activityTrend?.map((t: any) => t.activeUsers) || [
              0, 0, 0, 0, 0, 0, 0
            ]
          },
          currentlyOnline: data.currentlyOnline
        };

        console.log(
          "✅ Transformed Stats (loggedIn):",
          transformedStats.loggedIn
        );

        setRealUserStats(transformedStats);
      }
    } catch (error) {
      console.error("Error fetching user stats:", error);
      setRealUserStats(null);
    } finally {
      setUserStatsLoading(false);
    }
  };

  // Fetch API Performance Data
  const fetchPerformanceData = async () => {
    try {
      setPerformanceLoading(true);
      setPerformanceError(null);

      const response = await apiService.get(
        `/analytics/performance?timeRange=${selectedPerfTimeRange}`
      );

      if (response.data && response.data.success) {
        setPerformanceData(response.data.data);
      } else {
        setPerformanceError("Failed to load performance data");
      }
    } catch (err: any) {
      console.error("Error fetching performance data:", err);
      setPerformanceError(err.message || "Failed to load performance data");
    } finally {
      setPerformanceLoading(false);
    }
  };

  // Fetch Usage Trends Data
  const fetchUsageTrends = async () => {
    try {
      setUsageTrendsLoading(true);
      setUsageTrendsError(null);

      const response = await apiService.get(
        `/analytics/usage-trends?timeRange=${selectedUsageTimeRange}`
      );

      if (response.data && response.data.success) {
        setUsageTrendsData(response.data.data);
      } else {
        setUsageTrendsError("Failed to load usage trends");
      }
    } catch (err: any) {
      console.error("Error fetching usage trends:", err);
      setUsageTrendsError(err.message || "Failed to load usage trends");
    } finally {
      setUsageTrendsLoading(false);
    }
  };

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

  // Create mock users helper - USES MOCK DATA
  const createMockUsers = (): any[] => {
    const currentUser = {
      id: "1",
      username: user?.email?.split("@")[0] || "admin",
      name: user?.name || "Admin User",
      email: user?.email || "admin@example.com",
      password: "********",
      gender: "Other",
      phoneNumber: "+91-9876543210",
      address: {
        street: "123 Main Street",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110001"
      },
      officeLocation: "Head Office",
      assignedUnder: [],
      role: (user?.role || "Admin") as
        | "Admin"
        | "Manager"
        | "Technician"
        | "User",
      assignedRegions: ["Delhi", "Mumbai", "Bangalore"],
      status: "Active" as const,
      loginHistory: [{ timestamp: new Date(), location: "Delhi" }]
    };

    // Generate additional mock users
    const additionalUsers = Array.from({ length: 124 }, (_, i) => ({
      id: `user-${i + 2}`,
      username: `user${i + 2}`,
      name: `User ${i + 2}`,
      email: `user${i + 2}@example.com`,
      password: "********",
      gender: i % 2 === 0 ? "Male" : "Female",
      phoneNumber: `+91-98765${43210 + i}`,
      address: {
        street: `${i + 1} Street`,
        city: ["Delhi", "Mumbai", "Bangalore", "Chennai", "Kolkata"][i % 5],
        state: [
          "Delhi",
          "Maharashtra",
          "Karnataka",
          "Tamil Nadu",
          "West Bengal"
        ][i % 5],
        pincode: `${110001 + i}`
      },
      officeLocation: ["Delhi Office", "Mumbai Office", "Bangalore Office"][
        i % 3
      ],
      assignedUnder: ["1"],
      role: "User" as const,
      assignedRegions: [
        ["Delhi", "Mumbai", "Bangalore", "Chennai", "Kolkata"][i % 5]
      ],
      status: "Active" as const,
      loginHistory: []
    }));

    return [currentUser, ...additionalUsers];
  };

  // Load dashboard data
  const loadDashboardData = async () => {
    try {
      setLoading(true);

      const USE_BACKEND = process.env.REACT_APP_USE_BACKEND === "true";
      let usersData: any[] = [];

      if (USE_BACKEND) {
        try {
          // Fetch real users from backend
          const backendUsers = await getAllUsers();
          usersData = backendUsers;
          console.log(
            "📊 Loaded real users from backend:",
            backendUsers.length
          );
        } catch (error) {
          console.error(
            "Failed to load users from backend, falling back to mock data:",
            error
          );
          // Fallback to mock data if backend fails
          usersData = createMockUsers();
        }
      } else {
        // Use mock data in mock mode
        usersData = createMockUsers();
        console.log("📊 Using mock users data:", usersData.length);
      }

      // Store users data for userStats calculation
      setRealUsers(usersData);

      // Get metrics
      const dashboardMetrics = await getDashboardMetrics(usersData);
      setMetrics(dashboardMetrics);

      // Fetch all data from backend
      await Promise.all([
        fetchRecentActivities(),
        fetchPerformanceData(),
        fetchUsageTrends(),
        fetchUserStats()
      ]);

      setLastRefresh(new Date());
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadDashboardData();
  }, [user]);

  // Auto-refresh every 60 seconds - single unified refresh
  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        loadDashboardData();
      }, 60000);

      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  // Real-time polling for user stats (every 15 seconds for live online user updates)
  useEffect(() => {
    if (autoRefresh && user) {
      const interval = setInterval(() => {
        fetchUserStats(); // Poll user stats more frequently for real-time updates
      }, 15000); // 15 seconds

      return () => clearInterval(interval);
    }
  }, [autoRefresh, user]);

  // Refresh performance data when time range changes
  useEffect(() => {
    fetchPerformanceData();
  }, [selectedPerfTimeRange]);

  // Refresh usage trends when time range changes
  useEffect(() => {
    fetchUsageTrends();
  }, [selectedUsageTimeRange]);

  // Manual refresh
  const handleRefresh = () => {
    loadDashboardData();
  };

  // USES MOCK DATA - getToolUsageStats() returns mock tool usage statistics
  const toolStats = getToolUsageStats();

  // Use real user statistics from backend if available, otherwise fall back to mock data
  const userStats =
    realUserStats ||
    (metrics
      ? getUserStatistics(realUsers.length > 0 ? realUsers : createMockUsers())
      : null);

  // Debug log for userStats
  console.log("🎯 Final userStats being passed to UserStatsPanel:", userStats);
  console.log("🎯 loggedIn array:", userStats?.loggedIn);

  // Performance Chart Helpers
  const formatLatency = (value: number) => `${value.toFixed(2)}ms`;

  const formatPerfTime = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      if (selectedPerfTimeRange === "1h") {
        return date.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit"
        });
      } else if (selectedPerfTimeRange === "24h") {
        return date.toLocaleTimeString("en-US", { hour: "2-digit" });
      } else {
        return date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric"
        });
      }
    } catch {
      return timestamp;
    }
  };

  const calculateSuccessRate = () => {
    if (!performanceData?.overall) return 0;
    const total = performanceData.overall.total_requests;
    if (total === 0) return 0;
    return (
      (performanceData.overall.successful_requests / total) *
      100
    ).toFixed(2);
  };

  // Usage Trends Helpers
  const formatUsageDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
      });
    } catch {
      return dateStr;
    }
  };

  const getTotalForDate = (dataPoint: TrendDataPoint) => {
    return (
      dataPoint.distance +
      dataPoint.polygon +
      dataPoint.elevation +
      dataPoint.circle +
      dataPoint.sector_rf +
      dataPoint.infrastructure
    );
  };

  const getGrandTotal = () => {
    if (!usageTrendsData?.trends)
      return {
        distance: 0,
        polygon: 0,
        elevation: 0,
        circle: 0,
        sector_rf: 0,
        infrastructure: 0,
        total: 0
      };

    const totals = usageTrendsData.trends.reduce(
      (acc, point) => ({
        distance: acc.distance + point.distance,
        polygon: acc.polygon + point.polygon,
        elevation: acc.elevation + point.elevation,
        circle: acc.circle + point.circle,
        sector_rf: acc.sector_rf + point.sector_rf,
        infrastructure: acc.infrastructure + point.infrastructure
      }),
      {
        distance: 0,
        polygon: 0,
        elevation: 0,
        circle: 0,
        sector_rf: 0,
        infrastructure: 0
      }
    );

    return {
      ...totals,
      total:
        totals.distance +
        totals.polygon +
        totals.elevation +
        totals.circle +
        totals.sector_rf +
        totals.infrastructure
    };
  };

  const perfChartData = performanceData?.latencyOverTime
    ? performanceData.latencyOverTime.map((point) => ({
        time: formatPerfTime(point.time_bucket),
        avgLatency: parseFloat(point.avg_latency?.toString() || "0"),
        minLatency: parseFloat(point.min_latency?.toString() || "0"),
        maxLatency: parseFloat(point.max_latency?.toString() || "0"),
        requests: parseInt(point.request_count?.toString() || "0")
      }))
    : [];

  const usageTotals = getGrandTotal();

  return (
    <PageContainer>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Header - Matching AdminPage Style */}
        <div className="bg-white dark:bg-gray-800 shadow-md border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center py-6 gap-4">
              <div className="flex items-center space-x-4">
                <div className="flex-shrink-0">
                  <div className="h-14 w-14 rounded-lg bg-gradient-to-br from-cyan-600 to-blue-600 dark:from-cyan-500 dark:to-blue-500 flex items-center justify-center shadow-lg">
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
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                      />
                    </svg>
                  </div>
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">
                    Analytics Dashboard
                  </h1>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Real-time metrics and comprehensive system insights
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Auto-refresh Toggle */}
                <div className="flex items-center space-x-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-lg px-3.5 py-2 border border-gray-200 dark:border-gray-600">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Auto-refresh
                  </span>
                  <button
                    onClick={() => setAutoRefresh(!autoRefresh)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 ${
                      autoRefresh
                        ? "bg-cyan-600 dark:bg-cyan-500"
                        : "bg-gray-300 dark:bg-gray-600"
                    }`}
                    aria-label="Toggle auto-refresh"
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                        autoRefresh ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {/* Refresh Button */}
                <button
                  onClick={handleRefresh}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-500 dark:hover:bg-cyan-600 text-white rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  <svg
                    className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  <span>Refresh</span>
                </button>

                {/* Last Updated Badge */}
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300 border border-gray-200 dark:border-gray-600">
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  {lastRefresh.toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-8">
            {/* Infrastructure KPI Cards */}

            <InfrastructureKPICards />

            {/* User & Tool Analytics */}
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
                  <div className="h-6 w-1 bg-violet-600 dark:bg-violet-500 rounded-full"></div>
                  User & Tool Analytics
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5 ml-4">
                  User statistics and tool usage patterns
                </p>
              </div>
              <div className=" w-full">
                <div className="lg:col-span-1">
                  <UserStatsPanel
                    statistics={userStats}
                    loading={userStatsLoading || loading}
                  />
                </div>
              </div>
            </section>

            {/* API Performance */}
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
                  <div className="h-6 w-1 bg-blue-600 dark:bg-blue-500 rounded-full"></div>
                  API Performance Monitoring
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5 ml-4">
                  Track API latency, request volume, and success rates
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="p-5 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                        <svg
                          className="h-5 w-5 text-blue-600 dark:text-blue-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13 10V3L4 14h7v7l9-11h-7z"
                          />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white">
                          API Latency Metrics
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          Response times and throughput
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {["1h", "24h", "7d", "30d"].map((range) => (
                        <button
                          key={range}
                          onClick={() => setSelectedPerfTimeRange(range as any)}
                          className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                            selectedPerfTimeRange === range
                              ? "bg-blue-600 text-white shadow-sm"
                              : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 border border-gray-300 dark:border-gray-600"
                          }`}
                        >
                          {range}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {performanceLoading && !performanceData ? (
                  <div className="p-8 animate-pulse space-y-4">
                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                    <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                  </div>
                ) : performanceError ? (
                  <div className="p-8">
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
                      <svg
                        className="mx-auto h-10 w-10 text-red-500 mb-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                        />
                      </svg>
                      <p className="font-semibold text-red-700 dark:text-red-400 mb-2">
                        Error loading data
                      </p>
                      <p className="text-sm text-red-600 dark:text-red-300 mb-4">
                        {performanceError}
                      </p>
                      <button
                        onClick={fetchPerformanceData}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium text-sm"
                      >
                        Retry
                      </button>
                    </div>
                  </div>
                ) : !performanceData?.latencyOverTime?.length ? (
                  <div className="p-12 text-center">
                    <div className="inline-flex items-center justify-center w-14 h-14 bg-gray-100 dark:bg-gray-700 rounded-full mb-4">
                      <svg
                        className="w-7 h-7 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                        />
                      </svg>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 font-medium">
                      No data available
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Data will appear once requests are logged
                    </p>
                  </div>
                ) : (
                  <>
                    {performanceData.overall && (
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-5 bg-gray-50 dark:bg-gray-800/50">
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                            Total Requests
                          </p>
                          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                            {performanceData.overall.total_requests.toLocaleString()}
                          </p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                            Avg Latency
                          </p>
                          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                            {performanceData.overall.avg_latency.toFixed(0)}ms
                          </p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                            Success Rate
                          </p>
                          <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
                            {calculateSuccessRate()}%
                          </p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                            Failed
                          </p>
                          <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                            {performanceData.overall.failed_requests}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="p-6">
                      <EnhancedPerformanceChart
                        data={perfChartData}
                        timeRange={selectedPerfTimeRange}
                      />
                    </div>

                    {performanceData.topEndpoints?.length > 0 && (
                      <div className="p-5 border-t border-gray-200 dark:border-gray-700">
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4">
                          Top Endpoints
                        </h4>
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-800">
                              <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                                  Endpoint
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                                  Requests
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                                  Avg Latency
                                </th>
                              </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                              {performanceData.topEndpoints
                                .slice(0, 5)
                                .map((endpoint, i) => (
                                  <tr
                                    key={i}
                                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                                  >
                                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white font-medium truncate max-w-xs">
                                      {endpoint.endpoint}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 text-right">
                                      {endpoint.request_count}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-blue-600 dark:text-blue-400 text-right font-semibold">
                                      {parseFloat(endpoint.avg_latency).toFixed(
                                        2
                                      )}
                                      ms
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>

            {/* Usage Trends */}
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
                  <div className="h-6 w-1 bg-green-600 dark:bg-green-500 rounded-full"></div>
                  Usage Trends & Activity
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5 ml-4">
                  Track feature creation and user activity patterns
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="p-5 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <svg
                          className="h-5 w-5 text-green-600 dark:text-green-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                          />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white">
                          Feature Creation Trends
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          Activity over time
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {["7d", "30d", "90d"].map((range) => (
                        <button
                          key={range}
                          onClick={() =>
                            setSelectedUsageTimeRange(range as any)
                          }
                          className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                            selectedUsageTimeRange === range
                              ? "bg-green-600 text-white shadow-sm"
                              : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 border border-gray-300 dark:border-gray-600"
                          }`}
                        >
                          {range === "7d"
                            ? "7 Days"
                            : range === "30d"
                            ? "30 Days"
                            : "90 Days"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {usageTrendsLoading && !usageTrendsData ? (
                  <div className="p-8 animate-pulse space-y-4">
                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                    <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                  </div>
                ) : usageTrendsError ? (
                  <div className="p-8">
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
                      <p className="font-semibold text-red-700 dark:text-red-400 mb-2">
                        Error loading trends
                      </p>
                      <button
                        onClick={fetchUsageTrends}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium text-sm"
                      >
                        Retry
                      </button>
                    </div>
                  </div>
                ) : !usageTrendsData?.trends?.length ? (
                  <div className="p-12 text-center">
                    <div className="inline-flex items-center justify-center w-14 h-14 bg-gray-100 dark:bg-gray-700 rounded-full mb-4">
                      <svg
                        className="w-7 h-7 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                        />
                      </svg>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 font-medium">
                      No usage data available
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4 p-5 bg-gray-50 dark:bg-gray-800/50">
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          Total
                        </p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                          {usageTotals.total.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          Distance
                        </p>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                          {usageTotals.distance.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          Polygon
                        </p>
                        <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
                          {usageTotals.polygon.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          Elevation
                        </p>
                        <p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">
                          {usageTotals.elevation.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          Circle
                        </p>
                        <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 mt-1">
                          {usageTotals.circle.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          Sector RF
                        </p>
                        <p className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">
                          {usageTotals.sector_rf.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                          Infrastructure
                        </p>
                        <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
                          {usageTotals.infrastructure.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="p-6">
                      <EnhancedUsageTrendsChart data={usageTrendsData.trends} />
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* System Health & Recent Activity */}
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
                  <div className="h-6 w-1 bg-orange-600 dark:bg-orange-500 rounded-full"></div>
                  System Health & Activity
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5 ml-4">
                  Monitor system status and recent activities
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                  <SystemHealthMonitor
                    health={metrics?.systemHealth || null}
                    loading={loading}
                    autoRefresh={autoRefresh}
                    onRefresh={handleRefresh}
                  />
                </div>

                <div className="lg:col-span-2">
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-700 h-full">
                    <div className="flex items-center justify-between mb-5">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <div className="h-8 w-8 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                          <svg
                            className="w-5 h-5 text-orange-600 dark:text-orange-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                        </div>
                        Recent Activity
                      </h3>
                      {!activitiesLoading && recentActivities.length > 0 && (
                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2.5 py-1 rounded-full">
                          Last {recentActivities.length}
                        </span>
                      )}
                    </div>

                    <div className="space-y-3">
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
                          <div className="inline-flex items-center justify-center w-14 h-14 bg-gray-100 dark:bg-gray-700 rounded-full mb-3">
                            <svg
                              className="h-7 w-7 text-gray-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                              />
                            </svg>
                          </div>
                          <p className="text-gray-600 dark:text-gray-400 font-medium">
                            No recent activity
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            Activities will appear here
                          </p>
                        </div>
                      ) : (
                        recentActivities.map((activity) => {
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
                                  <span className="font-semibold">
                                    {activity.user}
                                  </span>{" "}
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
                                  <span className="text-xs text-gray-400">
                                    •
                                  </span>
                                  <span className="text-xs text-gray-500 dark:text-gray-400">
                                    {getRelativeTime(activity.timestamp)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </PageContainer>
  );
};

export default DashboardLayout;
