import React, { useEffect, useRef, useState } from "react";
import { useMappls } from "../contexts/MapplsContext";
import { useAppSelector, useAppDispatch } from "../store";
import { addNotification } from "../store/slices/uiSlice";
import { setMapInstance } from "../store/slices/mapSlice";
import {
  getUserAssignedRegions,
  getRegionStyle,
  createRegionInfoContent
} from "../utils/regionMapping";
import MapToolbar from "../components/map/MapToolbar";
import CoordinatesDisplay from "../components/map/CoordinatesDisplay";
import PageContainer from "../components/common/PageContainer";
import MapSettings from "../components/map/MapSettings";
import ViewOnMapDetails from "../components/map/ViewOnMapDetails";
import { fetchAllData } from "../services/dataHubService";
import * as apiService from "../services/apiService";
import type { DataHubEntry } from "../types/gisTools.types";
import {
  createOverlaysFromData,
  setOverlaysVisibility,
  type LayerOverlay
} from "../utils/layerVisualization";

const MapPage: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const dataLayerRef = useRef<any | null>(null); // Mappls GeoJSON layer
  const { isLoaded, loadError, createMap } = useMappls();
  const { mapInstance, isMapLoaded, activeGISTool } = useAppSelector(
    (state) => state.map
  );
  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const [assignedRegions, setAssignedRegions] = useState<string[]>([]);
  const [showOnlyAssigned, setShowOnlyAssigned] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [entries, setEntries] = useState<DataHubEntry[]>([]);
  const [boundarySettings, setBoundarySettings] = useState({
    enabled: true,
    color: "#3B82F6", // Blue
    opacity: 0.5,
    dimWhenToolActive: true,
    dimmedOpacity: 0.2
  });
  const [viewOnMapOverlays, setViewOnMapOverlays] = useState<{
    overlays: any[];
    type: string;
    data?: any;
  } | null>(null);
  const [show360View, setShow360View] = useState(false);
  const [show360ViewPosition, setShow360ViewPosition] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [showElevationGraph, setShowElevationGraph] = useState(false);
  const [elevationGraphData, setElevationGraphData] = useState<any>(null);

  // User filter state for admin/manager
  const [userFilter, setUserFilter] = useState<"me" | "all" | "user">("me");
  const [selectedUserId, setSelectedUserId] = useState<number | undefined>(
    undefined
  );

  const [layersState, setLayersState] = useState({
    Distance: {
      visible: false,
      count: 0,
      overlays: [] as LayerOverlay[]
    },
    Polygon: {
      visible: false,
      count: 0,
      overlays: [] as LayerOverlay[]
    },
    Circle: {
      visible: false,
      count: 0,
      overlays: [] as LayerOverlay[]
    },
    Elevation: {
      visible: false,
      count: 0,
      overlays: [] as LayerOverlay[]
    },
    Infrastructure: {
      visible: false,
      count: 0,
      overlays: [] as LayerOverlay[]
    },
    SectorRF: {
      visible: false,
      count: 0,
      overlays: [] as LayerOverlay[]
    }
  });

  // Initialize Street View when modal opens
  // NOTE: Street View is a Google Maps feature - not available in Mappls
  // This feature is disabled for Mappls migration
  useEffect(() => {
    if (show360View && show360ViewPosition) {
      console.log("📷 Street View requested but not available in Mappls");
      dispatch(
        addNotification({
          type: "info",
          title: "Feature Not Available",
          message:
            "360° Street View is not available in Mappls. This feature is specific to Google Maps.",
          autoClose: true,
          duration: 5000
        })
      );
      setShow360View(false);
      return;
    }
  }, [show360View, show360ViewPosition, dispatch]);

  // Get user's assigned regions (including temporary access) - refresh every 10 seconds
  useEffect(() => {
    const fetchRegions = async () => {
      if (user) {
        const regions = await getUserAssignedRegions(user);
        console.log("🗺️ Updated map regions:", regions);
        setAssignedRegions(regions);
      }
    };

    fetchRegions();

    // Refresh every 10 seconds to check for expired temporary access
    const interval = setInterval(fetchRegions, 10000);
    return () => clearInterval(interval);
  }, [user]);

  // Cleanup: Clear map instance when component unmounts (navigating away)
  useEffect(() => {
    return () => {
      if (mapInstance) {
        console.log(
          "🧹 Cleaning up map instance (navigating away from map page)"
        );
        // Clear Redux state to force recreation when returning
        dispatch(setMapInstance(null));
      }
    };
  }, [mapInstance, dispatch]);

  // Load boundary settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem("mapBoundarySettings");
    if (savedSettings) {
      try {
        setBoundarySettings(JSON.parse(savedSettings));
      } catch (error) {
        console.error("Failed to load boundary settings:", error);
      }
    }
  }, []);

  // Store loaded user preferences for the MapSettings modal
  const [userPreferences, setUserPreferences] = useState<any>(null);

  // Load user map preferences from database
  useEffect(() => {
    const loadUserPreferences = async () => {
      try {
        const userMapPreferencesService = await import(
          "../services/userMapPreferencesService"
        );
        const prefs =
          await userMapPreferencesService.default.getUserPreferences();

        console.log("📋 Loaded user map preferences:", prefs);
        setUserPreferences(prefs);

        // Apply preferences to boundary settings if available
        if (prefs.preferences?.boundary) {
          setBoundarySettings((prev) => ({
            ...prev,
            ...prefs.preferences.boundary
          }));
        }

        // Apply default view preferences when creating map
        // This will be used in the map creation effect
      } catch (error) {
        console.warn("⚠️ Failed to load user preferences:", error);
      }
    };

    loadUserPreferences();
  }, []);

  // Check for "View on Map" data from GIS Data Hub
  useEffect(() => {
    const viewOnMapDataStr = sessionStorage.getItem("viewOnMapData");
    if (viewOnMapDataStr && mapInstance) {
      try {
        const viewOnMapData = JSON.parse(viewOnMapDataStr);
        console.log("🗺️ View on Map data received:", viewOnMapData);

        const { data, type } = viewOnMapData;

        // Clear sessionStorage after reading
        sessionStorage.removeItem("viewOnMapData");

        // ⭐ CRITICAL: Create overlays FIRST
        console.log("🎨 Starting overlay creation...");
        const createdOverlays = createViewOnMapOverlays(
          data,
          type,
          mapInstance
        );

        console.log(`✅ Overlays created: ${createdOverlays.length} items`);

        // Verify overlays are on map
        createdOverlays.forEach((overlay, index) => {
          if (overlay) {
            const hasMap = overlay.getMap ? overlay.getMap() !== null : true;
            console.log(
              `Overlay ${index}: ${overlay.constructor.name}, has map: ${hasMap}`
            );
          }
        });

        // Set state to show details panel
        setViewOnMapOverlays({ overlays: createdOverlays, type, data });

        // Zoom to fit the bounds
        if (createdOverlays.length > 0) {
          console.log("📍 Fitting bounds to overlays...");
          fitBoundsToOverlays(createdOverlays, mapInstance);
        }

        // Show elevation graph if viewing elevation profile
        if (type === "elevation" && data.elevation_data) {
          setElevationGraphData(data);
          setShowElevationGraph(true);
        }

        // Show notification
        dispatch(
          addNotification({
            type: "success",
            title: "View on Map",
            message: `Displaying ${type} on map with ${createdOverlays.length} overlays`,
            autoClose: true,
            duration: 3000
          })
        );
      } catch (error) {
        console.error("❌ Error processing View on Map data:", error);
        dispatch(
          addNotification({
            type: "error",
            title: "View on Map Error",
            message: "Failed to display item on map",
            autoClose: true,
            duration: 3000
          })
        );
      }
    }
  }, [mapInstance, dispatch]);

  // Load data for layer counts
  useEffect(() => {
    loadLayerData();
  }, []);

  // Reload data when user filter changes
  useEffect(() => {
    console.log("🔄 User filter changed, reloading layer data:", {
      userFilter,
      selectedUserId
    });
    loadLayerData();
  }, [userFilter, selectedUserId]);

  // Reload layer data when map becomes available
  useEffect(() => {
    if (mapInstance && entries.length > 0) {
      console.log("📍 Map loaded, creating overlays for saved data...");
      loadLayerData();
    }
  }, [mapInstance]);

  useEffect(() => {
    if (mapInstance) {
      try {
        const center = mapInstance.getCenter();
        console.log("🗺️ Map instance available:", {
          center: center ? { lat: center.lat, lng: center.lng } : null,
          zoom: mapInstance.getZoom()
        });
      } catch (err) {
        console.log("⏳ Map instance initializing...");
      }
    } else {
      console.log("⏳ Map instance not yet available");
    }
  }, [mapInstance]);

  /**
   * Create overlays for "View on Map" feature
   */
  const createViewOnMapOverlays = (
    data: any,
    type: string,
    map: any // Mappls map instance
  ) => {
    const overlays: any[] = [];

    console.log(`🎨 Creating overlays for type: ${type}`, data);

    switch (type) {
      case "distance": {
        // Create polyline
        const points = data.points || [];
        if (points.length > 0) {
          console.log(
            `📏 Creating distance polyline with ${points.length} points`
          );

          const polyline = new google.maps.Polyline({
            path: points,
            geodesic: true,
            strokeColor: "#FF0000",
            strokeOpacity: 1.0,
            strokeWeight: 4,
            map: map, // ⭐ CRITICAL: Set map here
            clickable: true,
            zIndex: 100 // Ensure it's on top
          });

          overlays.push(polyline);
          console.log("✅ Distance polyline created and added to map");

          // Add markers for all points
          points.forEach((point: any, index: number) => {
            const label = point.label || String.fromCharCode(65 + index);
            const marker = new google.maps.Marker({
              position: point,
              map: map,
              label: { text: label, color: "white", fontWeight: "bold" },
              title: `Point ${label}`,
              clickable: true,
              zIndex: 101,
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 12,
                fillColor: "#FF0000",
                fillOpacity: 1,
                strokeColor: "#FFFFFF",
                strokeWeight: 2
              }
            });
            overlays.push(marker);
            console.log(`✅ Point ${label} marker created:`, point);
          });

          // Add distance labels for each segment
          for (let i = 0; i < points.length - 1; i++) {
            const p1 = points[i];
            const p2 = points[i + 1];

            // Calculate distance between points
            let distance: number;
            try {
              if (google.maps.geometry?.spherical?.computeDistanceBetween) {
                const from = new google.maps.LatLng(p1.lat, p1.lng);
                const to = new google.maps.LatLng(p2.lat, p2.lng);
                distance =
                  google.maps.geometry.spherical.computeDistanceBetween(
                    from,
                    to
                  );
              } else {
                // Fallback to Haversine formula
                const R = 6371000; // Earth's radius in meters
                const dLat = (p2.lat - p1.lat) * (Math.PI / 180);
                const dLng = (p2.lng - p1.lng) * (Math.PI / 180);
                const a =
                  Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(p1.lat * (Math.PI / 180)) *
                    Math.cos(p2.lat * (Math.PI / 180)) *
                    Math.sin(dLng / 2) *
                    Math.sin(dLng / 2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                distance = R * c;
              }
            } catch (error) {
              // Haversine fallback
              const R = 6371000;
              const dLat = (p2.lat - p1.lat) * (Math.PI / 180);
              const dLng = (p2.lng - p1.lng) * (Math.PI / 180);
              const a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(p1.lat * (Math.PI / 180)) *
                  Math.cos(p2.lat * (Math.PI / 180)) *
                  Math.sin(dLng / 2) *
                  Math.sin(dLng / 2);
              const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
              distance = R * c;
            }

            // Format distance
            const distanceText =
              distance < 1000
                ? `${distance.toFixed(2)} m`
                : `${(distance / 1000).toFixed(2)} km`;

            // Calculate midpoint
            const midLat = (p1.lat + p2.lat) / 2;
            const midLng = (p1.lng + p2.lng) / 2;

            // Create distance label marker
            const labelMarker = new google.maps.Marker({
              position: { lat: midLat, lng: midLng },
              map: map,
              label: {
                text: distanceText,
                color: "#FF0000",
                fontSize: "14px",
                fontWeight: "bold"
              },
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 0 // Invisible icon, only show label
              },
              clickable: false,
              optimized: false,
              zIndex: 1000001
            });

            overlays.push(labelMarker);
            console.log(
              `✅ Distance label created for segment ${i}: ${distanceText}`
            );
          }
        } else {
          console.warn("⚠️ No points found for distance measurement");
        }
        break;
      }

      case "elevation": {
        // 🔧 MULTI-POINT SUPPORT: Use points array if available, fallback to start/end
        let elevationPoints = data.points;

        // Fallback for old profiles without points array
        if (!elevationPoints || elevationPoints.length === 0) {
          console.warn(
            "⚠️ Elevation profile missing points array, using start/end as fallback"
          );
          const startPoint = data.start_point;
          const endPoint = data.end_point;
          if (startPoint && endPoint) {
            elevationPoints = [startPoint, endPoint];
          } else {
            console.error(
              "❌ Cannot render elevation: no points, start_point, or end_point"
            );
            break;
          }
        }

        console.log(
          `⛰️ Creating elevation profile with ${elevationPoints.length} points`
        );

        if (elevationPoints && elevationPoints.length > 0) {
          // Create polyline connecting all points
          const polyline = new google.maps.Polyline({
            path: elevationPoints,
            geodesic: true,
            strokeColor: "#F59E0B",
            strokeOpacity: 1.0,
            strokeWeight: 4,
            map: map,
            clickable: true,
            zIndex: 100
          });

          overlays.push(polyline);

          // Create markers for all measurement points (A, B, C, D...)
          elevationPoints.forEach(
            (point: google.maps.LatLngLiteral, index: number) => {
              const label = String.fromCharCode(65 + index); // A, B, C, D...
              const isStart = index === 0;
              const isEnd = index === elevationPoints.length - 1;

              const marker = new google.maps.Marker({
                position: point,
                map: map,
                label: { text: label, color: "white", fontWeight: "bold" },
                icon: {
                  path: google.maps.SymbolPath.CIRCLE,
                  scale: 12,
                  fillColor: isStart
                    ? "#10B981"
                    : isEnd
                    ? "#EF4444"
                    : "#F59E0B",
                  fillOpacity: 1,
                  strokeColor: "#FFFFFF",
                  strokeWeight: 2
                },
                title: `Point ${label}${isStart ? " (Start)" : ""}${
                  isEnd ? " (End)" : ""
                }`,
                clickable: true,
                zIndex: 101
              });

              overlays.push(marker);
            }
          );

          // Add high point marker if available
          if (data.highPoint && data.highPoint.location) {
            const highMarker = new google.maps.Marker({
              position: data.highPoint.location,
              map: map,
              icon: {
                path: google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
                scale: 6,
                fillColor: "#EF4444",
                fillOpacity: 1,
                strokeColor: "#FFFFFF",
                strokeWeight: 2,
                rotation: 270
              },
              title: `Highest Point: ${data.highPoint.elevation}m`,
              zIndex: 102
            });
            overlays.push(highMarker);
            console.log("✅ High point marker created");
          }

          // Add low point marker if available
          if (data.lowPoint && data.lowPoint.location) {
            const lowMarker = new google.maps.Marker({
              position: data.lowPoint.location,
              map: map,
              icon: {
                path: google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
                scale: 6,
                fillColor: "#3B82F6",
                fillOpacity: 1,
                strokeColor: "#FFFFFF",
                strokeWeight: 2,
                rotation: 90
              },
              title: `Lowest Point: ${data.lowPoint.elevation}m`,
              zIndex: 102
            });
            overlays.push(lowMarker);
            console.log("✅ Low point marker created");
          }

          console.log("✅ Elevation overlays created");
        }
        break;
      }

      case "polygon": {
        // Create polygon
        const coordinates = data.coordinates || [];
        if (coordinates.length > 0) {
          console.log(`▭ Creating polygon with ${coordinates.length} vertices`);

          const polygon = new google.maps.Polygon({
            paths: coordinates,
            strokeColor: data.stroke_color || "#000000",
            strokeOpacity: 1.0,
            strokeWeight: 2,
            fillColor: data.fill_color || "#FF0000",
            fillOpacity: data.opacity || 0.35,
            map: map,
            clickable: true,
            zIndex: 100
          });

          overlays.push(polygon);
          console.log("✅ Polygon created and added to map");
        }
        break;
      }

      case "circle": {
        // Create circle
        const center = {
          lat: Number(data.center_lat),
          lng: Number(data.center_lng)
        };
        const radiusInMeters = Number(data.radius);

        console.log("⭕ Creating circle:", {
          center,
          radius: radiusInMeters,
          strokeColor: data.stroke_color,
          fillColor: data.fill_color,
          opacity: data.opacity
        });

        // ⭐ CRITICAL: Create the circle with proper visibility
        const circle = new google.maps.Circle({
          center: center,
          radius: radiusInMeters,
          strokeColor: data.stroke_color || "#4285F4",
          strokeOpacity: 1.0,
          strokeWeight: 3,
          fillColor: data.fill_color || "#4285F4",
          fillOpacity: Number(data.opacity) || 0.4,
          map: map, // ⭐ CRITICAL: Set map here
          zIndex: 100,
          clickable: true,
          editable: false,
          visible: true // ⭐ Explicitly set visible
        });

        overlays.push(circle);
        console.log("✅ Circle created and should be visible on map");

        // Add center marker
        const marker = new google.maps.Marker({
          position: center,
          map: map,
          title: data.circle_name || "Circle",
          zIndex: 101,
          clickable: true,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: "#4CAF50",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3
          },
          label: {
            text: "⭕",
            color: "#ffffff",
            fontSize: "16px",
            fontWeight: "bold"
          }
        });

        overlays.push(marker);
        console.log("✅ Circle center marker created");
        break;
      }

      case "sector": {
        // Create RF sector
        const center = {
          lat: Number(data.tower_lat),
          lng: Number(data.tower_lng)
        };
        const azimuth = data.azimuth;
        const beamwidth = data.beamwidth;
        const radius = data.radius;

        console.log("📡 Creating RF sector");

        // Calculate sector path
        const sectorPath: google.maps.LatLngLiteral[] = [center];
        const startAngle = azimuth - beamwidth / 2;
        const endAngle = azimuth + beamwidth / 2;

        for (let angle = startAngle; angle <= endAngle; angle += 1) {
          const point = google.maps.geometry.spherical.computeOffset(
            new google.maps.LatLng(center.lat, center.lng),
            radius,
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
          map: map,
          clickable: true,
          zIndex: 100
        });

        overlays.push(polygon);

        // Add tower marker
        const marker = new google.maps.Marker({
          position: center,
          map: map,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: "#FF6B6B",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2
          },
          title: data.sector_name || "RF Sector",
          clickable: true,
          zIndex: 101
        });

        overlays.push(marker);
        console.log("✅ RF sector created");
        break;
      }

      case "infrastructure": {
        // Create infrastructure marker with differentiated shapes
        const position = {
          lat: Number(data.latitude),
          lng: Number(data.longitude)
        };

        console.log("🏗️ Creating infrastructure marker at:", position);

        // Determine marker color and shape based on type and source
        const isKML = data.source === "KML";
        const isPOP = data.item_type === "POP";
        let markerColor = "";
        if (isKML) {
          markerColor = isPOP ? "#4CAF50" : "#8BC34A";
        } else {
          markerColor = isPOP ? "#2196F3" : "#03A9F4";
        }

        // 🆕 Different shapes for POP (pin) vs SubPOP (circle)
        const getIcon = () => {
          if (isPOP) {
            // POP: Pin/marker shape 📍
            return {
              path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
              fillColor: markerColor,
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
              fillColor: markerColor,
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2,
              scale: 8
            };
          }
        };

        const marker = new google.maps.Marker({
          position: position,
          map: map,
          title: data.item_name || "Infrastructure",
          clickable: true,
          zIndex: 101,
          icon: getIcon(),
          label: isKML
            ? undefined
            : {
                text: isPOP ? "P" : "S",
                color: "white",
                fontWeight: "bold"
              }
        });

        overlays.push(marker);
        console.log(
          "✅ Infrastructure marker created with differentiated shape"
        );
        break;
      }

      default:
        console.warn(`⚠️ Unknown overlay type: ${type}`);
    }

    console.log(`✅ Total overlays created: ${overlays.length}`);
    return overlays;
  };

  /**
   * Fit map bounds to show all overlays
   */
  const fitBoundsToOverlays = (overlays: any[], map: google.maps.Map) => {
    const bounds = new google.maps.LatLngBounds();
    let hasPoints = false;

    overlays.forEach((overlay) => {
      if (overlay instanceof google.maps.Polyline) {
        overlay.getPath().forEach((latLng: google.maps.LatLng) => {
          bounds.extend(latLng);
          hasPoints = true;
        });
      } else if (overlay instanceof google.maps.Polygon) {
        overlay.getPath().forEach((latLng: google.maps.LatLng) => {
          bounds.extend(latLng);
          hasPoints = true;
        });
      } else if (overlay instanceof google.maps.Circle) {
        bounds.union(overlay.getBounds()!);
        hasPoints = true;
      } else if (overlay instanceof google.maps.Marker) {
        const position = overlay.getPosition();
        if (position) {
          bounds.extend(position);
          hasPoints = true;
        }
      }
    });

    if (hasPoints) {
      map.fitBounds(bounds);
    }
  };

  const formatDistance = (meters: number | string): string => {
    const metersNum = typeof meters === "string" ? parseFloat(meters) : meters;
    if (isNaN(metersNum)) return "N/A";
    if (metersNum < 1000) {
      return `${metersNum.toFixed(2)} m`;
    }
    return `${(metersNum / 1000).toFixed(2)} km`;
  };

  const formatArea = (sqMeters: number | string): string => {
    const sqMetersNum =
      typeof sqMeters === "string" ? parseFloat(sqMeters) : sqMeters;
    if (isNaN(sqMetersNum)) return "N/A";
    if (sqMetersNum < 1000000) {
      return `${sqMetersNum.toFixed(2)} m²`;
    }
    return `${(sqMetersNum / 1000000).toFixed(2)} km²`;
  };

  // Handler for layer overlay clicks - shows ViewOnMapDetails
  const handleLayerOverlayClick = (entry: DataHubEntry) => {
    console.log("🖱️ Layer overlay clicked:", {
      type: entry.type,
      name: entry.name,
      data: entry.data
    });

    // Don't pass overlays array since we don't want to remove layer overlays when closing details
    // Layer overlays are persistent and controlled by layer toggles
    setViewOnMapOverlays({
      overlays: [], // Empty array - layer overlays should remain on map
      type: entry.type.toLowerCase(),
      data: entry.data
    });
  };

  /**
   * Load infrastructure layer data from infrastructure API (not DataHub)
   * This ensures ALL KML imported items + manual items are shown
   */
  const loadInfrastructureLayerData = async () => {
    try {
      if (!mapInstance) {
        console.warn("Map not loaded yet for infrastructure layer");
        return;
      }

      console.log("📡 Loading infrastructure layer data from API...");

      // Load ALL infrastructure from the infrastructure API (not DataHub)
      const infraData = await apiService.getAllInfrastructure();

      if (!infraData || !Array.isArray(infraData)) {
        console.warn("⚠️ No infrastructure data received or invalid format");
        return;
      }

      console.log(
        `📡 Received ${infraData.length} infrastructure items for layer`
      );

      // Transform to DataHubEntry format for overlay creation
      const infraEntries: DataHubEntry[] = infraData.map((item: any) => ({
        id: item.id.toString(),
        type: "Infrastructure",
        name: item.item_name,
        createdAt: item.created_at,
        savedAt: item.created_at, // Use created_at as savedAt
        fileSize: 0, // Not applicable for infrastructure
        source: item.source || "KML", // KML or Manual
        data: item // Keep full item data for overlay creation
      }));

      // Create overlays
      const infraOverlays = createOverlaysFromData(
        infraEntries,
        mapInstance,
        handleLayerOverlayClick
      );

      console.log(`✅ Created ${infraOverlays.length} infrastructure overlays`);

      // Update layer state
      setLayersState((prev) => ({
        ...prev,
        Infrastructure: {
          ...prev.Infrastructure,
          count: infraData.length,
          overlays: infraOverlays
        }
      }));

      console.log(
        `📡 Infrastructure layer loaded: ${infraData.length} items (POP + SubPOP from KML + Manual)`
      );
    } catch (error) {
      console.error("❌ Error loading infrastructure layer:", error);
    }
  };

  const loadLayerData = async () => {
    const data = await fetchAllData(userFilter, selectedUserId);
    setEntries(data);

    // Only create overlays if map is loaded
    if (!mapInstance) {
      console.warn("Map not loaded yet, will create overlays later");
      return;
    }

    // Create overlays for each layer type (EXCEPT Infrastructure - loaded separately)
    const distanceData = data.filter((e) => e.type === "Distance");
    const polygonData = data.filter((e) => e.type === "Polygon");
    const circleData = data.filter((e) => e.type === "Circle");
    const elevationData = data.filter((e) => e.type === "Elevation");
    // NOTE: Infrastructure is NOT filtered from DataHub - it's loaded separately from infrastructure API
    const sectorRFData = data.filter((e) => e.type === "SectorRF");

    const distanceOverlays = createOverlaysFromData(
      distanceData,
      mapInstance,
      handleLayerOverlayClick
    );
    const polygonOverlays = createOverlaysFromData(
      polygonData,
      mapInstance,
      handleLayerOverlayClick
    );
    const circleOverlays = createOverlaysFromData(
      circleData,
      mapInstance,
      handleLayerOverlayClick
    );
    const elevationOverlays = createOverlaysFromData(
      elevationData,
      mapInstance,
      handleLayerOverlayClick
    );
    const sectorRFOverlays = createOverlaysFromData(
      sectorRFData,
      mapInstance,
      handleLayerOverlayClick
    );

    console.log(`📊 Loaded DataHub layers:
      Distance: ${distanceOverlays.length} overlays
      Polygon: ${polygonOverlays.length} overlays
      Circle: ${circleOverlays.length} overlays
      Elevation: ${elevationOverlays.length} overlays
      SectorRF: ${sectorRFOverlays.length} overlays
      Infrastructure: Loading separately from infrastructure API...`);

    // Update counts and overlays (keep Infrastructure state as-is, loaded separately)
    setLayersState((prev) => ({
      Distance: {
        ...prev.Distance,
        count: distanceData.length,
        overlays: distanceOverlays
      },
      Polygon: {
        ...prev.Polygon,
        count: polygonData.length,
        overlays: polygonOverlays
      },
      Circle: {
        ...prev.Circle,
        count: circleData.length,
        overlays: circleOverlays
      },
      Elevation: {
        ...prev.Elevation,
        count: elevationData.length,
        overlays: elevationOverlays
      },
      Infrastructure: prev.Infrastructure, // Keep current state - loaded separately
      SectorRF: {
        ...prev.SectorRF,
        count: sectorRFData.length,
        overlays: sectorRFOverlays
      }
    }));

    // Load infrastructure layer separately from infrastructure API (not DataHub)
    await loadInfrastructureLayerData();
  };

  const handleLayerToggle = (layerType: string) => {
    setLayersState((prev) => {
      const layer = prev[layerType as keyof typeof prev];
      const newVisibility = !layer.visible;

      console.log(
        `🔄 Toggling ${layerType} layer: ${newVisibility ? "SHOW" : "HIDE"} (${
          layer.overlays.length
        } overlays)`
      );

      // Show/hide overlays
      setOverlaysVisibility(layer.overlays, newVisibility, mapInstance);

      return {
        ...prev,
        [layerType]: {
          ...layer,
          visible: newVisibility
        }
      };
    });
  };

  // Create map instance with delay to ensure Mappls is fully ready
  // CRITICAL FIX: Always recreate map when component mounts or when returning to page
  useEffect(() => {
    if (isLoaded && mapContainerRef.current && window.mappls) {
      // Check if map needs recreation
      const needsRecreation = !mapInstance;

      if (needsRecreation) {
        console.log(
          "🔄 Map needs recreation (navigated back to page or first load)"
        );
      } else {
        console.log("✅ Map instance already exists, skipping creation");
        return; // Don't create duplicate maps
      }

      // Small delay to ensure Mappls API is fully initialized
      const timer = setTimeout(() => {
        try {
          // Prepare custom map options from user preferences
          const customOptions: any = {};

          if (userPreferences) {
            console.log("🎨 Applying user map preferences:", {
              zoom: userPreferences.default_zoom,
              center: userPreferences.default_center,
              region_id: userPreferences.default_region_id
            });

            if (userPreferences.default_zoom) {
              customOptions.zoom = userPreferences.default_zoom;
            }

            if (userPreferences.default_center) {
              try {
                const center =
                  typeof userPreferences.default_center === "string"
                    ? JSON.parse(userPreferences.default_center)
                    : userPreferences.default_center;
                customOptions.center = center;
              } catch (e) {
                console.warn("Failed to parse default_center:", e);
              }
            }
          }

          const map = createMap(mapContainerRef.current!, customOptions);
          if (map) {
            console.log(
              "✅ Map created successfully with user preferences:",
              map
            );

            dispatch(
              addNotification({
                type: "success",
                title: "Map Loaded",
                message: "Mappls map loaded - All tools ready in India",
                autoClose: true,
                duration: 3000
              })
            );
          }
        } catch (error) {
          console.error("❌ Error creating map:", error);
          dispatch(
            addNotification({
              type: "error",
              title: "Map Load Error",
              message: "Failed to load Mappls map. Please refresh the page.",
              autoClose: false
            })
          );
        }
      }, 100); // 100ms delay to ensure Mappls is ready

      return () => clearTimeout(timer);
    }
  }, [
    isLoaded,
    mapContainerRef.current,
    mapInstance,
    createMap,
    dispatch,
    userPreferences
  ]); // Check mapInstance to avoid duplicates

  // Load and style India GeoJSON with user's assigned regions highlighted
  useEffect(() => {
    console.log("🔍 Boundary effect triggered:", {
      hasMapInstance: !!mapInstance,
      boundaryEnabled: boundarySettings.enabled,
      assignedRegionsCount: assignedRegions.length,
      assignedRegions: assignedRegions,
      user: user ? { email: user.email, role: user.role } : null
    });

    if (!mapInstance) {
      console.warn("⚠️ Cannot load boundaries: Map instance not available");
      return;
    }

    if (!boundarySettings.enabled) {
      console.warn("⚠️ Cannot load boundaries: Boundaries disabled in settings");
      console.info("💡 Enable boundaries in Map Settings (gear icon) → Boundary tab");
      return;
    }

    if (assignedRegions.length === 0) {
      console.error("❌ Cannot load boundaries: No assigned regions");
      console.error("   User:", user?.email, "Role:", user?.role);
      console.error("   This should not happen for Admin users!");
      console.error("💡 Check getUserAssignedRegions function in regionMapping.ts");
      return;
    }

    console.log("📍 Loading India state boundaries and highlighting regions...");
    console.log("🗺️ Assigned regions:", assignedRegions);
    console.log("🗺️ Using Mappls Polygon API (Leaflet not required)");

    // Clean up existing polygons if any
    if (dataLayerRef.current) {
      try {
        // dataLayerRef.current is an array of Mappls Polygons
        if (Array.isArray(dataLayerRef.current)) {
          dataLayerRef.current.forEach((polygon: any) => {
            if (polygon && polygon.setMap) {
              polygon.setMap(null); // Remove from map
            }
          });
        }
        dataLayerRef.current = null;
      } catch (error) {
        console.error("Error removing existing boundary polygons:", error);
      }
    }

    // Load India GeoJSON
    fetch('/india.json')
      .then(response => response.json())
      .then(geoJsonData => {
        if (!mapInstance || !window.mappls) {
          console.error("Map instance or Mappls API not available");
          return;
        }

        console.log(`✅ Loaded GeoJSON with ${geoJsonData.features.length} features`);
        console.log(`🔍 Available Mappls APIs:`, Object.keys(window.mappls || {}));
        console.log(`🔍 window.mappls.Polygon type:`, typeof window.mappls?.Polygon);

        // Determine opacity based on active tool
        const currentOpacity = activeGISTool && boundarySettings.dimWhenToolActive
          ? boundarySettings.dimmedOpacity
          : boundarySettings.opacity;

        // Create polygons for each feature using Mappls Polygon API
        const polygons: any[] = [];

        geoJsonData.features.forEach((feature: any) => {
          if (!feature || !feature.properties || !feature.geometry) return;

          // Get state name from various property fields
          const stateName = feature.properties.NAME_1 ||
                          feature.properties.ST_NM ||
                          feature.properties.st_nm ||
                          feature.properties.name;

          if (!stateName) return;

          // Check if this state is in user's assigned regions
          const isAssigned = assignedRegions.some(region => {
            const normalized1 = region.toLowerCase().trim();
            const normalized2 = stateName.toLowerCase().trim();
            return normalized1 === normalized2 ||
                   normalized1.includes(normalized2) ||
                   normalized2.includes(normalized1);
          });

          // Convert GeoJSON coordinates to Mappls format
          const convertCoordinates = (coords: any): any => {
            if (typeof coords[0] === 'number') {
              // Single coordinate pair [lng, lat]
              return { lat: coords[1], lng: coords[0] };
            }
            // Array of coordinates
            return coords.map((coord: any) => convertCoordinates(coord));
          };

          // Handle different geometry types
          let paths: any[] = [];

          if (feature.geometry.type === 'Polygon') {
            paths = feature.geometry.coordinates.map((ring: any) =>
              ring.map((coord: any) => ({ lat: coord[1], lng: coord[0] }))
            );
          } else if (feature.geometry.type === 'MultiPolygon') {
            // Flatten MultiPolygon into multiple paths
            feature.geometry.coordinates.forEach((polygon: any) => {
              polygon.forEach((ring: any) => {
                paths.push(ring.map((coord: any) => ({ lat: coord[1], lng: coord[0] })));
              });
            });
          }

          // Determine styling based on assignment
          // Only show borders, no fill (as requested)
          let fillColor: string = 'transparent';
          let fillOpacity: number = 0;
          let strokeColor: string;
          let strokeWeight: number;
          let strokeOpacity: number;
          let visible: boolean = true;

          if (isAssigned) {
            // Assigned region - TESTING WITH BRIGHT RED FOR MAXIMUM VISIBILITY
            strokeColor = '#FF0000'; // Bright red for testing
            strokeWeight = 5; // Thicker for visibility
            strokeOpacity = 1.0; // Full opacity
            console.log(`  ✅ ${stateName}: Assigned region - ${strokeColor} (TEST MODE)`);
          } else if (showOnlyAssigned) {
            // Hide non-assigned regions completely
            strokeColor = '#D1D5DB';
            strokeWeight = 1;
            strokeOpacity = 0.15;
            console.log(`  ⚪ ${stateName}: Non-assigned (hidden)`);
          } else {
            // Non-assigned - show subtle border
            strokeColor = '#9CA3AF'; // Gray
            strokeWeight = 1;
            strokeOpacity = 0.4;
            console.log(`  ⚫ ${stateName}: Non-assigned (visible)`);
          }

          // Create polygon(s) for each path
          paths.forEach((path: any, pathIndex: number) => {
            try {
              console.log(`    Creating polygon ${pathIndex + 1}/${paths.length} for ${stateName} with ${path.length} points`);

              // Create polygon - try WITHOUT paths in constructor, set them after
              const polygonOptions: any = {
                map: mapInstance,
                fillColor: fillColor,
                fillOpacity: fillOpacity,
                strokeColor: strokeColor,
                strokeWeight: strokeWeight,
                strokeOpacity: strokeOpacity,
                visible: visible,
                clickable: true,
                geodesic: false,
                zIndex: 1000 // Ensure polygon is on top
              };

              const polygon = new window.mappls.Polygon(polygonOptions);

              // Set the path AFTER creating the polygon
              if (polygon.setPath) {
                polygon.setPath(path);
                console.log(`    🔧 Path set using setPath()`);
              } else if (polygon.setPaths) {
                polygon.setPaths([path]);
                console.log(`    🔧 Path set using setPaths()`);
              }

              console.log(`    ✅ Polygon created successfully`);
              console.log(`    📊 Polygon object:`, polygon);
              console.log(`    📊 Polygon methods:`, {
                hasSetMap: typeof polygon.setMap,
                hasGetMap: typeof polygon.getMap,
                hasSetPath: typeof polygon.setPath,
                hasSetPaths: typeof polygon.setPaths,
                hasAddListener: typeof polygon.addListener
              });

              // Add click listener for popup using Mappls event API
              try {
                window.mappls.event.addListener(polygon, 'click', (e: any) => {
                  const content = createRegionInfoContent(stateName, isAssigned, user);
                  const infoWindow = new window.mappls.InfoWindow({
                    content: content,
                    position: { lng: e.lngLat.lng, lat: e.lngLat.lat }
                  });
                  infoWindow.open(mapInstance);
                });
              } catch (err) {
                console.log(`ℹ️ Could not add click listener to ${stateName} polygon`);
              }

              polygons.push(polygon);
            } catch (error) {
              console.error(`Error creating polygon for ${stateName}:`, error);
            }
          });
        });

        // Store polygon array
        dataLayerRef.current = polygons;

        console.log(`✅ India state boundaries loaded: ${polygons.length} polygons created`);
      })
      .catch(error => {
        console.error("Failed to load India GeoJSON:", error);
        dispatch(
          addNotification({
            type: "error",
            title: "Boundary Load Error",
            message: "Failed to load India state boundaries",
            autoClose: true,
            duration: 5000
          })
        );
      });

    // Cleanup function
    return () => {
      if (dataLayerRef.current && mapInstance) {
        try {
          // dataLayerRef.current is now an array of Mappls Polygons
          if (Array.isArray(dataLayerRef.current)) {
            dataLayerRef.current.forEach((polygon: any) => {
              if (polygon && polygon.setMap) {
                polygon.setMap(null);
              }
            });
          }
          dataLayerRef.current = null;
        } catch (error) {
          console.error("Error cleaning up boundary polygons:", error);
        }
      }
    };
  }, [
    mapInstance,
    assignedRegions,
    showOnlyAssigned,
    user,
    dispatch,
    activeGISTool,
    boundarySettings
  ]);

  if (loadError) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 flex items-center justify-center bg-red-100 rounded-lg mb-4">
            <svg
              className="h-6 w-6 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Map Loading Error
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            {loadError}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Loading Maps
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Please wait while we load the Mappls API...
          </p>
        </div>
      </div>
    );
  }

  return (
    <PageContainer className="overflow-hidden">
      {/* Map Container - Takes full remaining height */}
      <div className="relative w-full h-full overflow-hidden">
        <div id="map" ref={mapContainerRef} className="w-full h-full" />

        {/* Unified Map Toolbar - Horizontal Layout */}
        {isMapLoaded && mapInstance && (
          <MapToolbar
            map={mapInstance}
            layersState={layersState}
            onLayerToggle={handleLayerToggle}
            onOpenSettings={() => setShowSettingsModal(true)}
            onDataSaved={loadLayerData}
            onViewDetails={(data, type, overlays) => {
              // Handle GlobalSearch view details callback
              console.log("🔍 GlobalSearch triggered ViewOnMapDetails:", {
                type,
                data
              });
              setViewOnMapOverlays({ overlays, type, data });
            }}
            userFilter={userFilter}
            selectedUserId={selectedUserId}
            onUserFilterChange={setUserFilter}
            onSelectedUserIdChange={setSelectedUserId}
          />
        )}

        {/* Help Button - Bottom Left */}
        <button
          onClick={() => setShowHelpModal(true)}
          className="absolute bottom-2 left-2 w-10 h-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors z-10"
          title="Help & Legend"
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
              d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </button>

        {/* Loading Overlay */}
        {!isMapLoaded && isLoaded && (
          <div className="absolute inset-0 bg-gray-50 dark:bg-gray-900 bg-opacity-75 flex items-center justify-center z-50">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Initializing map...
              </p>
            </div>
          </div>
        )}

        {/* Help Modal */}
        {showHelpModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100] p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                  <svg
                    className="w-6 h-6 mr-2 text-blue-600 dark:text-blue-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  Map Help & Legend
                </h2>
                <button
                  onClick={() => setShowHelpModal(false)}
                  className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <svg
                    className="w-6 h-6 text-gray-500"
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

              {/* Content */}
              <div className="p-6 space-y-6">
                {/* Region Legend */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <svg
                      className="w-5 h-5 mr-2 text-blue-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                      />
                    </svg>
                    Regions
                  </h3>
                  <div className="space-y-2 ml-7">
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-4 bg-blue-500 opacity-50 border-2 border-blue-700 rounded"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          Assigned Regions ({assignedRegions.length})
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Regions you have access to manage
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-4 bg-gray-300 opacity-20 border-2 border-gray-400 rounded"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          Other Regions
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Regions outside your access
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Infrastructure Legend */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <svg
                      className="w-5 h-5 mr-2 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
                      />
                    </svg>
                    Infrastructure Status
                  </h3>
                  <div className="space-y-2 ml-7">
                    <div className="flex items-center space-x-3">
                      <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          Active
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Fully operational infrastructure
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          Maintenance
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Under maintenance or repair
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          Offline
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Not operational or disconnected
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* User Info */}
                {user && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                      Your Access
                    </h3>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      <strong>{user.name}</strong> ({user.role})
                    </p>
                    <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                      {assignedRegions.length} assigned region
                      {assignedRegions.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                )}

                {/* Quick Tips */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <svg
                      className="w-5 h-5 mr-2 text-purple-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                      />
                    </svg>
                    Quick Tips
                  </h3>
                  <ul className="space-y-2 ml-7 text-sm text-gray-600 dark:text-gray-400">
                    <li className="flex items-start">
                      <span className="text-blue-600 dark:text-blue-400 mr-2">
                        •
                      </span>
                      <span>Use GIS Tools to draw and measure on the map</span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-600 dark:text-blue-400 mr-2">
                        •
                      </span>
                      <span>
                        Use GIS Tools from the left panel for measurements and
                        infrastructure management
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-600 dark:text-blue-400 mr-2">
                        •
                      </span>
                      <span>
                        Search for places using the global search in the top
                        center
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-600 dark:text-blue-400 mr-2">
                        •
                      </span>
                      <span>
                        All your measurements and data are saved in the Data Hub
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Footer */}
              <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 px-6 py-3">
                <button
                  onClick={() => setShowHelpModal(false)}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Got it!
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <CoordinatesDisplay map={mapInstance} />

      {/* Boundary Settings Modal */}
      <MapSettings
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        settings={boundarySettings}
        map={mapInstance}
        currentPreferences={
          userPreferences
            ? {
                default_zoom: userPreferences.default_zoom || 10,
                default_center: userPreferences.default_center,
                default_region_id: userPreferences.default_region_id,
                boundary: boundarySettings
              }
            : undefined
        }
        onSettingsChange={async (newSettings) => {
          setBoundarySettings(newSettings);

          // Save to localStorage (for backward compatibility)
          localStorage.setItem(
            "mapBoundarySettings",
            JSON.stringify(newSettings)
          );

          // Save to database
          try {
            const userMapPreferencesService = await import(
              "../services/userMapPreferencesService"
            );
            await userMapPreferencesService.default.saveUserPreferences({
              preferences: {
                boundary: newSettings
              }
            });
            console.log("✅ Boundary settings saved to database");
          } catch (error) {
            console.warn("⚠️ Failed to save preferences to database:", error);
          }
        }}
        onSaveAllPreferences={async (allPrefs) => {
          console.log("💾 Saving all user preferences:", allPrefs);

          // Update local state
          setBoundarySettings(allPrefs.boundary);
          setUserPreferences({
            ...userPreferences,
            default_zoom: allPrefs.default_zoom,
            default_center: allPrefs.default_center,
            default_region_id: allPrefs.default_region_id,
            preferences: {
              boundary: allPrefs.boundary
            }
          });

          // Save to localStorage (for backward compatibility)
          localStorage.setItem(
            "mapBoundarySettings",
            JSON.stringify(allPrefs.boundary)
          );

          // Save to database
          try {
            const userMapPreferencesService = await import(
              "../services/userMapPreferencesService"
            );
            await userMapPreferencesService.default.saveUserPreferences({
              default_zoom: allPrefs.default_zoom,
              default_center: allPrefs.default_center,
              default_region_id: allPrefs.default_region_id,
              preferences: {
                boundary: allPrefs.boundary
              }
            });

            console.log("✅ All preferences saved to database");
            dispatch(
              addNotification({
                type: "success",
                title: "Preferences Saved",
                message: "Your map preferences have been saved successfully!",
                autoClose: true,
                duration: 3000
              })
            );
          } catch (error) {
            console.warn("⚠️ Failed to save preferences to database:", error);
            dispatch(
              addNotification({
                type: "error",
                title: "Save Failed",
                message: "Failed to save preferences. Please try again.",
                autoClose: true,
                duration: 5000
              })
            );
          }
        }}
      />

      {/* Elevation Graph Modal - FULL IMPLEMENTATION */}
      {showElevationGraph && elevationGraphData && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[100] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                  <span className="mr-2">⛰️</span>
                  {elevationGraphData.profile_name || "Elevation Profile"}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Interactive elevation graph with detailed statistics
                </p>
              </div>
              <button
                onClick={() => {
                  setShowElevationGraph(false);
                  setElevationGraphData(null);
                }}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <svg
                  className="w-6 h-6 text-gray-500"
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

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* Statistics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Total Distance
                  </div>
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                    {formatDistance(elevationGraphData.total_distance)}
                  </div>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Max Elevation
                  </div>
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
                    {elevationGraphData.max_elevation}m
                  </div>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Min Elevation
                  </div>
                  <div className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                    {elevationGraphData.min_elevation}m
                  </div>
                </div>
                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Elevation Gain
                  </div>
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
                    {(
                      (elevationGraphData.max_elevation || 0) -
                      (elevationGraphData.min_elevation || 0)
                    ).toFixed(1)}
                    m
                  </div>
                </div>
              </div>

              {/* Graph Visualization */}
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Elevation Profile Chart
                </h3>
                <div className="h-96 flex items-center justify-center">
                  {elevationGraphData.elevation_data &&
                  elevationGraphData.elevation_data.length > 0 ? (
                    <div className="w-full h-full">
                      {/* Elevation visualization with axis labels */}
                      <svg
                        className="w-full h-full"
                        viewBox="0 0 1100 350"
                        preserveAspectRatio="xMidYMid meet"
                      >
                        <defs>
                          <linearGradient
                            id="elevGradient"
                            x1="0%"
                            y1="0%"
                            x2="0%"
                            y2="100%"
                          >
                            <stop
                              offset="0%"
                              stopColor="#3b82f6"
                              stopOpacity="0.6"
                            />
                            <stop
                              offset="100%"
                              stopColor="#3b82f6"
                              stopOpacity="0.1"
                            />
                          </linearGradient>
                        </defs>

                        {/* Y-axis label */}
                        <text
                          x="15"
                          y="20"
                          fill="currentColor"
                          fontSize="14"
                          fontWeight="600"
                          className="fill-gray-700 dark:fill-gray-300"
                        >
                          Elevation (m)
                        </text>

                        {/* X-axis label */}
                        <text
                          x="550"
                          y="340"
                          fill="currentColor"
                          fontSize="14"
                          fontWeight="600"
                          textAnchor="middle"
                          className="fill-gray-700 dark:fill-gray-300"
                        >
                          Distance (
                          {elevationGraphData.total_distance < 1000
                            ? "m"
                            : "km"}
                          )
                        </text>

                        {/* Graph area (shifted down and right for labels) */}
                        <g transform="translate(80, 30)">
                          {/* Y-axis values */}
                          {(() => {
                            const data = elevationGraphData.elevation_data;
                            const maxElev = Math.max(
                              ...data.map((d: any) => d.elevation)
                            );
                            const minElev = Math.min(
                              ...data.map((d: any) => d.elevation)
                            );
                            return [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                              const elev =
                                minElev + (maxElev - minElev) * ratio;
                              const y = 250 - ratio * 250;
                              return (
                                <g key={ratio}>
                                  <text
                                    x="-10"
                                    y={y + 5}
                                    fill="currentColor"
                                    fontSize="11"
                                    textAnchor="end"
                                    className="fill-gray-600 dark:fill-gray-400"
                                  >
                                    {elev.toFixed(0)}
                                  </text>
                                  <line
                                    x1="-5"
                                    y1={y}
                                    x2="0"
                                    y2={y}
                                    stroke="currentColor"
                                    strokeWidth="1"
                                    className="stroke-gray-400 dark:stroke-gray-600"
                                  />
                                </g>
                              );
                            });
                          })()}

                          {/* X-axis values */}
                          {(() => {
                            const totalDist = elevationGraphData.total_distance;
                            const isKm = totalDist >= 1000;
                            return [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                              const dist = totalDist * ratio;
                              const displayDist = isKm
                                ? (dist / 1000).toFixed(1)
                                : dist.toFixed(0);
                              const x = ratio * 940;
                              return (
                                <g key={ratio}>
                                  <text
                                    x={x}
                                    y="270"
                                    fill="currentColor"
                                    fontSize="11"
                                    textAnchor="middle"
                                    className="fill-gray-600 dark:fill-gray-400"
                                  >
                                    {displayDist}
                                  </text>
                                  <line
                                    x1={x}
                                    y1="250"
                                    x2={x}
                                    y2="255"
                                    stroke="currentColor"
                                    strokeWidth="1"
                                    className="stroke-gray-400 dark:stroke-gray-600"
                                  />
                                </g>
                              );
                            });
                          })()}

                          {/* Elevation path */}
                          <path
                            d={(() => {
                              const data = elevationGraphData.elevation_data;
                              const maxElev = Math.max(
                                ...data.map((d: any) => d.elevation)
                              );
                              const minElev = Math.min(
                                ...data.map((d: any) => d.elevation)
                              );
                              const range = maxElev - minElev || 1;

                              let path = "M 0 250 ";
                              data.forEach((point: any, i: number) => {
                                const x = (i / (data.length - 1)) * 940;
                                const y =
                                  250 -
                                  ((point.elevation - minElev) / range) * 250;
                                path += `L ${x} ${y} `;
                              });
                              path += "L 940 250 Z";
                              return path;
                            })()}
                            fill="url(#elevGradient)"
                            stroke="#3b82f6"
                            strokeWidth="2"
                          />

                          {/* High point marker */}
                          {(() => {
                            const data = elevationGraphData.elevation_data;
                            const maxElev = Math.max(
                              ...data.map((d: any) => d.elevation)
                            );
                            const minElev = Math.min(
                              ...data.map((d: any) => d.elevation)
                            );
                            const range = maxElev - minElev || 1;
                            const maxIndex = data.findIndex(
                              (d: any) => d.elevation === maxElev
                            );
                            const x = (maxIndex / (data.length - 1)) * 940;
                            const y = 250 - ((maxElev - minElev) / range) * 250;
                            return (
                              <circle
                                cx={x}
                                cy={y}
                                r="5"
                                fill="#10b981"
                                stroke="white"
                                strokeWidth="2"
                              />
                            );
                          })()}

                          {/* Low point marker */}
                          {(() => {
                            const data = elevationGraphData.elevation_data;
                            const maxElev = Math.max(
                              ...data.map((d: any) => d.elevation)
                            );
                            const minElev = Math.min(
                              ...data.map((d: any) => d.elevation)
                            );
                            const range = maxElev - minElev || 1;
                            const minIndex = data.findIndex(
                              (d: any) => d.elevation === minElev
                            );
                            const x = (minIndex / (data.length - 1)) * 940;
                            const y = 250 - ((minElev - minElev) / range) * 250;
                            return (
                              <circle
                                cx={x}
                                cy={y}
                                r="5"
                                fill="#3b82f6"
                                stroke="white"
                                strokeWidth="2"
                              />
                            );
                          })()}
                        </g>
                      </svg>
                    </div>
                  ) : (
                    <div className="text-gray-500 dark:text-gray-400">
                      No elevation data available
                    </div>
                  )}
                </div>

                {/* Legend */}
                <div className="flex items-center justify-center space-x-6 mt-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded-full bg-green-500"></div>
                    <span className="text-gray-600 dark:text-gray-400">
                      Highest Point
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded-full bg-blue-500"></div>
                    <span className="text-gray-600 dark:text-gray-400">
                      Lowest Point
                    </span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {elevationGraphData.notes && (
                <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                    Notes:
                  </div>
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    {elevationGraphData.notes}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex justify-end">
              <button
                onClick={() => {
                  setShowElevationGraph(false);
                  setElevationGraphData(null);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View on Map Details Panel - Reopenable */}
      {viewOnMapOverlays && (
        <ViewOnMapDetails
          data={viewOnMapOverlays.data}
          type={viewOnMapOverlays.type}
          map={mapInstance}
          onClose={() => {
            console.log("❌ Closing ViewOnMapDetails and clearing overlays");
            // Clear overlays from map
            viewOnMapOverlays.overlays.forEach((overlay) => {
              if (overlay && overlay.setMap) {
                overlay.setMap(null);
              }
            });
            setViewOnMapOverlays(null);
          }}
          on360ViewClick={(lat, lng) => {
            console.log("🌐 360° Street View not available in Mappls");
            dispatch(
              addNotification({
                type: "info",
                title: "Feature Not Available",
                message:
                  "360° Street View is not available in Mappls. This feature is specific to Google Maps.",
                autoClose: true,
                duration: 4000
              })
            );
          }}
          onElevationGraphClick={() => {
            console.log("📊 Opening elevation graph");
            if (
              viewOnMapOverlays.type === "elevation" &&
              viewOnMapOverlays.data
            ) {
              setElevationGraphData(viewOnMapOverlays.data);
              setShowElevationGraph(true);
            }
          }}
        />
      )}
    </PageContainer>
  );
};

export default MapPage;
