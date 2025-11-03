import React, { useState, useEffect } from "react";
import { apiService } from "../../services/apiService";

interface InfrastructureStats {
  total: number;
  byItemType: {
    POP: number;
    SubPOP: number;
    Tower: number;
    Building: number;
    Equipment: number;
    Other: number;
  };
  byStatus: {
    Active: number;
    Inactive: number;
    Maintenance: number;
    Planned: number;
    RFS: number;
    Damaged: number;
  };
  byStructureType: {
    Tower: number;
    Building: number;
    Ground: number;
    Rooftop: number;
    Other: number;
  };
  byPowerSource: {
    Grid: number;
    Solar: number;
    Generator: number;
    Hybrid: number;
    Other: number;
  };
  summary: {
    active: number;
    inactive: number;
    rented: number;
    owned: number;
    totalRentAmount: number;
    withUPS: number;
    withoutUPS: number;
    maintenanceDue: number;
    recentAdditions: number;
  };
}

interface KPICardData {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
  trend?: {
    direction: "up" | "down" | "stable";
    value: number;
    label: string;
  };
  color: string;
  bgColor: string;
}

const InfrastructureKPICards: React.FC = () => {
  const [stats, setStats] = useState<InfrastructureStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInfrastructureStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiService.get("/analytics/infrastructure-stats");

      if (response.data && response.data.success) {
        setStats(response.data.data);
      } else {
        setError("Failed to load infrastructure statistics");
      }
    } catch (err: any) {
      console.error("Error fetching infrastructure stats:", err);
      setError(err.message || "Failed to load infrastructure statistics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInfrastructureStats();
    // Refresh every 5 minutes
    const interval = setInterval(fetchInfrastructureStats, 300000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 animate-pulse"
          >
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-3"></div>
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
        <div className="flex items-center space-x-3">
          <svg
            className="h-6 w-6 text-red-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <p className="font-semibold text-red-900 dark:text-red-200">
              Failed to load infrastructure data
            </p>
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        </div>
        <button
          onClick={fetchInfrastructureStats}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const kpiCards: KPICardData[] = [
    // Row 1: Main Infrastructure Types
    {
      title: "Total Infrastructure",
      value: stats.total,
      subtitle: `${stats.summary.active} active, ${stats.summary.inactive} inactive`,
      icon: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
          />
        </svg>
      ),
      trend:
        stats.summary.recentAdditions > 0
          ? {
              direction: "up",
              value: stats.summary.recentAdditions,
              label: "new this week"
            }
          : undefined,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-900/20"
    },
    {
      title: "POP",
      value: stats.byItemType.POP,
      subtitle: `Point of Presence locations`,
      icon: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
          />
        </svg>
      ),
      color: "text-indigo-600",
      bgColor: "bg-indigo-50 dark:bg-indigo-900/20"
    },
    {
      title: "Sub-POP",
      value: stats.byItemType.SubPOP,
      subtitle: `Sub Point of Presence`,
      icon: (
        <svg
          className="w-8 h-8"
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
      ),
      color: "text-purple-600",
      bgColor: "bg-purple-50 dark:bg-purple-900/20"
    },
    {
      title: "Towers",
      value: stats.byItemType.Tower,
      subtitle: `Communication towers`,
      icon: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"
          />
        </svg>
      ),
      color: "text-orange-600",
      bgColor: "bg-orange-50 dark:bg-orange-900/20"
    },

    // Row 2: Status Information
    {
      title: "Under Maintenance",
      value: stats.byStatus.Maintenance,
      subtitle: `Requires attention`,
      icon: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
      trend:
        stats.summary.maintenanceDue > 0
          ? {
              direction: "down",
              value: stats.summary.maintenanceDue,
              label: "due soon"
            }
          : undefined,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50 dark:bg-yellow-900/20"
    },
    {
      title: "RFS (Ready for Service)",
      value: stats.byStatus.RFS,
      subtitle: `Ready to be activated`,
      icon: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-900/20"
    },
    {
      title: "Planned",
      value: stats.byStatus.Planned,
      subtitle: `In planning phase`,
      icon: (
        <svg
          className="w-8 h-8"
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
      ),
      color: "text-cyan-600",
      bgColor: "bg-cyan-50 dark:bg-cyan-900/20"
    },
    {
      title: "Damaged",
      value: stats.byStatus.Damaged,
      subtitle: `Needs repair`,
      icon: (
        <svg
          className="w-8 h-8"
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
      ),
      color: "text-red-600",
      bgColor: "bg-red-50 dark:bg-red-900/20"
    }
  ];

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex items-center justify-between">
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
              <div className="h-6 w-1 bg-cyan-600 dark:bg-cyan-500 rounded-full"></div>
              Infrastructure Overview
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1.5 ml-4">
              Real-time monitoring of all infrastructure assets
            </p>
          </div>
        </section>
        <button
          onClick={fetchInfrastructureStats}
          disabled={loading}
          className="px-3 py-1 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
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
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiCards.map((card, index) => (
          <KPICard key={index} card={card} />
        ))}
      </div>

      {/* Additional Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20 rounded-lg p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                UPS Availability
              </p>
              <p className="text-3xl font-bold text-emerald-900 dark:text-emerald-100 mt-2">
                {stats.summary.withUPS}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                {stats.summary.withoutUPS} without UPS
              </p>
            </div>
            <svg
              className="w-12 h-12 text-emerald-600 dark:text-emerald-400"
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
        </div>

        <div className="bg-gradient-to-br from-violet-50 to-violet-100 dark:from-violet-900/20 dark:to-violet-800/20 rounded-lg p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-violet-600 dark:text-violet-400">
                Ownership
              </p>
              <p className="text-3xl font-bold text-violet-900 dark:text-violet-100 mt-2">
                {stats.summary.owned}
              </p>
              <p className="text-xs text-violet-700 dark:text-violet-300 mt-1">
                {stats.summary.rented} rented
              </p>
            </div>
            <svg
              className="w-12 h-12 text-violet-600 dark:text-violet-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
              />
            </svg>
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 rounded-lg p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                Equipment
              </p>
              <p className="text-3xl font-bold text-amber-900 dark:text-amber-100 mt-2">
                {stats.byItemType.Equipment}
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                {stats.byItemType.Building} buildings
              </p>
            </div>
            <svg
              className="w-12 h-12 text-amber-600 dark:text-amber-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// KPI Card Component
// ============================================================================

interface KPICardProps {
  card: KPICardData;
}

const KPICard: React.FC<KPICardProps> = ({ card }) => {
  const getTrendIcon = (direction: "up" | "down" | "stable") => {
    if (direction === "up") {
      return (
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 10l7-7m0 0l7 7m-7-7v18"
          />
        </svg>
      );
    }
    if (direction === "down") {
      return (
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 14l-7 7m0 0l-7-7m7 7V3"
          />
        </svg>
      );
    }
    return null;
  };

  const getTrendColor = (direction: "up" | "down" | "stable") => {
    if (direction === "up") return "text-green-600 dark:text-green-400";
    if (direction === "down") return "text-red-600 dark:text-red-400";
    return "text-gray-600 dark:text-gray-400";
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-200 overflow-hidden">
      {/* Header with Icon */}
      <div className={`${card.bgColor} p-4 flex items-center justify-between`}>
        <div className={card.color}>{card.icon}</div>
        {card.trend && (
          <div
            className={`flex items-center space-x-1 ${getTrendColor(
              card.trend.direction
            )}`}
          >
            {getTrendIcon(card.trend.direction)}
            <span className="text-xs font-semibold">{card.trend.value}</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
          {card.title}
        </h3>
        <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          {card.value}
        </p>
        <p className="text-xs text-gray-600 dark:text-gray-400">
          {card.subtitle}
        </p>
        {card.trend && (
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
            {card.trend.label}
          </p>
        )}
      </div>

      {/* Mini Sparkline */}
      <div className={`${card.bgColor} h-1`}>
        <div
          className={`h-full ${card.color.replace("text-", "bg-")}`}
          style={{
            width: `${Math.min(((card.value as number) / 100) * 100, 100)}%`
          }}
        ></div>
      </div>
    </div>
  );
};

export default InfrastructureKPICards;
