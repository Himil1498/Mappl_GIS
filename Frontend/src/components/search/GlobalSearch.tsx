/**
 * Global Search Component
 * Main search interface with multi-source search capabilities
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import SearchService from "../../services/searchService";
import BookmarkService from "../../services/bookmarkService";
import dbSearchHistoryService from "../../services/searchHistoryService"; // Database service
import { createVisualizationForEntry } from "../../utils/mapVisualization";
import * as apiService from "../../services/apiService";
import EnhancedSelect from "../common/EnhancedSelect";
import {
  SearchResult,
  SearchType,
  SearchQuery
} from "../../types/search.types";

interface GlobalSearchProps {
  map: any | null; // Mappls map instance
  onResultSelect?: (result: SearchResult) => void;
  onViewDetails?: (data: any, type: string, overlays: any[]) => void;
}

const GlobalSearch: React.FC<GlobalSearchProps> = ({ map, onResultSelect, onViewDetails }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState<SearchType>("place");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [recentSearches, setRecentSearches] = useState<SearchQuery[]>([]);
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [currentOverlays, setCurrentOverlays] = useState<any[]>([]);
  const [dialogMessage, setDialogMessage] = useState<string | null>(null);

  // User filtering for admin/manager
  const [usersList, setUsersList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | undefined>(undefined);
  const [currentUserRole, setCurrentUserRole] = useState<string>("");
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  // 🆕 Elevation data filter
  const [elevationFilter, setElevationFilter] = useState<boolean>(false);

  const searchService = useRef<SearchService | null>(null);
  const bookmarkService = useRef<BookmarkService | null>(null);
  const historyService = useRef<any>(null); // localStorage-based history service
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Close search panel on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsExpanded(false);
        setShowHistory(false);
        setShowBookmarks(false);
      }
    };

    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isExpanded]);

  const showDialog = (message: string) => {
    setDialogMessage(message);
    setTimeout(() => setDialogMessage(null), 3000);
  };

  useEffect(() => {
    if (map) {
      searchService.current = new SearchService(map);
      bookmarkService.current = new BookmarkService();
      // Note: historyService is localStorage-based, created inside SearchService
      // dbSearchHistoryService is the database service (already instantiated)
      loadRecentSearches();
      loadUsersList(); // Load users list for admin/manager
    }
  }, [map]);

  // Load users list for admin/manager`
  const loadUsersList = async () => {
    try {
      // ✅ Read from sessionStorage (not localStorage) - authSlice saves to sessionStorage
      const currentUser = JSON.parse(sessionStorage.getItem('opti_connect_user') || '{}');
      const role = (currentUser.role || '').toLowerCase(); // Normalize to lowercase
      setCurrentUserRole(role);

      console.log('🔍 GlobalSearch: Current user role:', currentUser.role, '→ normalized:', role);

      // Only load users list if admin or manager
      if (role === 'admin' || role === 'manager') {
        console.log('✅ User is admin/manager, loading users list...');
        setIsLoadingUsers(true);
        const response = await apiService.getUsersList();
        console.log('📋 Users list response:', response);
        if (response && response.success && Array.isArray(response.users)) {
          setUsersList(response.users);
          console.log(`✅ Loaded ${response.users.length} users for dropdown`);
        }
        setIsLoadingUsers(false);
      } else {
        console.log('⚠️ User is not admin/manager, dropdown will not appear');
      }
    } catch (error) {
      console.error('Error loading users list:', error);
      setIsLoadingUsers(false);
    }
  };

  // Listen for bookmark deletion events from map
  useEffect(() => {
    const handleBookmarkDeleted = () => {
      loadBookmarks();
      showDialog("✅ Bookmark deleted successfully!");
    };

    window.addEventListener("bookmarkDeleted", handleBookmarkDeleted);
    return () =>
      window.removeEventListener("bookmarkDeleted", handleBookmarkDeleted);
  }, []);

  const loadRecentSearches = () => {
    if (historyService.current) {
      const recent = historyService.current.getRecent(5);
      setRecentSearches(recent);
    }
  };

  const loadBookmarks = () => {
    if (bookmarkService.current) {
      const allBookmarks = bookmarkService.current.getBookmarks();
      setBookmarks(allBookmarks);
    }
  };

  const handleBookmarkClick = (bookmark: any) => {
    // Clear existing overlays
    clearAllOverlays();

    // Navigate to bookmark location
    if (map) {
      map.panTo(bookmark.location);
      map.setZoom(15);
    }

    // Create data entry format for visualization
    const entry = {
      id: bookmark.id,
      type: "Bookmark",
      name: bookmark.name,
      createdAt: bookmark.createdAt,
      data: {
        ...bookmark,
        type: "Bookmark"
      }
    };

    // Use the same visualization as Map Layers Control
    if (map) {
      const overlays = createVisualizationForEntry(
        entry,
        map,
        bookmarkService.current || undefined
      );
      setCurrentOverlays(overlays);
    }
  };

  const performSearch = useCallback(
    async (searchQuery: string, type?: SearchType) => {
      if (!searchQuery.trim() || !searchService.current) return;

      setIsSearching(true);
      setIsExpanded(true);

      try {
        let searchResults = await searchService.current.search(
          searchQuery,
          type
        );

        // 🆕 Apply elevation filter if enabled
        if (elevationFilter && type === 'savedData') {
          searchResults = searchResults.filter((result) => {
            // Only filter distance measurements
            if (result.source === 'saved' && result.data?.type === 'Distance') {
              return result.data?.elevation_data && result.data.elevation_data.length > 0;
            }
            // Keep other types
            return true;
          });
        }

        setResults(searchResults);

        // Save to LOCAL history (localStorage)
        if (historyService.current && searchResults.length > 0) {
          const historyEntry: SearchQuery = {
            id: `search_${Date.now()}`,
            query: searchQuery,
            type: type || "place",
            timestamp: new Date(),
            results: searchResults
          };
          historyService.current.addToHistory(historyEntry);
          loadRecentSearches();
        }

        // Save to DATABASE history (backend)
        if (searchResults.length > 0) {
          try {
            const dbSearchType = dbSearchHistoryService.mapSearchType(type || 'place');
            await dbSearchHistoryService.addSearchToHistory(
              searchQuery,
              dbSearchType,
              searchResults.length
            );
            console.log('✅ Search saved to database history');
          } catch (dbError) {
            console.warn('⚠️ Failed to save search to database:', dbError);
            // Don't block the search if database save fails
          }
        }
      } catch (error) {
        console.error("Search error:", error);
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    },
    [elevationFilter] // 🆕 Add elevationFilter to dependencies
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);

    // Debounce search
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (value.trim().length >= 2) {
      searchTimeoutRef.current = setTimeout(() => {
        performSearch(value, searchType);
      }, 500);
    } else {
      setResults([]);
      // Don't close the search box, just clear results
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && query.trim()) {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
      performSearch(query, searchType);
    } else if (e.key === "Escape") {
      clearSearch();
    }
  };

  const clearAllOverlays = () => {
    if (!map) return;

    currentOverlays.forEach((overlay) => {
      try {
        // Leaflet/Mappls overlay removal
        if (overlay && overlay.remove) {
          overlay.remove(); // Leaflet method
        } else if (overlay && map.removeLayer) {
          map.removeLayer(overlay); // Alternative Leaflet method
        }
      } catch (error) {
        console.warn("Error removing overlay:", error);
      }
    });
    setCurrentOverlays([]);
  };

  /**
   * Transform search result data to match ViewOnMapDetails format
   */
  const transformDataForDetails = (result: SearchResult) => {
    const data = result.data;
    let transformed: any = { ...data };
    let type = "infrastructure"; // Default

    // Determine type and transform data
    // IMPORTANT: Check Distance FIRST (distance measurements can have elevation data too)
    if (data.type === "Infrastructure" || data.item_type) {
      type = "infrastructure";
      // Transform coordinates
      transformed.latitude = data.latitude || result.location?.lat;
      transformed.longitude = data.longitude || result.location?.lng;
    } else if (data.type === "Distance" || (data.points && data.total_distance !== undefined)) {
      type = "distance";
      transformed.points = data.points || [];
      transformed.total_distance = data.totalDistance || data.total_distance;
      transformed.measurement_name = data.name || result.name;

      // 🔍 DEBUG: Check if elevation data exists in source
      console.log('🔍 GlobalSearch transformDataForDetails - Distance data:', {
        hasElevationData: !!data.elevation_data,
        elevationDataLength: data.elevation_data?.length,
        max_elevation: data.max_elevation,
        min_elevation: data.min_elevation,
        elevation_gain: data.elevation_gain,
        elevation_loss: data.elevation_loss,
        rawData: data
      });

      // 🆕 Include elevation data if available
      if (data.elevation_data) {
        transformed.elevation_data = data.elevation_data;
        transformed.max_elevation = data.max_elevation;
        transformed.min_elevation = data.min_elevation;
        transformed.elevation_gain = data.elevation_gain;
        transformed.elevation_loss = data.elevation_loss;

        console.log('✅ GlobalSearch: Elevation data INCLUDED in transformed data');
      } else {
        console.warn('⚠️ GlobalSearch: NO elevation data found in source data');
      }
    } else if (data.type === "Polygon" || data.coordinates || data.vertices) {
      type = "polygon";
      transformed.coordinates = data.coordinates || data.vertices || [];
      transformed.polygon_name = data.name || result.name;
    } else if (data.type === "Circle" || data.radius) {
      type = "circle";
      transformed.center_lat = data.center?.lat || data.center_lat;
      transformed.center_lng = data.center?.lng || data.center_lng;
      transformed.circle_name = data.name || result.name;
    } else if (data.type === "SectorRF" || data.azimuth) {
      type = "sector";
      transformed.tower_lat = data.center?.lat || data.tower_lat;
      transformed.tower_lng = data.center?.lng || data.tower_lng;
      transformed.sector_name = data.name || result.name;
    } else if (data.type === "Elevation" && data.profile_name) {
      // Standalone elevation profile (not distance measurement with elevation)
      type = "elevation";
      const points = data.points || [];
      transformed.start_point = data.start_point || (points.length > 0 ? points[0] : null);
      transformed.end_point = data.end_point || (points.length > 1 ? points[points.length - 1] : null);
      transformed.points = points;
      transformed.total_distance = data.totalDistance || data.total_distance;
      transformed.max_elevation = data.max_elevation || data.maxElevation;
      transformed.min_elevation = data.min_elevation || data.minElevation;
      transformed.elevation_data = data.elevation_data || data.elevationData;
      transformed.profile_name = data.name || data.profile_name || result.name;
      if (data.highPoint) {
        transformed.highPoint = data.highPoint;
      }
      if (data.lowPoint) {
        transformed.lowPoint = data.lowPoint;
      }
    }

    return { transformed, type };
  };

  /**
   * Create overlays for saved data (simplified from MapPage)
   */
  const createOverlaysForSavedData = (result: SearchResult): any[] => {
    if (!map) return [];

    const overlays: any[] = [];
    const data = result.data;

    // Similar to MapPage's createViewOnMapOverlays but tailored for search results
    // This creates the visual overlays without InfoWindows (ViewOnMapDetails handles that)

    if (data.type === "Infrastructure" || data.item_type) {
      const position = {
        lat: Number(data.latitude || result.location?.lat),
        lng: Number(data.longitude || result.location?.lng)
      };

      // 🆕 Get differentiated icon based on POP vs SubPOP and KML vs Manual
      const getInfrastructureIcon = () => {
        const source = data.source || "Manual";
        const isKML = source === "KML";
        const itemType = data.item_type || data.type || "POP";
        const isPOP = itemType === "POP";

        // Color scheme matching InfrastructureManagementTool
        let fillColor = "";
        if (isKML) {
          fillColor = isPOP ? "#4CAF50" : "#8BC34A"; // Green shades for KML
        } else {
          fillColor = isPOP ? "#2196F3" : "#03A9F4"; // Blue shades for Manual
        }

        // Different shapes for POP vs SubPOP
        if (isPOP) {
          // POP: Pin/marker shape 📍
          return {
            path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
            fillColor: fillColor,
            fillOpacity: 1,
            strokeColor: "#FFFFFF",
            strokeWeight: 2,
            scale: 1.5,
            anchor: new google.maps.Point(12, 22)
          };
        } else {
          // SubPOP: Circle shape ⭕
          return {
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: fillColor,
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
            scale: 8
          };
        }
      };

      const marker = new google.maps.Marker({
        position,
        map,
        title: result.name,
        icon: getInfrastructureIcon(),
        label: {
          text: (data.item_type === "POP" || data.type === "POP") ? "P" : "S",
          color: "#FFFFFF",
          fontSize: "11px",
          fontWeight: "bold"
        }
      });
      overlays.push(marker);

      // Pan to location
      map.panTo(position);
      map.setZoom(15);
    } else if (data.type === "Distance" && data.points) {
      const polyline = new google.maps.Polyline({
        path: data.points,
        geodesic: true,
        strokeColor: "#FF0000",
        strokeOpacity: 1.0,
        strokeWeight: 4,
        map
      });
      overlays.push(polyline);

      // Add markers for start and end
      const startMarker = new google.maps.Marker({
        position: data.points[0],
        map,
        label: { text: "A", color: "white", fontWeight: "bold" }
      });
      const endMarker = new google.maps.Marker({
        position: data.points[data.points.length - 1],
        map,
        label: { text: "B", color: "white", fontWeight: "bold" }
      });
      overlays.push(startMarker, endMarker);

      // Fit bounds
      const bounds = new google.maps.LatLngBounds();
      data.points.forEach((p: any) => bounds.extend(p));
      map.fitBounds(bounds);
    } else if (data.type === "Elevation" && data.points) {
      // 🔧 MULTI-POINT SUPPORT: Create polyline and markers for all points
      const polyline = new google.maps.Polyline({
        path: data.points,
        geodesic: true,
        strokeColor: "#8B4513",
        strokeOpacity: 1.0,
        strokeWeight: 4,
        map
      });
      overlays.push(polyline);

      // Create markers for all measurement points (A, B, C, D...)
      data.points.forEach((point: google.maps.LatLngLiteral, index: number) => {
        const label = String.fromCharCode(65 + index); // A, B, C, D...
        const isStart = index === 0;
        const isEnd = index === data.points.length - 1;

        const marker = new google.maps.Marker({
          position: point,
          map,
          label: { text: label, color: "white", fontWeight: "bold" },
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: isStart ? "#10B981" : (isEnd ? "#EF4444" : "#8B4513"),
            fillOpacity: 1,
            strokeColor: "#FFFFFF",
            strokeWeight: 2
          },
          title: `Point ${label}${isStart ? ' (Start)' : ''}${isEnd ? ' (End)' : ''}`
        });
        overlays.push(marker);
      });

      const bounds = new google.maps.LatLngBounds();
      data.points.forEach((p: any) => bounds.extend(p));
      map.fitBounds(bounds);
    } else if (data.type === "Polygon" && (data.coordinates || data.vertices)) {
      const coords = data.coordinates || data.vertices;

      // 🔍 DEBUG: Log polygon coordinates
      console.log('🔍 Polygon coordinates:', coords);
      console.log('🔍 Polygon data:', data);

      const polygon = new google.maps.Polygon({
        paths: coords,
        strokeColor: data.stroke_color || "#000000",
        strokeOpacity: 1.0,
        strokeWeight: 2,
        fillColor: data.fill_color || "#FF0000",
        fillOpacity: data.opacity || 0.35,
        map
      });
      overlays.push(polygon);

      const bounds = new google.maps.LatLngBounds();
      coords.forEach((p: any) => bounds.extend(p));
      map.fitBounds(bounds);
    } else if (data.type === "Circle" && data.radius) {
      const center = {
        lat: Number(data.center?.lat || data.center_lat),
        lng: Number(data.center?.lng || data.center_lng)
      };

      const circle = new google.maps.Circle({
        center,
        radius: Number(data.radius),
        strokeColor: data.stroke_color || "#4285F4",
        strokeOpacity: 1.0,
        strokeWeight: 3,
        fillColor: data.fill_color || "#4285F4",
        fillOpacity: Number(data.opacity) || 0.4,
        map
      });
      overlays.push(circle);

      const marker = new google.maps.Marker({
        position: center,
        map,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: "#4CAF50",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 3
        }
      });
      overlays.push(marker);

      map.fitBounds(circle.getBounds()!);
    } else if (data.type === "SectorRF" && data.azimuth) {
      const center = {
        lat: Number(data.center?.lat || data.tower_lat),
        lng: Number(data.center?.lng || data.tower_lng)
      };

      // Calculate sector path
      const sectorPath: google.maps.LatLngLiteral[] = [center];
      const startAngle = data.azimuth - data.beamwidth / 2;
      const endAngle = data.azimuth + data.beamwidth / 2;

      for (let angle = startAngle; angle <= endAngle; angle += 1) {
        const point = google.maps.geometry.spherical.computeOffset(
          new google.maps.LatLng(center.lat, center.lng),
          data.radius,
          angle
        );
        sectorPath.push({ lat: point.lat(), lng: point.lng() });
      }
      sectorPath.push(center);

      const polygon = new google.maps.Polygon({
        paths: sectorPath,
        strokeColor: data.stroke_color || "#FF6B6B",
        strokeOpacity: 1.0,
        strokeWeight: 2,
        fillColor: data.fill_color || "#FF6B6B",
        fillOpacity: data.opacity || 0.35,
        map
      });
      overlays.push(polygon);

      const marker = new google.maps.Marker({
        position: center,
        map,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: "#FF6B6B",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2
        }
      });
      overlays.push(marker);

      map.panTo(center);
      map.setZoom(13);
    }

    return overlays;
  };

  const handleResultClick = (result: SearchResult) => {
    // Clear existing overlays first
    clearAllOverlays();

    // For saved data, use the same approach as GISDataHub
    if (result.source === "saved") {
      // 🔍 DEBUG: Log the raw search result data
      console.log('🔍 GlobalSearch handleResultClick - Raw result:', result);
      console.log('🔍 Result.data:', result.data);
      console.log('🔍 Result.location:', result.location);

      // Transform data for ViewOnMapDetails
      const { transformed, type } = transformDataForDetails(result);

      console.log('🔍 Transformed data:', transformed);
      console.log('🔍 Type:', type);
      console.log('🔍 Has elevation_data in transformed?', !!transformed.elevation_data);
      console.log('🔍 Elevation data length:', transformed.elevation_data?.length);

      // Use the same approach as GISDataHub - save to sessionStorage and navigate to map
      const dataToStore = { data: transformed, type };
      console.log('🔍 Data being saved to sessionStorage:', dataToStore);
      sessionStorage.setItem("viewOnMapData", JSON.stringify(dataToStore));

      // If we're already on the map page, force reload by navigating away and back
      if (window.location.pathname === '/map') {
        window.location.reload();
      } else {
        navigate('/map');
      }
    } else {
      // For place/coordinate searches, use Leaflet/Mappls marker
      if (!map || !window.L) {
        console.error("Map or Leaflet not available");
        return;
      }

      // Pan to location and set zoom
      map.setView([result.location.lat, result.location.lng], 15);

      // Create custom marker icon
      const markerColor = result.type === "coordinates" ? "#6366F1" : "#3B82F6";
      const markerIcon = window.L.divIcon({
        className: 'custom-search-marker',
        html: `
          <div style="
            position: relative;
            width: 30px;
            height: 30px;
            background: ${markerColor};
            border: 3px solid white;
            border-radius: 50%;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-center: center;
            font-size: 16px;
          ">
            <span style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);">
              ${result.type === "coordinates" ? "📍" : "📌"}
            </span>
          </div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      // Create marker
      const marker = window.L.marker([result.location.lat, result.location.lng], {
        icon: markerIcon,
        title: result.name
      }).addTo(map);

      // Create popup content
      const popupContent = `
        <div style="padding: 12px; max-width: 350px; font-family: system-ui, -apple-system, sans-serif;">
          <div style="background: linear-gradient(135deg, ${
            result.type === "coordinates"
              ? "#6366F1 0%, #4F46E5"
              : "#3B82F6 0%, #2563EB"
          } 100%); color: white; padding: 12px; margin: -12px -12px 12px -12px; border-radius: 8px 8px 0 0;">
            <div style="display: flex; align-items: center; margin-bottom: 4px;">
              <span style="font-size: 20px; margin-right: 8px;">${
                result.type === "coordinates" ? "📍" : "📌"
              }</span>
              <h3 style="margin: 0; font-size: 18px; font-weight: 700;">${
                result.name
              }</h3>
            </div>
            <p style="margin: 0; font-size: 12px; opacity: 0.9;">${
              result.type === "coordinates" ? "Coordinates" : "Place"
            }</p>
          </div>
          ${
            result.address
              ? `
          <div style="background: #EFF6FF; padding: 10px; border-radius: 6px; margin-bottom: 10px; border-left: 3px solid #3B82F6;">
            <p style="margin: 0; font-size: 13px; color: #1F2937;"><strong>📫 Address:</strong><br/>${result.address}</p>
          </div>
          `
              : ""
          }
          ${
            result.location
              ? `
          <div style="background: #F9FAFB; padding: 10px; border-radius: 6px; margin-bottom: 10px;">
            <div style="display: grid; grid-template-columns: auto 1fr; gap: 8px; font-size: 13px;">
              <span style="color: #6B7280; font-weight: 500;">📌 Coordinates:</span>
              <span style="color: #1F2937; font-weight: 600; font-family: monospace;">${result.location.lat.toFixed(
                6
              )}, ${result.location.lng.toFixed(6)}</span>
            </div>
          </div>
          `
              : ""
          }
          <div style="margin-top: 10px; display: flex; gap: 8px; justify-content: center;">
            <button id="bookmark-btn-${
              result.id
            }" style="padding: 8px 16px; font-size: 13px; background: linear-gradient(135deg, #10B981 0%, #059669 100%); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);">
              ⭐ Bookmark
            </button>
          </div>
          <div style="border-top: 1px solid #E5E7EB; padding-top: 8px; margin-top: 8px;">
            <p style="margin: 0; font-size: 11px; color: #9CA3AF; text-align: center;">Click on map to close</p>
          </div>
        </div>
      `;

      // Create and bind popup
      const popup = marker.bindPopup(popupContent, {
        maxWidth: 350,
        className: 'custom-search-popup'
      });

      // Open popup
      popup.openPopup();

      // Add bookmark functionality after popup opens
      marker.on('popupopen', () => {
        const bookmarkBtn = document.getElementById(`bookmark-btn-${result.id}`);
        if (bookmarkBtn && bookmarkService.current) {
          bookmarkBtn.addEventListener("click", () => {
            bookmarkService.current?.addBookmark({
              name: result.name,
              type: result.type,
              location: result.location,
              description: result.address
            });
            showDialog("✅ Bookmark added successfully!");
          });
        }
      });

      setCurrentOverlays([marker]);
    }

    // Don't close search box after selecting result
    // setIsExpanded(false);
    // setQuery("");
    // setResults([]);

    if (onResultSelect) {
      onResultSelect(result);
    }
  };

  const handleRecentSearchClick = (searchQuery: SearchQuery) => {
    setQuery(searchQuery.query);
    setSearchType(searchQuery.type);
    performSearch(searchQuery.query, searchQuery.type);
    setShowHistory(false);
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setIsExpanded(false);
    setShowHistory(false);
  };

  const handleTypeChange = (type: SearchType) => {
    setSearchType(type);
    if (query.trim()) {
      performSearch(query, type);
    }
  };

  return (
    <div className="relative" ref={searchContainerRef}>
      {/* Dialog Notification */}
      {dialogMessage && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 animate-fade-in-down">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl px-6 py-3 flex items-center gap-3">
            <span className="text-lg">
              {dialogMessage.includes("✅") ? "✅" : "ℹ️"}
            </span>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {dialogMessage.replace("✅ ", "").replace("ℹ️ ", "")}
            </span>
          </div>
        </div>
      )}

      {/* Search Button (Always Visible) */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-10 h-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        title="Global Search"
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
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </button>

      {/* Search Panel (Expanded State) */}
      {isExpanded && (
        <div className="absolute left-0 top-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-auto z-5 w-[480px]">
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center">
              <svg
                className="w-5 h-5 mr-2"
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
              Global Search
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setShowBookmarks(!showBookmarks);
                  if (!showBookmarks) loadBookmarks();
                  setShowHistory(false);
                  setQuery("");
                  setResults([]);
                }}
                className={`${
                  showBookmarks
                    ? "text-yellow-500 bg-yellow-50 dark:bg-yellow-900/20"
                    : "text-gray-600 dark:text-gray-400"
                } hover:text-yellow-600 dark:hover:text-yellow-400 px-2 py-1 rounded hover:bg-yellow-50 dark:hover:bg-yellow-900/20 transition-colors`}
                title="View Bookmarks"
              >
                <svg
                  className="w-5 h-5"
                  fill={showBookmarks ? "currentColor" : "none"}
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                  />
                </svg>
              </button>
              {currentOverlays.length > 0 && (
                <button
                  onClick={clearAllOverlays}
                  className="text-red-500 hover:text-red-700 dark:hover:text-red-400 px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  title="Clear all markers from map"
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
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              )}
              <button
                onClick={() => {
                  setIsExpanded(false);
                  setQuery("");
                  setResults([]);
                  setShowHistory(false);
                  setShowBookmarks(false);
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                title="Close"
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
            </div>
          </div>

          {/* Search Input */}
          <div className="p-3 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onFocus={() => setShowHistory(true)}
                placeholder="Search places, coordinates, data..."
                className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-white placeholder-gray-400 px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                autoFocus
              />

              {query && (
                <button
                  onClick={clearSearch}
                  className="ml-2 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                  title="Clear"
                >
                  <svg
                    className="w-4 h-4 text-gray-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              )}

              <button
                onClick={() => setShowHistory(!showHistory)}
                className="ml-2 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                title="Search History"
              >
                <svg
                  className="w-4 h-4 text-gray-400"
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
              </button>
            </div>
          </div>

          {/* Search Type Selector */}
          <div className="p-3 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => handleTypeChange("place")}
                className={`px-3 py-1.5 text-xs rounded-md whitespace-nowrap transition-colors ${
                  searchType === "place"
                    ? "bg-blue-500 text-white shadow-sm"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
              >
                🔍 Places
              </button>
              <button
                onClick={() => handleTypeChange("coordinates")}
                className={`px-3 py-1.5 text-xs rounded-md whitespace-nowrap transition-colors ${
                  searchType === "coordinates"
                    ? "bg-blue-500 text-white shadow-sm"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
              >
                📍 Coordinates
              </button>
              <button
                onClick={() => handleTypeChange("savedData")}
                className={`px-3 py-1.5 text-xs rounded-md whitespace-nowrap transition-colors ${
                  searchType === "savedData"
                    ? "bg-blue-500 text-white shadow-sm"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
              >
                💾 Saved
              </button>
            </div>

            {/* User Selector for Admin/Manager (only for Saved Data search) */}
            {(currentUserRole === 'admin' || currentUserRole === 'manager') && searchType === 'savedData' && (
              <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                <EnhancedSelect
                  label="👤 Search User's Data:"
                  value={selectedUserId?.toString() || ''}
                  onChange={(value) => {
                    const userId = value ? parseInt(value) : undefined;
                    setSelectedUserId(userId);

                    // Update SearchService with new userId
                    if (searchService.current) {
                      searchService.current.setUserId(userId);
                    }

                    // Re-search with new user filter if query exists
                    if (query.trim()) {
                      performSearch(query, searchType);
                    }
                  }}
                  options={[
                    { value: '', label: 'My Data', icon: <span>👤</span>, description: 'Search only my saved data' },
                    ...usersList.map((user) => ({
                      value: user.id.toString(),
                      label: user.full_name || user.username,
                      icon: <span>{user.role === 'admin' ? '👑' : user.role === 'manager' ? '👔' : '👤'}</span>,
                      description: `${user.email} • ${user.role}`
                    }))
                  ]}
                  placeholder="Select a user..."
                  disabled={isLoadingUsers}
                  searchable={true}
                  icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>}
                />
                {isLoadingUsers && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Loading users...</p>
                )}
              </div>
            )}

            {/* 🆕 Elevation Filter Checkbox (only for Saved Data search) */}
            {searchType === 'savedData' && (
              <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                <label className="flex items-center space-x-2 cursor-pointer group p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700">
                  <input
                    type="checkbox"
                    checked={elevationFilter}
                    onChange={(e) => {
                      setElevationFilter(e.target.checked);
                      // Re-search if query exists
                      if (query.trim()) {
                        performSearch(query, searchType);
                      }
                    }}
                    className="w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 dark:focus:ring-purple-600 dark:bg-gray-700 dark:border-gray-600 cursor-pointer"
                  />
                  <span className="text-xs text-gray-700 dark:text-gray-300 group-hover:text-purple-600 dark:group-hover:text-purple-400 font-medium">
                    📊 Only measurements with elevation data
                  </span>
                  {elevationFilter && (
                    <span className="ml-auto inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 dark:bg-purple-800 dark:text-purple-100">
                      Active
                    </span>
                  )}
                </label>
              </div>
            )}
          </div>

          {/* Recent Searches / Results */}
          <div className="border-t border-gray-200 dark:border-gray-700">
            <div className="max-h-[320px] overflow-y-auto">
              {/* Loading State */}
              {isSearching && (
                <div className="p-4 text-center">
                  <div className="inline-block w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    Searching...
                  </p>
                </div>
              )}

              {/* Bookmarks */}
              {!isSearching && showBookmarks && (
                <div className="p-2">
                  <p className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center justify-between">
                    <span>⭐ Saved Bookmarks</span>
                    <span className="text-blue-500">
                      {bookmarks.length} total
                    </span>
                  </p>
                  {bookmarks.length === 0 ? (
                    <div className="p-8 text-center">
                      <div className="text-4xl mb-2">⭐</div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        No bookmarks yet
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        Search for places and click "⭐ Bookmark" to save them
                      </p>
                    </div>
                  ) : (
                    bookmarks.map((bookmark) => (
                      <button
                        key={bookmark.id}
                        onClick={() => handleBookmarkClick(bookmark)}
                        className="w-full flex items-start gap-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-left border-b border-gray-100 dark:border-gray-700 last:border-0"
                      >
                        <div className="flex-shrink-0 mt-0.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                            <span className="text-white text-sm">⭐</span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                              {bookmark.name}
                            </h4>
                            {bookmark.category && (
                              <span className="flex-shrink-0 px-2 py-0.5 text-xs rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300">
                                {bookmark.category}
                              </span>
                            )}
                          </div>
                          {bookmark.description && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                              {bookmark.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2 text-xs text-gray-500 dark:text-gray-400">
                            <span className="flex items-center gap-1">
                              <svg
                                className="w-3 h-3"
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
                              {bookmark.location.lat.toFixed(4)},{" "}
                              {bookmark.location.lng.toFixed(4)}
                            </span>
                            <span className="flex items-center gap-1">
                              <svg
                                className="w-3 h-3"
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
                              {new Date(
                                bookmark.createdAt
                              ).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* Recent Searches */}
              {!isSearching &&
                !showBookmarks &&
                showHistory &&
                recentSearches.length > 0 &&
                results.length === 0 && (
                  <div className="p-2">
                    <p className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                      Recent Searches
                    </p>
                    {recentSearches.map((search) => (
                      <button
                        key={search.id}
                        onClick={() => handleRecentSearchClick(search)}
                        className="w-full flex items-center gap-2 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-left"
                      >
                        <svg
                          className="w-4 h-4 text-gray-400"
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
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {search.query}
                        </span>
                        <span className="ml-auto text-xs text-gray-400">
                          {search.results.length} results
                        </span>
                      </button>
                    ))}
                  </div>
                )}

              {/* Search Results */}
              {!isSearching && results.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                    Results ({results.length})
                  </p>
                  {results.map((result) => (
                    <button
                      key={result.id}
                      onClick={() => handleResultClick(result)}
                      className="w-full flex items-start gap-3 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-left"
                    >
                      <div className="mt-1">
                        <span className="text-lg">
                          {result.source === "places"
                            ? "📍"
                            : result.source === "coordinates"
                            ? "🎯"
                            : result.source === "saved"
                            ? "💾"
                            : "📁"}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {result.name}
                          </p>
                          {/* 🆕 Elevation Data Badge for Distance Measurements */}
                          {result.source === "saved" &&
                           result.data?.type === "Distance" &&
                           result.data?.elevation_data &&
                           result.data.elevation_data.length > 0 && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200 flex-shrink-0">
                              📊
                            </span>
                          )}
                        </div>
                        {result.address && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {result.address}
                          </p>
                        )}
                        {/* 🆕 Show elevation stats for distance measurements with elevation data */}
                        {result.source === "saved" &&
                         result.data?.type === "Distance" &&
                         result.data?.elevation_data &&
                         result.data.elevation_data.length > 0 && (
                          <div className="flex items-center gap-2 text-xs mt-1">
                            {result.data.max_elevation !== undefined && (
                              <span className="text-green-600 dark:text-green-400">
                                ⛰️ {Number(result.data.max_elevation).toFixed(0)}m
                              </span>
                            )}
                            {result.data.min_elevation !== undefined && (
                              <span className="text-blue-600 dark:text-blue-400">
                                🏞️ {Number(result.data.min_elevation).toFixed(0)}m
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      {result.distance && (
                        <div className="text-xs text-gray-400 whitespace-nowrap">
                          {result.distance.toFixed(1)} km
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* No Results */}
              {!isSearching &&
                query &&
                results.length === 0 &&
                !showHistory && (
                  <div className="p-4 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No results found
                    </p>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GlobalSearch;
