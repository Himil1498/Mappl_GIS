// import React, { useEffect, useState, useCallback } from "react";
// import { useAppSelector, useAppDispatch } from "../store";
// import { updateUser } from "../store/slices/authSlice";
// import { getCurrentUserProfile } from "../services/apiService";
// import type { User } from "../types/auth.types";

// // Profile Section Header Component
// const ProfileSectionHeader: React.FC<{
//   variant?: "default" | "large" | "small";
//   showIcon?: boolean;
//   animated?: boolean;
// }> = ({ variant = "default", showIcon = true, animated = false }) => {
//   const sizeClasses = {
//     large: "text-4xl font-bold",
//     default: "text-3xl font-semibold",
//     small: "text-2xl font-medium"
//   };

//   const iconSizeClasses = {
//     large: "h-10 w-10",
//     default: "h-8 w-8",
//     small: "h-6 w-6"
//   };

//   return (
//     <div className="flex items-center gap-3 mb-6">
//       {showIcon && (
//         <div className={`flex-shrink-0 ${animated ? "animate-pulse" : ""}`}>
//           <div className="rounded-full bg-gradient-to-br from-blue-500 to-purple-600 p-2 shadow-lg">
//             <svg
//               className={`${iconSizeClasses[variant]} text-white`}
//               fill="none"
//               viewBox="0 0 24 24"
//               stroke="currentColor"
//               strokeWidth={2}
//             >
//               <path
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
//               />
//             </svg>
//           </div>
//         </div>
//       )}
//       <h1
//         className={`
//           ${sizeClasses[variant]}
//           bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600
//           bg-clip-text text-transparent
//           dark:from-blue-400 dark:via-purple-400 dark:to-pink-400
//           ${animated ? "animate-pulse" : ""}
//         `}
//       >
//         User Profile
//       </h1>
//     </div>
//   );
// };

// const UserProfile: React.FC = () => {
//   const { user, isAuthenticated } = useAppSelector((state) => state.auth);
//   const dispatch = useAppDispatch();
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [profileData, setProfileData] = useState<User | null>(user);

//   // Sync profileData with user from Redux
//   useEffect(() => {
//     if (user) {
//       setProfileData(user);
//     }
//   }, [user]);

//   // Only fetch if no profile data exists (first load scenario)
//   useEffect(() => {
//     if (!isAuthenticated || user) {
//       return;
//     }

//     let cancelled = false;

//     const loadProfile = async () => {
//       try {
//         setLoading(true);
//         setError(null);

//         const freshData = await getCurrentUserProfile();

//         if (!cancelled) {
//           setProfileData(freshData);
//           dispatch(updateUser(freshData));
//         }
//       } catch (err: any) {
//         if (!cancelled) {
//           setError(err.message || "Failed to load profile");
//         }
//       } finally {
//         if (!cancelled) {
//           setLoading(false);
//         }
//       }
//     };

//     loadProfile();

//     return () => {
//       cancelled = true;
//     };
//   }, [isAuthenticated, user, dispatch]);

//   // Manual refresh handler - only updates local state to avoid route redirects
//   const handleRefresh = useCallback(async () => {
//     try {
//       setLoading(true);
//       setError(null);

//       const freshData = await getCurrentUserProfile();

//       // Only update local state to avoid triggering route protection
//       setProfileData(freshData);
//     } catch (err: any) {
//       setError(err.message || "Failed to refresh profile");
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   if (loading && !profileData) {
//     return (
//       <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 pt-20">
//         <div className="text-center">
//           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
//           <p className="text-gray-600 dark:text-gray-400">Loading profile...</p>
//         </div>
//       </div>
//     );
//   }

//   // Show error if no profile data could be loaded
//   if (!profileData) {
//     return (
//       <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 pt-20">
//         <div className="text-center max-w-md px-4">
//           <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
//             <svg
//               className="h-12 w-12 text-red-500 dark:text-red-400 mx-auto mb-4"
//               fill="currentColor"
//               viewBox="0 0 20 20"
//             >
//               <path
//                 fillRule="evenodd"
//                 d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
//                 clipRule="evenodd"
//               />
//             </svg>
//             <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
//               Failed to Load Profile
//             </h2>
//             <p className="text-gray-600 dark:text-gray-400 mb-4">
//               {error || "Unknown error"}
//             </p>
//             <button
//               onClick={handleRefresh}
//               className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
//             >
//               Try Again
//             </button>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-20 pb-24">
//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
//         {/* Profile Section Header with Icon */}
//         <div className="flex justify-between items-start mb-6">
//           <ProfileSectionHeader
//             variant="large"
//             showIcon={true}
//             animated={loading}
//           />
//           <button
//             onClick={handleRefresh}
//             disabled={loading}
//             className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
//           >
//             <svg
//               className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
//               fill="none"
//               stroke="currentColor"
//               viewBox="0 0 24 24"
//             >
//               <path
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 strokeWidth={2}
//                 d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
//               />
//             </svg>
//             {loading ? "Refreshing..." : "Refresh"}
//           </button>
//         </div>

//         {/* Error Message */}
//         {error && (
//           <div className="mb-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
//             <div className="flex items-center">
//               <svg
//                 className="h-5 w-5 text-yellow-500 dark:text-yellow-400 mr-2"
//                 fill="currentColor"
//                 viewBox="0 0 20 20"
//               >
//                 <path
//                   fillRule="evenodd"
//                   d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
//                   clipRule="evenodd"
//                 />
//               </svg>
//               <span className="text-yellow-700 dark:text-yellow-300 text-sm">
//                 {error} (Showing cached data)
//               </span>
//             </div>
//           </div>
//         )}

//         {/* Profile Header Card */}
//         <div className="bg-white dark:bg-gray-800 shadow-xl rounded-xl overflow-hidden mb-6 border border-gray-200 dark:border-gray-700">
//           <div className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 px-6 py-10">
//             <div className="flex items-center">
//               <div className="flex-shrink-0">
//                 <div className="h-24 w-24 rounded-full bg-white shadow-lg flex items-center justify-center text-4xl font-bold bg-gradient-to-br from-blue-600 to-purple-600 bg-clip-text text-transparent border-4 border-white">
//                   <span className="text-blue-600">
//                     {profileData.name?.charAt(0)?.toUpperCase() ||
//                       profileData.username?.charAt(0)?.toUpperCase() ||
//                       "U"}
//                   </span>
//                 </div>
//               </div>
//               <div className="ml-6">
//                 <h1 className="text-4xl font-bold text-white drop-shadow-lg">
//                   {profileData.name || profileData.username}
//                 </h1>
//                 <p className="text-blue-100 mt-2 text-lg">
//                   @{profileData.username}
//                 </p>
//                 <div className="mt-3 flex items-center space-x-3">
//                   <span
//                     className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold shadow-md ${
//                       profileData.status === "Active" || profileData.isActive
//                         ? "bg-green-100 text-green-800 ring-2 ring-green-500/30"
//                         : "bg-red-100 text-red-800 ring-2 ring-red-500/30"
//                     }`}
//                   >
//                     <svg
//                       className="w-4 h-4 mr-1.5"
//                       fill="currentColor"
//                       viewBox="0 0 20 20"
//                     >
//                       <path
//                         fillRule="evenodd"
//                         d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
//                         clipRule="evenodd"
//                       />
//                     </svg>
//                     {profileData.status ||
//                       (profileData.isActive ? "Active" : "Inactive")}
//                   </span>
//                   <span className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold bg-white text-purple-700 shadow-md ring-2 ring-purple-500/30">
//                     <svg
//                       className="w-4 h-4 mr-1.5"
//                       fill="currentColor"
//                       viewBox="0 0 20 20"
//                     >
//                       <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
//                     </svg>
//                     {profileData.role}
//                   </span>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Profile Information Grid */}
//         <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
//           {/* Personal Information */}
//           <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow">
//             <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-4 border-b-2 border-blue-500 dark:border-blue-400 pb-3 flex items-center">
//               <svg
//                 className="w-6 h-6 mr-2 text-blue-600 dark:text-blue-400"
//                 fill="none"
//                 viewBox="0 0 24 24"
//                 stroke="currentColor"
//                 strokeWidth={2}
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
//                 />
//               </svg>
//               Personal Information
//             </h2>
//             <div className="space-y-4">
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Full Name
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.name || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Email
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium break-all">
//                   {profileData.email || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Phone Number
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.phoneNumber || profileData.phone || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Gender
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.gender || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   User ID
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 font-mono text-sm bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-md inline-block">
//                   {profileData.id}
//                 </p>
//               </div>
//             </div>
//           </div>

//           {/* Work Information */}
//           <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow">
//             <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-4 border-b-2 border-purple-500 dark:border-purple-400 pb-3 flex items-center">
//               <svg
//                 className="w-6 h-6 mr-2 text-purple-600 dark:text-purple-400"
//                 fill="none"
//                 viewBox="0 0 24 24"
//                 stroke="currentColor"
//                 strokeWidth={2}
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
//                 />
//               </svg>
//               Work Information
//             </h2>
//             <div className="space-y-4">
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Role
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium capitalize">
//                   {profileData.role || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Department
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.department || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Office Location
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.officeLocation || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Created By
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.createdByName || "System"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Last Login
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.lastLogin
//                     ? new Date(profileData.lastLogin).toLocaleString()
//                     : "N/A"}
//                 </p>
//               </div>
//             </div>
//           </div>

//           {/* Address Information */}
//           <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow">
//             <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-4 border-b-2 border-emerald-500 dark:border-emerald-400 pb-3 flex items-center">
//               <svg
//                 className="w-6 h-6 mr-2 text-emerald-600 dark:text-emerald-400"
//                 fill="none"
//                 viewBox="0 0 24 24"
//                 stroke="currentColor"
//                 strokeWidth={2}
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
//                 />
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
//                 />
//               </svg>
//               Address
//             </h2>
//             <div className="space-y-4">
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Street
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.address?.street || profileData.street || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   City
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.address?.city || profileData.city || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   State
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.address?.state || profileData.state || "N/A"}
//                 </p>
//               </div>
//               <div>
//                 <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                   Pincode
//                 </label>
//                 <p className="text-gray-900 dark:text-gray-100 mt-1 text-lg font-medium">
//                   {profileData.address?.pincode || profileData.pincode || "N/A"}
//                 </p>
//               </div>
//             </div>
//           </div>

//           {/* Assigned Regions */}
//           <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow">
//             <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-4 border-b-2 border-cyan-500 dark:border-cyan-400 pb-3 flex items-center">
//               <svg
//                 className="w-6 h-6 mr-2 text-cyan-600 dark:text-cyan-400"
//                 fill="none"
//                 viewBox="0 0 24 24"
//                 stroke="currentColor"
//                 strokeWidth={2}
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
//                 />
//               </svg>
//               Assigned Regions
//             </h2>
//             {profileData.assignedRegions &&
//             profileData.assignedRegions.length > 0 ? (
//               <div className="flex flex-wrap gap-2">
//                 {profileData.assignedRegions.map((region, index) => (
//                   <span
//                     key={index}
//                     className="inline-flex items-center px-4 py-2 rounded-full text-sm font-bold bg-gradient-to-r from-cyan-100 to-blue-100 dark:from-cyan-900/30 dark:to-blue-900/30 text-cyan-800 dark:text-cyan-300 border-2 border-cyan-300 dark:border-cyan-700 shadow-sm hover:shadow-md transition-shadow"
//                   >
//                     <svg
//                       className="w-4 h-4 mr-1.5"
//                       fill="currentColor"
//                       viewBox="0 0 20 20"
//                     >
//                       <path
//                         fillRule="evenodd"
//                         d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
//                         clipRule="evenodd"
//                       />
//                     </svg>
//                     {region}
//                   </span>
//                 ))}
//               </div>
//             ) : (
//               <p className="text-gray-500 dark:text-gray-400 italic text-center py-8">
//                 No regions assigned
//               </p>
//             )}
//           </div>
//         </div>

//         {/* Account Details */}
//         <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow">
//           <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-4 border-b-2 border-amber-500 dark:border-amber-400 pb-3 flex items-center">
//             <svg
//               className="w-6 h-6 mr-2 text-amber-600 dark:text-amber-400"
//               fill="none"
//               viewBox="0 0 24 24"
//               stroke="currentColor"
//               strokeWidth={2}
//             >
//               <path
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
//               />
//             </svg>
//             Account Details
//           </h2>
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//             <div>
//               <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                 Account Created
//               </label>
//               <p className="text-gray-900 dark:text-gray-100 mt-2 text-lg font-medium">
//                 {profileData.createdAt
//                   ? new Date(profileData.createdAt).toLocaleDateString(
//                       "en-US",
//                       {
//                         year: "numeric",
//                         month: "long",
//                         day: "numeric"
//                       }
//                     )
//                   : "N/A"}
//               </p>
//             </div>
//             <div>
//               <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                 Last Updated
//               </label>
//               <p className="text-gray-900 dark:text-gray-100 mt-2 text-lg font-medium">
//                 {profileData.updatedAt
//                   ? new Date(profileData.updatedAt).toLocaleDateString(
//                       "en-US",
//                       {
//                         year: "numeric",
//                         month: "long",
//                         day: "numeric"
//                       }
//                     )
//                   : "N/A"}
//               </p>
//             </div>
//             <div>
//               <label className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
//                 Email Verified
//               </label>
//               <p className="text-gray-900 dark:text-gray-100 mt-2 text-lg font-medium">
//                 {profileData.isEmailVerified ? (
//                   <span className="inline-flex items-center px-3 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 font-bold ring-2 ring-green-500/30">
//                     <svg
//                       className="w-5 h-5 mr-1"
//                       fill="currentColor"
//                       viewBox="0 0 20 20"
//                     >
//                       <path
//                         fillRule="evenodd"
//                         d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
//                         clipRule="evenodd"
//                       />
//                     </svg>
//                     Verified
//                   </span>
//                 ) : (
//                   <span className="inline-flex items-center px-3 py-1 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 font-bold ring-2 ring-red-500/30">
//                     <svg
//                       className="w-5 h-5 mr-1"
//                       fill="currentColor"
//                       viewBox="0 0 20 20"
//                     >
//                       <path
//                         fillRule="evenodd"
//                         d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
//                         clipRule="evenodd"
//                       />
//                     </svg>
//                     Not Verified
//                   </span>
//                 )}
//               </p>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default UserProfile;

import React, { useEffect, useState, useCallback } from "react";
import { useAppSelector, useAppDispatch } from "../store";
import { updateUser } from "../store/slices/authSlice";
import { getCurrentUserProfile } from "../services/apiService";
import type { User } from "../types/auth.types";

interface StatCardProps {
  label: string;
  value: string | number;
  color: string;
  icon: React.ReactNode;
}

interface InfoFieldProps {
  label: string;
  value: string | undefined;
  className?: string;
  icon: React.ReactNode;
}

interface SectionHeaderProps {
  title: string;
  color: string;
  icon: React.ReactNode;
}

const UserProfile: React.FC = () => {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<User | null>(user);
  const [activeTab, setActiveTab] = useState("overview");
  const [refreshSuccess, setRefreshSuccess] = useState(false);

  // Sync profileData with user from Redux first (immediate render)
  useEffect(() => {
    if (user) {
      console.log("🔄 Syncing profile with Redux store:", user);
      console.log("📊 User data fields:", {
        isActive: user.isActive,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        lastLogin: user.lastLogin,
        department: user.department,
        officeLocation: user.officeLocation
      });
      setProfileData(user);
    }
  }, [user]);

  // Fetch fresh profile data from backend (optional refresh)
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    // If user already exists in Redux, don't block rendering
    if (user) {
      console.log("✅ User data already available from Redux");
      return;
    }

    let cancelled = false;

    const loadProfile = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log("🔄 Fetching fresh profile data from backend...");
        const freshData = await getCurrentUserProfile();

        if (!cancelled) {
          console.log("✅ Profile data loaded:", freshData);
          setProfileData(freshData);
          // Update Redux store with fresh data
          dispatch(updateUser(freshData));
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error("❌ Failed to load profile:", err);
          setError(err.message || "Failed to load profile");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    // Only fetch if no user data in Redux
    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user, dispatch]);

  // Manual refresh handler
  const handleRefresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setRefreshSuccess(false);

      console.log("🔄 Manually refreshing profile data...");
      const freshData = await getCurrentUserProfile();

      console.log("✅ Profile refreshed:", freshData);
      console.log("📊 Fresh data fields:", {
        isActive: freshData.isActive,
        status: freshData.status,
        createdAt: freshData.createdAt,
        updatedAt: freshData.updatedAt,
        lastLogin: freshData.lastLogin,
        department: freshData.department,
        officeLocation: freshData.officeLocation
      });
      setProfileData(freshData);
      dispatch(updateUser(freshData));
      setRefreshSuccess(true);

      // Hide success message after 3 seconds
      setTimeout(() => setRefreshSuccess(false), 3000);
    } catch (err: any) {
      console.error("❌ Failed to refresh profile:", err);
      setError(err.message || "Failed to refresh profile");
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  // Helper function to safely get user display name
  const getUserDisplayName = (): string => {
    return profileData?.name || profileData?.username || "User";
  };

  // Helper function to safely get role display
  const getRoleDisplay = (): string => {
    return profileData?.role || "User";
  };

  // Helper function to safely get status
  const getStatusDisplay = (): string => {
    // First check the isActive boolean field (primary source)
    if (profileData?.isActive !== undefined) {
      return profileData.isActive ? "Active" : "Inactive";
    }
    // Fallback to status string field
    if (profileData?.status) return profileData.status;
    return "Unknown";
  };

  // Helper function to safely format dates
  const formatDate = (
    date: string | number | Date | undefined | null,
    format: "date" | "datetime" = "date"
  ): string => {
    if (!date) return "N/A";
    try {
      const dateObj = new Date(date);
      // Check if date is valid
      if (isNaN(dateObj.getTime())) return "N/A";

      if (format === "datetime") {
        return dateObj.toLocaleString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true
        });
      }
      return dateObj.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
      });
    } catch {
      return "N/A";
    }
  };

  const formatDateShort = (
    date: string | number | Date | undefined | null
  ): string => {
    if (!date) return "N/A";
    try {
      const dateObj = new Date(date);
      // Check if date is valid
      if (isNaN(dateObj.getTime())) return "N/A";

      return dateObj.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric"
      });
    } catch {
      return "N/A";
    }
  };

  // Icon components
  const CalendarIcon = () => (
    <svg
      className="w-6 h-6"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  );

  const ShieldIcon = () => (
    <svg
      className="w-6 h-6"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
      />
    </svg>
  );

  const GlobeIcon = () => (
    <svg
      className="w-6 h-6"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20H7m6-4h6 2a2 2 0 002-2v-2.5a2.5 2.5 0 00-5 0v2.5a2 2 0 01-2 2 2 2 0 01-2-2v-2.5a2.5 2.5 0 00-5 0v2.5a2 2 0 002 2z"
      />
    </svg>
  );

  const MailIcon = () => (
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
        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
      />
    </svg>
  );

  const PhoneIcon = () => (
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
        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
      />
    </svg>
  );

  const MapPinIcon = () => (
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
        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
      />
    </svg>
  );

  const BriefcaseIcon = () => (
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
        d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
      />
    </svg>
  );

  const DownloadIcon = () => (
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
        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
      />
    </svg>
  );

  const StatCard: React.FC<StatCardProps> = ({ icon, label, value, color }) => (
    <div
      className={`bg-gradient-to-br ${color} rounded-xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium opacity-90">{label}</p>
          <p className="text-2xl font-bold mt-2">{value}</p>
        </div>
        <div className="p-3 bg-white bg-opacity-20 rounded-lg backdrop-blur-sm">
          {icon}
        </div>
      </div>
    </div>
  );

  const InfoField: React.FC<InfoFieldProps> = ({
    icon,
    label,
    value,
    className = ""
  }) => (
    <div className={`flex items-start space-x-4 ${className}`}>
      <div className="flex-shrink-0">
        <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
          <div className="text-blue-600 dark:text-blue-400">{icon}</div>
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          {label}
        </p>
        <p className="text-gray-900 dark:text-gray-100 font-semibold mt-1 break-all">
          {value || "N/A"}
        </p>
      </div>
    </div>
  );

  const SectionHeader: React.FC<SectionHeaderProps> = ({
    icon,
    title,
    color
  }) => (
    <div
      className={`flex items-center space-x-3 mb-6 pb-4 border-b-2 ${color}`}
    >
      <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg text-white">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
        {title}
      </h3>
    </div>
  );

  if (loading && !profileData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 pt-20 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <svg
              className="h-12 w-12 text-red-500 dark:text-red-400 mx-auto mb-4"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Failed to Load Profile
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {error || "Unknown error"}
            </p>
            <button
              onClick={handleRefresh}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 pt-20 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <div className="mb-8">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 shadow-2xl">
            <div
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage:
                  "linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px)",
                backgroundSize: "20px 20px"
              }}
            />

            <div className="relative px-8 py-12">
              <div className="flex items-start justify-between flex-col md:flex-row gap-6">
                <div className="flex items-center space-x-6">
                  <div className="w-20 h-20 rounded-full bg-white shadow-xl flex items-center justify-center text-2xl font-bold text-blue-600">
                    {getUserDisplayName().charAt(0)?.toUpperCase() || "U"}
                  </div>
                  <div>
                    <h1 className="text-4xl font-bold text-white">
                      {getUserDisplayName()}
                    </h1>
                    <p className="text-blue-100 mt-1">
                      @{profileData?.username || "user"}
                    </p>
                    <div className="flex items-center space-x-3 mt-3 flex-wrap gap-2">
                      <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-white bg-opacity-20 text-white text-sm font-semibold backdrop-blur-sm border border-white border-opacity-30">
                        <span
                          className={`w-2 h-2 ${
                            getStatusDisplay() === "Active"
                              ? "bg-green-400"
                              : "bg-red-400"
                          } rounded-full mr-2`}
                        ></span>
                        {getStatusDisplay()}
                      </span>
                      <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-white bg-opacity-10 text-blue-100 text-sm font-semibold backdrop-blur-sm border border-white border-opacity-20">
                        {getRoleDisplay()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    onClick={handleRefresh}
                    disabled={loading}
                    className="inline-flex items-center px-6 py-2.5 rounded-lg bg-white hover:bg-blue-50 text-blue-600 font-semibold shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                  >
                    <svg
                      className={`w-4 h-4 mr-2 ${
                        loading ? "animate-spin" : ""
                      }`}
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
                    {loading ? "Refreshing" : "Refresh"}
                  </button>
                  <button className="inline-flex items-center px-6 py-2.5 rounded-lg bg-white bg-opacity-10 hover:bg-opacity-20 text-white font-semibold backdrop-blur-sm border border-white border-opacity-20 transition-all duration-300">
                    <DownloadIcon />
                    <span className="ml-2">Export</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard
            icon={<CalendarIcon />}
            label="Member Since"
            value={
              profileData?.createdAt
                ? formatDateShort(profileData.createdAt)
                : "N/A"
            }
            color="from-blue-500 to-blue-600"
          />
          <StatCard
            icon={<ShieldIcon />}
            label="Verification Status"
            value={profileData?.isEmailVerified ? "Verified" : "Pending"}
            color="from-green-500 to-emerald-600"
          />
          <StatCard
            icon={<GlobeIcon />}
            label="Assigned Regions"
            value={profileData?.assignedRegions?.length || 0}
            color="from-purple-500 to-indigo-600"
          />
        </div>

        {/* Tab Navigation */}
        <div className="mb-6 flex space-x-1 bg-white dark:bg-gray-800 rounded-xl p-1 shadow-lg overflow-x-auto">
          {["overview", "contact", "work", "security"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all duration-300 capitalize whitespace-nowrap ${
                activeTab === tab
                  ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-center">
              <svg
                className="h-5 w-5 text-yellow-500 dark:text-yellow-400 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-yellow-700 dark:text-yellow-300 text-sm">
                {error} (Showing cached data)
              </span>
            </div>
          </div>
        )}

        {/* Success Message */}
        {refreshSuccess && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 animate-fade-in">
            <div className="flex items-center">
              <svg
                className="h-5 w-5 text-green-500 dark:text-green-400 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-green-700 dark:text-green-300 text-sm font-medium">
                Profile data refreshed successfully!
              </span>
            </div>
          </div>
        )}

        {/* Content Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Overview Tab */}
            {activeTab === "overview" && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 border border-gray-200 dark:border-gray-700">
                <SectionHeader
                  icon={<BriefcaseIcon />}
                  title="Profile Overview"
                  color="border-blue-300 dark:border-blue-600"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-4">
                      Personal Details
                    </h4>
                    <div className="space-y-5">
                      <InfoField
                        icon={<MailIcon />}
                        label="Email Address"
                        value={profileData?.email}
                      />
                      <InfoField
                        icon={<PhoneIcon />}
                        label="Phone Number"
                        value={profileData?.phoneNumber || profileData?.phone}
                      />
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                            <div className="text-blue-600 dark:text-blue-400">
                              <ShieldIcon />
                            </div>
                          </div>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            User ID
                          </p>
                          <p className="text-gray-900 dark:text-gray-100 font-mono text-sm font-semibold mt-1 bg-gray-100 dark:bg-gray-700 px-3 py-2 rounded-lg inline-block">
                            {profileData?.id || "N/A"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-4">
                      Account Status
                    </h4>
                    <div className="space-y-5">
                      <div
                        className={`p-4 rounded-lg border ${
                          profileData?.isActive
                            ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
                            : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800"
                        }`}
                      >
                        <p
                          className={`text-sm font-medium ${
                            profileData?.isActive
                              ? "text-green-700 dark:text-green-400"
                              : "text-red-700 dark:text-red-400"
                          }`}
                        >
                          {profileData?.isActive
                            ? "✓ Active Account"
                            : "✗ Inactive Account"}
                        </p>
                        <p
                          className={`text-xs mt-1 ${
                            profileData?.isActive
                              ? "text-green-600 dark:text-green-300"
                              : "text-red-600 dark:text-red-300"
                          }`}
                        >
                          {profileData?.isActive
                            ? "Your account is in good standing"
                            : "Your account requires attention"}
                        </p>
                      </div>
                      <div
                        className={`p-4 rounded-lg border ${
                          profileData?.isEmailVerified
                            ? "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                            : "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800"
                        }`}
                      >
                        <p
                          className={`text-sm font-medium ${
                            profileData?.isEmailVerified
                              ? "text-blue-700 dark:text-blue-400"
                              : "text-amber-700 dark:text-amber-400"
                          }`}
                        >
                          {profileData?.isEmailVerified
                            ? "✓ Email Verified"
                            : "⚠ Email Not Verified"}
                        </p>
                        <p
                          className={`text-xs mt-1 ${
                            profileData?.isEmailVerified
                              ? "text-blue-600 dark:text-blue-300"
                              : "text-amber-600 dark:text-amber-300"
                          }`}
                        >
                          Last{" "}
                          {profileData?.isEmailVerified ? "verified" : "check"}{" "}
                          on {formatDate(profileData?.updatedAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Contact Tab */}
            {activeTab === "contact" && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 border border-gray-200 dark:border-gray-700">
                <SectionHeader
                  icon={<MailIcon />}
                  title="Contact Information"
                  color="border-blue-300 dark:border-blue-600"
                />
                <div className="space-y-6">
                  <InfoField
                    icon={<MailIcon />}
                    label="Email Address"
                    value={profileData?.email}
                    className="pb-6 border-b border-gray-200 dark:border-gray-700"
                  />
                  <InfoField
                    icon={<PhoneIcon />}
                    label="Phone Number"
                    value={profileData?.phoneNumber || profileData?.phone}
                    className="pb-6 border-b border-gray-200 dark:border-gray-700"
                  />
                  <div>
                    <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-4">
                      Address
                    </h4>
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0">
                        <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                          <div className="text-blue-600 dark:text-blue-400">
                            <MapPinIcon />
                          </div>
                        </div>
                      </div>
                      <div>
                        <p className="text-gray-900 dark:text-gray-100 font-semibold">
                          {profileData?.address?.street ||
                            profileData?.street ||
                            "N/A"}
                        </p>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                          {profileData?.address?.city ||
                            profileData?.city ||
                            "N/A"}
                          ,{" "}
                          {profileData?.address?.state ||
                            profileData?.state ||
                            "N/A"}{" "}
                          {profileData?.address?.pincode ||
                            profileData?.pincode ||
                            ""}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Work Tab */}
            {activeTab === "work" && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 border border-gray-200 dark:border-gray-700">
                <SectionHeader
                  icon={<BriefcaseIcon />}
                  title="Work Information"
                  color="border-blue-300 dark:border-blue-600"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-5">
                    <InfoField
                      icon={<BriefcaseIcon />}
                      label="Role"
                      value={profileData?.role}
                    />
                    <InfoField
                      icon={<BriefcaseIcon />}
                      label="Department"
                      value={profileData?.department}
                    />
                    {profileData?.createdByName && (
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                            <div className="text-blue-600 dark:text-blue-400">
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
                                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                />
                              </svg>
                            </div>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Created By
                          </p>
                          <p className="text-gray-900 dark:text-gray-100 font-semibold mt-1">
                            {profileData.createdByName}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-5">
                    <InfoField
                      icon={<MapPinIcon />}
                      label="Office Location"
                      value={profileData?.officeLocation}
                    />
                    <div className="flex items-start space-x-4 pt-2">
                      <div className="flex-shrink-0">
                        <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                          <div className="text-blue-600 dark:text-blue-400">
                            <CalendarIcon />
                          </div>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Last Login
                        </p>
                        <p className="text-gray-900 dark:text-gray-100 font-semibold mt-1 text-sm">
                          {formatDate(profileData?.lastLogin, "datetime")}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Security Tab */}
            {activeTab === "security" && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 border border-gray-200 dark:border-gray-700">
                <SectionHeader
                  icon={<ShieldIcon />}
                  title="Security & Verification"
                  color="border-blue-300 dark:border-blue-600"
                />
                <div className="space-y-4">
                  <div
                    className={`p-5 rounded-lg border flex items-start justify-between ${
                      profileData?.isEmailVerified
                        ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
                        : "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800"
                    }`}
                  >
                    <div>
                      <h4
                        className={`font-semibold ${
                          profileData?.isEmailVerified
                            ? "text-green-900 dark:text-green-100"
                            : "text-amber-900 dark:text-amber-100"
                        }`}
                      >
                        Email Verification
                      </h4>
                      <p
                        className={`text-sm mt-1 ${
                          profileData?.isEmailVerified
                            ? "text-green-700 dark:text-green-300"
                            : "text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {profileData?.isEmailVerified
                          ? "Your email has been verified"
                          : "Email verification pending"}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                        profileData?.isEmailVerified
                          ? "bg-green-200 dark:bg-green-700 text-green-800 dark:text-green-100"
                          : "bg-amber-200 dark:bg-amber-700 text-amber-800 dark:text-amber-100"
                      }`}
                    >
                      {profileData?.isEmailVerified
                        ? "✓ Verified"
                        : "⏳ Pending"}
                    </span>
                  </div>
                  <div className="p-5 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <h4 className="font-semibold text-blue-900 dark:text-blue-100">
                      Two-Factor Authentication
                    </h4>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                      Not enabled
                    </p>
                    <button className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
                      Enable 2FA
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Assigned Regions */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <SectionHeader
                icon={<GlobeIcon />}
                title="Assigned Regions"
                color="border-purple-300 dark:border-purple-600"
              />
              <div className="flex flex-wrap gap-2">
                {profileData?.assignedRegions &&
                profileData.assignedRegions.length > 0 ? (
                  profileData.assignedRegions.map((region, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center px-3 py-1.5 rounded-full bg-gradient-to-r from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-300 dark:border-purple-700"
                    >
                      <span className="w-1.5 h-1.5 bg-purple-500 rounded-full mr-2"></span>
                      {region}
                    </span>
                  ))
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 italic text-center py-4 w-full">
                    No regions assigned
                  </p>
                )}
              </div>
            </div>

            {/* Account Timeline */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <SectionHeader
                icon={<CalendarIcon />}
                title="Account Timeline"
                color="border-amber-300 dark:border-amber-600"
              />
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2.5 flex-shrink-0"></div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      Created
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(profileData?.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-2.5 flex-shrink-0"></div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      Last Updated
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(profileData?.updatedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-2.5 flex-shrink-0"></div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      Last Login
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(profileData?.lastLogin)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">
                Quick Actions
              </h3>
              <div className="space-y-3">
                <button className="w-full px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/40 font-semibold transition-colors text-sm border border-blue-200 dark:border-blue-800">
                  Edit Profile
                </button>
                <button className="w-full px-4 py-2.5 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/40 font-semibold transition-colors text-sm border border-purple-200 dark:border-purple-800">
                  Change Password
                </button>
                <button className="w-full px-4 py-2.5 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 font-semibold transition-colors text-sm border border-amber-200 dark:border-amber-800">
                  Activity Log
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
