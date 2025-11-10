

/**
 * Search Service - WITH BACKEND INTEGRATION
 * Handles all search operations: places, coordinates, saved data
 */

import { parseCoordinates, calculateDistance } from "../utils/coordinateParser";
import {
  SearchQuery,
  SearchResult,
  SearchType,
  SearchSource
} from "../types/search.types";
import * as apiService from "./apiService";

export class SearchService {
  private map: any; // Mappls map instance
  private userId?: number; // Optional userId for admin/manager search filtering

  constructor(map: any) {
    this.map = map;
    // Note: Mappls has its own Places API, we'll use REST API calls instead
  }

  /**
   * Set user ID for searching other users' data (admin/manager only)
   */
  setUserId(userId?: number) {
    this.userId = userId;
  }

  /**
   * Main search function - determines type and routes to appropriate handler
   */
  async search(query: string, type?: SearchType): Promise<SearchResult[]> {
    if (!query || query.trim().length === 0) {
      return [];
    }

    const trimmedQuery = query.trim();

    // Auto-detect type if not specified
    if (!type) {
      type = this.detectSearchType(trimmedQuery);
    }

    switch (type) {
      case "coordinates":
        return this.searchCoordinates(trimmedQuery);
      case "place":
        return this.searchPlaces(trimmedQuery);
      case "savedData":
        return this.searchSavedData(trimmedQuery);
      default:
        return this.searchAll(trimmedQuery);
    }
  }

  /**
   * Auto-detect search type from query pattern
   */
  private detectSearchType(query: string): SearchType {
    // Check if it's coordinates
    const coordPatterns = [
      /^-?\d+\.?\d*[,\s]+-?\d+\.?\d*$/, // Decimal
      /^-?\d+\.?\d*°?\s*[NS][,\s]+-?\d+\.?\d*°?\s*[EW]$/i, // Degrees
      /^\d+°\d+'[\d.]+"\s*[NS]\s+\d+°\d+'[\d.]+"\s*[EW]$/i, // DMS
      /@-?\d+\.?\d*,-?\d+\.?\d*/ // URL
    ];

    for (const pattern of coordPatterns) {
      if (pattern.test(query)) {
        return "coordinates";
      }
    }

    // Default to place search
    return "place";
  }

  /**
   * Search for coordinates
   */
  private async searchCoordinates(query: string): Promise<SearchResult[]> {
    const parsed = parseCoordinates(query);
    if (!parsed) {
      return [];
    }

    const { lat, lng } = parsed;

    try {
      // Use backend proxy for Mappls Reverse Geocoding API
      const response = await apiService.mapplsReverseGeocode(lat, lng);

      if (response && response.success && response.data) {
        const data = response.data;
        const address = data?.results?.[0]?.formatted_address || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

        return [
          {
            id: `coord_${Date.now()}`,
            name: address,
            type: "coordinates",
            location: { lat, lng },
            address: address,
            placeId: data?.results?.[0]?.eLoc || undefined,
            source: "coordinates"
          }
        ];
      }
    } catch (error) {
      console.warn("Mappls reverse geocoding failed, returning coordinates only:", error);
    }

    // Fallback: Return coordinate without address
    return [
      {
        id: `coord_${Date.now()}`,
        name: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
        type: "coordinates",
        location: { lat, lng },
        source: "coordinates"
      }
    ];
  }

  /**
   * Search for places using Mappls Text Search API (via backend proxy)
   */
  private async searchPlaces(query: string): Promise<SearchResult[]> {
    try {
      // Use backend proxy to avoid CORS issues
      const response = await apiService.mapplsSearchPlaces(query);

      if (response && response.success && response.data) {
        const data = response.data;

        if (data.suggestedLocations && data.suggestedLocations.length > 0) {
          const searchResults: SearchResult[] = data.suggestedLocations.map(
            (place: any) => {
              const location = {
                lat: parseFloat(place.latitude || place.lat || 0),
                lng: parseFloat(place.longitude || place.lng || 0)
              };

              // Calculate distance from map center
              let distance: number | undefined;
              try {
                const center = this.map.getCenter();
                if (center) {
                  distance = calculateDistance(
                    { lat: center.lat, lng: center.lng },
                    location
                  );
                }
              } catch (err) {
                console.warn("Could not calculate distance:", err);
              }

              return {
                id: place.eLoc || `place_${Date.now()}_${Math.random()}`,
                name: place.placeName || place.name || "Unknown Place",
                type: "place" as SearchType,
                location,
                address: place.placeAddress || place.address || "",
                placeId: place.eLoc,
                source: "places" as SearchSource,
                distance
              };
            }
          );

          return searchResults.sort(
            (a, b) => (a.distance || Infinity) - (b.distance || Infinity)
          );
        }
      }
    } catch (error: any) {
      console.error("Mappls Places API error:", error);

      // Check if it's a 503 error with configuration message
      if (error.response?.status === 503 && error.response?.data?.suggestion) {
        console.warn('⚠️ Mappls Search API not configured:', error.response.data.error);
        console.info('💡 Suggestion:', error.response.data.suggestion);
        // Return empty results silently - saved data search will still work
      }
    }

    return [];
  }

  /**
   * Search through saved GIS data - NOW WITH BACKEND INTEGRATION! 🎉
   */
  private async searchSavedData(query: string): Promise<SearchResult[]> {
    try {
      console.log(
        "🔍 Searching saved data via backend API:",
        query,
        this.userId ? `for user ${this.userId}` : ""
      );

      // Call the backend API with optional userId
      const response = await apiService.searchSavedData(query, this.userId);

      console.log("✅ Backend search response:", response);

      if (!response || !response.results) {
        console.warn("⚠️ No results from backend");
        return [];
      }

      const results: SearchResult[] = [];

      // Process Infrastructure
      if (
        response.results.infrastructure &&
        Array.isArray(response.results.infrastructure)
      ) {
        response.results.infrastructure.forEach((item: any) => {
          // ✅ CORRECTED: Backend returns separate latitude/longitude fields
          let location: { lat: number; lng: number };

          // Check for separate lat/lng fields FIRST (backend format)
          if (item.latitude !== undefined && item.longitude !== undefined) {
            location = {
              lat: parseFloat(item.latitude.toString()),
              lng: parseFloat(item.longitude.toString())
            };
          }
          // Fallback to coordinates object (if exists)
          else if (item.coordinates && typeof item.coordinates === "object") {
            location = {
              lat: parseFloat(item.coordinates.lat.toString()),
              lng: parseFloat(item.coordinates.lng.toString())
            };
          }
          // Last resort fallback
          else {
            console.warn("⚠️ Infrastructure missing coordinates:", item);
            location = { lat: 0, lng: 0 };
          }

          // Validate coordinates
          if (isNaN(location.lat) || isNaN(location.lng)) {
            console.error(
              "❌ Invalid coordinates for infrastructure:",
              item.item_name,
              location
            );
            return; // Skip this item
          }

          console.log(
            "✅ Infrastructure coordinates:",
            item.item_name,
            location
          );

          // Format address from backend fields
          let addressStr = "";
          if (item.address_street || item.address_city || item.address_state) {
            addressStr = [
              item.address_street,
              item.address_city,
              item.address_state,
              item.address_pincode
            ]
              .filter(Boolean)
              .join(", ");
          } else {
            addressStr = item.notes || "";
          }

          results.push({
            id: item.id?.toString() || `infra_${Date.now()}`,
            name: item.item_name || item.name || "Infrastructure",
            type: "savedData" as SearchType,
            location,
            address: addressStr,
            data: {
              ...item,
              type: "Infrastructure",
              coordinates: location, // ✅ Ensure coordinates are always available
              latitude: location.lat.toString(),
              longitude: location.lng.toString()
            },
            source: "saved" as SearchSource
          });
        });
      }

      // Process Distance Measurements
      if (
        response.results.measurements &&
        Array.isArray(response.results.measurements)
      ) {
        response.results.measurements.forEach((item: any) => {
          // Parse points from JSON string if needed
          let points = [];
          try {
            points =
              typeof item.points === "string"
                ? JSON.parse(item.points)
                : item.points || [];
          } catch (e) {
            console.error("Failed to parse measurement points:", e);
          }

          // 🆕 Parse elevation_data from JSON string if needed
          let elevationData = null;
          try {
            elevationData =
              typeof item.elevation_data === "string"
                ? JSON.parse(item.elevation_data)
                : item.elevation_data || null;
          } catch (e) {
            console.error("Failed to parse elevation_data:", e);
          }

          const location = points.length > 0 ? points[0] : { lat: 0, lng: 0 };

          // 🆕 Log elevation data for debugging
          console.log('🔍 SearchService - Distance with elevation:', {
            id: item.id,
            name: item.name || item.measurement_name,
            hasElevationData: !!elevationData,
            elevationDataLength: elevationData ? elevationData.length : 0,
            max_elevation: item.max_elevation,
            min_elevation: item.min_elevation
          });

          results.push({
            id: item.id?.toString() || `dist_${Date.now()}`,
            name: item.name || item.measurement_name || "Distance Measurement",
            type: "savedData" as SearchType,
            location,
            address: `Distance: ${
              item.total_distance || item.totalDistance || 0
            }m`,
            data: {
              ...item,
              type: "Distance",
              points: points,
              totalDistance: item.total_distance || item.totalDistance,
              // 🆕 Include elevation data
              elevation_data: elevationData,
              max_elevation: item.max_elevation,
              min_elevation: item.min_elevation,
              elevation_gain: item.elevation_gain,
              elevation_loss: item.elevation_loss
            },
            source: "saved" as SearchSource
          });
        });
      }

      // Process Polygons
      if (
        response.results.polygons &&
        Array.isArray(response.results.polygons)
      ) {
        response.results.polygons.forEach((item: any) => {
          // Parse vertices from JSON string if needed
          let vertices = [];
          try {
            vertices =
              typeof item.vertices === "string"
                ? JSON.parse(item.vertices)
                : item.vertices || item.path || [];
          } catch (e) {
            console.error("Failed to parse polygon vertices:", e);
          }

          let location = { lat: 0, lng: 0 };

          // Calculate center
          if (vertices.length > 0) {
            let latSum = 0,
              lngSum = 0;
            vertices.forEach((v: any) => {
              latSum += v.lat;
              lngSum += v.lng;
            });
            location = {
              lat: latSum / vertices.length,
              lng: lngSum / vertices.length
            };
          }

          results.push({
            id: item.id?.toString() || `poly_${Date.now()}`,
            name: item.name || item.polygon_name || "Polygon",
            type: "savedData" as SearchType,
            location,
            address: `Polygon: ${item.area || 0}m²`,
            data: {
              ...item,
              type: "Polygon",
              vertices: vertices
            },
            source: "saved" as SearchSource
          });
        });
      }

      // Process Circles
      if (response.results.circles && Array.isArray(response.results.circles)) {
        response.results.circles.forEach((item: any) => {
          // Parse center from JSON string if needed
          let center = { lat: 0, lng: 0 };
          try {
            center =
              typeof item.center === "string"
                ? JSON.parse(item.center)
                : item.center || { lat: 0, lng: 0 };
          } catch (e) {
            console.error("Failed to parse circle center:", e);
          }

          results.push({
            id: item.id?.toString() || `circle_${Date.now()}`,
            name: item.name || item.circle_name || "Circle",
            type: "savedData" as SearchType,
            location: center,
            address: `Circle: ${item.radius || 0}m radius`,
            data: {
              ...item,
              type: "Circle",
              center: center
            },
            source: "saved" as SearchSource
          });
        });
      }

      // Process Elevation Profiles
      if (
        response.results.elevations &&
        Array.isArray(response.results.elevations)
      ) {
        response.results.elevations.forEach((item: any) => {
          // Parse points from JSON string if needed
          let points = [];
          try {
            points =
              typeof item.points === "string"
                ? JSON.parse(item.points)
                : item.points || [];
          } catch (e) {
            console.error("Failed to parse elevation points:", e);
          }

          // Parse elevation_data from JSON string if needed
          let elevationData = null;
          try {
            elevationData =
              typeof item.elevation_data === "string"
                ? JSON.parse(item.elevation_data)
                : item.elevation_data || null;
          } catch (e) {
            console.error("Failed to parse elevation_data:", e);
          }

          // Parse start_point from JSON string if needed
          let startPoint = null;
          try {
            startPoint =
              typeof item.start_point === "string"
                ? JSON.parse(item.start_point)
                : item.start_point || (points.length > 0 ? points[0] : null);
          } catch (e) {
            console.error("Failed to parse start_point:", e);
          }

          // Parse end_point from JSON string if needed
          let endPoint = null;
          try {
            endPoint =
              typeof item.end_point === "string"
                ? JSON.parse(item.end_point)
                : item.end_point || (points.length > 1 ? points[points.length - 1] : null);
          } catch (e) {
            console.error("Failed to parse end_point:", e);
          }

          // Parse highPoint from JSON string if needed (optional field)
          let highPoint = null;
          if (item.highPoint || item.high_point) {
            try {
              const highPointData = item.highPoint || item.high_point;
              highPoint =
                typeof highPointData === "string"
                  ? JSON.parse(highPointData)
                  : highPointData;
            } catch (e) {
              console.error("Failed to parse highPoint:", e);
            }
          }

          // Parse lowPoint from JSON string if needed (optional field)
          let lowPoint = null;
          if (item.lowPoint || item.low_point) {
            try {
              const lowPointData = item.lowPoint || item.low_point;
              lowPoint =
                typeof lowPointData === "string"
                  ? JSON.parse(lowPointData)
                  : lowPointData;
            } catch (e) {
              console.error("Failed to parse lowPoint:", e);
            }
          }

          const location = startPoint || (points.length > 0 ? points[0] : { lat: 0, lng: 0 });

          // Log parsed elevation data for debugging
          console.log('🔍 SearchService - Parsed elevation data:', {
            id: item.id,
            name: item.name || item.profile_name,
            hasElevationData: !!elevationData,
            hasStartPoint: !!startPoint,
            hasEndPoint: !!endPoint,
            hasHighPoint: !!highPoint,
            hasLowPoint: !!lowPoint,
            pointsCount: points.length
          });

          results.push({
            id: item.id?.toString() || `elev_${Date.now()}`,
            name: item.name || item.profile_name || "Elevation Profile",
            type: "savedData" as SearchType,
            location,
            address: "Elevation Profile",
            data: {
              ...item,
              type: "Elevation",
              points: points,
              elevation_data: elevationData,
              start_point: startPoint,
              end_point: endPoint,
              highPoint: highPoint,
              lowPoint: lowPoint
            },
            source: "saved" as SearchSource
          });
        });
      }

      // Process Sectors
      if (response.results.sectors && Array.isArray(response.results.sectors)) {
        response.results.sectors.forEach((item: any) => {
          // Parse center from JSON string if needed
          let center = { lat: 0, lng: 0 };
          try {
            center =
              typeof item.center === "string"
                ? JSON.parse(item.center)
                : item.center || { lat: 0, lng: 0 };
          } catch (e) {
            console.error("Failed to parse sector center:", e);
          }

          results.push({
            id: item.id?.toString() || `sector_${Date.now()}`,
            name: item.name || item.sector_name || "Sector",
            type: "savedData" as SearchType,
            location: center,
            address: `Sector: ${item.radius || 0}m`,
            data: {
              ...item,
              type: "Sector",
              center: center
            },
            source: "saved" as SearchSource
          });
        });
      }

      console.log(`✅ Processed ${results.length} results from backend`);
      return results;
    } catch (error) {
      console.error("❌ Error searching saved data from backend:", error);

      // FALLBACK: Try localStorage as backup
      console.log("⚠️ Falling back to localStorage search...");
      return this.searchSavedDataLocalStorage(query);
    }
  }

  /**
   * Fallback: Search localStorage (original implementation)
   */
  private searchSavedDataLocalStorage(query: string): SearchResult[] {
    try {
      const queryLower = query.toLowerCase();
      const results: SearchResult[] = [];

      // Search Distance Measurements
      const distances = JSON.parse(
        localStorage.getItem("gis_distance_measurements") || "[]"
      );
      distances.forEach((item: any) => {
        if (item.name?.toLowerCase().includes(queryLower)) {
          const points = item.points || [];
          const location = points.length > 0 ? points[0] : { lat: 0, lng: 0 };
          results.push({
            id: item.id,
            name: item.name,
            type: "savedData" as SearchType,
            location,
            address: `Distance: ${item.totalDistance || 0}m`,
            data: {
              ...item,
              type: "Distance",
              // 🆕 Include elevation data from localStorage
              elevation_data: item.elevation_data || item.elevationData,
              max_elevation: item.max_elevation || item.maxElevation,
              min_elevation: item.min_elevation || item.minElevation,
              elevation_gain: item.elevation_gain || item.elevationGain,
              elevation_loss: item.elevation_loss || item.elevationLoss
            },
            source: "saved" as SearchSource
          });
        }
      });

      // Search Polygons
      const polygons = JSON.parse(localStorage.getItem("gis_polygons") || "[]");
      polygons.forEach((item: any) => {
        if (item.name?.toLowerCase().includes(queryLower)) {
          const vertices = item.vertices || item.path || [];
          let location = { lat: 0, lng: 0 };
          if (vertices.length > 0) {
            let latSum = 0,
              lngSum = 0;
            vertices.forEach((v: any) => {
              latSum += v.lat;
              lngSum += v.lng;
            });
            location = {
              lat: latSum / vertices.length,
              lng: lngSum / vertices.length
            };
          }
          results.push({
            id: item.id,
            name: item.name,
            type: "savedData" as SearchType,
            location,
            address: `Polygon: ${item.area || 0}m²`,
            data: { ...item, type: "Polygon" },
            source: "saved" as SearchSource
          });
        }
      });

      // Search Circles
      const circles = JSON.parse(localStorage.getItem("gis_circles") || "[]");
      circles.forEach((item: any) => {
        if (item.name?.toLowerCase().includes(queryLower)) {
          const location = item.center || { lat: 0, lng: 0 };
          results.push({
            id: item.id,
            name: item.name,
            type: "savedData" as SearchType,
            location,
            address: `Circle: ${item.radius || 0}m radius`,
            data: { ...item, type: "Circle" },
            source: "saved" as SearchSource
          });
        }
      });

      // Search Elevation Profiles
      const elevations = JSON.parse(
        localStorage.getItem("gis_elevation_profiles") || "[]"
      );
      elevations.forEach((item: any) => {
        if (item.name?.toLowerCase().includes(queryLower)) {
          const points = item.points || [];
          const location = points.length > 0 ? points[0] : { lat: 0, lng: 0 };
          results.push({
            id: item.id,
            name: item.name,
            type: "savedData" as SearchType,
            location,
            address: `Elevation Profile`,
            data: { ...item, type: "Elevation" },
            source: "saved" as SearchSource
          });
        }
      });

      // Search Infrastructure
      const infrastructures = JSON.parse(
        localStorage.getItem("gis_infrastructures") || "[]"
      );
      infrastructures.forEach((item: any) => {
        if (
          item.name?.toLowerCase().includes(queryLower) ||
          item.notes?.toLowerCase().includes(queryLower)
        ) {
          const location = item.coordinates ||
            item.location || { lat: 0, lng: 0 };

          let addressStr = "";
          if (item.address && typeof item.address === "object") {
            const addr = item.address;
            addressStr = [addr.street, addr.city, addr.state, addr.pincode]
              .filter(Boolean)
              .join(", ");
          } else {
            addressStr = item.address || item.notes || "";
          }

          results.push({
            id: item.id,
            name: item.name,
            type: "savedData" as SearchType,
            location,
            address: addressStr,
            data: { ...item, type: "Infrastructure" },
            source: "saved" as SearchSource
          });
        }
      });

      console.log(`📦 Found ${results.length} results in localStorage`);
      return results;
    } catch (error) {
      console.error("Error searching localStorage:", error);
      return [];
    }
  }

  /**
   * Search across all sources
   */
  private async searchAll(query: string): Promise<SearchResult[]> {
    const [places, saved] = await Promise.all([
      this.searchPlaces(query),
      this.searchSavedData(query)
    ]);

    // Combine and deduplicate results
    const allResults = [...places, ...saved];

    // Sort by relevance (places first, then by distance if available)
    return allResults.sort((a, b) => {
      if (a.source === "places" && b.source !== "places") return -1;
      if (a.source !== "places" && b.source === "places") return 1;
      return (a.distance || Infinity) - (b.distance || Infinity);
    });
  }

  /**
   * Get place details by place ID (eLoc for Mappls)
   */
  async getPlaceDetails(placeId: string): Promise<any | null> {
    try {
      // Use Mappls Place Detail API
      const mapplsKey = process.env.REACT_APP_MAPPLS_SDK_KEY || "8956e55f92f8b202fcc5a9137b658db7";
      const response = await fetch(
        `https://apis.mappls.com/advancedmaps/v1/${mapplsKey}/place_detail?eLoc=${placeId}`
      );

      if (response.ok) {
        const data = await response.json();
        return data;
      }
    } catch (error) {
      console.error("Mappls Place Detail API error:", error);
    }

    return null;
  }
}

export default SearchService;
