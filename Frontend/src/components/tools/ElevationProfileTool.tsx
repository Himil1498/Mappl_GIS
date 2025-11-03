import React, { useState, useEffect, useRef } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from "chart.js";
import type { ElevationProfile } from "../../types/gisTools.types";
import {
  isPointInsideIndia,
  showOutsideIndiaWarning
} from "../../utils/indiaBoundaryCheck";
import { isPointInAssignedRegion } from "../../utils/regionMapping";
import NotificationDialog from "../common/NotificationDialog";
import { trackToolUsage } from "../../services/analyticsService";
import { useAppSelector } from "../../store";
import { elevationProfileService } from "../../services/gisToolsService";
import { showToast } from "../../utils/toast";
import {
  mapMeasurementPointsToElevationData,
  calculateSegmentElevationStats,
  getGradeColor,
  formatElevation,
  formatDistance as formatDistanceUtil,
  calculateHaversineDistance
} from "../../utils/elevationUtils";
import type { SegmentElevation } from "../../types/gisTools.types";
import {
  createLeafletMarker,
  createLeafletPolyline,
  createLeafletPopup
} from "../../utils/mapVisualization";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ElevationProfileToolProps {
  map: any | null; // Mapple map instance (Leaflet-based)
  onSave?: (profile: ElevationProfile) => void;
  onClose?: () => void;
}

/**
 * Elevation Profile Tool - Enhanced UX
 * Two-point elevation profiling with interactive graph and map synchronization
 */
const ElevationProfileTool: React.FC<ElevationProfileToolProps> = ({
  map,
  onSave,
  onClose
}) => {
  const { user } = useAppSelector((state) => state.auth);
  const [startTime] = useState<number>(Date.now());
  const [points, setPoints] = useState<Array<{ lat: number; lng: number }>>([]);
  const [markers, setMarkers] = useState<any[]>([]); // Leaflet markers
  const [polyline, setPolyline] = useState<any | null>(null); // Leaflet polyline
  const [elevationData, setElevationData] = useState<any[]>([]);
  const [totalDistance, setTotalDistance] = useState<number>(0);
  const [highPoint, setHighPoint] = useState<any>(null);
  const [lowPoint, setLowPoint] = useState<any>(null);
  const [elevationGain, setElevationGain] = useState<number>(0);
  const [elevationLoss, setElevationLoss] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [showSaveDialog, setShowSaveDialog] = useState<boolean>(false);
  const [showFullGraph, setShowFullGraph] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [highPointMarker, setHighPointMarker] =
    useState<any | null>(null); // Leaflet marker
  const [lowPointMarker, setLowPointMarker] =
    useState<any | null>(null); // Leaflet marker

  const [hoverMarker, setHoverMarker] = useState<any | null>(
    null
  ); // Leaflet marker
  const [clickMarker, setClickMarker] = useState<any | null>(
    null
  ); // Leaflet marker
  const [hoveredDataIndex, setHoveredDataIndex] = useState<number | null>(null);
  const [hoverInfoWindow, setHoverInfoWindow] =
    useState<any | null>(null); // Leaflet popup
  const [isHoverEnabled, setIsHoverEnabled] = useState<boolean>(true);

  // TODO: Elevation service not available in Mapple - need to implement alternative
  const elevatorRef = useRef<any | null>(null);
  const chartRef = useRef<any>(null);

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
  const [saving, setSaving] = useState<boolean>(false);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);

  // 🆕 Multi-point mode
  const [multiPointMode, setMultiPointMode] = useState<boolean>(false);
  const [pointToElevationIndexMap, setPointToElevationIndexMap] = useState<
    Map<string, number>
  >(new Map());
  const [segmentElevationStats, setSegmentElevationStats] = useState<any[]>([]);

  // Initialize Elevation Service
  // TODO: Google Maps Elevation Service is not available in Mapple
  // Need to implement Mapple API alternative for elevation data
  useEffect(() => {
    // Disabled - Mapple doesn't have built-in elevation service
    // if (map && !elevatorRef.current) {
    //   elevatorRef.current = new google.maps.ElevationService();
    // }
  }, [map]);

  // Initialize hover marker and info window
  useEffect(() => {
    if (map && !hoverMarker && window.L) {
      // Create Leaflet marker
      const markerIcon = window.L.divIcon({
        html: `<div style="
          width: 36px;
          height: 36px;
          background-color: #f59e0b;
          border: 2px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
        ">📍</div>`,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 36]
      });

      const marker = window.L.marker([0, 0], {
        icon: markerIcon,
        zIndexOffset: 1000
      });
      // Don't add to map yet
      setHoverMarker(marker);

      // Leaflet popups are created when needed
      setHoverInfoWindow(null);
    }
  }, [map, hoverMarker]);

  // Initialize click listener
  useEffect(() => {
    // 🆕 Allow unlimited points in multi-point mode, otherwise limit to 2
    const maxPoints = multiPointMode ? Infinity : 2;
    if (!map || points.length >= maxPoints) return;

    const clickListener = (e: any) => {
      if (e.latlng && points.length < maxPoints) {
        addPoint(e.latlng.lat, e.latlng.lng);
      }
    };

    map.on("click", clickListener);

    return () => {
      map.off("click", clickListener);
    };
  }, [map, points, multiPointMode]);

  // Update polyline and fetch elevation when points change
  useEffect(() => {
    if (!map || points.length < 2) return;

    if (polyline) {
      polyline.remove();
    }

    // Create Leaflet polyline
    const newPolyline = createLeafletPolyline(map, points, {
      color: "#3b82f6",
      weight: 4,
      opacity: 1.0
    });

    setPolyline(newPolyline);

    // 🆕 Calculate total distance for all segments (multi-point support)
    // Using Haversine formula instead of Google Maps geometry
    let totalDist = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const segmentDistance = calculateHaversineDistance(
        points[i].lat,
        points[i].lng,
        points[i + 1].lat,
        points[i + 1].lng
      );
      totalDist += segmentDistance;
    }
    setTotalDistance(totalDist);

    fetchElevationProfile();
  }, [points, map]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (hoverMarker && map) hoverMarker.remove();
      if (clickMarker && map) clickMarker.remove();
      // Leaflet popups are automatically removed with markers
    };
  }, []);

  const addPoint = async (lat: number, lng: number) => {
    // 🆕 Check limit based on mode
    const maxPoints = multiPointMode ? Infinity : 2;
    if (points.length >= maxPoints) return;

    if (!isPointInsideIndia(lat, lng)) {
      showOutsideIndiaWarning();
      return;
    }

    const regionCheck = await isPointInAssignedRegion(lat, lng, user);
    if (!regionCheck.allowed) {
      showToast.error(
        regionCheck.message ||
          "You don't have access to this region. Contact your administrator."
      );
      return;
    }

    const newPoint = { lat, lng };
    setPoints((prev) => [...prev, newPoint]);

    if (map && window.L) {
      // 🆕 Generate label dynamically (A, B, C, D, E...)
      const labelChar = String.fromCharCode(65 + points.length); // 65 is 'A'

      // 🆕 Color scheme for multi-point mode
      const colors = [
        "#10b981",
        "#3b82f6",
        "#f59e0b",
        "#ef4444",
        "#8b5cf6",
        "#ec4899"
      ];
      const fillColor = multiPointMode
        ? colors[points.length % colors.length]
        : points.length === 0
        ? "#10b981"
        : "#ef4444";

      // Create Leaflet marker with custom icon
      const markerIcon = window.L.divIcon({
        html: `<div style="
          width: 24px;
          height: 24px;
          background-color: ${fillColor};
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: bold;
          color: white;
        ">${labelChar}</div>`,
        className: '',
        iconSize: [24, 24],
        iconAnchor: [12, 24]
      });

      const marker = window.L.marker([lat, lng], {
        icon: markerIcon,
        draggable: false,
        title: `Point ${labelChar}`
      }).addTo(map);

      const markerIndex = points.length;
      marker.on("dragend", (event: any) => {
        const position = event.target.getLatLng();
        updatePoint(markerIndex, position.lat, position.lng);
      });

      setMarkers((prev) => [...prev, marker]);

      showToast.success(`Point ${labelChar} placed`);
    }
  };

  const updatePoint = (index: number, lat: number, lng: number) => {
    setPoints((prev) => {
      const newPoints = [...prev];
      newPoints[index] = { lat, lng };
      return newPoints;
    });
    showToast.info(`Point ${index === 0 ? "A" : "B"} moved`);
  };

  const toggleEditMode = () => {
    const newEditMode = !isEditMode;
    setIsEditMode(newEditMode);
    markers.forEach((marker) => {
      // Leaflet uses dragging option
      if (newEditMode) {
        marker.dragging?.enable();
      } else {
        marker.dragging?.disable();
      }
    });

    if (clickMarker) {
      clickMarker.remove();
      setClickMarker(null);
      if (newEditMode) {
        showToast.info("Pin removed - Edit mode enabled");
      }
    }

    if (newEditMode) {
      showToast.success("Edit mode: Drag points A and B to adjust");
    } else {
      showToast.info("Edit mode disabled");
    }
  };

  const fetchElevationProfile = async () => {
    // TODO: Elevation API not available in Mapple
    // Need to implement alternative elevation data source
    if (points.length < 2) return;

    setLoading(true);

    try {
      // DISABLED: Google Maps Elevation Service not available in Mapple
      // const samples = 100;
      // const pathRequest = {
      //   path: points,
      //   samples: samples
      // };

      // elevatorRef.current.getElevationAlongPath(
      //   pathRequest,
      //   (results, status) => {
      //     if (status === "OK" && results) {
      //       processElevationData(results);
      //       showToast.success("Elevation profile generated!");
      //     } else {
      //       console.error("Elevation request failed:", status);
      //       showToast.error(
      //         "Failed to fetch elevation data. Please check your API key and quota."
      //       );
      //     }
      //     setLoading(false);
      //   }
      // );

      // Placeholder: Show warning that elevation is not available
      showToast.warning("Elevation data not available - Mapple API integration required");
      setLoading(false);
    } catch (error) {
      console.error("Error fetching elevation:", error);
      setLoading(false);
    }
  };

  const processElevationData = (results: any[]) => {
    const processedData = results.map((result, index) => {
      const distanceFromStart = (totalDistance / results.length) * index;
      return {
        elevation: result.elevation,
        resolution: result.resolution || 0,
        location: {
          lat: result.location?.lat || 0,
          lng: result.location?.lng || 0
        },
        distance: distanceFromStart
      };
    });

    setElevationData(processedData);

    let high = processedData[0];
    let low = processedData[0];
    processedData.forEach((point) => {
      if (point.elevation > high.elevation) high = point;
      if (point.elevation < low.elevation) low = point;
    });

    setHighPoint(high);
    setLowPoint(low);

    if (map && window.L) {
      if (highPointMarker) highPointMarker.remove();
      if (lowPointMarker) lowPointMarker.remove();

      // Create high point marker with Leaflet
      const highMarker = createLeafletMarker(
        map,
        { lat: high.location.lat, lng: high.location.lng },
        {
          icon: 'H',
          color: '#10b981',
          size: 20,
          title: `High Point: ${high.elevation.toFixed(2)}m`
        }
      );

      // Create popup for high point
      if (highMarker) {
        const highPopupContent = `<div style="padding: 10px; font-family: system-ui;">
          <div style="color: #10b981; font-weight: bold; font-size: 14px; margin-bottom: 4px;">⛰️ HIGHEST POINT</div>
          <div style="font-size: 16px; font-weight: bold; margin-bottom: 4px;">${high.elevation.toFixed(
            1
          )} m</div>
          <div style="color: #666; font-size: 12px;">${formatDistance(
            high.distance
          )} from start</div>
        </div>`;
        createLeafletPopup(highMarker, highPopupContent);
      }

      // Create low point marker with Leaflet
      const lowMarker = createLeafletMarker(
        map,
        { lat: low.location.lat, lng: low.location.lng },
        {
          icon: 'L',
          color: '#3b82f6',
          size: 20,
          title: `Low Point: ${low.elevation.toFixed(2)}m`
        }
      );

      // Create popup for low point
      if (lowMarker) {
        const lowPopupContent = `<div style="padding: 10px; font-family: system-ui;">
          <div style="color: #3b82f6; font-weight: bold; font-size: 14px; margin-bottom: 4px;">🏞️ LOWEST POINT</div>
          <div style="font-size: 16px; font-weight: bold; margin-bottom: 4px;">${low.elevation.toFixed(
            1
          )} m</div>
          <div style="color: #666; font-size: 12px;">${formatDistance(
            low.distance
          )} from start</div>
        </div>`;
        createLeafletPopup(lowMarker, lowPopupContent);
      }

      setHighPointMarker(highMarker);
      setLowPointMarker(lowMarker);
    }

    let gain = 0;
    let loss = 0;
    for (let i = 1; i < processedData.length; i++) {
      const diff = processedData[i].elevation - processedData[i - 1].elevation;
      if (diff > 0) gain += diff;
      else loss += Math.abs(diff);
    }

    setElevationGain(gain);
    setElevationLoss(loss);

    // 🆕 Calculate segment statistics if multi-point mode
    if (multiPointMode && points.length > 2) {
      const measurementPoints = points.map((p, i) => ({
        ...p,
        label: String.fromCharCode(65 + i) // A, B, C, D...
      }));

      const pointMap = mapMeasurementPointsToElevationData(
        measurementPoints,
        processedData
      );
      setPointToElevationIndexMap(pointMap);

      // Calculate segment distances using Haversine formula
      const segments = [];
      for (let i = 0; i < measurementPoints.length - 1; i++) {
        const segmentDistance = calculateHaversineDistance(
          measurementPoints[i].lat,
          measurementPoints[i].lng,
          measurementPoints[i + 1].lat,
          measurementPoints[i + 1].lng
        );
        segments.push({
          distance: segmentDistance,
          from: measurementPoints[i].label,
          to: measurementPoints[i + 1].label
        });
      }

      const segmentStats = calculateSegmentElevationStats(
        measurementPoints,
        processedData,
        pointMap,
        segments
      );
      setSegmentElevationStats(segmentStats);
    } else {
      setPointToElevationIndexMap(new Map());
      setSegmentElevationStats([]);
    }
  };

  const handleGraphHover = (event: any, chartElements: any[]) => {
    if (!map || !hoverMarker || elevationData.length === 0)
      return;

    if (!isHoverEnabled && !showFullGraph) return;

    if (chartElements.length > 0) {
      const dataIndex = chartElements[0].index;
      const dataPoint = elevationData[dataIndex];

      if (dataPoint && window.L) {
        setHoveredDataIndex(dataIndex);

        const position = [dataPoint.location.lat, dataPoint.location.lng];

        hoverMarker.setLatLng(position);
        hoverMarker.addTo(map);

        const content = `<div style="padding: 10px; min-width: 160px; font-family: system-ui;">
          <div style="color: #f59e0b; font-weight: bold; font-size: 13px; margin-bottom: 6px;">📍 Hover Location</div>
          <div style="font-size: 15px; font-weight: bold; margin-bottom: 2px;">Elevation: ${dataPoint.elevation.toFixed(
            1
          )} m</div>
          <div style="color: #666; font-size: 12px; margin-bottom: 4px;">Distance: ${formatDistance(
            dataPoint.distance
          )}</div>
          <div style="color: #999; font-size: 11px; border-top: 1px solid #eee; padding-top: 4px; margin-top: 4px;">
            ${dataPoint.location.lat.toFixed(
              6
            )}, ${dataPoint.location.lng.toFixed(6)}
          </div>
        </div>`;

        hoverMarker.bindPopup(content).openPopup();
      }
    } else {
      if (hoverMarker) hoverMarker.remove();
      setHoveredDataIndex(null);
    }
  };

  const handleGraphClick = (event: any, chartElements: any[]) => {
    if (!map || elevationData.length === 0 || chartElements.length === 0)
      return;

    const dataIndex = chartElements[0].index;
    const dataPoint = elevationData[dataIndex];

    if (dataPoint && window.L) {
      if (clickMarker) {
        clickMarker.remove();
      }

      // Create Leaflet marker
      const marker = createLeafletMarker(
        map,
        { lat: dataPoint.location.lat, lng: dataPoint.location.lng },
        {
          icon: '📌',
          color: '#8b5cf6',
          size: 28,
          title: `Selected Point: ${dataPoint.elevation.toFixed(1)}m`
        }
      );

      const content = `<div style="padding: 12px; min-width: 200px; font-family: system-ui;">
        <div style="color: #8b5cf6; font-weight: bold; font-size: 14px; margin-bottom: 8px;">📌 Pinned Location</div>
        <div style="font-size: 16px; font-weight: bold; margin-bottom: 2px;">Elevation: ${dataPoint.elevation.toFixed(
          1
        )} m</div>
        <div style="color: #666; font-size: 13px; margin-bottom: 6px;">Distance: ${formatDistance(
          dataPoint.distance
        )}</div>
        <div style="color: #999; font-size: 11px; border-top: 1px solid #eee; padding-top: 6px; margin-top: 6px;">
          ${dataPoint.location.lat.toFixed(
            6
          )}, ${dataPoint.location.lng.toFixed(6)}
        </div>
        <div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid #eee;">
          <small style="color: #999;">Click graph to move • Click X to remove pin</small>
        </div>
      </div>`;

      if (marker) {
        createLeafletPopup(marker, content);
        marker.openPopup();
      }

      setClickMarker(marker);
      map.panTo([dataPoint.location.lat, dataPoint.location.lng]);

      showToast.success("📌 Location pinned!");
    }
  };

  const removePinnedMarker = () => {
    if (clickMarker) {
      clickMarker.remove();
      setClickMarker(null);
      showToast.info("Pin removed");
    }
  };

  const clearAll = () => {
    markers.forEach((marker) => marker.remove());
    if (polyline) polyline.remove();
    if (highPointMarker) highPointMarker.remove();
    if (lowPointMarker) lowPointMarker.remove();
    if (hoverMarker) hoverMarker.remove();
    if (clickMarker) clickMarker.remove();
    // Leaflet popups are automatically removed with markers

    setPoints([]);
    setMarkers([]);
    setPolyline(null);
    setElevationData([]);
    setTotalDistance(0);
    setHighPoint(null);
    setLowPoint(null);
    setHighPointMarker(null);
    setLowPointMarker(null);
    setClickMarker(null);
    setHoveredDataIndex(null);
    setElevationGain(0);
    setElevationLoss(0);
    setIsEditMode(false);

    showToast.success("All cleared - Ready for new profile");
  };

  const handleSave = async () => {
    if (points.length < 2 || elevationData.length === 0) {
      showToast.warning("Please create an elevation profile first");
      return;
    }

    if (!name.trim()) {
      showToast.warning("Please enter a name for this elevation profile");
      return;
    }

    const profile: ElevationProfile = {
      id: `elev_${Date.now()}`,
      name: name.trim(),
      points,
      elevationData,
      highPoint,
      lowPoint,
      totalDistance,
      elevationGain,
      elevationLoss,
      graph: {
        type: "line",
        data: chartData,
        options: chartOptions
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      description: description.trim() || undefined
    };

    if (onSave) {
      onSave(profile);
    }

    setSaving(true);
    try {
      const profileData = {
        profile_name: name.trim(),
        start_point: points[0],
        end_point: points[points.length - 1], // 🔧 FIX: Use last point, not always points[1]
        points: points, // 🔧 FIX: Include all measurement points array
        elevation_data: elevationData,
        total_distance: totalDistance,
        max_elevation: highPoint ? highPoint.elevation : 0,
        min_elevation: lowPoint ? lowPoint.elevation : 0,
        elevation_gain: elevationGain, // 🔧 FIX: Include elevation gain
        elevation_loss: elevationLoss, // 🔧 FIX: Include elevation loss
        notes: description.trim()
      };

      console.log("🔍 DEBUG: Saving elevation profile with data:", {
        profile_name: profileData.profile_name,
        points_count: points.length,
        points_array: points,
        has_elevation_data: !!elevationData,
        elevation_data_count: elevationData.length
      });

      const savedProfile = await elevationProfileService.create(profileData);

      if (savedProfile) {
        const duration = Math.round((Date.now() - startTime) / 1000);
        trackToolUsage({
          toolName: "elevation-profile",
          userId: user?.id || "guest",
          userName: user?.name || "Guest User",
          duration
        });

        showToast.success("✓ Elevation profile saved successfully!");
        clearAll();
        setShowSaveDialog(false);
        setName("");
        setDescription("");
      }
    } catch (error) {
      console.error("Error saving elevation profile:", error);
      showToast.error("Failed to save elevation profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const formatDistance = (meters: number): string => {
    if (!meters || isNaN(meters)) return "0 m"; // 🔧 FIX: Handle invalid values
    if (meters < 1000) {
      return `${meters.toFixed(0)} m`;
    } else {
      return `${(meters / 1000).toFixed(2)} km`;
    }
  };

  const formatElevation = (meters: number): string => {
    if (!meters || isNaN(meters)) return "0 m"; // 🔧 FIX: Handle invalid values
    return `${meters.toFixed(1)} m`;
  };

  // Determine the height based on whether we have elevation data
  const shouldShowGraph = elevationData.length > 0;
  const heightClass = shouldShowGraph
    ? isExpanded
      ? "h-[70vh]"
      : "h-80"
    : "h-16";

  // Chart data
  const chartData = {
    labels: elevationData.map((_: any, index: number) => {
      const distance = (totalDistance / elevationData.length) * index;

      // 🆕 Add measurement point labels in multi-point mode
      if (multiPointMode && pointToElevationIndexMap) {
        const measurementPointLabel = Array.from(
          pointToElevationIndexMap.entries()
        ).find(([_, dataIndex]) => dataIndex === index)?.[0];

        if (measurementPointLabel) {
          return `${formatDistance(distance)}\n[${measurementPointLabel}]`;
        }
      }

      return formatDistance(distance);
    }),
    datasets: [
      {
        label: "Elevation (m)",
        data: elevationData.map((d: any) => d.elevation),
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.15)",
        fill: true,
        tension: 0.4,
        borderWidth: 3,
        pointRadius: elevationData.map((d: any, index: number) => {
          // Hovered point
          if (hoveredDataIndex === index) return 12;

          // 🆕 Measurement points (A, B, C, D...) - purple diamonds
          if (multiPointMode && pointToElevationIndexMap) {
            const isMeasurementPoint = Array.from(
              pointToElevationIndexMap.values()
            ).includes(index);
            if (isMeasurementPoint) return 9;
          }

          // High point
          if (
            highPoint &&
            d.elevation === highPoint.elevation &&
            d.distance === highPoint.distance
          )
            return 8;

          // Low point
          if (
            lowPoint &&
            d.elevation === lowPoint.elevation &&
            d.distance === lowPoint.distance
          )
            return 8;

          return 0;
        }),
        pointBackgroundColor: elevationData.map((d: any, index: number) => {
          // Hovered point - orange
          if (hoveredDataIndex === index) return "#f59e0b";

          // 🆕 Measurement points - purple
          if (multiPointMode && pointToElevationIndexMap) {
            const isMeasurementPoint = Array.from(
              pointToElevationIndexMap.values()
            ).includes(index);
            if (isMeasurementPoint) return "#8b5cf6";
          }

          // High point - green
          if (
            highPoint &&
            d.elevation === highPoint.elevation &&
            d.distance === highPoint.distance
          )
            return "#10b981";

          // Low point - blue
          if (
            lowPoint &&
            d.elevation === lowPoint.elevation &&
            d.distance === lowPoint.distance
          )
            return "#3b82f6";

          return "rgb(59, 130, 246)";
        }),
        pointBorderColor: "#ffffff",
        pointBorderWidth: elevationData.map((_: any, index: number) => {
          // 🆕 Thicker border for measurement points
          if (multiPointMode && pointToElevationIndexMap) {
            const isMeasurementPoint = Array.from(
              pointToElevationIndexMap.values()
            ).includes(index);
            if (isMeasurementPoint) return 3;
          }
          return 2;
        }),
        // 🆕 Diamond shape for measurement points
        pointStyle: elevationData.map((_: any, index: number) => {
          if (multiPointMode && pointToElevationIndexMap) {
            const isMeasurementPoint = Array.from(
              pointToElevationIndexMap.values()
            ).includes(index);
            if (isMeasurementPoint) return "rectRot"; // Diamond shape
          }
          return "circle";
        }),
        pointHoverRadius: 12,
        pointHoverBackgroundColor: "#f59e0b",
        pointHoverBorderWidth: 3
      }
    ]
  };

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    onHover: handleGraphHover,
    onClick: handleGraphClick,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        mode: "index" as const,
        intersect: false,
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        padding: 12,
        bodyFont: {
          size: 13
        },
        titleFont: {
          size: 14,
          weight: "bold" as const
        },
        callbacks: {
          title: function () {
            return "Elevation Point";
          },
          label: function (context: any) {
            return `${context.parsed.y.toFixed(1)} m`;
          },
          afterLabel: function () {
            return "💡 Click to pin location";
          }
        }
      }
    },
    scales: {
      x: {
        display: true,
        grid: {
          display: true,
          color: "rgba(0, 0, 0, 0.05)"
        },
        title: {
          display: true,
          text: "Distance from Start Point",
          font: {
            size: 13,
            weight: "bold" as const
          },
          color: "#374151"
        },
        ticks: {
          maxTicksLimit: 10,
          color: "#6b7280"
        }
      },
      y: {
        display: true,
        grid: {
          display: true,
          color: "rgba(0, 0, 0, 0.05)"
        },
        title: {
          display: true,
          text: "Elevation (meters)",
          font: {
            size: 13,
            weight: "bold" as const
          },
          color: "#374151"
        },
        ticks: {
          color: "#6b7280"
        }
      }
    },
    interaction: {
      mode: "nearest" as const,
      axis: "x" as const,
      intersect: false
    }
  };

  return (
    <>
      {/* Bottom Mini Graph Bar - Full Width - Auto-expands after marking 2 points */}
      <div
        className={`fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 shadow-2xl border-t-2 border-gray-300 dark:border-gray-600 z-40 transition-all duration-300 overflow-y-auto ${heightClass}`}
      >
        <div
          className={`h-full ${
            shouldShowGraph ? (isExpanded ? "p-3" : "p-2") : "p-2"
          }`}
        >
          {/* Compact Header with Controls */}
          <div
            className={`flex items-center justify-between ${
              shouldShowGraph ? (isExpanded ? "mb-1" : "mb-2") : "mb-0"
            }`}
          >
            <div className="flex items-center space-x-3">
              <h3
                className={`${
                  shouldShowGraph && isExpanded ? "text-lg" : "text-sm"
                } font-bold text-gray-900 dark:text-white flex items-center`}
              >
                <svg
                  className={`${
                    shouldShowGraph && isExpanded ? "w-5 h-5" : "w-4 h-4"
                  } mr-2 text-blue-600`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
                  />
                </svg>
                Elevation Profile
              </h3>

              {/* Instructions - Compact */}
              {!shouldShowGraph && (
                <div className="px-3 py-1 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <p className="text-xs text-blue-800 dark:text-blue-200 font-medium">
                    {points.length === 0
                      ? "🅰️ Click map to place start point"
                      : multiPointMode
                      ? points.length === 1
                        ? "🅱️ Click to add more points (multi-point mode)"
                        : `Point ${String.fromCharCode(
                            65 + points.length
                          )} - Click to add`
                      : points.length === 1
                      ? "🅱️ Click map to place end point"
                      : "✓ Profile ready!"}
                  </p>
                </div>
              )}

              {/* 🆕 Multi-Point Mode Toggle */}
              {points.length === 0 && (
                <label className="flex items-center space-x-2 px-3 py-1.5 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800 cursor-pointer hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors">
                  <input
                    type="checkbox"
                    checked={multiPointMode}
                    onChange={(e) => setMultiPointMode(e.target.checked)}
                    className="w-4 h-4 text-purple-600 bg-white dark:bg-gray-700 border-purple-300 rounded focus:ring-purple-500 focus:ring-2"
                  />
                  <span className="text-xs font-medium text-purple-700 dark:text-purple-300">
                    Multi-Point Mode
                  </span>
                </label>
              )}

              {shouldShowGraph && !isExpanded && (
                <div className="px-3 py-1 bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg border border-green-200 dark:border-green-800">
                  <p className="text-xs text-green-800 dark:text-green-200 font-medium">
                    ✓ Profile generated!
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              {/* Statistics - Inline when collapsed */}
              {!isExpanded && shouldShowGraph && (
                <div className="flex items-center space-x-2 text-xs font-semibold">
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                    {formatDistance(totalDistance)}
                  </span>
                  {highPoint && (
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded">
                      ⛰️ {formatElevation(highPoint.elevation)}
                    </span>
                  )}
                  {lowPoint && (
                    <span className="px-2 py-1 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 rounded">
                      🏞️ {formatElevation(lowPoint.elevation)}
                    </span>
                  )}
                </div>
              )}

              {/* Expand/Collapse Toggle - only show when graph is available */}
              {shouldShowGraph && (
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="flex items-center space-x-1 px-2 py-1.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-lg transition-all text-xs font-bold shadow-sm"
                  title={isExpanded ? "Minimize" : "Maximize"}
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    {isExpanded ? (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    ) : (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 15l7-7 7 7"
                      />
                    )}
                  </svg>
                  <span>{isExpanded ? "Mini" : "Max"}</span>
                </button>
              )}

              {/* Live Preview Toggle */}
              {shouldShowGraph && (
                <button
                  onClick={() => {
                    const newState = !isHoverEnabled;
                    setIsHoverEnabled(newState);
                    if (!newState) {
                      if (hoverMarker) hoverMarker.remove();
                      // Leaflet popups are automatically removed
                      setHoveredDataIndex(null);
                      showToast.info("Live preview disabled");
                    } else {
                      showToast.success("Live preview enabled");
                    }
                  }}
                  className={`flex items-center space-x-1 px-2 py-1.5 rounded-lg transition-all text-xs font-bold shadow-sm ${
                    isHoverEnabled
                      ? "bg-gradient-to-r from-amber-400 to-orange-500 text-white ring-2 ring-amber-300"
                      : "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400 hover:bg-gray-300"
                  }`}
                  title={
                    isHoverEnabled ? "Live preview ON" : "Live preview OFF"
                  }
                >
                  <svg
                    className="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                  </svg>
                  <span>{isHoverEnabled ? "LIVE" : "OFF"}</span>
                </button>
              )}

              {/* Fullscreen Expand Button */}
              {shouldShowGraph && (
                <button
                  onClick={() => setShowFullGraph(true)}
                  className="flex items-center space-x-1 px-2 py-1.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg transition-all text-xs font-bold shadow-sm"
                  title="Open Fullscreen"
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
                      d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                    />
                  </svg>
                  <span>Full</span>
                </button>
              )}

              {/* Action Buttons */}
              <button
                onClick={clearAll}
                disabled={points.length === 0}
                className="px-2 py-1.5 text-xs font-bold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-red-200 dark:border-red-800"
                title="Clear All"
              >
                Clear
              </button>

              <button
                onClick={toggleEditMode}
                disabled={points.length < 2}
                className={`px-2 py-1.5 text-xs font-bold rounded-lg transition-all border disabled:opacity-50 disabled:cursor-not-allowed ${
                  isEditMode
                    ? "text-white bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 border-orange-400 shadow-md"
                    : "text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-900/20 hover:bg-orange-100 dark:hover:bg-orange-900/30 border-orange-200 dark:border-orange-800"
                }`}
                title="Edit Points"
              >
                {isEditMode ? "✓" : "Edit"}
              </button>

              <button
                onClick={() => setShowSaveDialog(true)}
                disabled={
                  points.length < 2 || elevationData.length === 0 || saving
                }
                className="px-2 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md border border-blue-500"
                title="Save Profile"
              >
                {saving ? "..." : "Save"}
              </button>

              {onClose && (
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                  title="Close Tool"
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

          {/* Loading State */}
          {loading && (
            <div className="mb-2 p-2 bg-gradient-to-r from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 rounded-lg border border-yellow-200 dark:border-yellow-800 flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-600 mr-2"></div>
              <p className="text-xs text-yellow-800 dark:text-yellow-200 font-medium">
                Calculating elevation profile...
              </p>
            </div>
          )}

          {/* Graph Section - Only show when data is available */}
          {shouldShowGraph && (
            <div className="flex-1">
              {/* Expanded View - Show Statistics Grid */}
              {isExpanded && (
                <div className="mb-2">
                  <div className="grid grid-cols-4 gap-2">
                    <div className="p-2 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-lg border border-blue-200 dark:border-blue-700">
                      <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                        Distance
                      </div>
                      <div className="text-base font-bold text-blue-700 dark:text-blue-300">
                        {formatDistance(totalDistance)}
                      </div>
                    </div>
                    {highPoint && (
                      <div className="p-2 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-800/30 rounded-lg border border-green-200 dark:border-green-700">
                        <div className="text-xs text-green-600 dark:text-green-400 font-medium">
                          ⛰️ Highest
                        </div>
                        <div className="text-base font-bold text-green-700 dark:text-green-300">
                          {formatElevation(highPoint.elevation)}
                        </div>
                      </div>
                    )}
                    {lowPoint && (
                      <div className="p-2 bg-gradient-to-br from-cyan-50 to-cyan-100 dark:from-cyan-900/30 dark:to-cyan-800/30 rounded-lg border border-cyan-200 dark:border-cyan-700">
                        <div className="text-xs text-cyan-600 dark:text-cyan-400 font-medium">
                          🏞️ Lowest
                        </div>
                        <div className="text-base font-bold text-cyan-700 dark:text-cyan-300">
                          {formatElevation(lowPoint.elevation)}
                        </div>
                      </div>
                    )}
                    <div className="p-2 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 rounded-lg border border-purple-200 dark:border-purple-700">
                      <div className="text-xs text-purple-600 dark:text-purple-400 font-medium">
                        ↑ Gain
                      </div>
                      <div className="text-base font-bold text-purple-700 dark:text-purple-300">
                        {formatElevation(elevationGain)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div
                className={`bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-inner ${
                  isExpanded ? "p-3 h-[calc(70vh-8rem)]" : "p-2 h-64"
                }`}
              >
                <Line data={chartData} options={chartOptions} ref={chartRef} />
              </div>

              {/* 🆕 Segment Analysis Table - Multi-Point Mode */}
              {isExpanded &&
                multiPointMode &&
                segmentElevationStats.length > 0 && (
                  <div className="mt-3">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                      <svg
                        className="w-4 h-4 mr-2 text-purple-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                        />
                      </svg>
                      Segment Analysis
                    </h4>
                    <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-xs">
                        <thead className="bg-gray-50 dark:bg-gray-900">
                          <tr>
                            <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">
                              Segment
                            </th>
                            <th className="px-3 py-2 text-right font-semibold text-gray-700 dark:text-gray-300">
                              Distance
                            </th>
                            <th className="px-3 py-2 text-right font-semibold text-gray-700 dark:text-gray-300">
                              Elev Δ
                            </th>
                            <th className="px-3 py-2 text-right font-semibold text-gray-700 dark:text-gray-300">
                              Grade
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                          {segmentElevationStats.map(
                            (segment: SegmentElevation, index: number) => (
                              <tr
                                key={index}
                                className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                              >
                                <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">
                                  {segment.from} → {segment.to}
                                </td>
                                <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">
                                  {formatDistanceUtil(segment.distance)}
                                </td>
                                <td
                                  className={`px-3 py-2 text-right font-semibold ${
                                    segment.elevationChange > 0
                                      ? "text-green-600 dark:text-green-400"
                                      : segment.elevationChange < 0
                                      ? "text-red-600 dark:text-red-400"
                                      : "text-gray-600 dark:text-gray-400"
                                  }`}
                                >
                                  {segment.elevationChange > 0
                                    ? "↑"
                                    : segment.elevationChange < 0
                                    ? "↓"
                                    : "→"}
                                  {Math.abs(segment.elevationChange).toFixed(1)}
                                  m
                                </td>
                                <td
                                  className="px-3 py-2 text-right font-bold"
                                  style={{
                                    color: getGradeColor(segment.grade)
                                  }}
                                >
                                  {segment.grade.toFixed(1)}%
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Graph Modal */}
      {showFullGraph && (
        <div className="fixed inset-0 top-16 bg-black bg-opacity-95 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 w-full h-full p-8 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
                  <svg
                    className="w-8 h-8 mr-3 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
                    />
                  </svg>
                  Elevation Profile - Fullscreen
                </h3>
                <div className="flex items-center space-x-6 mt-2 text-sm text-gray-600 dark:text-gray-400">
                  <span className="flex items-center">
                    <svg
                      className="w-4 h-4 mr-1 text-blue-600"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <strong className="mr-1">Distance:</strong>{" "}
                    {formatDistance(totalDistance)}
                  </span>
                  <span className="flex items-center">
                    <strong className="mr-1 text-green-600">⛰️ High:</strong>{" "}
                    {highPoint ? formatElevation(highPoint.elevation) : "N/A"}
                  </span>
                  <span className="flex items-center">
                    <strong className="mr-1 text-blue-600">🏞️ Low:</strong>{" "}
                    {lowPoint ? formatElevation(lowPoint.elevation) : "N/A"}
                  </span>
                </div>
                <p className="text-sm text-amber-600 dark:text-amber-400 mt-3 flex items-center font-semibold">
                  <span className="inline-block w-2 h-2 bg-amber-500 rounded-full mr-2 animate-pulse"></span>
                  Hover over graph to see location on map • Click any point to
                  pin it
                </p>
              </div>
              <button
                onClick={() => setShowFullGraph(false)}
                className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-3 rounded-xl transition-all flex items-center space-x-2 font-bold shadow-lg"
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
                <span>Close</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-2xl">
              <Line
                data={chartData}
                options={{
                  ...chartOptions,
                  onHover: (event: any, elements: any[]) => {
                    if (
                      !map ||
                      !hoverMarker ||
                      elevationData.length === 0
                    )
                      return;

                    if (!isHoverEnabled) return;

                    if (elements.length > 0 && window.L) {
                      const dataIndex = elements[0].index;
                      const dataPoint = elevationData[dataIndex];
                      if (dataPoint) {
                        setHoveredDataIndex(dataIndex);
                        const position = [dataPoint.location.lat, dataPoint.location.lng];
                        hoverMarker.setLatLng(position);
                        hoverMarker.addTo(map);
                        const content = `<div style="padding: 10px; min-width: 160px; font-family: system-ui;">
                        <div style="color: #f59e0b; font-weight: bold; font-size: 13px; margin-bottom: 6px;">📍 Hover Location</div>
                        <div style="font-size: 15px; font-weight: bold; margin-bottom: 2px;">Elevation: ${dataPoint.elevation.toFixed(
                          1
                        )} m</div>
                        <div style="color: #666; font-size: 12px; margin-bottom: 4px;">Distance: ${formatDistance(
                          dataPoint.distance
                        )}</div>
                        <div style="color: #999; font-size: 11px; border-top: 1px solid #eee; padding-top: 4px; margin-top: 4px;">
                          ${dataPoint.location.lat.toFixed(
                            6
                          )}, ${dataPoint.location.lng.toFixed(6)}
                        </div>
                      </div>`;
                        hoverMarker.bindPopup(content).openPopup();
                      }
                    } else {
                      if (hoverMarker) hoverMarker.remove();
                      setHoveredDataIndex(null);
                    }
                  }
                }}
              />
            </div>

            {/* Legend */}
            <div className="mt-6 flex justify-center items-center space-x-8 text-sm flex-wrap gap-3">
              <div className="flex items-center space-x-2 bg-green-50 dark:bg-green-900/20 px-4 py-2 rounded-lg border border-green-200 dark:border-green-800">
                <div className="w-5 h-5 rounded-full bg-green-500 border-2 border-white shadow-sm"></div>
                <span className="text-green-700 dark:text-green-300 font-semibold">
                  Highest Point
                </span>
              </div>
              <div className="flex items-center space-x-2 bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="w-5 h-5 rounded-full bg-blue-500 border-2 border-white shadow-sm"></div>
                <span className="text-blue-700 dark:text-blue-300 font-semibold">
                  Lowest Point
                </span>
              </div>
              <div className="flex items-center space-x-2 bg-amber-50 dark:bg-amber-900/20 px-4 py-2 rounded-lg border border-amber-200 dark:border-amber-800">
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="#f59e0b"
                  stroke="white"
                  strokeWidth="2"
                >
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
                <span className="text-amber-700 dark:text-amber-300 font-semibold">
                  Hover Point
                </span>
              </div>
              <div className="flex items-center space-x-2 bg-purple-50 dark:bg-purple-900/20 px-4 py-2 rounded-lg border border-purple-200 dark:border-purple-800">
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="#8b5cf6"
                  stroke="white"
                  strokeWidth="2"
                >
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
                <span className="text-purple-700 dark:text-purple-300 font-semibold">
                  Pinned Location
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save Dialog */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl border border-gray-200 dark:border-gray-700">
            <div className="flex items-center mb-5">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center mr-3">
                <svg
                  className="w-6 h-6 text-blue-600 dark:text-blue-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Save Elevation Profile
              </h3>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Profile Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Mountain Trail A to B"
                  className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white text-gray-900 dark:bg-gray-700 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add notes about this elevation profile..."
                  rows={3}
                  className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white text-gray-900 dark:bg-gray-700 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all resize-none"
                />
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowSaveDialog(false)}
                className="flex-1 px-4 py-3 text-sm font-bold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border border-gray-300 dark:border-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !name.trim()}
                className="flex-1 px-4 py-3 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md disabled:shadow-none"
              >
                {saving ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Saving...
                  </span>
                ) : (
                  "Save Profile"
                )}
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

export default ElevationProfileTool;
