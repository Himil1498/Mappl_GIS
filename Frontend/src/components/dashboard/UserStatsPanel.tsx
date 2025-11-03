import React, { useState } from "react";
import { User } from "../../types/auth.types";
import { UserStatistics } from "../../types/dashboard.types";
import UserDetailModal from "./UserDetailModal";

interface UserStatsPanelProps {
  statistics: UserStatistics | null;
  loading?: boolean;
}

type ViewMode = "grid" | "list";
type SortBy = "name" | "role" | "recent";

const UserStatsPanel: React.FC<UserStatsPanelProps> = ({
  statistics,
  loading = false
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [sortBy, setSortBy] = useState<SortBy>("recent");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  if (loading || !statistics) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 animate-pulse w-full">
        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-4"></div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-4 bg-gray-200 dark:bg-gray-700 rounded"
            ></div>
          ))}
        </div>
      </div>
    );
  }

  const filteredUsers = statistics.loggedIn
    .filter(
      (user) =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.role.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.name.localeCompare(b.name);
        case "role":
          return a.role.localeCompare(b.role);
        case "recent":
          return (a.minutesSinceLogin || 0) - (b.minutesSinceLogin || 0);
        default:
          return 0;
      }
    });

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden w-full h-full">
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #4b5563;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #6b7280;
        }
      `}</style>
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4">
        <h3 className="text-lg font-semibold text-white flex items-center">
          <svg
            className="w-6 h-6 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          User Statistics
        </h3>
      </div>

      {/* Stats Summary */}
      <div className="p-6 space-y-4">
        {/* Total Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Total Users
            </p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {statistics.total}
            </p>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">Active</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              {statistics.active}
            </p>
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">Inactive</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
              {statistics.inactive}
            </p>
          </div>
          <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              New This Week
            </p>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {statistics.newThisWeek}
            </p>
          </div>
        </div>

        {/* Currently Online */}
        <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 dark:from-gray-800/50 dark:to-gray-900/30 rounded-xl p-5 border border-gray-200/50 dark:border-gray-700/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-gray-800 animate-pulse"></span>
              </div>
              <div>
                <h4 className="text-base font-bold text-gray-900 dark:text-white">
                  Currently Online
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {statistics.currentlyOnline || statistics.loggedIn.length}{" "}
                  {statistics.loggedIn.length === 1 ? "user" : "users"} active
                </p>
              </div>
            </div>
          </div>

          {/* Search & Controls */}
          <div className="mb-4 space-y-3">
            <div className="relative group">
              <input
                type="text"
                placeholder="Search by name, email, or role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2.5 pl-11 text-sm border-2 border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:focus:border-blue-400 transition-all duration-200 outline-none"
              />
              <svg
                className="w-5 h-5 absolute left-3 top-2.5 text-gray-400 dark:text-gray-500 group-focus-within:text-blue-500 transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
            </div>

            {/* View Controls */}
            <div className="flex items-center justify-between gap-2">
              {/* Sort By */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  Sort:
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortBy)}
                  className="text-xs px-2.5 py-1.5 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="recent">Most Recent</option>
                  <option value="name">Name (A-Z)</option>
                  <option value="role">Role</option>
                </select>
              </div>

              {/* View Toggle */}
              <div className="flex items-center gap-1 bg-gray-200 dark:bg-gray-700 rounded-lg p-1">
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-1.5 rounded ${
                    viewMode === "list"
                      ? "bg-white dark:bg-gray-600 shadow"
                      : ""
                  } transition-all`}
                  title="List View"
                >
                  <svg
                    className="w-4 h-4 text-gray-600 dark:text-gray-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-1.5 rounded ${
                    viewMode === "grid"
                      ? "bg-white dark:bg-gray-600 shadow"
                      : ""
                  } transition-all`}
                  title="Grid View"
                >
                  <svg
                    className="w-4 h-4 text-gray-600 dark:text-gray-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* User List */}
          <div
            className={`${
              viewMode === "grid" ? "grid grid-cols-2 gap-2" : "space-y-2"
            } max-h-96 overflow-y-auto pr-1 custom-scrollbar`}
          >
            {filteredUsers.length === 0 ? (
              <div className="col-span-2 flex flex-col items-center justify-center py-8 px-4">
                <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center mb-3">
                  <svg
                    className="w-8 h-8 text-gray-400 dark:text-gray-500"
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
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {searchTerm ? "No users found" : "No users online"}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500 text-center">
                  {searchTerm
                    ? "Try adjusting your search"
                    : "Users will appear here when they log in"}
                </p>
              </div>
            ) : (
              filteredUsers.map((user) => (
                <UserListItem
                  key={user.id}
                  user={user}
                  viewMode={viewMode}
                  onClick={() => setSelectedUser(user)}
                />
              ))
            )}
          </div>
        </div>

        {/* Activity Trend (Simple Bar Chart) */}
        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Activity Trend (Last 7 Days)
          </h4>
          {statistics.trend?.daily && statistics.trend.daily.length > 0 ? (
            <div className="flex items-end justify-between space-x-2 h-24">
              {statistics.trend.daily.map((count, index) => {
                const maxCount = Math.max(...statistics.trend.daily);
                const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
                  (new Date().getDay() - 6 + index) % 7
                ];

                return (
                  <div
                    key={index}
                    className="flex-1 flex flex-col items-center"
                  >
                    <div
                      className="w-full bg-blue-500 rounded-t hover:bg-blue-600 transition-colors cursor-pointer relative group"
                      style={{
                        height: `${height}%`,
                        minHeight: count > 0 ? "4px" : "0px"
                      }}
                      title={`${count} active users`}
                    >
                      <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                        {count} users
                      </div>
                    </div>
                    <span className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {day}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-24 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No activity data available
              </p>
            </div>
          )}
        </div>
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <UserDetailModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}
    </div>
  );
};

// ============================================================================
// User List Item Component
// ============================================================================

interface UserListItemProps {
  user: User;
  viewMode: ViewMode;
  onClick: () => void;
}

const UserListItem: React.FC<UserListItemProps> = ({
  user,
  viewMode,
  onClick
}) => {
  const getInitials = (name: string): string => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getAvatarColor = (name: string): string => {
    const colors = [
      "bg-blue-500",
      "bg-green-500",
      "bg-purple-500",
      "bg-pink-500",
      "bg-yellow-500",
      "bg-red-500",
      "bg-indigo-500",
      "bg-orange-500"
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getRoleBadgeColor = (role: string): string => {
    const roleColors: Record<string, string> = {
      admin: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
      manager:
        "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
      engineer:
        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
      viewer: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300"
    };
    return (
      roleColors[role.toLowerCase()] ||
      "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
    );
  };

  const formatTimeOnline = (minutes: number): string => {
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  if (viewMode === "grid") {
    return (
      <div
        onClick={onClick}
        className="flex flex-col items-center p-3 rounded-xl hover:bg-white dark:hover:bg-gray-800 transition-all duration-200 border border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600 hover:shadow-md group cursor-pointer"
      >
        <div className="relative mb-2">
          <div
            className={`w-14 h-14 rounded-xl ${getAvatarColor(
              user.name
            )} flex items-center justify-center text-white font-bold text-base shadow-lg group-hover:scale-105 transition-transform duration-200`}
          >
            {getInitials(user.name)}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full shadow-sm">
            <span className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-75"></span>
          </span>
        </div>
        <p className="text-sm font-bold text-gray-900 dark:text-white text-center mb-1 truncate w-full group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          {user.name}
        </p>
        <span
          className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getRoleBadgeColor(
            user.role
          )} shadow-sm mb-1`}
        >
          {user.role}
        </span>
        {user.lastLogin && (
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            {user.minutesSinceLogin !== undefined
              ? formatTimeOnline(user.minutesSinceLogin)
              : "Active now"}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className="flex items-start space-x-3 p-3.5 rounded-xl hover:bg-white dark:hover:bg-gray-800 transition-all duration-200 border border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600 hover:shadow-md group cursor-pointer"
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <div
          className={`w-12 h-12 rounded-xl ${getAvatarColor(
            user.name
          )} flex items-center justify-center text-white font-bold text-sm shadow-lg group-hover:scale-105 transition-transform duration-200`}
        >
          {getInitials(user.name)}
        </div>
        {/* Online Indicator */}
        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full shadow-sm">
          <span className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-75"></span>
        </span>
      </div>

      {/* User Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <p className="text-sm font-bold text-gray-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {user.name}
          </p>
          <span
            className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${getRoleBadgeColor(
              user.role
            )} shadow-sm`}
          >
            {user.role}
          </span>
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 truncate mb-2 flex items-center gap-1.5">
          <svg
            className="w-3.5 h-3.5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
          {user.email}
        </p>
        <div className="flex items-center gap-2">
          {user.lastLogin && (
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 px-2.5 py-1 rounded-lg">
              <svg
                className="w-3.5 h-3.5 text-gray-400"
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
              <span className="font-medium">
                {user.minutesSinceLogin !== undefined
                  ? formatTimeOnline(user.minutesSinceLogin)
                  : "Active now"}
              </span>
            </div>
          )}
          <button className="text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors ml-auto">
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
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserStatsPanel;
