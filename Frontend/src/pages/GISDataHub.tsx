import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "../store";
import UserFilterControl from "../components/common/UserFilterControl";
import { gisToolsService } from "../services/gisToolsService";
import { apiService } from "../services/apiService";
import {
  getUserAssignedRegionsSync,
  detectStateFromCoordinates
} from "../utils/regionMapping";
import type {
  DistanceMeasurement,
  PolygonDrawing,
  CircleDrawing,
  SectorRF,
  ElevationProfile
} from "../services/gisToolsService";
import { showToast, toastMessages } from "../utils/toast";
import ElevationGraphModal from "../components/modals/ElevationGraphModal";

/**
 * GIS Data Hub - Complete Enhanced Version with Beautiful UI
 * All features included: Data rendering, filters, modals, actions
 */
const GISDataHub: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedUserId, setSelectedUserId] = useState<number | "all" | "me">(
    "me"
  );
  const [activeTab, setActiveTab] = useState<
    | "all"
    | "distance"
    | "polygon"
    | "circle"
    | "sector"
    | "elevation"
    | "infrastructure"
  >("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [hasElevationFilter, setHasElevationFilter] = useState<boolean>(false);

  // Data states
  const [distanceMeasurements, setDistanceMeasurements] = useState<
    DistanceMeasurement[]
  >([]);
  const [polygonDrawings, setPolygonDrawings] = useState<PolygonDrawing[]>([]);
  const [circleDrawings, setCircleDrawings] = useState<CircleDrawing[]>([]);
  const [sectorRF, setSectorRF] = useState<SectorRF[]>([]);
  const [elevationProfiles, setElevationProfiles] = useState<
    ElevationProfile[]
  >([]);
  const [infrastructureItems, setInfrastructureItems] = useState<any[]>([]);

  // Modal states
  const [viewDetailsModal, setViewDetailsModal] = useState<{
    isOpen: boolean;
    data: any;
    type: string;
  }>({
    isOpen: false,
    data: null,
    type: ""
  });

  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    isOpen: boolean;
    type: string;
    id: number | string | null;
    itemName?: string;
    userId?: number;
  }>({
    isOpen: false,
    type: "",
    id: null,
    itemName: "",
    userId: undefined
  });

  // Bulk Delete Modal
  const [bulkDeleteModal, setBulkDeleteModal] = useState<{
    isOpen: boolean;
    category: string;
    categoryLabel: string;
  }>({
    isOpen: false,
    category: "",
    categoryLabel: ""
  });

  // Notification Modal
  const [notificationModal, setNotificationModal] = useState<{
    isOpen: boolean;
    type: "success" | "error" | "warning" | "info";
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: "success",
    title: "",
    message: ""
  });

  // 🆕 Elevation Graph Modal
  const [elevationModal, setElevationModal] = useState<{
    isOpen: boolean;
    data: any;
  }>({
    isOpen: false,
    data: null
  });

  // Statistics
  const [stats, setStats] = useState({
    total: 0,
    distanceMeasurements: 0,
    polygonDrawings: 0,
    circleDrawings: 0,
    sectorRF: 0,
    elevationProfiles: 0,
    infrastructureItems: 0
  });

  // Load data when user filter changes
  useEffect(() => {
    loadData();
  }, [selectedUserId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const filters = { userId: selectedUserId };
      const data = await gisToolsService.getAllAggregated(filters);

      setDistanceMeasurements(data.distanceMeasurements);
      setPolygonDrawings(data.polygonDrawings);
      setCircleDrawings(data.circleDrawings);
      setSectorRF(data.sectorRF);
      setElevationProfiles(data.elevationProfiles);

      // Infrastructure data loading & filtering
      let infrastructureData: any[] = [];
      try {
        const rawInfraData = await apiService.getAllInfrastructure();
        let userFilteredData = rawInfraData;

        if (selectedUserId === "me" && user?.id) {
          const currentUserId = parseInt(user.id.replace("OCGID", ""));
          userFilteredData = rawInfraData.filter(
            (infra: any) =>
              infra.user_id === currentUserId ||
              infra.created_by === currentUserId
          );
        } else if (typeof selectedUserId === "number") {
          userFilteredData = rawInfraData.filter(
            (infra: any) =>
              infra.user_id === selectedUserId ||
              infra.created_by === selectedUserId
          );
        }

        const assignedRegions = getUserAssignedRegionsSync(user);

        if (user?.role === "Admin") {
          infrastructureData = userFilteredData;
        } else if (assignedRegions.length === 0) {
          infrastructureData = [];
        } else {
          infrastructureData = userFilteredData.filter((infra: any) => {
            const infraRegion = detectStateFromCoordinates(
              parseFloat(infra.latitude),
              parseFloat(infra.longitude)
            );
            if (!infraRegion) return false;

            const normalizeRegion = (r: string) => r.trim().toLowerCase();
            return assignedRegions.some((assignedRegion) => {
              const normalizedAssigned = normalizeRegion(assignedRegion);
              const normalizedInfra = normalizeRegion(infraRegion);
              return (
                normalizedAssigned === normalizedInfra ||
                normalizedAssigned.includes(normalizedInfra) ||
                normalizedInfra.includes(normalizedAssigned)
              );
            });
          });
        }
      } catch (infraError) {
        console.error("Failed to load infrastructure data:", infraError);
        infrastructureData = [];
      }

      setInfrastructureItems(infrastructureData);

      const finalStats = {
        total: data.total + infrastructureData.length,
        distanceMeasurements: data.distanceMeasurements.length,
        polygonDrawings: data.polygonDrawings.length,
        circleDrawings: data.circleDrawings.length,
        sectorRF: data.sectorRF.length,
        elevationProfiles: data.elevationProfiles.length,
        infrastructureItems: infrastructureData.length
      };

      setStats(finalStats);
    } catch (error) {
      console.error("Error loading GIS data:", error);
    } finally {
      setLoading(false);
    }
  };

  const canEditDelete = (itemUserId?: number) => {
    if (!user?.id) return false;
    // Admin can delete any data
    if (user?.role === "Admin") return true;
    // Regular users can only delete their own data
    const currentUserId = parseInt(user.id.replace("OCGID", ""));
    return itemUserId === currentUserId;
  };

  const handleViewDetails = (data: any, type: string) => {
    setViewDetailsModal({ isOpen: true, data, type });
  };

  const handleViewOnMap = (data: any, type: string) => {
    sessionStorage.setItem("viewOnMapData", JSON.stringify({ data, type }));
    navigate("/map");
  };

  const handleDeleteClick = (
    type: string,
    id: number | string,
    itemName?: string,
    itemUserId?: number
  ) => {
    if (!canEditDelete(itemUserId)) {
      setNotificationModal({
        isOpen: true,
        type: "warning",
        title: "Permission Denied",
        message: "You can only delete your own data!"
      });
      return;
    }

    setDeleteConfirmModal({
      isOpen: true,
      type,
      id,
      itemName,
      userId: itemUserId
    });
  };

  const handleConfirmDelete = async () => {
    const { type, id } = deleteConfirmModal;

    if (!id) return;

    try {
      let success = false;

      if (type === "infrastructure") {
        await apiService.deleteInfrastructure(id);
        success = true;
      } else {
        // Use new unified delete API
        const result = await apiService.deleteSingleData(type, id);
        success = result.success;
      }

      if (success) {
        setDeleteConfirmModal({
          isOpen: false,
          type: "",
          id: null,
          itemName: "",
          userId: undefined
        });
        showToast.success(toastMessages.gisData.deleted);
        loadData();
      }
    } catch (error: any) {
      console.error("Error deleting item:", error);
      const errorMessage =
        error?.response?.data?.error ||
        "An error occurred while deleting the item.";
      showToast.error(errorMessage);
    }
  };

  const handleBulkDeleteClick = (category: string, categoryLabel: string) => {
    setBulkDeleteModal({
      isOpen: true,
      category,
      categoryLabel
    });
  };

  const handleConfirmBulkDelete = async () => {
    const { category } = bulkDeleteModal;

    if (!category) return;

    try {
      // Get the userId to delete (if viewing specific user as admin)
      let targetUserId: number | undefined = undefined;
      if (
        user?.role === "Admin" &&
        selectedUserId !== "all" &&
        selectedUserId !== "me"
      ) {
        targetUserId = selectedUserId;
      }

      const result = await apiService.deleteBulkData(category, targetUserId);

      setBulkDeleteModal({
        isOpen: false,
        category: "",
        categoryLabel: ""
      });

      showToast.success(
        toastMessages.gisData.bulkDeleted(result.deletedCount, category)
      );

      loadData();
    } catch (error: any) {
      console.error("Error bulk deleting items:", error);
      const errorMessage =
        error?.response?.data?.error ||
        "An error occurred while bulk deleting items.";
      showToast.error(errorMessage);
    }
  };

  const formatDate = (dateString?: string | Date) => {
    if (!dateString) return "N/A";
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const formatDistance = (
    meters: number | string | null | undefined
  ): string => {
    const m = Number(meters);
    if (!Number.isFinite(m)) return "N/A";
    if (m < 1000) return `${m.toFixed(2)} m`;
    return `${(m / 1000).toFixed(2)} km`;
  };

  const formatArea = (sqMeters: number | string | null | undefined): string => {
    const s = Number(sqMeters);
    if (!Number.isFinite(s)) return "N/A";
    if (s < 1000000) return `${s.toFixed(2)} m²`;
    return `${(s / 1000000).toFixed(2)} km²`;
  };

  const renderUserBadge = (username?: string) => {
    if (!username || selectedUserId === "me") return null;
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100">
        <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
            clipRule="evenodd"
          />
        </svg>
        {username}
      </span>
    );
  };

  // Filter items based on search term
  const filterItems = <T extends Record<string, any>>(
    items: T[],
    nameField: string
  ): T[] => {
    if (!searchTerm.trim()) return items;
    const searchLower = searchTerm.toLowerCase().trim();
    return items.filter((item) => {
      const name = (item[nameField] || "").toString().toLowerCase();
      const notes = (item.notes || "").toString().toLowerCase();
      const username = (item.username || "").toString().toLowerCase();
      return (
        name.includes(searchLower) ||
        notes.includes(searchLower) ||
        username.includes(searchLower)
      );
    });
  };

  // Apply filtering
  const filteredDistanceMeasurements = filterItems(
    distanceMeasurements,
    "measurement_name"
  ).filter((item) => {
    // 🆕 Apply elevation filter if enabled
    if (hasElevationFilter) {
      return item.elevation_data && item.elevation_data.length > 0;
    }
    return true;
  });
  const filteredPolygonDrawings = filterItems(polygonDrawings, "polygon_name");
  const filteredCircleDrawings = filterItems(circleDrawings, "circle_name");
  const filteredSectorRF = filterItems(sectorRF, "sector_name");
  const filteredElevationProfiles = filterItems(
    elevationProfiles,
    "profile_name"
  );
  const filteredInfrastructureItems = filterItems(
    infrastructureItems,
    "item_name"
  );

  const displayStats = {
    total:
      filteredDistanceMeasurements.length +
      filteredPolygonDrawings.length +
      filteredCircleDrawings.length +
      filteredSectorRF.length +
      filteredElevationProfiles.length +
      filteredInfrastructureItems.length,
    distanceMeasurements: filteredDistanceMeasurements.length,
    polygonDrawings: filteredPolygonDrawings.length,
    circleDrawings: filteredCircleDrawings.length,
    sectorRF: filteredSectorRF.length,
    elevationProfiles: filteredElevationProfiles.length,
    infrastructureItems: filteredInfrastructureItems.length
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header - Matching Analytics Dashboard Style */}
      <div className="bg-white dark:bg-gray-800 shadow-md border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center py-6 gap-4">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="h-14 w-14 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 dark:from-emerald-500 dark:to-emerald-600 flex items-center justify-center shadow-lg">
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
                      d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                    />
                  </svg>
                </div>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                  GIS Data Hub
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Centralized repository for all your GIS tool data
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Refresh Button */}
              <button
                onClick={loadData}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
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
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Filters */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 sticky top-4 border border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <svg
                  className="w-5 h-5 mr-2 text-emerald-600 dark:text-emerald-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                  />
                </svg>
                Filters
              </h2>

              {/* User Filter */}
              <UserFilterControl
                onFilterChange={(userId) => setSelectedUserId(userId)}
                defaultValue="me"
                showLabel={true}
              />

              {/* Search Input */}
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Search
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search by name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                  />
                  <svg
                    className="absolute left-3 top-2.5 w-4 h-4 text-gray-400"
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
                      className="absolute right-2 top-2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                    >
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
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  )}
                </div>

                {/* 🆕 Elevation Filter Checkbox */}
                {activeTab === "distance" || activeTab === "all" ? (
                  <div className="mt-3">
                    <label className="flex items-center space-x-2 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={hasElevationFilter}
                        onChange={(e) =>
                          setHasElevationFilter(e.target.checked)
                        }
                        className="w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 dark:focus:ring-purple-600 dark:bg-gray-700 dark:border-gray-600 cursor-pointer"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300 group-hover:text-purple-600 dark:group-hover:text-purple-400 font-medium">
                        📊 Only show measurements with elevation data
                      </span>
                      {hasElevationFilter && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 dark:bg-purple-800 dark:text-purple-100">
                          Active
                        </span>
                      )}
                    </label>
                  </div>
                ) : null}
              </div>

              {/* Statistics */}
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                  <svg
                    className="w-4 h-4 mr-2 text-emerald-600 dark:text-emerald-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                  Statistics
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      Total:
                    </span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {displayStats.total}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      Distance:
                    </span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      {displayStats.distanceMeasurements}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      Polygons:
                    </span>
                    <span className="font-semibold text-green-600 dark:text-green-400">
                      {displayStats.polygonDrawings}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      Circles:
                    </span>
                    <span className="font-semibold text-purple-600 dark:text-purple-400">
                      {displayStats.circleDrawings}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      RF Sectors:
                    </span>
                    <span className="font-semibold text-orange-600 dark:text-orange-400">
                      {displayStats.sectorRF}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      Elevation:
                    </span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {displayStats.elevationProfiles}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      Infrastructure:
                    </span>
                    <span className="font-semibold text-teal-600 dark:text-teal-400">
                      {displayStats.infrastructureItems}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Tab Navigation */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md mb-6 border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="border-b border-gray-200 dark:border-gray-700">
                <nav className="flex overflow-x-auto">
                  {[
                    { id: "all", label: "All", count: displayStats.total },
                    {
                      id: "distance",
                      label: "Distance",
                      count: displayStats.distanceMeasurements
                    },
                    {
                      id: "polygon",
                      label: "Polygon",
                      count: displayStats.polygonDrawings
                    },
                    {
                      id: "circle",
                      label: "Circle",
                      count: displayStats.circleDrawings
                    },
                    {
                      id: "sector",
                      label: "RF Sector",
                      count: displayStats.sectorRF
                    },
                    {
                      id: "elevation",
                      label: "Elevation",
                      count: displayStats.elevationProfiles
                    },
                    {
                      id: "infrastructure",
                      label: "Infrastructure",
                      count: displayStats.infrastructureItems
                    }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`whitespace-nowrap py-4 px-6 border-b-2 font-medium text-sm transition-all ${
                        activeTab === tab.id
                          ? "border-emerald-500 text-emerald-600 dark:text-emerald-400"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300"
                      }`}
                    >
                      {tab.label}
                      <span className="ml-2 py-0.5 px-2 rounded-full text-xs bg-gray-100 dark:bg-gray-700">
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </nav>
              </div>
            </div>

            {/* Data Display */}
            <div className="space-y-4">
              {loading ? (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center border border-gray-200 dark:border-gray-700">
                  <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-400 font-medium">
                    Loading data...
                  </p>
                </div>
              ) : (
                <>
                  {/* Distance Measurements */}
                  {(activeTab === "all" || activeTab === "distance") &&
                    filteredDistanceMeasurements.length > 0 && (
                      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                        <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900 dark:to-cyan-900 dark:bg-opacity-30 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
                            <span className="text-2xl mr-2">📏</span>
                            Distance Measurements (
                            {filteredDistanceMeasurements.length})
                          </h3>
                          {filteredDistanceMeasurements.length > 0 && (
                            <button
                              onClick={() =>
                                handleBulkDeleteClick(
                                  "distance",
                                  "Distance Measurements"
                                )
                              }
                              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
                            >
                              <span>🗑️</span>
                              <span>Delete All</span>
                            </button>
                          )}
                        </div>
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {filteredDistanceMeasurements.map((item) => (
                            <div
                              key={item.id}
                              className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h4 className="text-sm font-medium text-gray-900 dark:text-white flex items-center space-x-2">
                                    <span>{item.measurement_name}</span>
                                    {renderUserBadge(item.username)}
                                    {/* 🆕 Elevation Data Badge */}
                                    {item.elevation_data &&
                                      item.elevation_data.length > 0 && (
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 dark:from-green-800 dark:to-emerald-800 dark:text-green-100 border border-green-300 dark:border-green-600">
                                          📊 Elevation Data
                                        </span>
                                      )}
                                  </h4>
                                  <div className="mt-1 flex items-center flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
                                    <span>
                                      📍 {item.points?.length || 0} points
                                    </span>
                                    <span>
                                      📐 {formatDistance(item.total_distance)}
                                    </span>
                                    {/* 🆕 Show Elevation Stats if available */}
                                    {item.elevation_data &&
                                      item.elevation_data.length > 0 && (
                                        <>
                                          {item.max_elevation !== undefined && (
                                            <span className="text-green-600 dark:text-green-400 font-medium">
                                              ⛰️{" "}
                                              {Number(
                                                item.max_elevation
                                              ).toFixed(1)}
                                              m
                                            </span>
                                          )}
                                          {item.min_elevation !== undefined && (
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              🏞️{" "}
                                              {Number(
                                                item.min_elevation
                                              ).toFixed(1)}
                                              m
                                            </span>
                                          )}
                                          {item.elevation_gain !== undefined &&
                                            item.elevation_gain > 0 && (
                                              <span className="text-purple-600 dark:text-purple-400 font-medium">
                                                ↗️ +
                                                {Number(
                                                  item.elevation_gain
                                                ).toFixed(1)}
                                                m
                                              </span>
                                            )}
                                        </>
                                      )}
                                    <span>
                                      🕐 {formatDate(item.created_at)}
                                    </span>
                                  </div>
                                  {item.notes && (
                                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                      {item.notes}
                                    </p>
                                  )}
                                </div>
                                <div className="ml-4 flex items-center space-x-2">
                                  <button
                                    onClick={() =>
                                      handleViewDetails(item, "distance")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900 dark:hover:bg-opacity-20 rounded-lg border border-blue-300 dark:border-blue-700 transition-all"
                                  >
                                    📋 Details
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleViewOnMap(item, "distance")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900 dark:hover:bg-opacity-20 rounded-lg border border-green-300 dark:border-green-700 transition-all"
                                  >
                                    🗺️ Map
                                  </button>
                                  {/* 🆕 View Elevation Button */}
                                  {item.elevation_data &&
                                    item.elevation_data.length > 0 && (
                                      <button
                                        onClick={() =>
                                          setElevationModal({
                                            isOpen: true,
                                            data: item
                                          })
                                        }
                                        className="px-3 py-1.5 text-xs font-medium text-purple-600 hover:bg-purple-50 dark:text-purple-400 dark:hover:bg-purple-900 dark:hover:bg-opacity-20 rounded-lg border border-purple-300 dark:border-purple-700 transition-all flex items-center space-x-1"
                                      >
                                        <span>📊</span>
                                        <span>Elevation</span>
                                      </button>
                                    )}
                                  {canEditDelete(item.user_id) && (
                                    <button
                                      onClick={() =>
                                        handleDeleteClick(
                                          "distance",
                                          item.id!,
                                          item.measurement_name,
                                          item.user_id
                                        )
                                      }
                                      className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900 dark:hover:bg-opacity-20 rounded-lg border border-red-300 dark:border-red-700 transition-all"
                                    >
                                      🗑️ Delete
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Polygon Drawings */}
                  {(activeTab === "all" || activeTab === "polygon") &&
                    filteredPolygonDrawings.length > 0 && (
                      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                        <div className="px-6 py-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900 dark:to-emerald-900 dark:bg-opacity-30 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
                            <span className="text-2xl mr-2">🔷</span>
                            Polygon Drawings ({filteredPolygonDrawings.length})
                          </h3>
                          {filteredPolygonDrawings.length > 0 && (
                            <button
                              onClick={() =>
                                handleBulkDeleteClick(
                                  "polygon",
                                  "Polygon Drawings"
                                )
                              }
                              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
                            >
                              <span>🗑️</span>
                              <span>Delete All</span>
                            </button>
                          )}
                        </div>
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {filteredPolygonDrawings.map((item) => (
                            <div
                              key={item.id}
                              className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h4 className="text-sm font-medium text-gray-900 dark:text-white flex items-center space-x-2">
                                    <span>{item.polygon_name}</span>
                                    {renderUserBadge(item.username)}
                                  </h4>
                                  <div className="mt-1 flex items-center flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
                                    <span>
                                      📍 {item.coordinates?.length || 0}{" "}
                                      vertices
                                    </span>
                                    {item.area && (
                                      <span>📐 {formatArea(item.area)}</span>
                                    )}
                                    <span
                                      className="inline-block w-4 h-4 rounded border border-gray-300"
                                      style={{
                                        backgroundColor: item.fill_color
                                      }}
                                    ></span>
                                    <span>
                                      🕐 {formatDate(item.created_at)}
                                    </span>
                                  </div>
                                </div>
                                <div className="ml-4 flex items-center space-x-2">
                                  <button
                                    onClick={() =>
                                      handleViewDetails(item, "polygon")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900 dark:hover:bg-opacity-20 rounded-lg border border-blue-300 dark:border-blue-700 transition-all"
                                  >
                                    📋 Details
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleViewOnMap(item, "polygon")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900 dark:hover:bg-opacity-20 rounded-lg border border-green-300 dark:border-green-700 transition-all"
                                  >
                                    🗺️ Map
                                  </button>
                                  {canEditDelete(item.user_id) && (
                                    <button
                                      onClick={() =>
                                        handleDeleteClick(
                                          "polygon",
                                          item.id!,
                                          item.polygon_name,
                                          item.user_id
                                        )
                                      }
                                      className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900 dark:hover:bg-opacity-20 rounded-lg border border-red-300 dark:border-red-700 transition-all"
                                    >
                                      🗑️ Delete
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Circle Drawings */}
                  {(activeTab === "all" || activeTab === "circle") &&
                    filteredCircleDrawings.length > 0 && (
                      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                        <div className="px-6 py-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900 dark:to-pink-900 dark:bg-opacity-30 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
                            <span className="text-2xl mr-2">⭕</span>
                            Circle Drawings ({filteredCircleDrawings.length})
                          </h3>
                          {filteredCircleDrawings.length > 0 && (
                            <button
                              onClick={() =>
                                handleBulkDeleteClick(
                                  "circle",
                                  "Circle Drawings"
                                )
                              }
                              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
                            >
                              <span>🗑️</span>
                              <span>Delete All</span>
                            </button>
                          )}
                        </div>
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {filteredCircleDrawings.map((item) => (
                            <div
                              key={item.id}
                              className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h4 className="text-sm font-medium text-gray-900 dark:text-white flex items-center space-x-2">
                                    <span>{item.circle_name}</span>
                                    {renderUserBadge(item.username)}
                                  </h4>
                                  <div className="mt-1 flex items-center flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
                                    <span>
                                      📍 ({Number(item.center_lat).toFixed(4)},{" "}
                                      {Number(item.center_lng).toFixed(4)})
                                    </span>
                                    <span>
                                      📏 Radius: {formatDistance(item.radius)}
                                    </span>
                                    <span
                                      className="inline-block w-4 h-4 rounded-full border border-gray-300"
                                      style={{
                                        backgroundColor: item.fill_color
                                      }}
                                    ></span>
                                    <span>
                                      🕐 {formatDate(item.created_at)}
                                    </span>
                                  </div>
                                </div>
                                <div className="ml-4 flex items-center space-x-2">
                                  <button
                                    onClick={() =>
                                      handleViewDetails(item, "circle")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900 dark:hover:bg-opacity-20 rounded-lg border border-blue-300 dark:border-blue-700 transition-all"
                                  >
                                    📋 Details
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleViewOnMap(item, "circle")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900 dark:hover:bg-opacity-20 rounded-lg border border-green-300 dark:border-green-700 transition-all"
                                  >
                                    🗺️ Map
                                  </button>
                                  {canEditDelete(item.user_id) && (
                                    <button
                                      onClick={() =>
                                        handleDeleteClick(
                                          "circle",
                                          item.id!,
                                          item.circle_name,
                                          item.user_id
                                        )
                                      }
                                      className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900 dark:hover:bg-opacity-20 rounded-lg border border-red-300 dark:border-red-700 transition-all"
                                    >
                                      🗑️ Delete
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* RF Sectors */}
                  {(activeTab === "all" || activeTab === "sector") &&
                    filteredSectorRF.length > 0 && (
                      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                        <div className="px-6 py-4 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900 dark:to-red-900 dark:bg-opacity-30 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
                            <span className="text-2xl mr-2">📡</span>
                            RF Sectors ({filteredSectorRF.length})
                          </h3>
                          {filteredSectorRF.length > 0 && (
                            <button
                              onClick={() =>
                                handleBulkDeleteClick("sector", "RF Sectors")
                              }
                              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
                            >
                              <span>🗑️</span>
                              <span>Delete All</span>
                            </button>
                          )}
                        </div>
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {filteredSectorRF.map((item) => (
                            <div
                              key={item.id}
                              className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h4 className="text-sm font-medium text-gray-900 dark:text-white flex items-center space-x-2">
                                    <span>{item.sector_name}</span>
                                    {renderUserBadge(item.username)}
                                  </h4>
                                  <div className="mt-1 flex items-center flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
                                    <span>
                                      📍 ({Number(item.tower_lat).toFixed(4)},{" "}
                                      {Number(item.tower_lng).toFixed(4)})
                                    </span>
                                    <span>🔆 Azimuth: {item.azimuth}°</span>
                                    <span>📐 Beamwidth: {item.beamwidth}°</span>
                                    <span>
                                      📏 {formatDistance(item.radius)}
                                    </span>
                                    <span>📻 {item.frequency} MHz</span>
                                    <span>
                                      🕐 {formatDate(item.created_at)}
                                    </span>
                                  </div>
                                </div>
                                <div className="ml-4 flex items-center space-x-2">
                                  <button
                                    onClick={() =>
                                      handleViewDetails(item, "sector")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900 dark:hover:bg-opacity-20 rounded-lg border border-blue-300 dark:border-blue-700 transition-all"
                                  >
                                    📋 Details
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleViewOnMap(item, "sector")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900 dark:hover:bg-opacity-20 rounded-lg border border-green-300 dark:border-green-700 transition-all"
                                  >
                                    🗺️ Map
                                  </button>
                                  {canEditDelete(item.user_id) && (
                                    <button
                                      onClick={() =>
                                        handleDeleteClick(
                                          "sector",
                                          item.id!,
                                          item.sector_name,
                                          item.user_id
                                        )
                                      }
                                      className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900 dark:hover:bg-opacity-20 rounded-lg border border-red-300 dark:border-red-700 transition-all"
                                    >
                                      🗑️ Delete
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Elevation Profiles */}
                  {(activeTab === "all" || activeTab === "elevation") &&
                    filteredElevationProfiles.length > 0 && (
                      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                        <div className="px-6 py-4 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900 dark:to-purple-900 dark:bg-opacity-30 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
                            <span className="text-2xl mr-2">⛰️</span>
                            Elevation Profiles (
                            {filteredElevationProfiles.length})
                          </h3>
                          {filteredElevationProfiles.length > 0 && (
                            <button
                              onClick={() =>
                                handleBulkDeleteClick(
                                  "elevation",
                                  "Elevation Profiles"
                                )
                              }
                              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
                            >
                              <span>🗑️</span>
                              <span>Delete All</span>
                            </button>
                          )}
                        </div>
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {filteredElevationProfiles.map((item) => (
                            <div
                              key={item.id}
                              className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h4 className="text-sm font-medium text-gray-900 dark:text-white flex items-center space-x-2">
                                    <span>{item.profile_name}</span>
                                    {renderUserBadge(item.username)}
                                    {/* 🆕 Elevation Profile Badge */}
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 dark:from-green-800 dark:to-emerald-800 dark:text-green-100 border border-green-300 dark:border-green-600">
                                      📊 Profile
                                    </span>
                                  </h4>
                                  <div className="mt-1 flex items-center flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
                                    <span className="flex items-center">
                                      📏 {formatDistance(item.total_distance)}
                                    </span>
                                    {item.max_elevation !== undefined && (
                                      <span className="text-green-600 dark:text-green-400 font-medium">
                                        ⛰️{" "}
                                        {Number(item.max_elevation).toFixed(1)}m
                                      </span>
                                    )}
                                    {item.min_elevation !== undefined && (
                                      <span className="text-blue-600 dark:text-blue-400 font-medium">
                                        🏞️{" "}
                                        {Number(item.min_elevation).toFixed(1)}m
                                      </span>
                                    )}
                                    {item.elevation_gain !== undefined &&
                                      item.elevation_gain > 0 && (
                                        <span className="text-purple-600 dark:text-purple-400 font-medium">
                                          ↗️ +
                                          {Number(item.elevation_gain).toFixed(
                                            1
                                          )}
                                          m
                                        </span>
                                      )}
                                    <span>
                                      🕐 {formatDate(item.created_at)}
                                    </span>
                                  </div>
                                  {item.notes && (
                                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 italic">
                                      {item.notes}
                                    </p>
                                  )}
                                </div>
                                <div className="ml-4 flex items-center space-x-2">
                                  <button
                                    onClick={() =>
                                      handleViewDetails(item, "elevation")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900 dark:hover:bg-opacity-20 rounded-lg border border-blue-300 dark:border-blue-700 transition-all"
                                  >
                                    📋 Details
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleViewOnMap(item, "elevation")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900 dark:hover:bg-opacity-20 rounded-lg border border-green-300 dark:border-green-700 transition-all"
                                  >
                                    🗺️ Map
                                  </button>
                                  {/* 🆕 View Elevation Graph Button */}
                                  {item.elevation_data &&
                                    item.elevation_data.length > 0 && (
                                      <button
                                        onClick={() =>
                                          setElevationModal({
                                            isOpen: true,
                                            data: item
                                          })
                                        }
                                        className="px-3 py-1.5 text-xs font-medium text-purple-600 hover:bg-purple-50 dark:text-purple-400 dark:hover:bg-purple-900 dark:hover:bg-opacity-20 rounded-lg border border-purple-300 dark:border-purple-700 transition-all flex items-center space-x-1"
                                      >
                                        <span>📊</span>
                                        <span>Graph</span>
                                      </button>
                                    )}
                                  {canEditDelete(item.user_id) && (
                                    <button
                                      onClick={() =>
                                        handleDeleteClick(
                                          "elevation",
                                          item.id!,
                                          item.profile_name,
                                          item.user_id
                                        )
                                      }
                                      className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900 dark:hover:bg-opacity-20 rounded-lg border border-red-300 dark:border-red-700 transition-all"
                                    >
                                      🗑️ Delete
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Infrastructure Items */}
                  {(activeTab === "all" || activeTab === "infrastructure") &&
                    filteredInfrastructureItems.length > 0 && (
                      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                        <div className="px-6 py-4 bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900 dark:to-cyan-900 dark:bg-opacity-30 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
                            <span className="text-2xl mr-2">🏗️</span>
                            Infrastructure Items (
                            {filteredInfrastructureItems.length})
                          </h3>
                          {filteredInfrastructureItems.length > 0 && (
                            <button
                              onClick={() =>
                                handleBulkDeleteClick(
                                  "infrastructure",
                                  "Infrastructure Items"
                                )
                              }
                              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
                            >
                              <span>🗑️</span>
                              <span>Delete All</span>
                            </button>
                          )}
                        </div>
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                          {filteredInfrastructureItems.map((item) => (
                            <div
                              key={item.id}
                              className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h4 className="text-sm font-medium text-gray-900 dark:text-white flex items-center space-x-2">
                                    <span>{item.item_name}</span>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                        item.item_type === "POP"
                                          ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-800 dark:text-indigo-100"
                                          : item.item_type === "SubPOP"
                                          ? "bg-purple-100 text-purple-800 dark:bg-purple-800 dark:text-purple-100"
                                          : item.item_type === "Tower"
                                          ? "bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100"
                                          : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100"
                                      }`}
                                    >
                                      {item.item_type}
                                    </span>
                                    {renderUserBadge(item.username)}
                                  </h4>
                                  <div className="mt-1 flex items-center flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
                                    <span>
                                      📍 ({Number(item.latitude).toFixed(4)},{" "}
                                      {Number(item.longitude).toFixed(4)})
                                    </span>
                                    {item.unique_id && (
                                      <span>🔖 {item.unique_id}</span>
                                    )}
                                    <span>
                                      🕐 {formatDate(item.created_at)}
                                    </span>
                                  </div>
                                </div>
                                <div className="ml-4 flex items-center space-x-2">
                                  <button
                                    onClick={() =>
                                      handleViewDetails(item, "infrastructure")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900 dark:hover:bg-opacity-20 rounded-lg border border-blue-300 dark:border-blue-700 transition-all"
                                  >
                                    📋 Details
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleViewOnMap(item, "infrastructure")
                                    }
                                    className="px-3 py-1.5 text-xs font-medium text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900 dark:hover:bg-opacity-20 rounded-lg border border-green-300 dark:border-green-700 transition-all"
                                  >
                                    🗺️ Map
                                  </button>
                                  {canEditDelete(item.user_id) && (
                                    <button
                                      onClick={() =>
                                        handleDeleteClick(
                                          "infrastructure",
                                          item.id!,
                                          item.item_name,
                                          item.user_id
                                        )
                                      }
                                      className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900 dark:hover:bg-opacity-20 rounded-lg border border-red-300 dark:border-red-700 transition-all"
                                    >
                                      🗑️ Delete
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Empty State */}
                  {displayStats.total === 0 && !loading && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center border border-gray-200 dark:border-gray-700">
                      <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg
                          className="w-12 h-12 text-gray-400"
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
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        No Data Found
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400">
                        {searchTerm
                          ? "Try adjusting your search criteria"
                          : "Start by creating some GIS data items"}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* VIEW DETAILS MODAL */}
      {viewDetailsModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden transform transition-all">
            {/* Modal Header */}
            <div className="relative px-6 py-5 bg-gradient-to-r from-emerald-600 to-emerald-700 dark:from-emerald-600 dark:to-emerald-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white bg-opacity-20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                    <span className="text-2xl">📋</span>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">
                      {viewDetailsModal.type.charAt(0).toUpperCase() +
                        viewDetailsModal.type.slice(1)}{" "}
                      Details
                    </h2>
                    <p className="text-emerald-100 text-sm mt-0.5">
                      Complete information and metadata
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    setViewDetailsModal({ isOpen: false, data: null, type: "" })
                  }
                  className="w-10 h-10 rounded-full bg-white bg-opacity-10 hover:bg-opacity-20 backdrop-blur-sm flex items-center justify-center transition-all duration-200 group"
                >
                  <svg
                    className="w-5 h-5 text-white group-hover:rotate-90 transition-transform duration-200"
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
                </button>
              </div>
            </div>

            {/* Modal Content - Scrollable */}
            <div className="px-6 py-6 overflow-y-auto max-h-[calc(90vh-180px)]">
              {/* Render details based on type */}
              {(() => {
                const data = viewDetailsModal.data;
                const type = viewDetailsModal.type;

                // Infrastructure Details
                if (type === "infrastructure") {
                  return (
                    <div className="space-y-5">
                      {/* Basic Information */}
                      <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-5 border border-emerald-200 dark:border-emerald-800">
                        <h3 className="text-lg font-semibold text-emerald-900 dark:text-emerald-100 mb-4 flex items-center">
                          <svg
                            className="w-5 h-5 mr-2"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          Basic Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Item Name
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.item_name}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Type
                            </p>
                            <span className="inline-block px-2 py-1 rounded text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-800 dark:text-emerald-100">
                              {data.item_type}
                            </span>
                          </div>
                          {data.unique_id && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Unique ID
                              </p>
                              <p className="text-sm font-mono font-semibold text-gray-900 dark:text-white">
                                {data.unique_id}
                              </p>
                            </div>
                          )}
                          {data.status && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Status
                              </p>
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                {data.status}
                              </p>
                            </div>
                          )}
                          {data.network_id && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Network ID
                              </p>
                              <p className="text-sm font-mono font-semibold text-gray-900 dark:text-white">
                                {data.network_id}
                              </p>
                            </div>
                          )}
                          {data.ref_code && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Reference Code
                              </p>
                              <p className="text-sm font-mono font-semibold text-gray-900 dark:text-white">
                                {data.ref_code}
                              </p>
                            </div>
                          )}
                          {data.source && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Source
                              </p>
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                {data.source}
                              </p>
                            </div>
                          )}
                          {data.username && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Created By
                              </p>
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                {data.username}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Location */}
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-5 border border-blue-200 dark:border-blue-800">
                        <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4 flex items-center">
                          <svg
                            className="w-5 h-5 mr-2"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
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
                          Location
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Latitude
                            </p>
                            <p className="text-sm font-mono font-bold text-blue-600 dark:text-blue-400">
                              {Number(data.latitude).toFixed(6)}°
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Longitude
                            </p>
                            <p className="text-sm font-mono font-bold text-blue-600 dark:text-blue-400">
                              {Number(data.longitude).toFixed(6)}°
                            </p>
                          </div>
                          {data.height && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3 md:col-span-2">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Height
                              </p>
                              <p className="text-sm font-bold text-gray-900 dark:text-white">
                                {data.height} meters
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Address */}
                      {(data.address_street ||
                        data.address_city ||
                        data.address_state ||
                        data.address_pincode) && (
                        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-5 border border-purple-200 dark:border-purple-800">
                          <h3 className="text-lg font-semibold text-purple-900 dark:text-purple-100 mb-4 flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                              />
                            </svg>
                            Address
                          </h3>
                          <div className="bg-white dark:bg-gray-800 rounded p-4">
                            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                              {[
                                data.address_street,
                                data.address_city,
                                data.address_state,
                                data.address_pincode
                              ]
                                .filter(Boolean)
                                .join(", ")}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Contact Information */}
                      {(data.contact_name ||
                        data.contact_phone ||
                        data.contact_email) && (
                        <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-5 border border-orange-200 dark:border-orange-800">
                          <h3 className="text-lg font-semibold text-orange-900 dark:text-orange-100 mb-4 flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                              />
                            </svg>
                            Contact Information
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {data.contact_name && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Name
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.contact_name}
                                </p>
                              </div>
                            )}
                            {data.contact_phone && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Phone
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.contact_phone}
                                </p>
                              </div>
                            )}
                            {data.contact_email && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3 md:col-span-2">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Email
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.contact_email}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Technical Details */}
                      {(data.structure_type ||
                        data.power_source ||
                        data.ups_availability !== undefined ||
                        data.bandwidth ||
                        data.ups_capacity ||
                        data.backup_capacity) && (
                        <div className="bg-cyan-50 dark:bg-cyan-900/20 rounded-lg p-5 border border-cyan-200 dark:border-cyan-800">
                          <h3 className="text-lg font-semibold text-cyan-900 dark:text-cyan-100 mb-4 flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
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
                            Technical Details
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {data.structure_type && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Structure Type
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.structure_type}
                                </p>
                              </div>
                            )}
                            {data.power_source && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Power Source
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.power_source}
                                </p>
                              </div>
                            )}
                            {data.ups_availability !== undefined && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  UPS
                                </p>
                                <span
                                  className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                                    data.ups_availability
                                      ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                                      : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                                  }`}
                                >
                                  {data.ups_availability
                                    ? "Available"
                                    : "Not Available"}
                                </span>
                              </div>
                            )}
                            {data.ups_capacity && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  UPS Capacity
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.ups_capacity}
                                </p>
                              </div>
                            )}
                            {data.backup_capacity && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Backup Capacity
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.backup_capacity}
                                </p>
                              </div>
                            )}
                            {data.bandwidth && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Bandwidth
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.bandwidth}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Rental Information */}
                      {(data.is_rented ||
                        data.rent_amount ||
                        data.landlord_name ||
                        data.landlord_contact ||
                        data.agreement_start_date ||
                        data.agreement_end_date) && (
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-5 border border-yellow-200 dark:border-yellow-800">
                          <h3 className="text-lg font-semibold text-yellow-900 dark:text-yellow-100 mb-4 flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                              />
                            </svg>
                            Rental Information
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {data.is_rented !== undefined && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Is Rented
                                </p>
                                <span
                                  className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                                    data.is_rented
                                      ? "bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100"
                                      : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100"
                                  }`}
                                >
                                  {data.is_rented ? "Yes" : "No"}
                                </span>
                              </div>
                            )}
                            {data.rent_amount && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Rent Amount
                                </p>
                                <p className="text-sm font-bold text-gray-900 dark:text-white">
                                  ₹
                                  {Number(data.rent_amount).toLocaleString(
                                    "en-IN"
                                  )}
                                </p>
                              </div>
                            )}
                            {data.landlord_name && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Landlord Name
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.landlord_name}
                                </p>
                              </div>
                            )}
                            {data.landlord_contact && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Landlord Contact
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {data.landlord_contact}
                                </p>
                              </div>
                            )}
                            {data.agreement_start_date && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Agreement Start
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {formatDate(data.agreement_start_date)}
                                </p>
                              </div>
                            )}
                            {data.agreement_end_date && (
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  Agreement End
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {formatDate(data.agreement_end_date)}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Equipment Details */}
                      {(data.ofc_details || data.equipment_details) && (
                        <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-5 border border-indigo-200 dark:border-indigo-800">
                          <h3 className="text-lg font-semibold text-indigo-900 dark:text-indigo-100 mb-4 flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
                              />
                            </svg>
                            Equipment Details
                          </h3>
                          {data.ofc_details && (
                            <div className="mb-3">
                              <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                                OFC Details:
                              </p>
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <pre className="text-xs text-gray-700 dark:text-gray-300 overflow-auto whitespace-pre-wrap">
                                  {typeof data.ofc_details === "string"
                                    ? data.ofc_details
                                    : JSON.stringify(data.ofc_details, null, 2)}
                                </pre>
                              </div>
                            </div>
                          )}
                          {data.equipment_details && (
                            <div>
                              <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                                Equipment Details:
                              </p>
                              <div className="bg-white dark:bg-gray-800 rounded p-3">
                                <pre className="text-xs text-gray-700 dark:text-gray-300 overflow-auto whitespace-pre-wrap">
                                  {typeof data.equipment_details === "string"
                                    ? data.equipment_details
                                    : JSON.stringify(
                                        data.equipment_details,
                                        null,
                                        2
                                      )}
                                </pre>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Notes */}
                      {data.notes && (
                        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                            Notes
                          </h3>
                          <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                            {data.notes}
                          </p>
                        </div>
                      )}

                      {/* System Information */}
                      <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-5 border border-gray-300 dark:border-gray-600">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                          <svg
                            className="w-5 h-5 mr-2"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                            />
                          </svg>
                          System Information
                        </h3>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="bg-white dark:bg-gray-700 rounded p-2">
                            <p className="text-gray-500 dark:text-gray-400 mb-1">
                              ID
                            </p>
                            <p className="font-mono font-semibold text-gray-900 dark:text-white">
                              {data.id}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-700 rounded p-2">
                            <p className="text-gray-500 dark:text-gray-400 mb-1">
                              User ID
                            </p>
                            <p className="font-mono font-semibold text-gray-900 dark:text-white">
                              {data.user_id}
                            </p>
                          </div>
                          {data.region_id && (
                            <div className="bg-white dark:bg-gray-700 rounded p-2">
                              <p className="text-gray-500 dark:text-gray-400 mb-1">
                                Region ID
                              </p>
                              <p className="font-mono font-semibold text-gray-900 dark:text-white">
                                {data.region_id}
                              </p>
                            </div>
                          )}
                          {data.created_by && (
                            <div className="bg-white dark:bg-gray-700 rounded p-2">
                              <p className="text-gray-500 dark:text-gray-400 mb-1">
                                Created By
                              </p>
                              <p className="font-mono font-semibold text-gray-900 dark:text-white">
                                {data.created_by}
                              </p>
                            </div>
                          )}
                          <div className="bg-white dark:bg-gray-700 rounded p-2 col-span-2">
                            <p className="text-gray-500 dark:text-gray-400 mb-1">
                              Created At
                            </p>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {formatDate(data.created_at)}
                            </p>
                          </div>
                          {data.updated_at && (
                            <div className="bg-white dark:bg-gray-700 rounded p-2 col-span-2">
                              <p className="text-gray-500 dark:text-gray-400 mb-1">
                                Last Updated
                              </p>
                              <p className="font-semibold text-gray-900 dark:text-white">
                                {formatDate(data.updated_at)}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                // Distance Measurement Details
                if (type === "distance") {
                  return (
                    <div className="space-y-5">
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-5 border border-blue-200 dark:border-blue-800">
                        <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4">
                          📏 Measurement Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Name
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.measurement_name}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Distance
                            </p>
                            <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
                              {formatDistance(data.total_distance)}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Points
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.points?.length || 0}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Created
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {formatDate(data.created_at)}
                            </p>
                          </div>
                          {data.notes && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3 md:col-span-2">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Notes
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300">
                                {data.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                // Polygon Drawing Details
                if (type === "polygon") {
                  return (
                    <div className="space-y-5">
                      <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-5 border border-green-200 dark:border-green-800">
                        <h3 className="text-lg font-semibold text-green-900 dark:text-green-100 mb-4">
                          🔷 Polygon Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Name
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.polygon_name}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Area
                            </p>
                            <p className="text-lg font-bold text-green-600 dark:text-green-400">
                              {formatArea(data.area)}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Vertices
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.coordinates?.length || 0}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Fill Color
                            </p>
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-6 h-6 rounded border border-gray-300"
                                style={{ backgroundColor: data.fill_color }}
                              ></div>
                              <span className="text-xs font-mono text-gray-700 dark:text-gray-300">
                                {data.fill_color}
                              </span>
                            </div>
                          </div>
                          {data.notes && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3 md:col-span-2">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Notes
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300">
                                {data.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                // Circle Drawing Details
                if (type === "circle") {
                  return (
                    <div className="space-y-5">
                      <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-5 border border-purple-200 dark:border-purple-800">
                        <h3 className="text-lg font-semibold text-purple-900 dark:text-purple-100 mb-4">
                          ⭕ Circle Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Name
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.circle_name}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Radius
                            </p>
                            <p className="text-lg font-bold text-purple-600 dark:text-purple-400">
                              {formatDistance(data.radius)}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Center Latitude
                            </p>
                            <p className="text-sm font-mono font-semibold text-gray-900 dark:text-white">
                              {Number(data.center_lat).toFixed(6)}°
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Center Longitude
                            </p>
                            <p className="text-sm font-mono font-semibold text-gray-900 dark:text-white">
                              {Number(data.center_lng).toFixed(6)}°
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Fill Color
                            </p>
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-6 h-6 rounded-full border border-gray-300"
                                style={{ backgroundColor: data.fill_color }}
                              ></div>
                              <span className="text-xs font-mono text-gray-700 dark:text-gray-300">
                                {data.fill_color}
                              </span>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Created
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {formatDate(data.created_at)}
                            </p>
                          </div>
                          {data.notes && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3 md:col-span-2">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Notes
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300">
                                {data.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                // Sector RF Details
                if (type === "sector") {
                  return (
                    <div className="space-y-5">
                      <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-5 border border-orange-200 dark:border-orange-800">
                        <h3 className="text-lg font-semibold text-orange-900 dark:text-orange-100 mb-4">
                          📡 RF Sector Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Name
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.sector_name}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Frequency
                            </p>
                            <p className="text-lg font-bold text-orange-600 dark:text-orange-400">
                              {data.frequency} MHz
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Azimuth
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.azimuth}°
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Beamwidth
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.beamwidth}°
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Radius
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {formatDistance(data.radius)}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Tower Location
                            </p>
                            <p className="text-xs font-mono text-gray-700 dark:text-gray-300">
                              {Number(data.tower_lat).toFixed(4)}°,{" "}
                              {Number(data.tower_lng).toFixed(4)}°
                            </p>
                          </div>
                          {data.notes && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3 md:col-span-2">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Notes
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300">
                                {data.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                // Elevation Profile Details
                if (type === "elevation") {
                  return (
                    <div className="space-y-5">
                      <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-5 border border-indigo-200 dark:border-indigo-800">
                        <h3 className="text-lg font-semibold text-indigo-900 dark:text-indigo-100 mb-4">
                          ⛰️ Elevation Profile Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Name
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.profile_name}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Total Distance
                            </p>
                            <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                              {formatDistance(data.total_distance)}
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Max Elevation
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.max_elevation}m
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Min Elevation
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {data.min_elevation}m
                            </p>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded p-3">
                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              Created
                            </p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {formatDate(data.created_at)}
                            </p>
                          </div>
                          {data.notes && (
                            <div className="bg-white dark:bg-gray-800 rounded p-3 md:col-span-2">
                              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                Notes
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300">
                                {data.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                // Fallback for unknown types
                return (
                  <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <pre className="text-xs text-gray-700 dark:text-gray-300 overflow-auto">
                      {JSON.stringify(data, null, 2)}
                    </pre>
                  </div>
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900 dark:bg-opacity-50 border-t border-gray-200 dark:border-gray-700 flex justify-end">
              <button
                onClick={() =>
                  setViewDetailsModal({ isOpen: false, data: null, type: "" })
                }
                className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg font-medium shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full transform transition-all">
            <div className="relative px-6 py-5 bg-gradient-to-r from-red-600 to-rose-600 dark:from-red-700 dark:to-rose-700 rounded-t-2xl">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <svg
                    className="w-7 h-7 text-white"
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
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    Confirm Delete
                  </h2>
                  <p className="text-red-100 text-sm mt-0.5">
                    This action cannot be undone
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-6 space-y-4">
              <p className="text-gray-700 dark:text-gray-300">
                Are you sure you want to permanently delete this item?
              </p>

              <div className="relative overflow-hidden bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-900 dark:from-opacity-30 dark:to-rose-900 dark:to-opacity-30 rounded-xl p-4 border-2 border-red-200 dark:border-red-800">
                <div className="relative">
                  <div className="flex items-center mb-2">
                    <div className="w-8 h-8 bg-red-600 dark:bg-red-500 rounded-lg flex items-center justify-center mr-2">
                      <svg
                        className="w-5 h-5 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </div>
                    <p className="text-xs font-bold text-red-900 dark:text-red-100 uppercase tracking-wide">
                      {deleteConfirmModal.type}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white break-words">
                    {deleteConfirmModal.itemName}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-2 bg-amber-50 dark:bg-amber-900 dark:bg-opacity-20 rounded-lg p-3 border border-amber-200 dark:border-amber-800">
                <svg
                  className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5"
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
                <p className="text-xs text-amber-900 dark:text-amber-100 font-medium">
                  All associated data will be permanently removed from the
                  system.
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900 dark:bg-opacity-50 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3 rounded-b-2xl">
              <button
                onClick={() =>
                  setDeleteConfirmModal({
                    isOpen: false,
                    type: "",
                    id: null,
                    itemName: "",
                    userId: undefined
                  })
                }
                className="px-5 py-2.5 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg font-medium border-2 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transform hover:scale-105 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-lg font-medium shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK DELETE CONFIRMATION MODAL */}
      {bulkDeleteModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full transform transition-all">
            <div className="relative px-6 py-5 bg-gradient-to-r from-red-600 to-rose-600 dark:from-red-700 dark:to-rose-700 rounded-t-2xl">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <svg
                    className="w-7 h-7 text-white"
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
                <div>
                  <h2 className="text-2xl font-bold text-white">
                    Bulk Delete Warning
                  </h2>
                  <p className="text-red-100 text-sm mt-0.5">
                    This will delete ALL items in this category
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-6 space-y-4">
              <p className="text-gray-700 dark:text-gray-300">
                Are you sure you want to permanently delete ALL items in this
                category?
              </p>

              <div className="relative overflow-hidden bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-900 dark:from-opacity-30 dark:to-rose-900 dark:to-opacity-30 rounded-xl p-4 border-2 border-red-200 dark:border-red-800">
                <div className="relative">
                  <div className="flex items-center mb-2">
                    <div className="w-8 h-8 bg-red-600 dark:bg-red-500 rounded-lg flex items-center justify-center mr-2">
                      <svg
                        className="w-5 h-5 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </div>
                    <p className="text-xs font-bold text-red-900 dark:text-red-100 uppercase tracking-wide">
                      Category: {bulkDeleteModal.categoryLabel}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {selectedUserId === "me" &&
                      "All YOUR items in this category will be deleted"}
                    {selectedUserId === "all" &&
                      user?.role === "Admin" &&
                      "ALL USERS' items in this category will be deleted"}
                    {typeof selectedUserId === "number" &&
                      user?.role === "Admin" &&
                      "All items from the selected user in this category will be deleted"}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-2 bg-amber-50 dark:bg-amber-900 dark:bg-opacity-20 rounded-lg p-3 border border-amber-200 dark:border-amber-800">
                <svg
                  className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5"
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
                <p className="text-xs text-amber-900 dark:text-amber-100 font-medium">
                  This action cannot be undone! All data will be permanently
                  removed from the database.
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900 dark:bg-opacity-50 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3 rounded-b-2xl">
              <button
                onClick={() =>
                  setBulkDeleteModal({
                    isOpen: false,
                    category: "",
                    categoryLabel: ""
                  })
                }
                className="px-5 py-2.5 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg font-medium border-2 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transform hover:scale-105 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBulkDelete}
                className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-lg font-medium shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              >
                Delete All Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATION MODAL */}
      {notificationModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full transform transition-all">
            <div className="p-6">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  {notificationModal.type === "success" && (
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
                      <svg
                        className="w-8 h-8 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                  )}
                  {notificationModal.type === "error" && (
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-lg">
                      <svg
                        className="w-8 h-8 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </div>
                  )}
                  {notificationModal.type === "warning" && (
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg">
                      <svg
                        className="w-8 h-8 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                        />
                      </svg>
                    </div>
                  )}
                  {notificationModal.type === "info" && (
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                      <svg
                        className="w-8 h-8 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                  )}
                </div>

                <div className="flex-1 pt-1">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                    {notificationModal.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                    {notificationModal.message}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900 dark:bg-opacity-50 border-t border-gray-200 dark:border-gray-700 flex justify-end rounded-b-2xl">
              <button
                onClick={() =>
                  setNotificationModal({
                    isOpen: false,
                    type: "success",
                    title: "",
                    message: ""
                  })
                }
                className={`px-6 py-2.5 text-sm font-medium text-white rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 ${
                  notificationModal.type === "success"
                    ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                    : notificationModal.type === "error"
                    ? "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700"
                    : notificationModal.type === "warning"
                    ? "bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700"
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                }`}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🆕 Elevation Graph Modal */}
      {elevationModal.isOpen && elevationModal.data && (
        <ElevationGraphModal
          isOpen={elevationModal.isOpen}
          onClose={() => setElevationModal({ isOpen: false, data: null })}
          measurementData={elevationModal.data}
        />
      )}
    </div>
  );
};

export default GISDataHub;
