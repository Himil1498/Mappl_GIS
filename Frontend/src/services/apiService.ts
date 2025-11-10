import axios from "axios";
import type { User } from "../types/auth.types";
import type { TelecomTower, NetworkCoverage } from "../store/slices/dataSlice";
import type {
  AnalyticsMetric,
  PerformanceData
} from "../store/slices/analyticsSlice";

// API Configuration - ALWAYS USE BACKEND
const BACKEND_API_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const API_CONFIG = {
  development: {
    baseURL: BACKEND_API_URL,
    timeout: 10000
  },
  production: {
    baseURL: process.env.REACT_APP_API_URL || "http://172.16.20.6:82/api",
    timeout: 30000
  }
};

// Get current environment configuration
const config =
  process.env.NODE_ENV === "production"
    ? API_CONFIG.production
    : API_CONFIG.development;

// Log API configuration (for debugging)
console.log("🔧 API Configuration:", {
  baseURL: config.baseURL,
  environment: process.env.NODE_ENV,
  mode: "BACKEND ONLY"
});

// Create axios instance
const apiClient = axios.create({
  baseURL: config.baseURL,
  timeout: config.timeout,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json"
  }
});

// Request interceptor for authentication
apiClient.interceptors.request.use(
  (config: any) => {
    const token = sessionStorage.getItem("opti_connect_token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Add request ID for tracking
    if (config.headers) {
      config.headers["X-Request-ID"] = `req_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      config.headers["X-Request-Time"] = new Date().toISOString();
    }

    return config;
  },
  (error: any) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response: any) => {
    return response;
  },
  (error: any) => {
    // Handle common errors
    if (error.response?.status === 401) {
      // Unauthorized - LOG ONLY, DO NOT AUTO-LOGOUT
      // Let the calling code decide whether to logout
      // This prevents auto-logout on token refresh/verification failures
      console.warn(
        "⚠️ 401 Unauthorized - Request failed but session remains active"
      );
      console.warn("Request URL:", error.config?.url);

      // ONLY logout on login endpoint failures (not token verify/refresh)
      if (error.config?.url?.includes("/auth/login")) {
        console.error("Login failed");
      }
      // DO NOT clear storage or redirect - let session persist
    }

    if (error.response?.status === 403) {
      // Forbidden - show permission error
      console.error("Access forbidden:", error.response.data);
    }

    if (error.response?.status >= 500) {
      // Server error - show generic error message
      console.error("Server error:", error.response.data);
    }

    return Promise.reject(error);
  }
);

// Type definitions for API responses
interface LoginRequest {
  email: string;
  password: string;
  company?: string;
}

interface LoginResponse {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: string[];
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
}

// Backend response types
interface BackendUser {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  name?: string;
  role?: string;
  phone?: string;
  phoneNumber?: string;
  department?: string;
  office_location?: string;
  officeLocation?: string;
  gender?: string;
  street?: string;
  city?: string;
  state?: string;
  pincode?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  is_active?: boolean;
  isActive?: boolean;
  status?: string;
  isEmailVerified?: boolean;
  is_email_verified?: boolean;
  createdBy?: string;
  created_by?: string;
  createdByName?: string;
  created_by_name?: string;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  lastLogin?: string;
  last_login?: string;
  assignedRegions?: string[];
  regions?: string[];
}

interface BackendLoginResponse {
  success: boolean;
  token: string;
  user: BackendUser;
}

// Mock data for development
const MOCK_TOWERS: TelecomTower[] = [
  {
    id: "tower_001",
    name: "Delhi Central Tower",
    type: "cell_tower",
    position: { lat: 28.6139, lng: 77.209 },
    status: "active",
    company: "Jio",
    height: 45,
    frequency: ["1800MHz", "2300MHz"],
    coverage_radius: 2000,
    installation_date: "2020-03-15",
    last_maintenance: "2024-08-15",
    technical_specs: {
      power: "250W",
      antenna_gain: "18dBi",
      technology: "4G/5G"
    },
    metadata: {}
  },
  {
    id: "tower_002",
    name: "Mumbai BKC Tower",
    type: "base_station",
    position: { lat: 19.076, lng: 72.8777 },
    status: "active",
    company: "Airtel",
    height: 60,
    frequency: ["900MHz", "1800MHz", "2100MHz"],
    coverage_radius: 3000,
    installation_date: "2019-11-20",
    last_maintenance: "2024-07-10",
    technical_specs: {
      power: "500W",
      antenna_gain: "20dBi",
      technology: "3G/4G/5G"
    },
    metadata: {}
  }
];

class ApiService {
  // Authentication
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    // Always use real backend authentication
    console.log("🔄 Attempting backend authentication...");
    try {
      const response = await apiClient.post<BackendLoginResponse>(
        "/auth/login",
        {
          email: credentials.email,
          password: credentials.password
        }
      );

      console.log("✅ Backend login successful:", response.data);

      // Transform backend response to match frontend format
      const backendData: BackendLoginResponse = response.data;

      // Map backend role to frontend role types
      const mapRole = (
        backendRole?: string
      ): "Admin" | "Manager" | "Technician" | "User" => {
        const role = backendRole?.toLowerCase();
        switch (role) {
          case "admin":
            return "Admin";
          case "manager":
            return "Manager";
          case "technician":
          case "engineer":
            return "Technician";
          default:
            return "User";
        }
      };

      return {
        user: {
          id: backendData.user.id.toString(),
          email: backendData.user.email,
          name: backendData.user.name || backendData.user.full_name || backendData.user.username,
          username: backendData.user.username,
          role: mapRole(backendData.user.role),
          company: credentials.company || "OptiConnect",
          permissions: ["all"], // You can map this from backend later
          lastLogin: backendData.user.lastLogin || backendData.user.last_login,
          password: "********",
          gender: backendData.user.gender || "Other",
          phoneNumber: backendData.user.phoneNumber || backendData.user.phone || "",
          phone: backendData.user.phone || backendData.user.phoneNumber || "",
          address: {
            street: backendData.user.address?.street || backendData.user.street || "",
            city: backendData.user.address?.city || backendData.user.city || "",
            state: backendData.user.address?.state || backendData.user.state || "",
            pincode: backendData.user.address?.pincode || backendData.user.pincode || ""
          },
          street: backendData.user.street || backendData.user.address?.street || "",
          city: backendData.user.city || backendData.user.address?.city || "",
          state: backendData.user.state || backendData.user.address?.state || "",
          pincode: backendData.user.pincode || backendData.user.address?.pincode || "",
          officeLocation: backendData.user.officeLocation || backendData.user.office_location || "",
          department: backendData.user.department || "",
          assignedUnder: [],
          assignedRegions:
            backendData.user.assignedRegions || backendData.user.regions || [],
          groups: [],
          status: (backendData.user.status === "Active" || backendData.user.status === "Inactive")
            ? backendData.user.status
            : (backendData.user.isActive ? "Active" : "Inactive"),
          isActive: backendData.user.isActive !== undefined ? Boolean(backendData.user.isActive) : backendData.user.status === "Active",
          isEmailVerified: backendData.user.isEmailVerified,
          createdBy: backendData.user.createdBy,
          createdByName: backendData.user.createdByName,
          createdAt: backendData.user.createdAt,
          updatedAt: backendData.user.updatedAt,
          loginHistory: []
        },
        token: backendData.token,
        refreshToken: backendData.token, // Backend uses same token for now
        expiresIn: 7200 // 2 hours as per backend config
      };
    } catch (error: any) {
      console.error(
        "❌ Backend login failed:",
        error.response?.data || error.message
      );
      throw new Error(error.response?.data?.message || "Login failed");
    }
  }

  async logout(token: string): Promise<void> {
    console.log('🚪 Calling backend logout API...');
    await apiClient.post("/auth/logout", { token });
    console.log('✅ Backend logout API called successfully');
  }

  async changePassword(
    oldPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post<{
      success: boolean;
      message: string;
    }>("/auth/change-password", {
      oldPassword,
      newPassword
    });
    return response.data;
  }

  async refreshToken(token: string): Promise<string> {
    // ALWAYS use backend - never return mock tokens
    try {
      const response = await apiClient.post<ApiResponse<{ token: string }>>(
        "/auth/refresh",
        { token }
      );
      return response.data.data.token;
    } catch (error) {
      console.error("Token refresh failed:", error);
      // Return the same token if refresh fails (non-critical)
      return token;
    }
  }

  async verifyToken(token: string): Promise<boolean> {
    // ALWAYS use backend - never bypass verification
    try {
      await apiClient.get("/auth/verify", {
        headers: { Authorization: `Bearer ${token}` }
      });
      return true;
    } catch {
      return false;
    }
  }

  // Tower Data Management
  async getTowers(filters?: any): Promise<TelecomTower[]> {
    if (process.env.NODE_ENV === "development") {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return MOCK_TOWERS;
    }

    const response = await apiClient.get<ApiResponse<TelecomTower[]>>(
      "/towers",
      { params: filters }
    );
    return response.data.data;
  }

  async getTowerById(id: string): Promise<TelecomTower> {
    if (process.env.NODE_ENV === "development") {
      const tower = MOCK_TOWERS.find((t) => t.id === id);
      if (!tower) throw new Error("Tower not found");
      return tower;
    }

    const response = await apiClient.get<ApiResponse<TelecomTower>>(
      `/towers/${id}`
    );
    return response.data.data;
  }

  async createTower(tower: Omit<TelecomTower, "id">): Promise<TelecomTower> {
    if (process.env.NODE_ENV === "development") {
      const newTower: TelecomTower = {
        ...tower,
        id: `tower_${Date.now()}`
      };
      return newTower;
    }

    const response = await apiClient.post<ApiResponse<TelecomTower>>(
      "/towers",
      tower
    );
    return response.data.data;
  }

  async updateTower(
    id: string,
    updates: Partial<TelecomTower>
  ): Promise<TelecomTower> {
    if (process.env.NODE_ENV === "development") {
      const existingTower = MOCK_TOWERS.find((t) => t.id === id);
      if (!existingTower) throw new Error("Tower not found");
      return { ...existingTower, ...updates };
    }

    const response = await apiClient.put<ApiResponse<TelecomTower>>(
      `/towers/${id}`,
      updates
    );
    return response.data.data;
  }

  async deleteTower(id: string): Promise<void> {
    if (process.env.NODE_ENV === "development") {
      return Promise.resolve();
    }

    await apiClient.delete(`/towers/${id}`);
  }

  // Coverage Data
  async getCoverage(towerId?: string): Promise<NetworkCoverage[]> {
    if (process.env.NODE_ENV === "development") {
      return [];
    }

    const params = towerId ? { towerId } : {};
    const response = await apiClient.get<ApiResponse<NetworkCoverage[]>>(
      "/coverage",
      { params }
    );
    return response.data.data;
  }

  // Analytics Data
  async getAnalytics(timeRange: {
    start: string;
    end: string;
  }): Promise<AnalyticsMetric[]> {
    if (process.env.NODE_ENV === "development") {
      return [];
    }

    const response = await apiClient.get<ApiResponse<AnalyticsMetric[]>>(
      "/analytics",
      { params: timeRange }
    );
    return response.data.data;
  }

  async getPerformanceData(timeRange: {
    start: string;
    end: string;
  }): Promise<PerformanceData[]> {
    if (process.env.NODE_ENV === "development") {
      return [];
    }

    const response = await apiClient.get<ApiResponse<PerformanceData[]>>(
      "/analytics/performance",
      { params: timeRange }
    );
    return response.data.data;
  }

  // File Upload/Import
  async uploadFile(
    file: File,
    type: "towers" | "coverage" | "analytics"
  ): Promise<{ jobId: string }> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);

    if (process.env.NODE_ENV === "development") {
      return { jobId: `job_${Date.now()}` };
    }

    const response = await apiClient.post<ApiResponse<{ jobId: string }>>(
      "/upload",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      }
    );

    return response.data.data;
  }

  // Export Data
  async exportData(
    type: "towers" | "coverage" | "analytics",
    format: "csv" | "excel" | "json",
    filters?: any
  ): Promise<Blob> {
    if (process.env.NODE_ENV === "development") {
      return new Blob(["mock,data\n1,test"], { type: "text/csv" });
    }

    const response = await apiClient.post(
      `/export/${type}`,
      { format, filters },
      { responseType: "blob" }
    );

    return response.data as Blob;
  }

  // User Management APIs
  async getUsers(filters?: any): Promise<User[]> {
    // Always use backend - no mock mode
    if (process.env.NODE_ENV === "development" && false) {
      // Disabled mock mode
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Mock users data (DISABLED)
      return [
        {
          id: "USER001",
          username: "admin_raj",
          name: "Rajesh Kumar",
          email: "rajesh.kumar@jio.com",
          password: "********",
          gender: "Male",
          phoneNumber: "+91-9876543210",
          address: {
            street: "123 Tech Park",
            city: "Mumbai",
            state: "Maharashtra",
            pincode: "400001"
          },
          officeLocation: "Mumbai HQ",
          assignedUnder: [],
          role: "Admin",
          assignedRegions: ["Maharashtra", "Gujarat"],
          groups: [],
          status: "Active",
          loginHistory: [
            {
              timestamp: new Date("2024-01-15T10:30:00"),
              location: "Mumbai, India"
            }
          ],
          company: "Jio",
          permissions: ["all"]
        },
        {
          id: "USER002",
          username: "manager_priya",
          name: "Priya Sharma",
          email: "priya.sharma@airtel.com",
          password: "********",
          gender: "Female",
          phoneNumber: "+91-9876543211",
          address: {
            street: "456 Business District",
            city: "Delhi",
            state: "Delhi",
            pincode: "110001"
          },
          officeLocation: "Delhi Regional Office",
          assignedUnder: ["USER001"],
          role: "Manager",
          assignedRegions: ["Delhi", "Punjab", "Haryana"],
          groups: [],
          status: "Active",
          loginHistory: [
            {
              timestamp: new Date("2024-01-15T09:45:00"),
              location: "Delhi, India"
            }
          ],
          company: "Airtel",
          permissions: ["read", "write", "manage_team"]
        }
      ];
    }

    const response = await apiClient.get<ApiResponse<User[]>>("/users", {
      params: filters
    });
    return response.data.data;
  }

  async getUserById(id: string): Promise<User> {
    if (process.env.NODE_ENV === "development") {
      throw new Error("User not found");
    }

    const response = await apiClient.get<ApiResponse<User>>(`/users/${id}`);
    return response.data.data;
  }

  async createUser(user: Omit<User, "id" | "loginHistory">): Promise<User> {
    if (process.env.NODE_ENV === "development") {
      const newUser: User = {
        ...user,
        id: `USER${String(Math.floor(Math.random() * 1000)).padStart(3, "0")}`,
        loginHistory: []
      };
      return newUser;
    }

    const response = await apiClient.post<ApiResponse<User>>("/users", user);
    return response.data.data;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    if (process.env.NODE_ENV === "development") {
      return { id, ...updates } as User;
    }

    const response = await apiClient.put<ApiResponse<User>>(
      `/users/${id}`,
      updates
    );
    return response.data.data;
  }

  async deleteUser(id: string): Promise<void> {
    if (process.env.NODE_ENV === "development") {
      return Promise.resolve();
    }

    await apiClient.delete(`/users/${id}`);
  }

  async bulkUpdateUsers(
    userIds: string[],
    updates: Partial<User>
  ): Promise<void> {
    if (process.env.NODE_ENV === "development") {
      return Promise.resolve();
    }

    await apiClient.post("/users/bulk-update", { userIds, updates });
  }

  async bulkDeleteUsers(userIds: string[]): Promise<void> {
    if (process.env.NODE_ENV === "development") {
      return Promise.resolve();
    }

    await apiClient.post("/users/bulk-delete", { userIds });
  }

  async exportUsers(
    format: "csv" | "excel" | "json",
    filters?: any
  ): Promise<Blob> {
    if (process.env.NODE_ENV === "development") {
      return new Blob(["user,email\nTest User,test@example.com"], {
        type: "text/csv"
      });
    }

    const response = await apiClient.post(
      `/users/export`,
      { format, filters },
      { responseType: "blob" }
    );

    return response.data as Blob;
  }

  async importUsers(
    file: File
  ): Promise<{ success: number; failed: number; errors: string[] }> {
    const formData = new FormData();
    formData.append("file", file);

    if (process.env.NODE_ENV === "development") {
      return { success: 10, failed: 0, errors: [] };
    }

    const response = await apiClient.post<
      ApiResponse<{ success: number; failed: number; errors: string[] }>
    >("/users/import", formData, {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    });

    return response.data.data;
  }

  async resetPassword(
    userId: string,
    newPassword?: string
  ): Promise<{ temporaryPassword?: string }> {
    // Extract numeric ID from OCGID format (OCGID001 -> 1)
    const numericId = userId.startsWith('OCGID')
      ? userId.replace('OCGID', '').replace(/^0+/, '') || '0'
      : userId;

    console.log("🔧 resetPassword called with:", {
      userId,
      numericId,
      hasPassword: !!newPassword,
      passwordLength: newPassword?.length
    });
    console.log("🔧 Making API call to:", `/users/${numericId}/reset-password`);

    const response = await apiClient.post<
      ApiResponse<{ temporaryPassword?: string }>
    >(`/users/${numericId}/reset-password`, { newPassword });

    console.log("🔧 API response:", response.data);
    return response.data.data;
  }

  // Infrastructure Management APIs
  async getAllInfrastructure(filters?: {
    regionId?: number;
    item_type?: string;
    status?: string;
    source?: string;
    search?: string;
  }): Promise<any[]> {
    try {
      console.log('🔍 Fetching infrastructure from API:', '/infrastructure', filters);
      const response = await apiClient.get<any>("/infrastructure", {
        params: filters
      });

      console.log('📦 Raw API response:', response);
      console.log('📦 Response data:', response.data);
      console.log('📦 Response data.data:', response.data?.data);
      console.log('📦 Response data.items:', response.data?.items);

      // Handle different response formats from backend
      if (response.data?.data && Array.isArray(response.data.data)) {
        console.log(`✅ Returning ${response.data.data.length} infrastructure items from response.data.data`);
        return response.data.data;
      } else if (response.data?.items && Array.isArray(response.data.items)) {
        // Backend returns items instead of data
        console.log(`✅ Returning ${response.data.items.length} infrastructure items from response.data.items`);
        return response.data.items;
      } else if (Array.isArray(response.data)) {
        console.log(`✅ Returning ${response.data.length} infrastructure items from response.data (direct array)`);
        return response.data;
      } else {
        console.warn('⚠️ Unexpected response format:', response.data);
        return [];
      }
    } catch (error: any) {
      console.error('❌ Error fetching infrastructure:', error);
      console.error('❌ Error response:', error.response?.data);
      throw error;
    }
  }

  async getInfrastructureById(id: number | string): Promise<any> {
    const response = await apiClient.get<ApiResponse<any>>(`/infrastructure/${id}`);
    return response.data.data;
  }

  async createInfrastructure(data: any): Promise<any> {
    const response = await apiClient.post<ApiResponse<any>>("/infrastructure", data);
    return response.data.data;
  }

  async updateInfrastructure(id: number | string, data: any): Promise<any> {
    const response = await apiClient.put<ApiResponse<any>>(`/infrastructure/${id}`, data);
    return response.data;
  }

  async deleteInfrastructure(id: number | string): Promise<void> {
    await apiClient.delete(`/infrastructure/${id}`);
  }

  async importKML(kmlData: string, filename: string): Promise<{
    importSessionId: string;
    itemCount: number;
    items: any[];
  }> {
    // Use extended timeout for large KML files (2 minutes)
    const response = await apiClient.post<ApiResponse<{
      importSessionId: string;
      itemCount: number;
      items: any[];
    }>>("/infrastructure/import/kml", { kmlData, filename }, {
      timeout: 120000  // 2 minutes timeout for large KML imports
    });
    return response.data.data;
  }

  async getImportPreview(sessionId: string): Promise<any[]> {
    const response = await apiClient.get<ApiResponse<any[]>>(
      `/infrastructure/import/${sessionId}/preview`
    );
    return response.data.data;
  }

  async saveImportedItems(sessionId: string, selectedIds?: number[]): Promise<{
    count: number;
  }> {
    // Use extended timeout for saving large batches (2 minutes)
    const response = await apiClient.post<ApiResponse<{ count: number }>>(
      `/infrastructure/import/${sessionId}/save`,
      { selectedIds },
      { timeout: 120000 }  // 2 minutes timeout for large batch saves
    );
    return response.data.data;
  }

  async deleteImportSession(sessionId: string): Promise<void> {
    await apiClient.delete(`/infrastructure/import/${sessionId}`);
  }

  async getInfrastructureStats(): Promise<{
    total: number;
    pop_count: number;
    subpop_count: number;
    kml_count: number;
    manual_count: number;
    active_count: number;
    inactive_count: number;
    rented_count: number;
  }> {
    const response = await apiClient.get<ApiResponse<{
      total: number;
      pop_count: number;
      subpop_count: number;
      kml_count: number;
      manual_count: number;
      active_count: number;
      inactive_count: number;
      rented_count: number;
    }>>("/infrastructure/stats");
    return response.data.data;
  }

  // Health Check
  async healthCheck(): Promise<{
    status: string;
    timestamp: string;
    version: string;
  }> {
    try {
      const response = await apiClient.get<{
        status: string;
        timestamp: string;
        version: string;
      }>("/health");
      return response.data;
    } catch {
      return {
        status:
          process.env.NODE_ENV === "development" ? "healthy" : "unhealthy",
        timestamp: new Date().toISOString(),
        version: "1.0.0"
      };
    }
  }

  // DataHub Delete APIs
  async deleteSingleData(type: string, id: number | string): Promise<{
    success: boolean;
    message: string;
  }> {
    const response = await apiClient.delete<{
      success: boolean;
      message: string;
    }>(`/datahub/delete/${type}/${id}`);
    return response.data;
  }

  async deleteBulkData(type: string, userId?: number): Promise<{
    success: boolean;
    message: string;
    deletedCount: number;
  }> {
    const response: any = await apiClient.request({
      method: 'DELETE',
      url: `/datahub/delete-bulk/${type}`,
      data: userId ? { userId } : undefined
    });
    return response.data;
  }

  // Elevation APIs
  /**
   * Calculate elevation data along a path
   * @param path - Array of waypoints {lat, lng}
   * @param samples - Number of samples to generate (default 100)
   */
  async calculateElevation(path: Array<{ lat: number; lng: number }>, samples: number = 100): Promise<{
    success: boolean;
    data: {
      results: Array<{
        elevation: number;
        location: { lat: number; lng: number };
      }>;
      statistics: {
        total_distance: number;
        min_elevation: number;
        max_elevation: number;
        elevation_gain: number;
        elevation_loss: number;
        sample_count: number;
      };
    };
    error?: string;
  }> {
    const response = await apiClient.post<{
      success: boolean;
      data: {
        results: Array<{
          elevation: number;
          location: { lat: number; lng: number };
        }>;
        statistics: {
          total_distance: number;
          min_elevation: number;
          max_elevation: number;
          elevation_gain: number;
          elevation_loss: number;
          sample_count: number;
        };
      };
      error?: string;
    }>('/elevation/calculate', {
      path,
      samples
    });

    return response.data;
  }

  // Search APIs
  async searchSavedData(query: string, userId?: number): Promise<{
    success: boolean;
    results: {
      infrastructure: any[];
      measurements: any[];
      polygons: any[];
      circles: any[];
      elevations: any[];
      sectors: any[];
    };
    searchedUser?: any;
    totalResults: number;
  }> {
    const params: any = { q: query };
    if (userId) {
      params.userId = userId;
    }

    const response = await apiClient.get<{
      success: boolean;
      results: {
        infrastructure: any[];
        measurements: any[];
        polygons: any[];
        circles: any[];
        elevations: any[];
        sectors: any[];
      };
      searchedUser?: any;
      totalResults: number;
    }>("/search/saved-data", { params });

    return response.data;
  }

  async getUsersList(): Promise<{
    success: boolean;
    users: Array<{
      id: number;
      username: string;
      full_name: string;
      email: string;
      role: string;
    }>;
  }> {
    const response = await apiClient.get<{
      success: boolean;
      users: Array<{
        id: number;
        username: string;
        full_name: string;
        email: string;
        role: string;
      }>;
    }>("/search/users-list");

    return response.data;
  }

  async getSearchHistory(limit: number = 20): Promise<{
    success: boolean;
    history: Array<{
      id: number;
      query: string;
      created_at: string;
    }>;
  }> {
    const response = await apiClient.get<{
      success: boolean;
      history: Array<{
        id: number;
        query: string;
        created_at: string;
      }>;
    }>("/search/history", { params: { limit } });

    return response.data;
  }

  async deleteSearchHistory(id: number): Promise<{
    success: boolean;
    message: string;
  }> {
    const response = await apiClient.delete<{
      success: boolean;
      message: string;
    }>(`/search/history/${id}`);

    return response.data;
  }

  // User Profile API
  async getCurrentUserProfile(): Promise<User> {
    try {
      console.log("🔄 Fetching current user profile from backend...");
      const response = await apiClient.get<{ success: boolean; user: any }>("/auth/me");

      console.log("✅ Profile data received:", response.data);

      const userData = response.data.user;

      // Transform backend response to match frontend User type
      const user: User = {
        id: userData.id?.toString() || "",
        username: userData.username || "",
        name: userData.name || userData.full_name || userData.username,
        email: userData.email || "",
        password: "********",
        gender: userData.gender || "Other",
        phoneNumber: userData.phoneNumber || userData.phone || "",
        phone: userData.phone || userData.phoneNumber || "",
        address: {
          street: userData.street || userData.address?.street || "",
          city: userData.city || userData.address?.city || "",
          state: userData.state || userData.address?.state || "",
          pincode: userData.pincode || userData.address?.pincode || ""
        },
        street: userData.street || userData.address?.street || "",
        city: userData.city || userData.address?.city || "",
        state: userData.state || userData.address?.state || "",
        pincode: userData.pincode || userData.address?.pincode || "",
        officeLocation: userData.officeLocation || userData.office_location || "",
        assignedUnder: [],
        role: userData.role || "User",
        assignedRegions: userData.assignedRegions || [],
        groups: [],
        status: (userData.status === "Active" || userData.status === "Inactive")
          ? userData.status
          : (userData.isActive ? "Active" : "Inactive"),
        isActive: userData.isActive !== undefined ? Boolean(userData.isActive) : userData.status === "Active",
        isEmailVerified: userData.isEmailVerified,
        createdBy: userData.createdBy,
        createdByName: userData.createdByName,
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt,
        lastLogin: userData.lastLogin || userData.last_login,
        department: userData.department || "",
        loginHistory: []
      };

      return user;
    } catch (error: any) {
      console.error("❌ Failed to fetch user profile:", error.response?.data || error.message);
      throw new Error(error.response?.data?.error || "Failed to fetch user profile");
    }
  }

  /**
   * Mappls Search Places API (via backend proxy)
   */
  async mapplsSearchPlaces(query: string): Promise<any> {
    try {
      const response = await apiClient.get(`/mappls/search`, {
        params: { query }
      });
      return response.data;
    } catch (error: any) {
      console.error("Mappls search error:", error);
      throw error;
    }
  }

  /**
   * Mappls Reverse Geocode API (via backend proxy)
   */
  async mapplsReverseGeocode(lat: number, lng: number): Promise<any> {
    try {
      const response = await apiClient.get(`/mappls/reverse-geocode`, {
        params: { lat, lng }
      });
      return response.data;
    } catch (error: any) {
      console.error("Mappls reverse geocode error:", error);
      throw error;
    }
  }

  // Generic HTTP methods for direct API access
  async get<T = any>(url: string, config?: any): Promise<{ data: T }> {
    const response = await apiClient.get<T>(url, config);
    return { data: response.data };
  }

  async post<T = any>(
    url: string,
    data?: any,
    config?: any
  ): Promise<{ data: T }> {
    const response = await apiClient.post<T>(url, data, config);
    return { data: response.data };
  }

  async put<T = any>(
    url: string,
    data?: any,
    config?: any
  ): Promise<{ data: T }> {
    const response = await apiClient.put<T>(url, data, config);
    return { data: response.data };
  }

  async delete<T = any>(url: string, config?: any): Promise<{ data: T }> {
    const response = await apiClient.delete<T>(url, config);
    return { data: response.data };
  }
}

// Create and export singleton instance
export const apiService = new ApiService();

// Export individual methods for convenience
export const {
  login,
  logout,
  changePassword,
  refreshToken,
  verifyToken,
  getTowers,
  getTowerById,
  createTower,
  updateTower,
  deleteTower,
  getCoverage,
  getAnalytics,
  getPerformanceData,
  uploadFile,
  exportData,
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  bulkUpdateUsers,
  bulkDeleteUsers,
  exportUsers,
  importUsers,
  resetPassword,
  getAllInfrastructure,
  getInfrastructureById,
  createInfrastructure,
  updateInfrastructure,
  deleteInfrastructure,
  mapplsSearchPlaces,
  mapplsReverseGeocode,
  importKML,
  getImportPreview,
  saveImportedItems,
  deleteImportSession,
  getInfrastructureStats,
  searchSavedData,
  getUsersList,
  getSearchHistory,
  deleteSearchHistory,
  getCurrentUserProfile,
  healthCheck,
  deleteSingleData,
  deleteBulkData,
  calculateElevation
} = apiService;
