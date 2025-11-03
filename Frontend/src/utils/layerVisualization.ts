/**
 * Layer Visualization Utility
 * Renders saved GIS data (Distance, Polygon, Circle, etc.) on the map
 * Updated for Mappls (MapMyIndia) API
 */

import type { DataHubEntry } from "../types/gisTools.types";
import { MapProvider } from "./mapProvider";

export interface LayerOverlay {
  id: string;
  type: string;
  overlay: any; // Mappls overlay object
  entry?: DataHubEntry;
}

/**
 * Create map overlays from saved data entries
 */
export const createOverlaysFromData = (
  entries: DataHubEntry[],
  map: any, // Mappls map instance
  onViewDetails?: (entry: DataHubEntry) => void
): LayerOverlay[] => {
  const overlays: LayerOverlay[] = [];

  entries.forEach((entry) => {
    try {
      switch (entry.type) {
        case "Distance":
          const distanceOverlays = createDistanceOverlay(
            entry,
            map,
            onViewDetails
          );
          overlays.push(...distanceOverlays);
          break;

        case "Polygon":
          const polygonOverlay = createPolygonOverlay(
            entry,
            map,
            onViewDetails
          );
          if (polygonOverlay) overlays.push(polygonOverlay);
          break;

        case "Circle":
          const circleOverlay = createCircleOverlay(entry, map, onViewDetails);
          if (circleOverlay) overlays.push(circleOverlay);
          break;

        case "Elevation":
          const elevationOverlays = createElevationOverlay(
            entry,
            map,
            onViewDetails
          );
          overlays.push(...elevationOverlays);
          break;

        case "Infrastructure":
          const infraOverlay = createInfrastructureOverlay(
            entry,
            map,
            onViewDetails
          );
          if (infraOverlay) overlays.push(infraOverlay);
          break;

        case "SectorRF":
          const sectorOverlays = createSectorRFOverlay(
            entry,
            map,
            onViewDetails
          );
          overlays.push(...sectorOverlays);
          break;
      }
    } catch (error) {
      console.error(
        `Error creating overlay for ${entry.type} #${entry.id}:`,
        error
      );
    }
  });

  return overlays;
};

/**
 * Create Distance Measurement overlays (polyline + markers + distance labels)
 */
const createDistanceOverlay = (
  entry: DataHubEntry,
  map: any,
  onViewDetails?: (entry: DataHubEntry) => void
): LayerOverlay[] => {
  const overlays: LayerOverlay[] = [];
  const data = entry.data as any;

  // Parse points from database JSON column or use existing array
  const points =
    data.points || (data.points_json ? JSON.parse(data.points_json) : null);
  if (!points || points.length < 2) return overlays;

  // Create polyline using MapProvider
  const polyline = MapProvider.createPolyline({
    path: points,
    map: null,
    strokeColor: data.color || "#3B82F6",
    strokeWeight: 4,
    strokeOpacity: 1.0
  });

  // Add click listener to polyline
  if (onViewDetails && polyline) {
    polyline.on("click", () => {
      onViewDetails(entry);
    });
  }

  overlays.push({
    id: `${entry.id}-line`,
    type: "Distance",
    overlay: polyline,
    entry
  });

  // Create markers for each point
  points.forEach((point: any, index: number) => {
    const label = point.label || String.fromCharCode(65 + index);
    const marker = MapProvider.createMarker({
      position: { lat: point.lat, lng: point.lng },
      map: null,
      title: `${entry.name} - Point ${label}`,
      icon: {
        html: `<div style="width: 24px; height: 24px; background-color: ${data.color || "#3B82F6"}; border: 2px solid white; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 12px;">${label}</div>`,
        width: 24,
        height: 24
      }
    });

    // Add click listener to marker
    if (onViewDetails && marker) {
      marker.on("click", () => {
        onViewDetails(entry);
      });
    }

    overlays.push({
      id: `${entry.id}-marker-${index}`,
      type: "Distance",
      overlay: marker,
      entry
    });
  });

  // Create distance labels for each segment
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];

    // Calculate distance between points using MapProvider
    const distance = MapProvider.calculateDistance(p1, p2);

    // Calculate midpoint
    const midLat = (p1.lat + p2.lat) / 2;
    const midLng = (p1.lng + p2.lng) / 2;

    // Create distance label marker
    const labelMarker = MapProvider.createMarker({
      position: { lat: midLat, lng: midLng },
      map: null,
      title: formatDistance(distance),
      icon: {
        html: `<div style="background: white; padding: 4px 8px; border-radius: 4px; border: 2px solid ${data.color || "#3B82F6"}; color: ${data.color || "#3B82F6"}; font-weight: bold; font-size: 12px; white-space: nowrap;">${formatDistance(distance)}</div>`,
        width: 60,
        height: 24
      }
    });

    overlays.push({
      id: `${entry.id}-label-${i}`,
      type: "Distance",
      overlay: labelMarker,
      entry
    });
  }

  return overlays;
};

/**
 * Helper: Calculate Haversine distance between two points
 */
const calculateHaversineDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371000; // Earth's radius in meters
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Create Polygon overlay
 */
const createPolygonOverlay = (
  entry: DataHubEntry,
  map: any,
  onViewDetails?: (entry: DataHubEntry) => void
): LayerOverlay | null => {
  const data = entry.data as any;

  // Parse coordinates from database JSON column or use existing array
  const coordinates =
    data.coordinates ||
    (data.vertices_json ? JSON.parse(data.vertices_json) : null) ||
    data.vertices;
  if (!coordinates || coordinates.length < 3) return null;

  const polygon = MapProvider.createPolygon({
    paths: coordinates,
    map: null,
    strokeColor: data.stroke_color || data.color || "#8B5CF6",
    strokeOpacity: 1.0,
    strokeWeight: data.stroke_weight || data.strokeWeight || 2,
    fillColor: data.fill_color || data.color || "#8B5CF6",
    fillOpacity: data.opacity || data.fillOpacity || 0.35
  });

  // Add click listener
  if (onViewDetails && polygon) {
    polygon.on("click", () => {
      onViewDetails(entry);
    });
  }

  return {
    id: entry.id,
    type: "Polygon",
    overlay: polygon,
    entry
  };
};

/**
 * Create Circle overlay
 */
const createCircleOverlay = (
  entry: DataHubEntry,
  map: any,
  onViewDetails?: (entry: DataHubEntry) => void
): LayerOverlay | null => {
  const data = entry.data as any;

  // Support both database column format (center_lat, center_lng) and object format (center: {lat, lng})
  const center = data.center || {
    lat: Number(data.center_lat),
    lng: Number(data.center_lng)
  };
  const radius = Number(data.radius);

  if (!center || !center.lat || !center.lng || !radius) return null;

  const circle = MapProvider.createCircle({
    center: center,
    radius: radius,
    map: null,
    strokeColor: data.stroke_color || data.color || "#10B981",
    strokeOpacity: 1.0,
    strokeWeight: data.stroke_weight || data.strokeWeight || 2,
    fillColor: data.fill_color || data.color || "#10B981",
    fillOpacity: Number(data.opacity) || data.fillOpacity || 0.35
  });

  // Add click listener
  if (onViewDetails && circle) {
    circle.on("click", () => {
      onViewDetails(entry);
    });
  }

  return {
    id: entry.id,
    type: "Circle",
    overlay: circle,
    entry
  };
};

/**
 * Create Elevation Profile overlays (polyline + markers)
 */
const createElevationOverlay = (
  entry: DataHubEntry,
  map: any,
  onViewDetails?: (entry: DataHubEntry) => void
): LayerOverlay[] => {
  const overlays: LayerOverlay[] = [];
  const data = entry.data as any;

  // Parse points from database JSON column or use existing array, or use start/end points
  const points =
    data.points ||
    (data.points_json ? JSON.parse(data.points_json) : null) ||
    (data.start_point && data.end_point
      ? [data.start_point, data.end_point]
      : null);
  if (!points || points.length < 2) return overlays;

  // Create polyline
  const polyline = MapProvider.createPolyline({
    path: points,
    map: null,
    strokeColor: "#F59E0B",
    strokeWeight: 4,
    strokeOpacity: 1.0
  });

  // Add click listener to polyline
  if (onViewDetails && polyline) {
    polyline.on("click", () => {
      onViewDetails(entry);
    });
  }

  overlays.push({
    id: `${entry.id}-line`,
    type: "Elevation",
    overlay: polyline,
    entry
  });

  // Start point marker
  const startMarker = MapProvider.createMarker({
    position: points[0],
    map: null,
    title: "Start Point",
    icon: {
      html: `<div style="width: 24px; height: 24px; background-color: #10B981; border: 2px solid white; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 12px;">A</div>`,
      width: 24,
      height: 24
    }
  });

  if (onViewDetails && startMarker) {
    startMarker.on("click", () => {
      onViewDetails(entry);
    });
  }

  overlays.push({
    id: `${entry.id}-start`,
    type: "Elevation",
    overlay: startMarker,
    entry
  });

  // End point marker
  const endMarker = MapProvider.createMarker({
    position: points[points.length - 1],
    map: null,
    title: "End Point",
    icon: {
      html: `<div style="width: 24px; height: 24px; background-color: #EF4444; border: 2px solid white; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 12px;">B</div>`,
      width: 24,
      height: 24
    }
  });

  if (onViewDetails && endMarker) {
    endMarker.on("click", () => {
      onViewDetails(entry);
    });
  }

  overlays.push({
    id: `${entry.id}-end`,
    type: "Elevation",
    overlay: endMarker,
    entry
  });

  // High point marker
  if (data.highPoint) {
    const highMarker = MapProvider.createMarker({
      position: data.highPoint.location,
      map: null,
      title: `Highest Point: ${data.highPoint.elevation}m`,
      icon: {
        html: `<div style="width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-bottom: 12px solid #EF4444; filter: drop-shadow(0 2px 2px rgba(0,0,0,0.3));"></div>`,
        width: 16,
        height: 12
      }
    });

    // Add click listener to high marker
    if (onViewDetails && highMarker) {
      highMarker.on("click", () => {
        onViewDetails(entry);
      });
    }

    overlays.push({
      id: `${entry.id}-high`,
      type: "Elevation",
      overlay: highMarker,
      entry
    });
  }

  // Low point marker
  if (data.lowPoint) {
    const lowMarker = MapProvider.createMarker({
      position: data.lowPoint.location,
      map: null,
      title: `Lowest Point: ${data.lowPoint.elevation}m`,
      icon: {
        html: `<div style="width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-top: 12px solid #3B82F6; filter: drop-shadow(0 2px 2px rgba(0,0,0,0.3));"></div>`,
        width: 16,
        height: 12
      }
    });

    // Add click listener to low marker
    if (onViewDetails && lowMarker) {
      lowMarker.on("click", () => {
        onViewDetails(entry);
      });
    }

    overlays.push({
      id: `${entry.id}-low`,
      type: "Elevation",
      overlay: lowMarker,
      entry
    });
  }

  return overlays;
};

/**
 * Create Infrastructure marker overlay - SIMPLE CIRCLES VERSION
 */
const createInfrastructureOverlay = (
  entry: DataHubEntry,
  map: any,
  onViewDetails?: (entry: DataHubEntry) => void
): LayerOverlay | null => {
  const data = entry.data as any;

  console.log("🏗️ Creating Infrastructure overlay:", {
    id: entry.id,
    name: entry.name,
    item_type: data.item_type,
    type: data.type,
    source: data.source
  });

  // Support both object format (location: {lat, lng}) and database column format (latitude, longitude)
  const location =
    data.location ||
    data.coordinates ||
    (data.latitude && data.longitude
      ? { lat: parseFloat(data.latitude), lng: parseFloat(data.longitude) }
      : null);

  if (!location) {
    console.warn("⚠️ No location found for infrastructure:", entry.name);
    return null;
  }

  // Icon based on item_type (POP vs SubPOP) and source (KML vs Manual)
  const getIcon = () => {
    // Handle both 'item_type' (from backend/database) and 'type' (from frontend)
    const source = data.source || "Manual";
    const isKML = source === "KML";

    // Support both field name variations
    const itemType = data.item_type || data.type || "POP";
    const isPOP = itemType === "POP";

    console.log("🎨 Infrastructure icon details:", {
      name: entry.name,
      source: source,
      isKML: isKML,
      itemType: itemType,
      isPOP: isPOP
    });

    // 🎨 COLOR SCHEME:
    // POP (All): Green shades
    // SubPOP (All): Red shades
    // KML: Darker shade
    // Manual: Lighter shade
    let fillColor = "";
    let scale = 10;

    if (isPOP) {
      // POP markers - GREEN (Larger)
      fillColor = isKML ? "#2E7D32" : "#4CAF50"; // Dark Green (KML) : Green (Manual)
      scale = 12; // Larger circle for POP
    } else {
      // SubPOP markers - RED (Smaller)
      fillColor = isKML ? "#C62828" : "#F44336"; // Dark Red (KML) : Red (Manual)
      scale = 8; // Smaller circle for SubPOP
    }

    console.log("🎨 Final icon:", {
      type: isPOP ? "POP" : "SubPOP",
      source: isKML ? "KML" : "Manual",
      color: fillColor,
      scale: scale
    });

    const label = data.item_type === "POP" || data.type === "POP" ? "P" : "S";
    return {
      html: `<div style="width: ${scale * 2}px; height: ${scale * 2}px; background-color: ${fillColor}; border: 2px solid white; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 11px; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">${label}</div>`,
      width: scale * 2,
      height: scale * 2
    };
  };

  const marker = MapProvider.createMarker({
    position: location,
    icon: getIcon(),
    map: null,
    title: entry.name
  });

  // Add click listener
  if (onViewDetails && marker) {
    marker.on("click", () => {
      onViewDetails(entry);
    });
  }

  return {
    id: entry.id,
    type: "Infrastructure",
    overlay: marker,
    entry
  };
};

/**
 * Create Sector RF overlay (RF coverage sector)
 */
const createSectorRFOverlay = (
  entry: DataHubEntry,
  map: any,
  onViewDetails?: (entry: DataHubEntry) => void
): LayerOverlay[] => {
  const overlays: LayerOverlay[] = [];
  const data = entry.data as any;

  console.log("📡 Creating SectorRF overlay:", {
    id: entry.id,
    name: entry.name,
    data: data,
    tower_lat: data.tower_lat,
    tower_lng: data.tower_lng,
    azimuth: data.azimuth,
    beamwidth: data.beamwidth,
    radius: data.radius
  });

  // Support both object format and database column format
  const center =
    data.coordinates ||
    (data.coordinates_json ? JSON.parse(data.coordinates_json) : null) ||
    (data.tower_lat && data.tower_lng
      ? { lat: Number(data.tower_lat), lng: Number(data.tower_lng) }
      : null);
  const azimuth = Number(data.azimuth);
  const beamwidth = Number(data.beamwidth);
  const radius = Number(data.radius);

  console.log("📡 SectorRF parsed values:", {
    center,
    azimuth,
    beamwidth,
    radius
  });

  // Check for null/undefined, not falsy (0 is a valid azimuth!)
  if (
    !center ||
    azimuth == null ||
    beamwidth == null ||
    radius == null ||
    isNaN(azimuth) ||
    isNaN(beamwidth) ||
    isNaN(radius)
  ) {
    console.warn(
      "⚠️ SectorRF overlay creation failed - missing required data:",
      {
        hasCenter: !!center,
        azimuth,
        beamwidth,
        radius,
        isNaN: {
          azimuth: isNaN(azimuth),
          beamwidth: isNaN(beamwidth),
          radius: isNaN(radius)
        }
      }
    );
    return overlays;
  }

  // Calculate sector path
  const sectorPath: Array<{lat: number, lng: number}> = [center];
  const startAngle = azimuth - beamwidth / 2;
  const endAngle = azimuth + beamwidth / 2;

  // Compute offset points for the sector arc
  for (let angle = startAngle; angle <= endAngle; angle += 1) {
    const point = computeOffset(center, radius, angle);
    sectorPath.push(point);
  }
  sectorPath.push(center);

  const polygon = MapProvider.createPolygon({
    paths: sectorPath,
    map: null,
    strokeColor: data.stroke_color || data.color || "#FF6B6B",
    strokeOpacity: 1.0,
    strokeWeight: 2,
    fillColor: data.fill_color || data.color || "#FF6B6B",
    fillOpacity: Number(data.opacity) || 0.35
  });

  // Add click listener to polygon
  if (onViewDetails && polygon) {
    polygon.on("click", () => {
      onViewDetails(entry);
    });
  }

  overlays.push({
    id: `${entry.id}-sector`,
    type: "SectorRF",
    overlay: polygon,
    entry
  });

  // Add tower marker
  const marker = MapProvider.createMarker({
    position: center,
    map: null,
    title: entry.name,
    icon: {
      html: `<div style="width: 16px; height: 16px; background-color: ${data.fill_color || data.color || "#FF6B6B"}; border: 2px solid white; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
      width: 16,
      height: 16
    }
  });

  // Add click listener to marker
  if (onViewDetails && marker) {
    marker.on("click", () => {
      onViewDetails(entry);
    });
  }

  overlays.push({
    id: `${entry.id}-marker`,
    type: "SectorRF",
    overlay: marker,
    entry
  });

  return overlays;
};

/**
 * Show/hide overlays on map
 */
export const setOverlaysVisibility = (
  overlays: LayerOverlay[],
  visible: boolean,
  map: any | null
): void => {
  overlays.forEach((item) => {
    if (item.overlay && typeof item.overlay.setMap === 'function') {
      item.overlay.setMap(visible ? map : null);
    } else if (item.overlay && typeof item.overlay.addTo === 'function') {
      // Mappls uses addTo/remove pattern
      if (visible && map) {
        item.overlay.addTo(map);
      } else if (!visible && item.overlay.remove) {
        item.overlay.remove();
      }
    }
  });
};

/**
 * Helper: Calculate offset point from a center point
 * Used for sector RF coverage calculations
 */
const computeOffset = (
  from: {lat: number, lng: number},
  distance: number,
  heading: number
): {lat: number, lng: number} => {
  const R = 6371000; // Earth's radius in meters
  const headingRad = heading * Math.PI / 180;
  const fromLatRad = from.lat * Math.PI / 180;
  const fromLngRad = from.lng * Math.PI / 180;
  const d = distance / R;

  const toLat = Math.asin(
    Math.sin(fromLatRad) * Math.cos(d) +
    Math.cos(fromLatRad) * Math.sin(d) * Math.cos(headingRad)
  );

  const toLng = fromLngRad + Math.atan2(
    Math.sin(headingRad) * Math.sin(d) * Math.cos(fromLatRad),
    Math.cos(d) - Math.sin(fromLatRad) * Math.sin(toLat)
  );

  return {
    lat: toLat * 180 / Math.PI,
    lng: toLng * 180 / Math.PI
  };
};

/**
 * Helper: Format distance
 */
const formatDistance = (meters: number | string): string => {
  const metersNum = typeof meters === "string" ? parseFloat(meters) : meters;
  if (isNaN(metersNum)) return "N/A";
  if (metersNum < 1000) {
    return `${Math.round(metersNum)} m`;
  }
  return `${(metersNum / 1000).toFixed(2)} km`;
};

/**
 * Helper: Format area
 */
const formatArea = (sqMeters: number | string): string => {
  const sqMetersNum =
    typeof sqMeters === "string" ? parseFloat(sqMeters) : sqMeters;
  if (isNaN(sqMetersNum)) return "N/A";
  if (sqMetersNum < 10000) {
    return `${Math.round(sqMetersNum)} m²`;
  }
  return `${(sqMetersNum / 1000000).toFixed(2)} km²`;
};
