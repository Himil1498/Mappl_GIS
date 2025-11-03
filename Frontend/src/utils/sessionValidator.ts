/**
 * Session Validator
 * Utilities for validating and monitoring session status
 */

import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

interface SessionValidationResponse {
  success: boolean;
  valid: boolean;
  error?: string;
  sessionTerminated?: boolean;
  session?: {
    loginTime: string;
    lastActivity: string;
  };
}

/**
 * Validate current session with backend
 * @returns {Promise<boolean>} True if session is valid
 */
export async function validateSession(): Promise<boolean> {
  try {
    const token = sessionStorage.getItem('opti_connect_token');
    console.log('🔑 Session token exists:', !!token);

    if (!token) {
      console.log('❌ No token found, session invalid');
      return false;
    }

    console.log('📡 Making session validation request to:', `${API_URL}/auth/validate-session`);
    const response = await axios.get<SessionValidationResponse>(
      `${API_URL}/auth/validate-session`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        timeout: 5000 // 5 second timeout
      }
    );

    console.log('📥 Session validation response:', response.data);
    const isValid = response.data.valid === true;
    console.log('✅ Session is valid?', isValid);
    return isValid;

  } catch (error: any) {
    console.log('⚠️ Session validation error:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });

    // If we get a 401 or session terminated error, return false
    if (error.response?.status === 401 || error.response?.data?.sessionTerminated) {
      console.log('❌ Session terminated (401 or sessionTerminated flag)');
      return false;
    }

    // For other errors (network issues, etc.), assume session is still valid
    // to avoid unnecessary logouts due to temporary connection issues
    console.warn('⚠️ Session validation check failed (treating as valid):', error.message);
    return true;
  }
}

/**
 * Force logout user by clearing local storage and redirecting
 */
export function forceLogout(reason: string = 'Session terminated'): void {
  console.log(`🚪 Force logout: ${reason}`);

  // Clear all auth data
  sessionStorage.removeItem('opti_connect_token');
  sessionStorage.removeItem('opti_connect_user');
  localStorage.removeItem('opti_connect_remember');

  // Show notification
  const event = new CustomEvent('session-terminated', {
    detail: { reason }
  });
  window.dispatchEvent(event);

  // Redirect to login with message
  const currentPath = window.location.pathname;
  if (currentPath !== '/login') {
    window.location.href = `/login?reason=session_terminated&message=${encodeURIComponent(reason)}`;
  }
}
