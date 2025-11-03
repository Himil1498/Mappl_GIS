// /**
//  * Password Reset Requests Page
//  * Admin page to view and manage password reset requests from users
//  */

// import React, { useState, useEffect } from "react";
// import {
//   getAllPasswordResetRequests,
//   approvePasswordResetRequest,
//   rejectPasswordResetRequest,
//   deletePasswordResetRequest,
//   type PasswordResetRequest
// } from "../../services/passwordResetRequestService";

// export const PasswordResetRequests: React.FC = () => {
//   const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
//   const [filteredRequests, setFilteredRequests] = useState<
//     PasswordResetRequest[]
//   >([]);
//   const [isLoading, setIsLoading] = useState(true);
//   const [statusFilter, setStatusFilter] = useState<string>("pending");
//   const [selectedRequest, setSelectedRequest] =
//     useState<PasswordResetRequest | null>(null);
//   const [showApproveModal, setShowApproveModal] = useState(false);
//   const [showRejectModal, setShowRejectModal] = useState(false);
//   const [newPassword, setNewPassword] = useState("");
//   const [confirmPassword, setConfirmPassword] = useState("");
//   const [reviewNote, setReviewNote] = useState("");
//   const [isProcessing, setIsProcessing] = useState(false);

//   // Fetch requests
//   const fetchRequests = async () => {
//     try {
//       setIsLoading(true);
//       const data = await getAllPasswordResetRequests("all");
//       setRequests(data);
//     } catch (error) {
//       console.error("Error fetching requests:", error);
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchRequests();
//   }, []);

//   // Filter requests
//   useEffect(() => {
//     if (statusFilter === "all") {
//       setFilteredRequests(requests);
//     } else {
//       setFilteredRequests(requests.filter((r) => r.status === statusFilter));
//     }
//   }, [statusFilter, requests]);

//   const handleApprove = (request: PasswordResetRequest) => {
//     setSelectedRequest(request);
//     setNewPassword("");
//     setConfirmPassword("");
//     setReviewNote("");
//     setShowApproveModal(true);
//   };

//   const handleReject = (request: PasswordResetRequest) => {
//     setSelectedRequest(request);
//     setReviewNote("");
//     setShowRejectModal(true);
//   };

//   const handleSubmitApprove = async () => {
//     if (!selectedRequest) return;

//     if (newPassword.length < 6) {
//       alert("Password must be at least 6 characters");
//       return;
//     }

//     if (newPassword !== confirmPassword) {
//       alert("Passwords do not match");
//       return;
//     }

//     try {
//       setIsProcessing(true);
//       await approvePasswordResetRequest(
//         selectedRequest.id,
//         newPassword,
//         reviewNote
//       );
//       alert(
//         "Password reset request approved! User will receive an email with the new password."
//       );
//       setShowApproveModal(false);
//       fetchRequests();
//     } catch (error) {
//       console.error("Error approving request:", error);
//       alert("Failed to approve request. Please try again.");
//     } finally {
//       setIsProcessing(false);
//     }
//   };

//   const handleSubmitReject = async () => {
//     if (!selectedRequest) return;

//     try {
//       setIsProcessing(true);
//       await rejectPasswordResetRequest(selectedRequest.id, reviewNote);
//       alert("Password reset request rejected.");
//       setShowRejectModal(false);
//       fetchRequests();
//     } catch (error) {
//       console.error("Error rejecting request:", error);
//       alert("Failed to reject request. Please try again.");
//     } finally {
//       setIsProcessing(false);
//     }
//   };

//   const handleDelete = async (id: number) => {
//     if (!window.confirm("Are you sure you want to delete this request?"))
//       return;

//     try {
//       await deletePasswordResetRequest(id);
//       fetchRequests();
//     } catch (error) {
//       console.error("Error deleting request:", error);
//       alert("Failed to delete request.");
//     }
//   };

//   const getStatusBadge = (status: string) => {
//     switch (status) {
//       case "pending":
//         return (
//           <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
//             Pending
//           </span>
//         );
//       case "approved":
//         return (
//           <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
//             Approved
//           </span>
//         );
//       case "completed":
//         return (
//           <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
//             Completed
//           </span>
//         );
//       case "rejected":
//         return (
//           <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
//             Rejected
//           </span>
//         );
//       default:
//         return (
//           <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200">
//             {status}
//           </span>
//         );
//     }
//   };

//   const formatDate = (dateString: string) => {
//     return new Date(dateString).toLocaleString();
//   };

//   const generateRandomPassword = () => {
//     const length = 12;
//     const charset =
//       "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
//     let password = "";
//     for (let i = 0; i < length; i++) {
//       password += charset.charAt(Math.floor(Math.random() * charset.length));
//     }
//     setNewPassword(password);
//     setConfirmPassword(password);
//   };

//   return (
//     <div className="p-6">
//       {/* Header */}
//       <div className="mb-6">
//         <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
//           🔐 Password Reset Requests
//         </h1>
//         <p className="text-gray-600 dark:text-gray-400">
//           Review and manage password reset requests from users
//         </p>
//       </div>

//       {/* Filter Tabs */}
//       <div className="mb-6 flex space-x-2 border-b border-gray-200 dark:border-gray-700">
//         {[
//           {
//             value: "pending",
//             label: "Pending",
//             count: requests.filter((r) => r.status === "pending").length
//           },
//           {
//             value: "completed",
//             label: "Completed",
//             count: requests.filter((r) => r.status === "completed").length
//           },
//           {
//             value: "rejected",
//             label: "Rejected",
//             count: requests.filter((r) => r.status === "rejected").length
//           },
//           { value: "all", label: "All", count: requests.length }
//         ].map((filter) => (
//           <button
//             key={filter.value}
//             onClick={() => setStatusFilter(filter.value)}
//             className={`px-4 py-2 font-semibold text-sm transition-colors border-b-2 ${
//               statusFilter === filter.value
//                 ? "border-blue-600 text-blue-600 dark:text-blue-400"
//                 : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
//             }`}
//           >
//             {filter.label}
//             <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-gray-200 dark:bg-gray-700">
//               {filter.count}
//             </span>
//           </button>
//         ))}
//       </div>

//       {/* Loading State */}
//       {isLoading && (
//         <div className="flex justify-center py-12">
//           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
//         </div>
//       )}

//       {/* Requests List */}
//       {!isLoading && (
//         <div className="space-y-4">
//           {filteredRequests.length === 0 ? (
//             <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
//               <svg
//                 className="mx-auto h-12 w-12 text-gray-400"
//                 fill="none"
//                 viewBox="0 0 24 24"
//                 stroke="currentColor"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   strokeWidth={2}
//                   d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
//                 />
//               </svg>
//               <p className="mt-2 text-gray-600 dark:text-gray-400">
//                 No requests found
//               </p>
//             </div>
//           ) : (
//             filteredRequests.map((request) => (
//               <div
//                 key={request.id}
//                 className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow"
//               >
//                 <div className="flex items-start justify-between">
//                   {/* Left Side - Request Info */}
//                   <div className="flex-1">
//                     <div className="flex items-center space-x-3 mb-3">
//                       <div className="text-3xl">
//                         {request.user_id ? "👤" : "❓"}
//                       </div>
//                       <div>
//                         <h3 className="text-lg font-bold text-gray-900 dark:text-white">
//                           {request.full_name ||
//                             request.username ||
//                             request.username_or_email}
//                         </h3>
//                         <p className="text-sm text-gray-600 dark:text-gray-400">
//                           {request.email || request.username_or_email}
//                         </p>
//                       </div>
//                       {getStatusBadge(request.status)}
//                     </div>

//                     <div className="space-y-2 text-sm">
//                       {request.reason && (
//                         <div>
//                           <span className="font-semibold text-gray-700 dark:text-gray-300">
//                             Reason:
//                           </span>
//                           <p className="text-gray-600 dark:text-gray-400 mt-1">
//                             {request.reason}
//                           </p>
//                         </div>
//                       )}

//                       <div className="grid grid-cols-2 gap-4">
//                         <div>
//                           <span className="font-semibold text-gray-700 dark:text-gray-300">
//                             Requested:
//                           </span>
//                           <p className="text-gray-600 dark:text-gray-400">
//                             {formatDate(request.requested_at)}
//                           </p>
//                         </div>
//                         {request.ip_address && (
//                           <div>
//                             <span className="font-semibold text-gray-700 dark:text-gray-300">
//                               IP Address:
//                             </span>
//                             <p className="text-gray-600 dark:text-gray-400">
//                               {request.ip_address}
//                             </p>
//                           </div>
//                         )}
//                       </div>

//                       {request.reviewed_by && (
//                         <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
//                           <span className="font-semibold text-gray-700 dark:text-gray-300">
//                             Reviewed by:
//                           </span>
//                           <p className="text-gray-600 dark:text-gray-400">
//                             {request.reviewer_name} on{" "}
//                             {formatDate(request.reviewed_at!)}
//                           </p>
//                           {request.review_note && (
//                             <p className="text-gray-600 dark:text-gray-400 mt-1 italic">
//                               Note: {request.review_note}
//                             </p>
//                           )}
//                         </div>
//                       )}
//                     </div>
//                   </div>

//                   {/* Right Side - Actions */}
//                   <div className="ml-6 flex flex-col space-y-2">
//                     {request.status === "pending" && (
//                       <>
//                         <button
//                           onClick={() => handleApprove(request)}
//                           className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors"
//                         >
//                           ✓ Approve
//                         </button>
//                         <button
//                           onClick={() => handleReject(request)}
//                           className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
//                         >
//                           ✕ Reject
//                         </button>
//                       </>
//                     )}
//                     <button
//                       onClick={() => handleDelete(request.id)}
//                       className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold rounded-lg transition-colors"
//                     >
//                       🗑️ Delete
//                     </button>
//                   </div>
//                 </div>
//               </div>
//             ))
//           )}
//         </div>
//       )}

//       {/* Approve Modal */}
//       {showApproveModal && selectedRequest && (
//         <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black bg-opacity-50">
//           <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
//             <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
//               Approve Password Reset
//             </h2>
//             <p className="text-gray-600 dark:text-gray-400 mb-6">
//               Set a new password for{" "}
//               <strong>
//                 {selectedRequest.full_name || selectedRequest.username_or_email}
//               </strong>
//             </p>

//             <div className="space-y-4">
//               {/* Generate Password Button */}
//               <button
//                 onClick={generateRandomPassword}
//                 type="button"
//                 className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors"
//               >
//                 🎲 Generate Secure Password
//               </button>

//               {/* New Password */}
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
//                   New Password *
//                 </label>
//                 <input
//                   type="text"
//                   value={newPassword}
//                   onChange={(e) => setNewPassword(e.target.value)}
//                   className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
//                   placeholder="Enter new password"
//                   required
//                 />
//               </div>

//               {/* Confirm Password */}
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
//                   Confirm Password *
//                 </label>
//                 <input
//                   type="text"
//                   value={confirmPassword}
//                   onChange={(e) => setConfirmPassword(e.target.value)}
//                   className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
//                   placeholder="Confirm new password"
//                   required
//                 />
//               </div>

//               {/* Note */}
//               <div>
//                 <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
//                   Note (Optional)
//                 </label>
//                 <textarea
//                   value={reviewNote}
//                   onChange={(e) => setReviewNote(e.target.value)}
//                   rows={3}
//                   className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
//                   placeholder="Add a note about this approval..."
//                 />
//               </div>
//             </div>

//             <div className="mt-6 flex space-x-3">
//               <button
//                 onClick={() => setShowApproveModal(false)}
//                 disabled={isProcessing}
//                 className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold rounded-lg transition-colors"
//               >
//                 Cancel
//               </button>
//               <button
//                 onClick={handleSubmitApprove}
//                 disabled={isProcessing}
//                 className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
//               >
//                 {isProcessing ? "Processing..." : "Approve & Send Email"}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Reject Modal */}
//       {showRejectModal && selectedRequest && (
//         <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black bg-opacity-50">
//           <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
//             <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
//               Reject Password Reset
//             </h2>
//             <p className="text-gray-600 dark:text-gray-400 mb-6">
//               Reject request from{" "}
//               <strong>
//                 {selectedRequest.full_name || selectedRequest.username_or_email}
//               </strong>
//             </p>

//             <div>
//               <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
//                 Reason for Rejection (Optional)
//               </label>
//               <textarea
//                 value={reviewNote}
//                 onChange={(e) => setReviewNote(e.target.value)}
//                 rows={4}
//                 className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
//                 placeholder="Explain why this request is being rejected..."
//               />
//             </div>

//             <div className="mt-6 flex space-x-3">
//               <button
//                 onClick={() => setShowRejectModal(false)}
//                 disabled={isProcessing}
//                 className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold rounded-lg transition-colors"
//               >
//                 Cancel
//               </button>
//               <button
//                 onClick={handleSubmitReject}
//                 disabled={isProcessing}
//                 className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
//               >
//                 {isProcessing ? "Processing..." : "Reject Request"}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };

// export default PasswordResetRequests;

/**
 * Password Reset Requests Page
 * Admin page to view and manage password reset requests from users
 */

import React, { useState, useEffect } from "react";
import {
  getAllPasswordResetRequests,
  approvePasswordResetRequest,
  rejectPasswordResetRequest,
  deletePasswordResetRequest,
  type PasswordResetRequest
} from "../../services/passwordResetRequestService";

export const PasswordResetRequests: React.FC = () => {
  const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<
    PasswordResetRequest[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [selectedRequest, setSelectedRequest] =
    useState<PasswordResetRequest | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteRequestId, setDeleteRequestId] = useState<number | null>(null);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageModalContent, setMessageModalContent] = useState({
    title: "",
    message: "",
    type: "success" as "success" | "error"
  });
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Show message dialog
  const showMessage = (
    title: string,
    message: string,
    type: "success" | "error" = "success"
  ) => {
    setMessageModalContent({ title, message, type });
    setShowMessageModal(true);
  };

  // Fetch requests
  const fetchRequests = async () => {
    try {
      setIsLoading(true);
      const data = await getAllPasswordResetRequests("all");
      setRequests(data);
    } catch (error) {
      console.error("Error fetching requests:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Filter requests
  useEffect(() => {
    if (statusFilter === "all") {
      setFilteredRequests(requests);
    } else {
      setFilteredRequests(requests.filter((r) => r.status === statusFilter));
    }
  }, [statusFilter, requests]);

  const handleApprove = (request: PasswordResetRequest) => {
    setSelectedRequest(request);
    setNewPassword("");
    setConfirmPassword("");
    setReviewNote("");
    setShowApproveModal(true);
  };

  const handleReject = (request: PasswordResetRequest) => {
    setSelectedRequest(request);
    setReviewNote("");
    setShowRejectModal(true);
  };

  const handleSubmitApprove = async () => {
    if (!selectedRequest) return;

    if (newPassword.length < 6) {
      showMessage(
        "Validation Error",
        "Password must be at least 6 characters",
        "error"
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      showMessage("Validation Error", "Passwords do not match", "error");
      return;
    }

    try {
      setIsProcessing(true);
      await approvePasswordResetRequest(
        selectedRequest.id,
        newPassword,
        reviewNote
      );
      setShowApproveModal(false);
      showMessage(
        "Success",
        "Password reset request approved! User will receive an email with the new password.",
        "success"
      );
      fetchRequests();
    } catch (error) {
      console.error("Error approving request:", error);
      showMessage(
        "Error",
        "Failed to approve request. Please try again.",
        "error"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmitReject = async () => {
    if (!selectedRequest) return;

    try {
      setIsProcessing(true);
      await rejectPasswordResetRequest(selectedRequest.id, reviewNote);
      setShowRejectModal(false);
      showMessage("Success", "Password reset request rejected.", "success");
      fetchRequests();
    } catch (error) {
      console.error("Error rejecting request:", error);
      showMessage(
        "Error",
        "Failed to reject request. Please try again.",
        "error"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleteRequestId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteRequestId) return;

    try {
      await deletePasswordResetRequest(deleteRequestId);
      setShowDeleteModal(false);
      fetchRequests();
    } catch (error) {
      console.error("Error deleting request:", error);
      setShowDeleteModal(false);
      showMessage("Error", "Failed to delete request.", "error");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
            Pending
          </span>
        );
      case "approved":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
            Approved
          </span>
        );
      case "completed":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
            Completed
          </span>
        );
      case "rejected":
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
            Rejected
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200">
            {status}
          </span>
        );
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const generateRandomPassword = () => {
    const length = 12;
    const charset =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    let password = "";
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    setNewPassword(password);
    setConfirmPassword(password);
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          🔐 Password Reset Requests
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Review and manage password reset requests from users
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex space-x-2 border-b border-gray-200 dark:border-gray-700">
        {[
          {
            value: "pending",
            label: "Pending",
            count: requests.filter((r) => r.status === "pending").length
          },
          {
            value: "completed",
            label: "Completed",
            count: requests.filter((r) => r.status === "completed").length
          },
          {
            value: "rejected",
            label: "Rejected",
            count: requests.filter((r) => r.status === "rejected").length
          },
          { value: "all", label: "All", count: requests.length }
        ].map((filter) => (
          <button
            key={filter.value}
            onClick={() => setStatusFilter(filter.value)}
            className={`px-4 py-2 font-semibold text-sm transition-colors border-b-2 ${
              statusFilter === filter.value
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            {filter.label}
            <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-gray-200 dark:bg-gray-700">
              {filter.count}
            </span>
          </button>
        ))}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      )}

      {/* Requests List */}
      {!isLoading && (
        <div className="space-y-4">
          {filteredRequests.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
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
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                No requests found
              </p>
            </div>
          ) : (
            filteredRequests.map((request) => (
              <div
                key={request.id}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between">
                  {/* Left Side - Request Info */}
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="text-3xl">
                        {request.user_id ? "👤" : "❓"}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                          {request.full_name ||
                            request.username ||
                            request.username_or_email}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {request.email || request.username_or_email}
                        </p>
                      </div>
                      {getStatusBadge(request.status)}
                    </div>

                    <div className="space-y-2 text-sm">
                      {request.reason && (
                        <div>
                          <span className="font-semibold text-gray-700 dark:text-gray-300">
                            Reason:
                          </span>
                          <p className="text-gray-600 dark:text-gray-400 mt-1">
                            {request.reason}
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="font-semibold text-gray-700 dark:text-gray-300">
                            Requested:
                          </span>
                          <p className="text-gray-600 dark:text-gray-400">
                            {formatDate(request.requested_at)}
                          </p>
                        </div>
                        {request.ip_address && (
                          <div>
                            <span className="font-semibold text-gray-700 dark:text-gray-300">
                              IP Address:
                            </span>
                            <p className="text-gray-600 dark:text-gray-400">
                              {request.ip_address}
                            </p>
                          </div>
                        )}
                      </div>

                      {request.reviewed_by && (
                        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                          <span className="font-semibold text-gray-700 dark:text-gray-300">
                            Reviewed by:
                          </span>
                          <p className="text-gray-600 dark:text-gray-400">
                            {request.reviewer_name} on{" "}
                            {formatDate(request.reviewed_at!)}
                          </p>
                          {request.review_note && (
                            <p className="text-gray-600 dark:text-gray-400 mt-1 italic">
                              Note: {request.review_note}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Side - Actions */}
                  <div className="ml-6 flex flex-col space-y-2">
                    {request.status === "pending" && (
                      <>
                        <button
                          onClick={() => handleApprove(request)}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors"
                        >
                          ✓ Approve
                        </button>
                        <button
                          onClick={() => handleReject(request)}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
                        >
                          ✕ Reject
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleDelete(request.id)}
                      className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold rounded-lg transition-colors"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Approve Modal */}
      {showApproveModal && selectedRequest && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Approve Password Reset
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Set a new password for{" "}
              <strong>
                {selectedRequest.full_name || selectedRequest.username_or_email}
              </strong>
            </p>

            <div className="space-y-4">
              {/* Generate Password Button */}
              <button
                onClick={generateRandomPassword}
                type="button"
                className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors"
              >
                🎲 Generate Secure Password
              </button>

              {/* New Password */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  New Password *
                </label>
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Enter new password"
                  required
                />
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Confirm Password *
                </label>
                <input
                  type="text"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Confirm new password"
                  required
                />
              </div>

              {/* Note */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Note (Optional)
                </label>
                <textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Add a note about this approval..."
                />
              </div>
            </div>

            <div className="mt-6 flex space-x-3">
              <button
                onClick={() => setShowApproveModal(false)}
                disabled={isProcessing}
                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitApprove}
                disabled={isProcessing}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
              >
                {isProcessing ? "Processing..." : "Approve & Send Email"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedRequest && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Reject Password Reset
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Reject request from{" "}
              <strong>
                {selectedRequest.full_name || selectedRequest.username_or_email}
              </strong>
            </p>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Reason for Rejection (Optional)
              </label>
              <textarea
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Explain why this request is being rejected..."
              />
            </div>

            <div className="mt-6 flex space-x-3">
              <button
                onClick={() => setShowRejectModal(false)}
                disabled={isProcessing}
                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitReject}
                disabled={isProcessing}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
              >
                {isProcessing ? "Processing..." : "Reject Request"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {showMessageModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center mb-4">
              {messageModalContent.type === "success" ? (
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center mr-4">
                  <svg
                    className="w-6 h-6 text-green-600 dark:text-green-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
              ) : (
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center mr-4">
                  <svg
                    className="w-6 h-6 text-red-600 dark:text-red-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </div>
              )}
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {messageModalContent.title}
              </h2>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {messageModalContent.message}
            </p>
            <button
              onClick={() => setShowMessageModal(false)}
              className={`w-full px-4 py-2 font-semibold rounded-lg transition-colors ${
                messageModalContent.type === "success"
                  ? "bg-green-600 hover:bg-green-700 text-white"
                  : "bg-red-600 hover:bg-red-700 text-white"
              }`}
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-yellow-100 dark:bg-yellow-900 flex items-center justify-center mr-4">
                <svg
                  className="w-6 h-6 text-yellow-600 dark:text-yellow-400"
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
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Confirm Delete
              </h2>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Are you sure you want to delete this password reset request? This
              action cannot be undone.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PasswordResetRequests;
