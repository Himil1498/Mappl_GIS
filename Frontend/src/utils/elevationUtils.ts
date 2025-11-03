/**
 * Elevation Utilities
 * Comprehensive utility functions for elevation profiling and calculations
 */

import type { SegmentElevation } from "../types/gisTools.types";

/**
 * Calculate Haversine distance between two geographic points
 * @param lat1 Latitude of first point
 * @param lng1 Longitude of first point
 * @param lat2 Latitude of second point
 * @param lng2 Longitude of second point
 * @returns Distance in meters
 */
export const calculateHaversineDistance = (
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
 * Map measurement points (A, B, C, D) to their nearest elevation data indices
 * @param measurementPoints Array of measurement points with lat, lng, and label
 * @param elevationSamples Array of elevation results from Google API
 * @returns Map of point label to elevation data index
 */
export const mapMeasurementPointsToElevationData = (
  measurementPoints: Array<{ lat: number; lng: number; label: string }>,
  elevationSamples: Array<{
    elevation: number;
    resolution: number;
    location: { lat: number; lng: number };
    distance: number;
  }>
): Map<string, number> => {
  const pointToIndexMap = new Map<string, number>();

  measurementPoints.forEach((point) => {
    let nearestIndex = 0;
    let minDistance = Infinity;

    elevationSamples.forEach((sample, index) => {
      const distance = calculateHaversineDistance(
        point.lat,
        point.lng,
        sample.location.lat,
        sample.location.lng
      );

      if (distance < minDistance) {
        minDistance = distance;
        nearestIndex = index;
      }
    });

    pointToIndexMap.set(point.label, nearestIndex);
  });

  return pointToIndexMap;
};

/**
 * Calculate segment-wise elevation statistics between consecutive measurement points
 * @param measurementPoints Array of measurement points
 * @param elevationData Processed elevation data
 * @param pointToIndexMap Mapping of point labels to elevation data indices
 * @param segments Distance segments between points
 * @returns Array of segment elevation statistics
 */
export const calculateSegmentElevationStats = (
  measurementPoints: Array<{ lat: number; lng: number; label: string }>,
  elevationData: Array<{
    elevation: number;
    resolution: number;
    location: { lat: number; lng: number };
    distance: number;
  }>,
  pointToIndexMap: Map<string, number>,
  segments: Array<{ distance: number; from: string; to: string }>
): SegmentElevation[] => {
  const segmentStats: SegmentElevation[] = [];

  for (let i = 0; i < measurementPoints.length - 1; i++) {
    const fromLabel = measurementPoints[i].label;
    const toLabel = measurementPoints[i + 1].label;

    const fromIndex = pointToIndexMap.get(fromLabel);
    const toIndex = pointToIndexMap.get(toLabel);

    if (fromIndex !== undefined && toIndex !== undefined) {
      const fromElevation = elevationData[fromIndex].elevation;
      const toElevation = elevationData[toIndex].elevation;
      const elevationChange = toElevation - fromElevation;
      const distance = segments[i].distance;

      segmentStats.push({
        from: fromLabel,
        to: toLabel,
        fromElevation,
        toElevation,
        elevationChange,
        gain: elevationChange > 0 ? elevationChange : 0,
        loss: elevationChange < 0 ? Math.abs(elevationChange) : 0,
        grade: distance > 0 ? (elevationChange / distance) * 100 : 0,
        distance
      });
    }
  }

  return segmentStats;
};

/**
 * Format elevation value for display
 * @param meters Elevation in meters
 * @param decimals Number of decimal places (default: 1)
 * @returns Formatted string with unit
 */
export const formatElevation = (
  meters: number,
  decimals: number = 1
): string => {
  if (!meters || isNaN(meters)) return "0 m";
  return `${meters.toFixed(decimals)} m`;
};

/**
 * Format distance for display
 * @param meters Distance in meters
 * @returns Formatted string with appropriate unit
 */
export const formatDistance = (meters: number): string => {
  if (!meters || isNaN(meters)) return "0 m";
  return meters < 1000
    ? `${meters.toFixed(2)} m`
    : `${(meters / 1000).toFixed(2)} km`;
};

/**
 * Calculate grade percentage from elevation change and distance
 * @param elevationChange Elevation change in meters
 * @param distance Horizontal distance in meters
 * @returns Grade as percentage
 */
export const calculateGrade = (
  elevationChange: number,
  distance: number
): number => {
  if (distance === 0) return 0;
  return (elevationChange / distance) * 100;
};

/**
 * Get color for grade visualization
 * @param grade Grade percentage
 * @returns CSS color class or hex color
 */
export const getGradeColor = (grade: number): string => {
  const absGrade = Math.abs(grade);
  if (absGrade > 15) return "#dc2626"; // red-600 - Very steep
  if (absGrade > 10) return "#ea580c"; // orange-600 - Steep
  if (absGrade > 5) return "#f59e0b"; // amber-500 - Moderate
  return "#6b7280"; // gray-500 - Gentle
};

/**
 * Get color for elevation visualization
 * @param elevation Current elevation
 * @param minElevation Minimum elevation in dataset
 * @param maxElevation Maximum elevation in dataset
 * @returns RGB color string
 */
export const getElevationColor = (
  elevation: number,
  minElevation: number,
  maxElevation: number
): string => {
  if (maxElevation === minElevation) return "rgb(59, 130, 246)"; // Default blue

  // Normalize elevation to 0-1 range
  const normalized = (elevation - minElevation) / (maxElevation - minElevation);

  // Color gradient: Green (low) -> Yellow (mid) -> Red (high)
  if (normalized < 0.5) {
    // Green to Yellow
    const r = Math.round(normalized * 2 * 255);
    const g = 255;
    const b = 0;
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    // Yellow to Red
    const r = 255;
    const g = Math.round((1 - (normalized - 0.5) * 2) * 255);
    const b = 0;
    return `rgb(${r}, ${g}, ${b})`;
  }
};

/**
 * Export elevation data to CSV format
 * @param elevationData Elevation data array
 * @param measurementName Name of the measurement
 * @param totalDistance Total distance in meters
 * @param maxElevation Maximum elevation
 * @param minElevation Minimum elevation
 * @param elevationGain Total elevation gain
 * @param elevationLoss Total elevation loss
 * @returns CSV string
 */
export const exportElevationToCSV = (
  elevationData: Array<{
    elevation: number;
    resolution: number;
    location: { lat: number; lng: number };
    distance: number;
  }>,
  measurementName: string,
  totalDistance: number,
  maxElevation: number,
  minElevation: number,
  elevationGain: number,
  elevationLoss: number
): string => {
  // CSV Header
  let csv = `Elevation Profile: ${measurementName}\n`;
  csv += `Total Distance: ${formatDistance(totalDistance)}\n`;
  csv += `Max Elevation: ${formatElevation(maxElevation)}\n`;
  csv += `Min Elevation: ${formatElevation(minElevation)}\n`;
  csv += `Elevation Gain: ${formatElevation(elevationGain)}\n`;
  csv += `Elevation Loss: ${formatElevation(elevationLoss)}\n`;
  csv += `\n`;
  csv += `Distance (m),Latitude,Longitude,Elevation (m),Resolution (m)\n`;

  // Data rows
  elevationData.forEach((point) => {
    csv += `${point.distance.toFixed(2)},${point.location.lat.toFixed(
      6
    )},${point.location.lng.toFixed(6)},${point.elevation.toFixed(
      2
    )},${point.resolution.toFixed(2)}\n`;
  });

  return csv;
};

/**
 * Download CSV file
 * @param csvContent CSV content string
 * @param filename Filename for download
 */
export const downloadCSV = (csvContent: string, filename: string): void => {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Export segment elevation stats to CSV
 * @param segmentStats Array of segment elevation statistics
 * @param measurementName Name of the measurement
 * @returns CSV string
 */
export const exportSegmentStatsToCSV = (
  segmentStats: SegmentElevation[],
  measurementName: string
): string => {
  let csv = `Segment Elevation Statistics: ${measurementName}\n\n`;
  csv += `Segment,Distance (m),From Elevation (m),To Elevation (m),Elevation Change (m),Gain (m),Loss (m),Grade (%)\n`;

  segmentStats.forEach((segment) => {
    csv += `${segment.from} → ${segment.to},`;
    csv += `${segment.distance.toFixed(2)},`;
    csv += `${segment.fromElevation.toFixed(2)},`;
    csv += `${segment.toElevation.toFixed(2)},`;
    csv += `${segment.elevationChange.toFixed(2)},`;
    csv += `${segment.gain.toFixed(2)},`;
    csv += `${segment.loss.toFixed(2)},`;
    csv += `${segment.grade.toFixed(2)}\n`;
  });

  return csv;
};

/**
 * Validate elevation data quality
 * @param elevationData Elevation data array
 * @returns Validation result with warnings
 */
export const validateElevationData = (
  elevationData: Array<{
    elevation: number;
    resolution: number;
    location: { lat: number; lng: number };
    distance: number;
  }>
): { valid: boolean; warnings: string[] } => {
  const warnings: string[] = [];

  // Check for null/undefined elevations
  const invalidCount = elevationData.filter(
    (d) => d.elevation == null || isNaN(d.elevation)
  ).length;

  if (invalidCount > 0) {
    warnings.push(`${invalidCount} data points have invalid elevation values`);
  }

  // Check for suspicious elevation changes (>500m between consecutive points)
  for (let i = 1; i < elevationData.length; i++) {
    const elevChange = Math.abs(
      elevationData[i].elevation - elevationData[i - 1].elevation
    );
    if (elevChange > 500) {
      warnings.push(
        `Suspicious elevation change of ${elevChange.toFixed(
          1
        )}m detected at index ${i}`
      );
    }
  }

  // Check resolution quality
  const avgResolution =
    elevationData.reduce((sum, d) => sum + d.resolution, 0) /
    elevationData.length;
  if (avgResolution > 100) {
    warnings.push(
      `Low resolution data detected (avg: ${avgResolution.toFixed(1)}m)`
    );
  }

  return {
    valid: warnings.length === 0,
    warnings
  };
};

/**
 * Calculate smoothed elevation data using moving average
 * @param elevationData Original elevation data
 * @param windowSize Number of points for smoothing (default: 5)
 * @returns Smoothed elevation data
 */
export const smoothElevationData = (
  elevationData: Array<{
    elevation: number;
    resolution: number;
    location: { lat: number; lng: number };
    distance: number;
  }>,
  windowSize: number = 5
): Array<{
  elevation: number;
  resolution: number;
  location: { lat: number; lng: number };
  distance: number;
}> => {
  if (elevationData.length < windowSize) return elevationData;

  const halfWindow = Math.floor(windowSize / 2);
  const smoothed = elevationData.map((point, index) => {
    const start = Math.max(0, index - halfWindow);
    const end = Math.min(elevationData.length, index + halfWindow + 1);
    const windowData = elevationData.slice(start, end);
    const avgElevation =
      windowData.reduce((sum, d) => sum + d.elevation, 0) / windowData.length;

    return {
      ...point,
      elevation: avgElevation
    };
  });

  return smoothed;
};

/**
 * Export elevation profile to KML format
 * @param elevationData Array of elevation data points
 * @param measurementPoints Array of measurement points with labels
 * @param measurementName Name of the measurement
 * @param totalDistance Total distance in meters
 * @param maxElevation Maximum elevation
 * @param minElevation Minimum elevation
 * @param elevationGain Total elevation gain
 * @param elevationLoss Total elevation loss
 * @returns KML string
 */
export const exportElevationToKML = (
  elevationData: Array<{
    elevation: number;
    resolution: number;
    location: { lat: number; lng: number };
    distance: number;
  }>,
  measurementPoints: Array<{ lat: number; lng: number; label: string }>,
  measurementName: string,
  totalDistance: number,
  maxElevation: number,
  minElevation: number,
  elevationGain: number,
  elevationLoss: number
): string => {
  const timestamp = new Date().toISOString();

  let kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
  <Document>
    <name>${measurementName}</name>
    <description><![CDATA[
      <h3>Elevation Profile: ${measurementName}</h3>
      <p><strong>Created:</strong> ${timestamp}</p>
      <p><strong>Total Distance:</strong> ${formatDistance(totalDistance)}</p>
      <p><strong>Max Elevation:</strong> ${formatElevation(maxElevation)}</p>
      <p><strong>Min Elevation:</strong> ${formatElevation(minElevation)}</p>
      <p><strong>Elevation Gain:</strong> ${formatElevation(elevationGain)}</p>
      <p><strong>Elevation Loss:</strong> ${formatElevation(elevationLoss)}</p>
    ]]></description>

    <!-- Styles for elevation path and measurement points -->
    <Style id="elevationPath">
      <LineStyle>
        <color>ff00ff00</color>
        <width>4</width>
      </LineStyle>
    </Style>
    <Style id="measurementPoint">
      <IconStyle>
        <color>ff0000ff</color>
        <scale>1.2</scale>
        <Icon>
          <href>http://maps.google.com/mapfiles/kml/paddle/red-circle.png</href>
        </Icon>
      </IconStyle>
      <LabelStyle>
        <scale>1.1</scale>
      </LabelStyle>
    </Style>

    <!-- Measurement Points (A, B, C, D...) -->
    <Folder>
      <name>Measurement Points</name>
`;

  // Add measurement point placemarks
  measurementPoints.forEach((point) => {
    kml += `      <Placemark>
        <name>Point ${point.label}</name>
        <description><![CDATA[
          <p><strong>Label:</strong> ${point.label}</p>
          <p><strong>Coordinates:</strong> ${point.lat.toFixed(
            6
          )}, ${point.lng.toFixed(6)}</p>
        ]]></description>
        <styleUrl>#measurementPoint</styleUrl>
        <Point>
          <coordinates>${point.lng.toFixed(6)},${point.lat.toFixed(
      6
    )},0</coordinates>
        </Point>
      </Placemark>
`;
  });

  kml += `    </Folder>

    <!-- Elevation Path -->
    <Placemark>
      <name>Elevation Profile Path</name>
      <description>3D path with elevation data</description>
      <styleUrl>#elevationPath</styleUrl>
      <LineString>
        <extrude>1</extrude>
        <tessellate>1</tessellate>
        <altitudeMode>absolute</altitudeMode>
        <coordinates>
`;

  // Add elevation path coordinates
  elevationData.forEach((point) => {
    kml += `          ${point.location.lng.toFixed(
      6
    )},${point.location.lat.toFixed(6)},${point.elevation.toFixed(2)}\n`;
  });

  kml += `        </coordinates>
      </LineString>
    </Placemark>
  </Document>
</kml>`;

  return kml;
};

/**
 * Export elevation profile to GPX format
 * @param elevationData Array of elevation data points
 * @param measurementPoints Array of measurement points with labels
 * @param measurementName Name of the measurement
 * @param totalDistance Total distance in meters
 * @param maxElevation Maximum elevation
 * @param minElevation Minimum elevation
 * @param elevationGain Total elevation gain
 * @param elevationLoss Total elevation loss
 * @returns GPX string
 */
export const exportElevationToGPX = (
  elevationData: Array<{
    elevation: number;
    resolution: number;
    location: { lat: number; lng: number };
    distance: number;
  }>,
  measurementPoints: Array<{ lat: number; lng: number; label: string }>,
  measurementName: string,
  totalDistance: number,
  maxElevation: number,
  minElevation: number,
  elevationGain: number,
  elevationLoss: number
): string => {
  const timestamp = new Date().toISOString();

  let gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="OptiConnect GIS"
     xmlns="http://www.topografix.com/GPX/1/1"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata>
    <name>${measurementName}</name>
    <desc>Elevation Profile created by OptiConnect GIS</desc>
    <time>${timestamp}</time>
    <keywords>elevation, profile, gis</keywords>
  </metadata>

  <!-- Measurement Points as Waypoints -->
`;

  // Add measurement points as waypoints
  measurementPoints.forEach((point) => {
    // Find the nearest elevation data point
    let nearestElevation = 0;
    let minDist = Infinity;

    elevationData.forEach((elevPoint) => {
      const dist = calculateHaversineDistance(
        point.lat,
        point.lng,
        elevPoint.location.lat,
        elevPoint.location.lng
      );
      if (dist < minDist) {
        minDist = dist;
        nearestElevation = elevPoint.elevation;
      }
    });

    gpx += `  <wpt lat="${point.lat.toFixed(6)}" lon="${point.lng.toFixed(6)}">
    <ele>${nearestElevation.toFixed(2)}</ele>
    <name>Point ${point.label}</name>
    <desc>Measurement point ${point.label}</desc>
    <sym>Flag, Blue</sym>
  </wpt>
`;
  });

  // Add elevation path as a track
  gpx += `
  <!-- Elevation Profile as Track -->
  <trk>
    <name>${measurementName} - Elevation Track</name>
    <desc>Total Distance: ${formatDistance(
      totalDistance
    )} | Max Elevation: ${formatElevation(
    maxElevation
  )} | Min Elevation: ${formatElevation(
    minElevation
  )} | Gain: ${formatElevation(elevationGain)} | Loss: ${formatElevation(
    elevationLoss
  )}</desc>
    <trkseg>
`;

  // Add track points with elevation data
  elevationData.forEach((point, index) => {
    const pointTime = new Date(
      new Date(timestamp).getTime() + index * 1000
    ).toISOString();
    gpx += `      <trkpt lat="${point.location.lat.toFixed(
      6
    )}" lon="${point.location.lng.toFixed(6)}">
        <ele>${point.elevation.toFixed(2)}</ele>
        <time>${pointTime}</time>
      </trkpt>
`;
  });

  gpx += `    </trkseg>
  </trk>
</gpx>`;

  return gpx;
};

/**
 * Download KML file
 * @param kmlContent KML content string
 * @param filename Filename for download
 */
export const downloadKML = (kmlContent: string, filename: string): void => {
  const blob = new Blob([kmlContent], {
    type: "application/vnd.google-earth.kml+xml;charset=utf-8;"
  });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute(
    "download",
    filename.endsWith(".kml") ? filename : `${filename}.kml`
  );
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Download GPX file
 * @param gpxContent GPX content string
 * @param filename Filename for download
 */
export const downloadGPX = (gpxContent: string, filename: string): void => {
  const blob = new Blob([gpxContent], {
    type: "application/gpx+xml;charset=utf-8;"
  });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute(
    "download",
    filename.endsWith(".gpx") ? filename : `${filename}.gpx`
  );
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
