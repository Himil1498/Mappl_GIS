import { toast, ToastOptions } from 'react-toastify';

/**
 * Centralized Toast Notification Utility
 * Provides consistent toast notifications across the application
 */

const defaultOptions: ToastOptions = {
  position: 'top-right',
  autoClose: 4000,
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
  progress: undefined,
};

export const showToast = {
  /**
   * Show success notification
   */
  success: (message: string, options?: ToastOptions) => {
    toast.success(message, { ...defaultOptions, ...options });
  },

  /**
   * Show error notification
   */
  error: (message: string, options?: ToastOptions) => {
    toast.error(message, { ...defaultOptions, autoClose: 5000, ...options });
  },

  /**
   * Show warning notification
   */
  warning: (message: string, options?: ToastOptions) => {
    toast.warning(message, { ...defaultOptions, ...options });
  },

  /**
   * Show info notification
   */
  info: (message: string, options?: ToastOptions) => {
    toast.info(message, { ...defaultOptions, ...options });
  },

  /**
   * Show loading notification (returns toast id for updates)
   */
  loading: (message: string) => {
    return toast.loading(message, defaultOptions);
  },

  /**
   * Update existing toast
   */
  update: (toastId: any, message: string, type: 'success' | 'error' | 'warning' | 'info') => {
    toast.update(toastId, {
      render: message,
      type: type,
      isLoading: false,
      autoClose: 4000,
      ...defaultOptions,
    });
  },

  /**
   * Dismiss specific toast
   */
  dismiss: (toastId?: any) => {
    toast.dismiss(toastId);
  },

  /**
   * Dismiss all toasts
   */
  dismissAll: () => {
    toast.dismiss();
  },
};

// Predefined toast messages for common operations
export const toastMessages = {
  // User Management
  user: {
    created: 'User created successfully!',
    updated: 'User updated successfully!',
    deleted: 'User deleted successfully!',
    activated: 'User activated successfully!',
    deactivated: 'User deactivated successfully!',
    passwordChanged: 'Password changed successfully!',
    bulkDeleted: (count: number) => `${count} user(s) deleted successfully!`,
    bulkUpdated: (count: number) => `${count} user(s) updated successfully!`,
    importSuccess: (count: number) => `${count} user(s) imported successfully!`,
    exportSuccess: 'Users exported successfully!',
  },

  // Audit Logs
  auditLog: {
    deleted: 'Audit log deleted successfully!',
    bulkDeleted: (count: number) => `${count} audit log(s) deleted successfully!`,
    allDeleted: 'All audit logs deleted successfully!',
    exported: 'Audit logs exported successfully!',
  },

  // Region Management
  region: {
    requestSubmitted: 'Region request submitted successfully!',
    requestApproved: 'Region request approved!',
    requestRejected: 'Region request rejected!',
    assigned: 'Region assigned successfully!',
    unassigned: 'Region unassigned successfully!',
  },

  // Access Management
  access: {
    bulkAssigned: (count: number) => `Access granted to ${count} user(s) successfully!`,
    temporaryGranted: 'Temporary access granted successfully!',
    temporaryRevoked: 'Temporary access revoked successfully!',
    temporaryExpired: 'Your temporary access has expired!',
  },

  // Infrastructure
  infrastructure: {
    created: 'Infrastructure item created successfully!',
    updated: 'Infrastructure item updated successfully!',
    deleted: 'Infrastructure item deleted successfully!',
    bulkDeleted: (count: number) => `${count} infrastructure item(s) deleted successfully!`,
    imported: (count: number) => `${count} infrastructure item(s) imported successfully!`,
    exported: 'Infrastructure items exported successfully!',
  },

  // GIS Data Hub
  gisData: {
    saved: 'Data saved successfully!',
    deleted: 'Data deleted successfully!',
    bulkDeleted: (count: number, type: string) => `${count} ${type} record(s) deleted successfully!`,
    exported: 'Data exported successfully!',
    imported: 'Data imported successfully!',
  },

  // Map Tools
  map: {
    measurementSaved: 'Measurement saved successfully!',
    polygonSaved: 'Polygon saved successfully!',
    circleSaved: 'Circle saved successfully!',
    sectorSaved: 'RF Sector saved successfully!',
    elevationSaved: 'Elevation profile saved successfully!',
    deleted: 'Item deleted successfully!',
  },

  // Authentication
  auth: {
    loginSuccess: 'Welcome back!',
    logoutSuccess: 'Logged out successfully!',
    sessionExpired: 'Your session has expired. Please login again.',
    passwordResetSent: 'Password reset link sent to your email!',
    passwordReset: 'Password reset successfully!',
    unauthorized: 'You do not have permission to perform this action.',
  },

  // Profile
  profile: {
    updated: 'Profile updated successfully!',
    photoUploaded: 'Profile photo uploaded successfully!',
    settingsSaved: 'Settings saved successfully!',
  },

  // General
  general: {
    saved: 'Saved successfully!',
    deleted: 'Deleted successfully!',
    updated: 'Updated successfully!',
    copied: 'Copied to clipboard!',
    uploadSuccess: 'File uploaded successfully!',
    downloadSuccess: 'File downloaded successfully!',
  },

  // Errors
  error: {
    general: 'An error occurred. Please try again.',
    network: 'Network error. Please check your connection.',
    server: 'Server error. Please try again later.',
    validation: 'Please check your input and try again.',
    notFound: 'Resource not found.',
    unauthorized: 'You are not authorized to perform this action.',
    forbidden: 'Access denied.',
    timeout: 'Request timed out. Please try again.',
  },
};
