import React, { useState, useEffect, useCallback, useRef } from "react";
import type { PolygonData } from "../../types/gisTools.types";
import {
  isPointInsideIndia,
  showOutsideIndiaWarning
} from "../../utils/indiaBoundaryCheck";
import { isPointInAssignedRegion } from "../../utils/regionMapping";
import NotificationDialog from "../common/NotificationDialog";
import { trackToolUsage } from "../../services/analyticsService";
import { useAppSelector } from "../../store";
import { polygonDrawingService } from "../../services/gisToolsService";
import { showToast } from "../../utils/toast";
import { calculateHaversineDistance } from "../../utils/elevationUtils";

// Extend window interface for Mappls API
declare global {
  interface Window {
    mappls: any;
  }
}

interface PolygonDrawingToolProps {
  map: any | null; // Mappls map instance
  onSave?: (polygon: PolygonData) => void;
  onClose?: () => void;
}

/**
 * Polygon Drawing Tool - Phase 4.2
 * Multi-vertex polygon with area and perimeter calculation
 */
const PolygonDrawingTool: React.FC<PolygonDrawingToolProps> = ({
  map,
  onSave,
  onClose
}) => {
  const { user } = useAppSelector((state) => state.auth);
  const [startTime] = useState<number>(Date.now());
  const [vertices, setVertices] = useState<Array<{ lat: number; lng: number }>>(
    []
  );
  const [markers, setMarkers] = useState<any[]>([]);
  const [polygon, setPolygon] = useState<any | null>(null);
  const polygonRef = useRef<any>(null); // Keep current polygon reference
  const verticesRef = useRef<Array<{ lat: number; lng: number }>>([]); // Keep current vertices reference
  const [area, setArea] = useState<number>(0);
  const [perimeter, setPerimeter] = useState<number>(0);
  const [name, setName] = useState<string>("");
  const [color, setColor] = useState<string>("#3b82f6"); // Blue by default
  const [fillOpacity, setFillOpacity] = useState<number>(0.35);
  const [description, setDescription] = useState<string>("");
  const [showSaveDialog, setShowSaveDialog] = useState<boolean>(false);
  const [isDrawing, setIsDrawing] = useState<boolean>(true);
  const [notification, setNotification] = useState<{
    isOpen: boolean;
    type: "success" | "error" | "warning" | "info";
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: "info",
    title: "",
    message: ""
  });
  const [isToolboxCollapsed, setIsToolboxCollapsed] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  /**
   * Calculate area and perimeter
   */
  const calculateGeometry = useCallback(() => {
    if (vertices.length < 3) {
      setArea(0);
      setPerimeter(0);
      return;
    }

    // Calculate area using Shoelace formula (spherical approximation)
    // For small areas, this is a reasonable approximation
    // Convert lat/lng to approximate meters using local projection
    const R = 6371000; // Earth's radius in meters
    const latRad = (vertices[0].lat * Math.PI) / 180;
    const metersPerDegreeLat = (Math.PI / 180) * R;
    const metersPerDegreeLng = metersPerDegreeLat * Math.cos(latRad);

    // Convert vertices to local coordinates in meters
    const localCoords = vertices.map(v => ({
      x: v.lng * metersPerDegreeLng,
      y: v.lat * metersPerDegreeLat
    }));

    // Shoelace formula for area
    let calculatedArea = 0;
    for (let i = 0; i < localCoords.length; i++) {
      const j = (i + 1) % localCoords.length;
      calculatedArea += localCoords[i].x * localCoords[j].y;
      calculatedArea -= localCoords[j].x * localCoords[i].y;
    }
    calculatedArea = Math.abs(calculatedArea) / 2;
    setArea(calculatedArea);

    // Calculate perimeter using Haversine formula
    let calculatedPerimeter = 0;
    for (let i = 0; i < vertices.length; i++) {
      const current = vertices[i];
      const next = vertices[(i + 1) % vertices.length];
      calculatedPerimeter += calculateHaversineDistance(
        current.lat,
        current.lng,
        next.lat,
        next.lng
      );
    }
    setPerimeter(calculatedPerimeter);
  }, [vertices]);

  // Sync vertices to ref
  useEffect(() => {
    verticesRef.current = vertices;
  }, [vertices]);

  // Initialize click listener
  useEffect(() => {
    if (!map || !isDrawing || !window.mappls) return;

    let isProcessingClick = false; // Debounce flag

    const handleMapClick = async (e: any) => {
      // Prevent duplicate clicks
      if (isProcessingClick) {
        console.log("⏭️ Skipping duplicate click");
        return;
      }

      isProcessingClick = true;
      console.log("🎯 Polygon click detected:", e);

      // Mappls event object structure
      let lat, lng;

      if (e.lngLat) {
        // Mappls format
        lat = e.lngLat.lat;
        lng = e.lngLat.lng;
      } else if (e.position) {
        // Alternative Mappls format
        lat = e.position.lat;
        lng = e.position.lng;
      } else if (e.latlng) {
        // Leaflet format
        lat = e.latlng.lat;
        lng = e.latlng.lng;
      }

      if (lat !== undefined && lng !== undefined) {
        console.log("📍 Adding vertex at:", lat, lng, "Current count:", verticesRef.current.length);

        // Inline vertex adding to avoid stale closure
        const newVertex = { lat, lng };
        const markerIndex = verticesRef.current.length; // Get current index from ref

        console.log("✅ Adding vertex #", markerIndex + 1, newVertex);

        // Update ref immediately to prevent duplicate indices
        const updatedVertices = [...verticesRef.current, newVertex];
        verticesRef.current = updatedVertices;

        // Create marker
        if (map && window.mappls) {
          try {
            const marker = new window.mappls.Marker({
              position: { lat, lng },
              map: map,
              draggable: isDrawing,
              title: `Vertex ${markerIndex + 1}`,
              html: `
              <div class="polygon-marker-wrapper" style="position: relative; cursor: pointer;">
                <svg width="28" height="36" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
                  <defs>
                    <linearGradient id="polygonMarker${markerIndex}" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style="stop-color:#3b82f6;stop-opacity:1" />
                      <stop offset="100%" style="stop-color:#2563eb;stop-opacity:1" />
                    </linearGradient>
                  </defs>
                  <path d="M14 0C8.5 0 4 4.5 4 10c0 7.5 10 26 10 26s10-18.5 10-26c0-5.5-4.5-10-10-10z"
                        fill="url(#polygonMarker${markerIndex})"
                        stroke="white"
                        stroke-width="1.5"/>
                  <circle cx="14" cy="10" r="7" fill="white"/>
                </svg>
                <div style="
                  position: absolute;
                  top: 3px;
                  left: 50%;
                  transform: translateX(-50%);
                  font-size: 12px;
                  font-weight: 700;
                  color: #2563eb;
                  font-family: 'Roboto', Arial, sans-serif;
                  user-select: none;
                  pointer-events: none;
                ">${markerIndex + 1}</div>
              </div>
              `
            });

            console.log("✅ Marker created with number:", markerIndex + 1);

            setMarkers((prev) => [...prev, marker]);
            setVertices(updatedVertices); // Use the updated vertices
          } catch (error) {
            console.error("❌ Error creating marker:", error);
          }
        }
      } else {
        console.error("❌ Could not extract coordinates from event:", e);
      }

      // Reset debounce flag after a short delay
      setTimeout(() => {
        isProcessingClick = false;
      }, 100);
    };

    // Add click event listener
    const listener = window.mappls.event.addListener(map, "click", handleMapClick);

    return () => {
      // Remove event listener on cleanup
      if (listener && listener.remove) {
        listener.remove();
      } else {
        window.mappls.event.clearListeners(map, "click");
      }
    };
  }, [map, isDrawing]); // Using ref to avoid stale closure

  // Update polygon when vertices change
  useEffect(() => {
    if (!map || vertices.length < 3 || !window.mappls) {
      // Remove existing polygon if we have less than 3 vertices
      if (polygonRef.current) {
        try {
          console.log("🗑️ Removing polygon (less than 3 vertices), polygon ID:", polygonRef.current.id);

          // Mappls API: Use removeLayer to remove polygon from map
          if (window.mappls && window.mappls.removeLayer && polygonRef.current.id) {
            window.mappls.removeLayer({map: map, layer: polygonRef.current});
            console.log("✅ Polygon removed using removeLayer");
          } else if (polygonRef.current.setPath && typeof polygonRef.current.setPath === 'function') {
            // Alternative: Set empty path to hide polygon
            polygonRef.current.setPath([]);
            console.log("✅ Polygon hidden using setPath([])");
          } else {
            console.log("⚠️ No removal method found for polygon");
          }

        } catch (err) {
          console.error("❌ Could not remove polygon:", err);
        }
        polygonRef.current = null;
        setPolygon(null);
      }
      return;
    }

    // Remove old polygon using ref
    if (polygonRef.current) {
      try {
        console.log("🗑️ Removing old polygon before creating new one, ID:", polygonRef.current.id);

        // Mappls API: Use removeLayer
        if (window.mappls && window.mappls.removeLayer && polygonRef.current.id) {
          window.mappls.removeLayer({map: map, layer: polygonRef.current});
          console.log("✅ Old polygon removed using removeLayer");
        } else if (polygonRef.current.setPath && typeof polygonRef.current.setPath === 'function') {
          polygonRef.current.setPath([]);
          console.log("✅ Old polygon hidden using setPath([])");
        }

      } catch (err) {
        console.error("❌ Could not remove old polygon:", err);
      }
      polygonRef.current = null;
    }

    // Create new polygon using Mappls Polygon
    const path = vertices.map(v => ({ lat: v.lat, lng: v.lng }));

    try {
      console.log("🎨 Creating polygon with", vertices.length, "vertices, color:", color, "opacity:", fillOpacity);

      const newPolygon = new window.mappls.Polygon({
        map: map,
        paths: path,
        strokeColor: color,
        strokeOpacity: 0.8,
        strokeWeight: 2,
        fillColor: color,
        fillOpacity: fillOpacity,
        editable: isDrawing,
        draggable: false
      });

      console.log("✅ Polygon created successfully");
      console.log("📊 Polygon object:", newPolygon);
      console.log("📊 Polygon methods:", {
        hasRemove: typeof newPolygon.remove,
        hasSetMap: typeof newPolygon.setMap,
        hasSetPath: typeof newPolygon.setPath,
        hasSetPaths: typeof newPolygon.setPaths,
        hasGetMap: typeof newPolygon.getMap
      });

      // Add listeners for editable polygon only if it supports events
      if (isDrawing && newPolygon.addListener) {
        try {
          window.mappls.event.addListener(newPolygon, "path_changed", () => {
            updateVerticesFromPolygon(newPolygon);
          });
        } catch (err) {
          console.log("ℹ️ Polygon path_changed event not supported");
        }
      }

      // Store in both state and ref
      polygonRef.current = newPolygon;
      setPolygon(newPolygon);

      // Calculate area and perimeter
      calculateGeometry();
    } catch (error) {
      console.error("❌ Error creating polygon:", error);
    }
  }, [vertices, map, color, fillOpacity, isDrawing, calculateGeometry]); // Auto-update polygon


  /**
   * Update existing vertex
   */
  const updateVertex = (index: number, lat: number, lng: number) => {
    setVertices((prev) => {
      const updated = [...prev];
      updated[index] = { lat, lng };
      return updated;
    });
  };

  /**
   * Update vertices from polygon path changes
   */
  const updateVerticesFromPolygon = (poly: any) => {
    if (!poly || !poly.getPaths) return;

    const path = poly.getPaths();
    const newVertices: Array<{ lat: number; lng: number }> = [];

    if (path && path.length > 0) {
      path.forEach((point: any) => {
        newVertices.push({ lat: point.lat, lng: point.lng });
      });
      setVertices(newVertices);
    }
  };

  /**
   * Remove last vertex (undo)
   */
  const undoLastVertex = () => {
    console.log("🔙 Undo clicked - vertices:", vertices.length, "markers:", markers.length);

    if (vertices.length === 0) {
      console.log("⚠️ No vertices to undo");
      return;
    }

    // Remove last marker
    const lastMarker = markers[markers.length - 1];
    console.log("🗑️ Removing last marker:", lastMarker);

    if (lastMarker) {
      try {
        if (lastMarker.remove) {
          lastMarker.remove();
          console.log("✅ Marker removed using remove()");
        } else if (lastMarker.setMap) {
          lastMarker.setMap(null);
          console.log("✅ Marker removed using setMap(null)");
        }
      } catch (err) {
        console.error("❌ Could not remove last marker:", err);
      }
    }

    // Update both state and ref
    const updatedVertices = vertices.slice(0, -1);
    verticesRef.current = updatedVertices;
    setVertices(updatedVertices);

    console.log("📍 Vertices after undo:", updatedVertices.length);

    setMarkers((prev) => {
      const updated = prev.slice(0, -1);
      console.log("📌 Markers after undo:", updated.length);
      return updated;
    });
  };

  /**
   * Complete polygon drawing
   */
  const completeDrawing = () => {
    if (vertices.length < 3) {
      showToast.warning("Please add at least 3 vertices to create a polygon");
      return;
    }
    setIsDrawing(false);

    // Make markers non-draggable
    markers.forEach((marker) => {
      if (marker && marker.setDraggable) {
        marker.setDraggable(false);
      }
    });

    // Make polygon non-editable
    if (polygon && polygon.setEditable) {
      polygon.setEditable(false);
    }
  };

  /**
   * Clear all vertices
   */
  const clearAll = () => {
    console.log("🗑️ Clear All clicked - vertices:", vertices.length, "markers:", markers.length);

    if (!map) {
      console.log("⚠️ No map available");
      return;
    }

    // Remove markers
    console.log("🗑️ Removing", markers.length, "markers");
    markers.forEach((marker, index) => {
      try {
        if (marker && marker.remove) {
          marker.remove();
          console.log(`✅ Marker ${index + 1} removed using remove()`);
        } else if (marker && marker.setMap) {
          marker.setMap(null);
          console.log(`✅ Marker ${index + 1} removed using setMap(null)`);
        }
      } catch (err) {
        console.error(`❌ Could not remove marker ${index + 1}:`, err);
      }
    });

    // Remove polygon using ref (more reliable)
    if (polygonRef.current) {
      console.log("🗑️ Removing polygon using ref, ID:", polygonRef.current.id);
      try {
        // Mappls API: Use removeLayer
        if (window.mappls && window.mappls.removeLayer && polygonRef.current.id) {
          window.mappls.removeLayer({map: map, layer: polygonRef.current});
          console.log("✅ Polygon removed using removeLayer");
        } else if (polygonRef.current.setPath && typeof polygonRef.current.setPath === 'function') {
          polygonRef.current.setPath([]);
          console.log("✅ Polygon hidden using setPath([])");
        }
        polygonRef.current = null;
      } catch (err) {
        console.error("❌ Could not remove polygon:", err);
      }
    } else {
      console.log("ℹ️ No polygon ref to remove");
    }

    // Update both state and ref
    verticesRef.current = [];
    setVertices([]);
    setMarkers([]);
    setPolygon(null);
    setArea(0);
    setPerimeter(0);
    setIsDrawing(true);

    console.log("✅ Clear All complete");
  };

  /**
   * Save polygon
   */
  const handleSave = async () => {
    if (vertices.length < 3) {
      showToast.warning("Please add at least 3 vertices to create a polygon");
      return;
    }

    if (!name.trim()) {
      showToast.warning("Please enter a name for this polygon");
      return;
    }

    const polygonData: PolygonData = {
      id: `poly_${Date.now()}`,
      name: name.trim(),
      vertices,
      area,
      perimeter,
      color,
      fillOpacity,
      strokeWeight: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
      description: description.trim() || undefined
    };

    if (onSave) {
      onSave(polygonData);
    }

    // Save to database
    setSaving(true);
    try {
      const savedPolygon = await polygonDrawingService.create({
        polygon_name: name.trim(),
        coordinates: vertices,
        area: area,
        perimeter: perimeter,
        fill_color: color,
        stroke_color: color,
        opacity: fillOpacity,
        notes: description.trim()
      });

      if (savedPolygon) {
        // Track tool usage for analytics
        const duration = Math.round((Date.now() - startTime) / 1000);
        trackToolUsage({
          toolName: "polygon-drawing",
          userId: user?.id || "guest",
          userName: user?.name || "Guest User",
          duration
        });

        showToast.success("Polygon saved to database!");
        clearAll();
        setShowSaveDialog(false);
        setName("");
        setDescription("");
      }
    } catch (error) {
      console.error("Error saving polygon:", error);
      showToast.error("Failed to save polygon. Please try again.");
      return; // Don't clear if save failed
    } finally {
      setSaving(false);
    }
  };

  /**
   * Format area for display
   */
  const formatArea = (sqMeters: number): string => {
    if (sqMeters < 10000) {
      return `${sqMeters.toFixed(2)} m²`;
    } else if (sqMeters < 1000000) {
      return `${(sqMeters / 10000).toFixed(2)} hectares`;
    } else {
      return `${(sqMeters / 1000000).toFixed(2)} km²`;
    }
  };

  /**
   * Format perimeter for display
   */
  const formatPerimeter = (meters: number): string => {
    if (meters < 1000) {
      return `${meters.toFixed(2)} m`;
    } else {
      return `${(meters / 1000).toFixed(2)} km`;
    }
  };

  return (
    <>
      {/* Collapsed Toolbox */}
      {isToolboxCollapsed && (
        <div className="fixed top-16 right-4 bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-700 dark:to-pink-700 rounded-lg shadow-2xl border-2 border-purple-400 dark:border-purple-500 p-3 z-40">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <svg
                className="w-5 h-5 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
                />
              </svg>
              <span className="text-white font-bold text-sm">Polygon Tool</span>
            </div>

            {vertices.length > 0 && (
              <>
                <div className="flex items-center space-x-2 px-2 py-1 bg-white/20 rounded text-white text-xs font-bold">
                  <span>{vertices.length} vertices</span>
                  {area > 0 && (
                    <>
                      <span>•</span>
                      <span>{(area / 1000000).toFixed(2)} km²</span>
                    </>
                  )}
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={clearAll}
                    className="p-1.5 bg-red-500/80 hover:bg-red-500 rounded transition-all"
                    title="Clear all"
                  >
                    <svg
                      className="w-3.5 h-3.5 text-white"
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
                </div>
              </>
            )}

            <button
              onClick={() => setIsToolboxCollapsed(false)}
              className="ml-2 p-1.5 bg-white/20 hover:bg-white/30 rounded transition-all"
              title="Expand toolbox"
            >
              <svg
                className="w-4 h-4 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Expanded Toolbox */}
      {!isToolboxCollapsed && (
        <div className="fixed top-16 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-4 max-w-md z-40 max-h-[80vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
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
                  d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
                />
              </svg>
              Polygon Drawing
            </h3>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setIsToolboxCollapsed(true)}
                className="p-1.5 text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded transition-all"
                title="Collapse to top"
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
                    d="M5 15l7-7 7 7"
                  />
                </svg>
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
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
              )}
            </div>
          </div>

          {/* Instructions */}
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              {isDrawing
                ? "Click on the map to add vertices. Add at least 3 vertices to create a polygon."
                : "Drawing complete. You can now save this polygon."}
            </p>
          </div>

          {/* Geometry Display */}
          {vertices.length >= 3 && (
            <div className="mb-4 space-y-2">
              <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-md">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  Area
                </div>
                <div className="text-xl font-bold text-green-600 dark:text-green-400">
                  {formatArea(area)}
                </div>
              </div>
              <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-md">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  Perimeter
                </div>
                <div className="text-xl font-bold text-purple-600 dark:text-purple-400">
                  {formatPerimeter(perimeter)}
                </div>
              </div>
            </div>
          )}

          {/* Vertices List */}
          {vertices.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Vertices ({vertices.length})
              </h4>
              <div className="max-h-32 overflow-y-auto space-y-1">
                {vertices.map((vertex, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between text-xs bg-gray-50 dark:bg-gray-900 p-2 rounded"
                  >
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      Point {index + 1}
                    </span>
                    <span className="text-gray-500 dark:text-gray-400">
                      {vertex.lat.toFixed(6)}, {vertex.lng.toFixed(6)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Color Picker */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Polygon Color
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-12 h-10 rounded border border-gray-300 dark:border-gray-600 cursor-pointer"
                title="Pick a color"
              />
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-700 dark:text-white"
                placeholder="#FF0000"
              />
            </div>
          </div>

          {/* Opacity Slider */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Fill Opacity: {(fillOpacity * 100).toFixed(0)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={fillOpacity}
              onChange={(e) => setFillOpacity(parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
              style={{
                background: `linear-gradient(to right, ${color}00 0%, ${color} 100%)`
              }}
            />
          </div>

          {/* Action Buttons - 3 Column Grid */}
          <div className="grid grid-cols-3 gap-2">
            {isDrawing ? (
              <>
                <button
                  onClick={undoLastVertex}
                  disabled={vertices.length === 0}
                  className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Undo
                </button>
                <button
                  onClick={completeDrawing}
                  disabled={vertices.length < 3}
                  className="px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Complete
                </button>
                <button
                  onClick={clearAll}
                  className="px-3 py-2 text-sm font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-md hover:bg-red-100 dark:hover:bg-red-900/30"
                >
                  Clear All
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsDrawing(true)}
                  className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  Edit
                </button>
                <button
                  onClick={() => setShowSaveDialog(true)}
                  disabled={saving}
                  className="px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
                <button
                  onClick={clearAll}
                  className="px-3 py-2 text-sm font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-md hover:bg-red-100 dark:hover:bg-red-900/30"
                >
                  Clear All
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Save Dialog */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Save Polygon
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter polygon name"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-700 dark:text-white"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter description (optional)"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white text-gray-900 dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            <div className="flex space-x-2 mt-4">
              <button
                onClick={() => setShowSaveDialog(false)}
                className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Dialog */}
      <NotificationDialog
        isOpen={notification.isOpen}
        onClose={() => setNotification({ ...notification, isOpen: false })}
        type={notification.type}
        title={notification.title}
        message={notification.message}
        autoClose={true}
        autoCloseDelay={3000}
      />
    </>
  );
};

export default PolygonDrawingTool;
