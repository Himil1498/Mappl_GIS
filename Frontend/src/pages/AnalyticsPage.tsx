// import React, { useState } from "react";
// import APILatencyChart from "../components/analytics/APILatencyChart";
// import UsageTrendsChart from "../components/analytics/UsageTrendsChart";
// import DashboardLayout from "../components/dashboard/DashboardLayout";

// /**
//  * Analytics Page - Phase 7
//  * Dashboard & Analytics with KPIs, User Statistics, Tool Usage, and System Health Monitoring
//  *
//  * Now includes:
//  * - Real-time API Performance Monitoring
//  * - Usage Trends Analysis
//  * - Backend Data Integration
//  * - Interactive Charts with Recharts
//  */
// const AnalyticsPage: React.FC = () => {
//   const [activeTab, setActiveTab] = useState<
//     "overview" | "performance" | "usage"
//   >("overview");

//   return (
//     <div className="min-h-screen bg-gray-50">
//       {/* Header */}
//       <div className="bg-white shadow">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
//           <h1 className="text-2xl font-bold text-gray-900">
//             Analytics Dashboard
//           </h1>
//           <p className="text-sm text-gray-500 mt-1">
//             Monitor performance, track usage, and analyze system metrics
//           </p>
//         </div>
//       </div>

//       {/* Tab Navigation */}
//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
//         <div className="border-b border-gray-200">
//           <nav className="-mb-px flex space-x-8">
//             <button
//               onClick={() => setActiveTab("overview")}
//               className={`${
//                 activeTab === "overview"
//                   ? "border-blue-500 text-blue-600"
//                   : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
//               } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
//             >
//               Overview
//             </button>
//             <button
//               onClick={() => setActiveTab("performance")}
//               className={`${
//                 activeTab === "performance"
//                   ? "border-blue-500 text-blue-600"
//                   : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
//               } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
//             >
//               API Performance
//             </button>
//             <button
//               onClick={() => setActiveTab("usage")}
//               className={`${
//                 activeTab === "usage"
//                   ? "border-blue-500 text-blue-600"
//                   : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
//               } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
//             >
//               Usage Trends
//             </button>
//           </nav>
//         </div>
//       </div>

//       {/* Content */}
//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
//         {activeTab === "overview" && (
//           <div className="space-y-6">
//             <DashboardLayout />

//             <div className="mt-8">
//               <h2 className="text-lg font-semibold text-gray-900 mb-4">
//                 Quick Performance Overview
//               </h2>
//               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//                 <APILatencyChart timeRange="24h" />
//                 <UsageTrendsChart timeRange="7d" />
//               </div>
//             </div>
//           </div>
//         )}

//         {activeTab === "performance" && (
//           <div className="space-y-6">
//             <div className="bg-white rounded-lg shadow p-6">
//               <h2 className="text-xl font-semibold text-gray-900 mb-2">
//                 API Performance Monitoring
//               </h2>
//               <p className="text-sm text-gray-600 mb-6">
//                 Real-time monitoring of API response times, request counts, and
//                 error rates. Performance data is tracked for all API endpoints
//                 and updated automatically.
//               </p>
//             </div>

//             <APILatencyChart timeRange="24h" />

//             <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
//               <h3 className="text-sm font-medium text-blue-900 mb-2">
//                 About Performance Metrics
//               </h3>
//               <ul className="text-sm text-blue-800 space-y-1">
//                 <li>
//                   • Latency is measured in milliseconds (ms) for each API
//                   request
//                 </li>
//                 <li>
//                   • Success rate calculated as (successful requests / total
//                   requests) × 100%
//                 </li>
//                 <li>• Charts update automatically every 60 seconds</li>
//                 <li>
//                   • Endpoint data shows the top 10 most frequently called APIs
//                 </li>
//               </ul>
//             </div>
//           </div>
//         )}

//         {activeTab === "usage" && (
//           <div className="space-y-6">
//             <div className="bg-white rounded-lg shadow p-6">
//               <h2 className="text-xl font-semibold text-gray-900 mb-2">
//                 Usage Trends Analysis
//               </h2>
//               <p className="text-sm text-gray-600 mb-6">
//                 Track feature creation activity over time. Monitor measurements,
//                 polygons, and infrastructure items to understand usage patterns
//                 and growth trends.
//               </p>
//             </div>

//             <UsageTrendsChart timeRange="30d" />

//             <div className="bg-green-50 border border-green-200 rounded-lg p-4">
//               <h3 className="text-sm font-medium text-green-900 mb-2">
//                 About Usage Data
//               </h3>
//               <ul className="text-sm text-green-800 space-y-1">
//                 <li>
//                   • Usage data tracks all features created by the current user
//                 </li>
//                 <li>
//                   • Measurements include distance calculations and area
//                   measurements
//                 </li>
//                 <li>• Polygons represent drawn areas and custom shapes</li>
//                 <li>
//                   • Infrastructure includes towers, equipment, and facilities
//                 </li>
//                 <li>• Data refreshes automatically every 5 minutes</li>
//               </ul>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default AnalyticsPage;

import React from "react";
import DashboardLayout from "../components/dashboard/DashboardLayout";

/**
 * Analytics Page - Phase 7
 * Dashboard & Analytics with KPIs, User Statistics, Tool Usage, and System Health Monitoring
 *
 * Now includes:
 * - Real-time API Performance Monitoring (integrated)
 * - Usage Trends Analysis (integrated)
 * - Backend Data Integration
 * - Interactive Charts with Recharts
 * - Dark Mode Support
 * - All data in one unified dashboard
 */
const AnalyticsPage: React.FC = () => {
  return <DashboardLayout />;
};

export default AnalyticsPage;
