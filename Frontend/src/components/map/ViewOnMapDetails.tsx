import React, { useState, useRef, useEffect } from "react";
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
import type { SegmentElevation } from "../../types/gisTools.types";
import {
  mapMeasurementPointsToElevationData,
  calculateSegmentElevationStats,
  getGradeColor,
  formatElevation,
  formatDistance as formatDistanceUtil
} from "../../utils/elevationUtils";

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

interface ViewOnMapDetailsProps {
  data: any;
  type: string;
  onClose: () => void;
  on360ViewClick?: (lat: number, lng: number) => void;
  onElevationGraphClick?: () => void;
  map?: google.maps.Map | null;
}

const ViewOnMapDetails: React.FC<ViewOnMapDetailsProps> = ({
  data,
  type,
  onClose,
  on360ViewClick,
  onElevationGraphClick,
  map
}) => {
  const [isMinimized, setIsMinimized] = useState(false);

  // 🔍 DEBUG: Log incoming data from GlobalSearch
  useEffect(() => {
    console.log("🔍 ViewOnMapDetails received data:", {
      type,
      hasData: !!data,
      hasElevationData: !!data?.elevation_data,
      elevationDataLength: data?.elevation_data?.length,
      elevationDataSample: data?.elevation_data?.[0],
      max_elevation: data?.max_elevation,
      min_elevation: data?.min_elevation,
      fullData: data
    });
  }, [data, type]);

  // 🆕 Parse and validate elevation data
  const parsedData = React.useMemo(() => {
    if (
      (type === "distance" || type === "elevation") &&
      data.elevation_data &&
      data.elevation_data.length > 0
    ) {
      return {
        ...data,
        elevation_data: data.elevation_data.map((point: any) => ({
          ...point,
          elevation: Number(point.elevation),
          distance: Number(point.distance),
          location: {
            lat: Number(point.location?.lat || 0),
            lng: Number(point.location?.lng || 0)
          }
        })),
        max_elevation: Number(data.max_elevation),
        min_elevation: Number(data.min_elevation),
        elevation_gain: Number(data.elevation_gain || 0),
        elevation_loss: Number(data.elevation_loss || 0),
        total_distance: Number(data.total_distance || 0)
      };
    }
    return data;
  }, [data, type]);

  const hasElevationData =
    (type === "distance" || type === "elevation") &&
    parsedData.elevation_data &&
    parsedData.elevation_data.length > 0;
  const [showElevationChart, setShowElevationChart] =
    useState(hasElevationData);
  const [showFullscreenChart, setShowFullscreenChart] = useState(false);
  const [showBottomDrawer, setShowBottomDrawer] = useState(false);
  const [isDrawerMinimized, setIsDrawerMinimized] = useState(false);
  const [hoverMarker, setHoverMarker] = useState<google.maps.Marker | null>(
    null
  );
  const [hoverInfoWindow, setHoverInfoWindow] =
    useState<google.maps.InfoWindow | null>(null);
  const [pinnedMarker, setPinnedMarker] = useState<google.maps.Marker | null>(
    null
  );
  const [pinnedInfoWindow, setPinnedInfoWindow] =
    useState<google.maps.InfoWindow | null>(null);
  const chartRef = useRef<any>(null);

  // 🆕 Point-to-elevation mapping and segment statistics
  const [pointToElevationIndexMap, setPointToElevationIndexMap] = useState<
    Map<string, number>
  >(new Map());
  const [segmentElevationStats, setSegmentElevationStats] = useState<
    SegmentElevation[]
  >([]);

  // 🆕 Cleanup markers and info windows on unmount or close
  useEffect(() => {
    return () => {
      // Clean up all markers and info windows
      if (hoverMarker) {
        hoverMarker.setMap(null);
      }
      if (hoverInfoWindow) {
        hoverInfoWindow.close();
      }
      if (pinnedMarker) {
        pinnedMarker.setMap(null);
      }
      if (pinnedInfoWindow) {
        pinnedInfoWindow.close();
      }
    };
  }, [hoverMarker, hoverInfoWindow, pinnedMarker, pinnedInfoWindow]);

  // Initialize hover marker and info window for elevation graph
  useEffect(() => {
    if (map && !hoverMarker) {
      const marker = new google.maps.Marker({
        map: null,
        icon: {
          path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
          fillColor: "#f59e0b",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
          scale: 1.8,
          anchor: new google.maps.Point(12, 22)
        },
        zIndex: 1000
      });
      setHoverMarker(marker);

      const infoWindow = new google.maps.InfoWindow();
      setHoverInfoWindow(infoWindow);
    }
  }, [map, hoverMarker]);

  // Initialize pinned marker for chart clicks
  useEffect(() => {
    if (map && !pinnedMarker) {
      const marker = new google.maps.Marker({
        map: null,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: "#ef4444",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 3
        },
        zIndex: 2000
      });
      setPinnedMarker(marker);

      const infoWindow = new google.maps.InfoWindow();
      setPinnedInfoWindow(infoWindow);
    }
  }, [map, pinnedMarker]);

  // 🆕 Calculate point mapping and segment stats when elevation data is available
  useEffect(() => {
    if (hasElevationData && parsedData.points && parsedData.points.length > 0) {
      // Create labeled points if not already labeled
      const labeledPoints = parsedData.points.map((p: any, index: number) => ({
        lat: Number(p.lat),
        lng: Number(p.lng),
        label: p.label || String.fromCharCode(65 + index) // A, B, C, D...
      }));

      // Map measurement points to elevation data
      const mapping = mapMeasurementPointsToElevationData(
        labeledPoints,
        parsedData.elevation_data
      );
      setPointToElevationIndexMap(mapping);

      // Calculate segment statistics
      if (labeledPoints.length >= 2) {
        // Create segments from points
        const segments = [];
        for (let i = 0; i < labeledPoints.length - 1; i++) {
          segments.push({
            distance: 0, // Will be calculated from coordinates
            from: labeledPoints[i].label,
            to: labeledPoints[i + 1].label
          });
        }

        const stats = calculateSegmentElevationStats(
          labeledPoints,
          parsedData.elevation_data,
          mapping,
          segments
        );
        setSegmentElevationStats(stats);
      }
    }
  }, [hasElevationData, parsedData]);

  const formatDistance = (
    meters: number | string | null | undefined
  ): string => {
    const m = Number(meters);
    if (!Number.isFinite(m)) return "N/A";
    if (m < 1000) {
      return `${m.toFixed(2)} m`;
    }
    return `${(m / 1000).toFixed(2)} km`;
  };

  const formatArea = (sqMeters: number | string | null | undefined): string => {
    const s = Number(sqMeters);
    if (!Number.isFinite(s)) return "N/A";
    if (s < 1000000) {
      return `${s.toFixed(2)} m²`;
    }
    return `${(s / 1000000).toFixed(2)} km²`;
  };

  // 🆕 Elevation Chart Functions
  const handleChartHover = (event: any, elements: any[]) => {
    if (!hoverMarker || !hoverInfoWindow || !map || !parsedData.elevation_data)
      return;

    if (elements.length > 0) {
      const dataIndex = elements[0].index;
      const elevationPoint = parsedData.elevation_data[dataIndex];

      if (elevationPoint) {
        const position = {
          lat: elevationPoint.location.lat,
          lng: elevationPoint.location.lng
        };

        hoverMarker.setPosition(position);
        hoverMarker.setMap(map);

        const content = `<div style="padding: 8px; font-family: system-ui;">
          <div style="font-weight: bold; margin-bottom: 4px;">⛰️ ${elevationPoint.elevation.toFixed(
            1
          )} m</div>
          <div style="font-size: 12px; color: #666;">📏 ${formatDistance(
            elevationPoint.distance
          )}</div>
        </div>`;

        hoverInfoWindow.setContent(content);
        hoverInfoWindow.open(map, hoverMarker);
      }
    } else {
      hoverMarker.setMap(null);
      hoverInfoWindow.close();
    }
  };

  const handleChartClick = (event: any, elements: any[]) => {
    if (
      !pinnedMarker ||
      !pinnedInfoWindow ||
      !map ||
      !parsedData.elevation_data
    )
      return;

    if (elements.length > 0) {
      const dataIndex = elements[0].index;
      const elevationPoint = parsedData.elevation_data[dataIndex];

      if (elevationPoint) {
        const position = {
          lat: elevationPoint.location.lat,
          lng: elevationPoint.location.lng
        };

        pinnedMarker.setPosition(position);
        pinnedMarker.setMap(map);
        pinnedMarker.setAnimation(google.maps.Animation.BOUNCE);

        setTimeout(() => {
          pinnedMarker.setAnimation(null);
        }, 1400);

        const minElev = parsedData.min_elevation;
        const maxElev = parsedData.max_elevation;
        const elevationDiff =
          minElev !== undefined ? elevationPoint.elevation - minElev : 0;
        const elevationFromMax =
          maxElev !== undefined ? maxElev - elevationPoint.elevation : 0;

        const content = `<div style="padding: 14px; min-width: 220px; font-family: system-ui; background: linear-gradient(to bottom, #f0fdf4 0%, #ffffff 100%);">
          <div style="color: #10b981; font-weight: bold; font-size: 15px; margin-bottom: 10px; display: flex; align-items-center; border-bottom: 2px solid #10b981; padding-bottom: 8px;">
            <span style="font-size: 20px; margin-right: 8px;">📍</span> Elevation Point
          </div>
          <div style="font-size: 18px; font-weight: bold; margin-bottom: 6px; color: #059669; display: flex; align-items-center;">
            <span style="font-size: 24px; margin-right: 6px;">⛰️</span> ${elevationPoint.elevation.toFixed(
              1
            )} m
          </div>
          <div style="color: #666; font-size: 13px; margin-bottom: 4px; display: flex; align-items-center;">
            <span style="margin-right: 6px;">📏</span> Distance: ${formatDistance(
              elevationPoint.distance
            )}
          </div>
          ${
            minElev !== undefined
              ? `
            <div style="color: #6366f1; font-size: 12px; margin-bottom: 4px;">
              🔼 ${elevationDiff.toFixed(1)}m above lowest point
            </div>
          `
              : ""
          }
          ${
            maxElev !== undefined
              ? `
            <div style="color: #dc2626; font-size: 12px; margin-bottom: 4px;">
              🔽 ${elevationFromMax.toFixed(1)}m below highest point
            </div>
          `
              : ""
          }
          <div style="color: #999; font-size: 11px; border-top: 1px solid #e5e7eb; padding-top: 8px; margin-top: 8px; display: flex; align-items-center;">
            <span style="margin-right: 4px;">📌</span> ${elevationPoint.location.lat.toFixed(
              6
            )}, ${elevationPoint.location.lng.toFixed(6)}
          </div>
          <div style="color: #10b981; font-size: 10px; margin-top: 10px; font-style: italic; text-align: center; background: #f0fdf4; padding: 6px; border-radius: 4px;">
            💡 Click chart again to move pin
          </div>
        </div>`;

        pinnedInfoWindow.setContent(content);
        pinnedInfoWindow.open(map, pinnedMarker);

        // Pan map to pinned location
        map.panTo(position);
      }
    }
  };

  const renderElevationChart = (fullscreen = false) => {
    if (!parsedData.elevation_data || parsedData.elevation_data.length === 0)
      return null;

    // 🆕 Enhanced chart data with measurement point markers
    const chartData = {
      labels: parsedData.elevation_data.map((point: any, index: number) => {
        const km = point.distance / 1000;

        // Check if this index corresponds to a measurement point
        const measurementPointLabel = Array.from(
          pointToElevationIndexMap.entries()
        ).find(([_, dataIndex]) => dataIndex === index)?.[0];

        if (measurementPointLabel) {
          return `${km.toFixed(2)} km\n[${measurementPointLabel}]`;
        }

        return `${km.toFixed(2)} km`;
      }),
      datasets: [
        {
          label: "Elevation (m)",
          data: parsedData.elevation_data.map((point: any) => point.elevation),
          borderColor: "#10b981",
          backgroundColor: "rgba(16, 185, 129, 0.1)",
          fill: true,
          tension: 0.4,
          // 🆕 Show measurement points (A, B, C, D) as purple diamonds
          pointRadius: parsedData.elevation_data.map(
            (_: any, index: number) => {
              const isMeasurementPoint = Array.from(
                pointToElevationIndexMap.values()
              ).includes(index);
              return isMeasurementPoint ? 9 : 0;
            }
          ),
          pointBackgroundColor: parsedData.elevation_data.map(
            (_: any, index: number) => {
              const isMeasurementPoint = Array.from(
                pointToElevationIndexMap.values()
              ).includes(index);
              return isMeasurementPoint ? "#8b5cf6" : "#10b981";
            }
          ),
          pointBorderWidth: parsedData.elevation_data.map(
            (_: any, index: number) => {
              const isMeasurementPoint = Array.from(
                pointToElevationIndexMap.values()
              ).includes(index);
              return isMeasurementPoint ? 3 : 2;
            }
          ),
          pointStyle: parsedData.elevation_data.map((_: any, index: number) => {
            const isMeasurementPoint = Array.from(
              pointToElevationIndexMap.values()
            ).includes(index);
            return isMeasurementPoint ? "rectRot" : "circle";
          }),
          pointBorderColor: "#ffffff",
          pointHoverRadius: 12,
          pointHoverBackgroundColor: "#f59e0b",
          pointHoverBorderColor: "#fff",
          pointHoverBorderWidth: 3,
          borderWidth: 3
        }
      ]
    };

    const chartOptions: any = {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index" as const,
        intersect: false
      },
      onHover: handleChartHover,
      onClick: handleChartClick,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          enabled: true,
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          titleColor: "#fff",
          bodyColor: "#fff",
          borderColor: "#10b981",
          borderWidth: 1,
          padding: 12,
          displayColors: false,
          callbacks: {
            title: (context: any) => {
              return `Distance: ${context[0].label}`;
            },
            label: (context: any) => {
              return `Elevation: ${context.parsed.y.toFixed(1)} m`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: true,
            color: "rgba(0, 0, 0, 0.05)"
          },
          ticks: {
            maxRotation: 45,
            minRotation: 45,
            font: {
              size: 10
            }
          }
        },
        y: {
          grid: {
            display: true,
            color: "rgba(0, 0, 0, 0.05)"
          },
          ticks: {
            callback: (value: any) => `${value} m`,
            font: {
              size: 10
            }
          },
          title: {
            display: true,
            text: "Elevation (meters)",
            font: {
              size: 12,
              weight: "bold" as const
            }
          }
        }
      }
    };

    return (
      <div className="mt-4 p-4 bg-gradient-to-b from-green-50 to-white dark:from-green-900/10 dark:to-gray-800 rounded-lg border border-green-200 dark:border-green-800">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
            📊 Elevation Profile
          </h4>
          <div className="flex items-center gap-2">
            {/* Fullscreen Button */}
            <button
              onClick={() => setShowFullscreenChart(true)}
              className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20 rounded transition-colors"
              title="Fullscreen"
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
            </button>
            {/* Bottom Drawer Button */}
            <button
              onClick={() => setShowBottomDrawer(true)}
              className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20 rounded transition-colors"
              title="Bottom Drawer"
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
                  d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M16 10l-4-4m0 0L8 10m4-4v12"
                />
              </svg>
            </button>
            {/* Toggle Button */}
            <button
              onClick={() => setShowElevationChart(!showElevationChart)}
              className="text-xs text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 font-medium"
            >
              {showElevationChart ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {showElevationChart && (
          <div className="space-y-3">
            {/* Elevation Stats */}
            <div className="grid grid-cols-3 gap-2 text-center">
              {parsedData.max_elevation !== undefined &&
                !isNaN(parsedData.max_elevation) && (
                  <div className="bg-green-100 dark:bg-green-900/20 rounded p-2">
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      ⛰️ Max
                    </div>
                    <div className="text-sm font-bold text-green-700 dark:text-green-400">
                      {parsedData.max_elevation.toFixed(1)}m
                    </div>
                  </div>
                )}
              {parsedData.min_elevation !== undefined &&
                !isNaN(parsedData.min_elevation) && (
                  <div className="bg-blue-100 dark:bg-blue-900/20 rounded p-2">
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      🏞️ Min
                    </div>
                    <div className="text-sm font-bold text-blue-700 dark:text-blue-400">
                      {parsedData.min_elevation.toFixed(1)}m
                    </div>
                  </div>
                )}
              {parsedData.elevation_gain !== undefined &&
                !isNaN(parsedData.elevation_gain) &&
                parsedData.elevation_gain > 0 && (
                  <div className="bg-purple-100 dark:bg-purple-900/20 rounded p-2">
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      ↗️ Gain
                    </div>
                    <div className="text-sm font-bold text-purple-700 dark:text-purple-400">
                      +{parsedData.elevation_gain.toFixed(1)}m
                    </div>
                  </div>
                )}
            </div>

            {/* Chart */}
            <div style={{ height: "200px" }}>
              <Line ref={chartRef} data={chartData} options={chartOptions} />
            </div>

            <div className="text-xs text-center text-gray-500 dark:text-gray-400 italic">
              💡 Hover over chart to see details • Click to pin location on map
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderContent = () => {
    switch (type) {
      case "distance":
        // ⭐ FIX: Calculate midpoint properly
        const points = data.points || [];
        const midPoint =
          points.length > 0 ? points[Math.floor(points.length / 2)] : null;

        console.log("📏 Distance details:", {
          points: points.length,
          midPoint,
          distance: data.total_distance
        });

        return (
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                📏 {data.measurement_name || "Distance Measurement"}
              </h3>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Distance:
                </span>
                <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                  {formatDistance(data.total_distance)}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Points:
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {points.length}
                </span>
              </div>

              {data.notes && (
                <div className="py-2">
                  <p className="text-xs text-gray-600 dark:text-gray-400 italic">
                    {data.notes}
                  </p>
                </div>
              )}

              {/* 🆕 Elevation Data Badge and Stats */}
              {parsedData.elevation_data &&
                parsedData.elevation_data.length > 0 && (
                  <div className="py-2 border-t border-gray-200 dark:border-gray-700 mt-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 dark:from-green-800 dark:to-emerald-800 dark:text-green-100 border border-green-300 dark:border-green-600">
                        📊 Elevation Data Available
                      </span>
                      {parsedData.max_elevation !== undefined &&
                        !isNaN(parsedData.max_elevation) && (
                          <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                            ⛰️ {parsedData.max_elevation.toFixed(1)}m
                          </span>
                        )}
                      {parsedData.min_elevation !== undefined &&
                        !isNaN(parsedData.min_elevation) && (
                          <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                            🏞️ {parsedData.min_elevation.toFixed(1)}m
                          </span>
                        )}
                    </div>
                  </div>
                )}
            </div>

            {/* 🆕 Elevation Chart */}
            {renderElevationChart()}

            {/* 🆕 Segment Elevation Statistics Table */}
            {segmentElevationStats.length > 0 && (
              <div className="mt-4">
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
                      {segmentElevationStats.map((segment, index) => (
                        <tr
                          key={index}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                        >
                          <td className="px-3 py-2 font-bold text-gray-900 dark:text-white">
                            {segment.from} → {segment.to}
                          </td>
                          <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">
                            {formatDistance(segment.distance)}
                          </td>
                          <td
                            className={`px-3 py-2 text-right font-bold ${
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
                            {Math.abs(segment.elevationChange).toFixed(1)}m
                          </td>
                          <td
                            className="px-3 py-2 text-right font-bold"
                            style={{ color: getGradeColor(segment.grade) }}
                          >
                            {segment.grade.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ⭐ FIX: 360 View Button with proper midpoint calculation */}
            {midPoint && on360ViewClick && (
              <button
                onClick={() => {
                  console.log("🌐 360 View button clicked:", midPoint);
                  on360ViewClick(midPoint.lat, midPoint.lng);
                }}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg hover:from-violet-600 hover:to-purple-700 font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                View 360° Street View at Midpoint
              </button>
            )}

            {/* ⭐ ADDITIONAL: Buttons for start and end points */}
            {points.length >= 2 && on360ViewClick && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    console.log("🌐 360 View at START point:", points[0]);
                    on360ViewClick(points[0].lat, points[0].lng);
                  }}
                  className="py-2 px-3 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium text-xs shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-1"
                >
                  <span>🅰️</span>
                  Start Point
                </button>
                <button
                  onClick={() => {
                    const endPoint = points[points.length - 1];
                    console.log("🌐 360 View at END point:", endPoint);
                    on360ViewClick(endPoint.lat, endPoint.lng);
                  }}
                  className="py-2 px-3 bg-red-500 text-white rounded-lg hover:bg-red-600 font-medium text-xs shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-1"
                >
                  <span>🅱️</span>
                  End Point
                </button>
              </div>
            )}
          </div>
        );

      case "polygon":
        return (
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                ▭ {data.polygon_name || "Polygon Drawing"}
              </h3>
            </div>

            <div className="space-y-2">
              {data.area && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Area:
                  </span>
                  <span className="text-sm font-bold text-green-600 dark:text-green-400">
                    {formatArea(data.area)}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Vertices:
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {data.coordinates?.length || 0}
                </span>
              </div>

              <div className="flex items-center gap-2 py-2">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Color:
                </span>
                <div className="flex items-center gap-2">
                  <div
                    className="w-8 h-8 rounded border-2 border-gray-300 dark:border-gray-600 shadow-sm"
                    style={{ backgroundColor: data.fill_color }}
                  />
                  <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                    {data.fill_color}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );

      case "circle":
        return (
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                ⭕ {data.circle_name || "Circle Drawing"}
              </h3>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Radius:
                </span>
                <span className="text-sm font-bold text-purple-600 dark:text-purple-400">
                  {formatDistance(data.radius)}
                </span>
              </div>

              <div className="py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">
                  Center:
                </span>
                <span className="text-xs font-mono text-gray-900 dark:text-white">
                  {Number(data.center_lat).toFixed(6)},{" "}
                  {Number(data.center_lng).toFixed(6)}
                </span>
              </div>

              <div className="flex items-center gap-2 py-2">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Color:
                </span>
                <div className="flex items-center gap-2">
                  <div
                    className="w-8 h-8 rounded-full border-2 border-gray-300 dark:border-gray-600 shadow-sm"
                    style={{ backgroundColor: data.fill_color }}
                  />
                  <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                    {data.fill_color}
                  </span>
                </div>
              </div>
            </div>

            {/* ⭐ FIX: 360 View at circle center */}
            {on360ViewClick && (
              <button
                onClick={() => {
                  const centerLat = Number(data.center_lat);
                  const centerLng = Number(data.center_lng);
                  console.log("🌐 360 View at circle center:", {
                    lat: centerLat,
                    lng: centerLng
                  });
                  on360ViewClick(centerLat, centerLng);
                }}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-lg hover:from-purple-600 hover:to-pink-700 font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                View 360° at Center
              </button>
            )}
          </div>
        );

      case "sector":
        return (
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                📡 {data.sector_name || "RF Sector"}
              </h3>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Radius:
                </span>
                <span className="text-sm font-bold text-orange-600 dark:text-orange-400">
                  {formatDistance(data.radius)}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Azimuth:
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {data.azimuth}°
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Beamwidth:
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {data.beamwidth}°
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Frequency:
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {data.frequency} MHz
                </span>
              </div>
            </div>

            {/* ⭐ FIX: 360 View at tower location */}
            {on360ViewClick && (
              <button
                onClick={() => {
                  const towerLat = Number(data.tower_lat);
                  const towerLng = Number(data.tower_lng);
                  console.log("🌐 360 View at tower:", {
                    lat: towerLat,
                    lng: towerLng
                  });
                  on360ViewClick(towerLat, towerLng);
                }}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-lg hover:from-orange-600 hover:to-red-700 font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                View 360° at Tower
              </button>
            )}
          </div>
        );

      case "elevation":
        // Parse elevation data similar to distance measurements (without useMemo inside renderContent)
        const elevationParsedData = (() => {
          if (data.elevation_data && data.elevation_data.length > 0) {
            return {
              ...data,
              elevation_data: data.elevation_data.map((point: any) => ({
                ...point,
                elevation: Number(point.elevation),
                distance: Number(point.distance),
                location: {
                  lat: Number(point.location?.lat || 0),
                  lng: Number(point.location?.lng || 0)
                }
              })),
              max_elevation: Number(data.max_elevation),
              min_elevation: Number(data.min_elevation),
              total_distance: Number(data.total_distance)
            };
          }
          return data;
        })();

        const hasElevData =
          elevationParsedData.elevation_data &&
          elevationParsedData.elevation_data.length > 0;
        const elevationPoints = data.points || [];
        const startPoint =
          elevationPoints.length > 0 ? elevationPoints[0] : null;
        const endPoint =
          elevationPoints.length > 0
            ? elevationPoints[elevationPoints.length - 1]
            : null;

        return (
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                ⛰️ {data.profile_name || "Elevation Profile"}
              </h3>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Distance:
                </span>
                <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                  {formatDistance(data.total_distance)}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Points:
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {elevationPoints.length}
                </span>
              </div>

              {data.notes && (
                <div className="py-2">
                  <p className="text-xs text-gray-600 dark:text-gray-400 italic">
                    {data.notes}
                  </p>
                </div>
              )}

              {/* Elevation Data Badge and Stats */}
              {hasElevData && (
                <div className="py-2 border-t border-gray-200 dark:border-gray-700 mt-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 dark:from-green-800 dark:to-emerald-800 dark:text-green-100 border border-green-300 dark:border-green-600">
                      📊 Elevation Profile
                    </span>
                    {elevationParsedData.max_elevation !== undefined &&
                      !isNaN(elevationParsedData.max_elevation) && (
                        <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                          ⛰️ {elevationParsedData.max_elevation.toFixed(1)}m
                        </span>
                      )}
                    {elevationParsedData.min_elevation !== undefined &&
                      !isNaN(elevationParsedData.min_elevation) && (
                        <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                          🏞️ {elevationParsedData.min_elevation.toFixed(1)}m
                        </span>
                      )}
                  </div>
                </div>
              )}
            </div>

            {/* Render the same interactive elevation chart as distance measurements */}
            {hasElevData && (
              <div className="mt-4 p-4 bg-gradient-to-b from-green-50 to-white dark:from-green-900/10 dark:to-gray-800 rounded-lg border border-green-200 dark:border-green-800">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    📊 Interactive Elevation Profile
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowFullscreenChart(true)}
                      className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20 rounded transition-colors"
                      title="Fullscreen"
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
                    </button>
                    <button
                      onClick={() => setShowBottomDrawer(true)}
                      className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20 rounded transition-colors"
                      title="Bottom Drawer"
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
                          d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M16 10l-4-4m0 0L8 10m4-4v12"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {/* Elevation Stats */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {elevationParsedData.max_elevation !== undefined &&
                      !isNaN(elevationParsedData.max_elevation) && (
                        <div className="bg-green-100 dark:bg-green-900/20 rounded p-2">
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            ⛰️ Max
                          </div>
                          <div className="text-sm font-bold text-green-700 dark:text-green-400">
                            {elevationParsedData.max_elevation.toFixed(1)}m
                          </div>
                        </div>
                      )}
                    {elevationParsedData.min_elevation !== undefined &&
                      !isNaN(elevationParsedData.min_elevation) && (
                        <div className="bg-blue-100 dark:bg-blue-900/20 rounded p-2">
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            🏞️ Min
                          </div>
                          <div className="text-sm font-bold text-blue-700 dark:text-blue-400">
                            {elevationParsedData.min_elevation.toFixed(1)}m
                          </div>
                        </div>
                      )}
                    {data.elevation_gain !== undefined &&
                      !isNaN(data.elevation_gain) &&
                      data.elevation_gain > 0 && (
                        <div className="bg-purple-100 dark:bg-purple-900/20 rounded p-2">
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            ↗️ Gain
                          </div>
                          <div className="text-sm font-bold text-purple-700 dark:text-purple-400">
                            +{Number(data.elevation_gain).toFixed(1)}m
                          </div>
                        </div>
                      )}
                  </div>

                  {/* Chart - Reuse the elevation chart rendering logic */}
                  <div style={{ height: "200px" }}>
                    <Line
                      ref={chartRef}
                      data={{
                        labels: elevationParsedData.elevation_data.map(
                          (point: any, index: number) => {
                            const km = point.distance / 1000;

                            // Check if this index corresponds to a measurement point (A, B, C, D)
                            const measurementPointLabel = Array.from(
                              pointToElevationIndexMap.entries()
                            ).find(
                              ([_, dataIndex]) => dataIndex === index
                            )?.[0];

                            if (measurementPointLabel) {
                              return `${km.toFixed(
                                2
                              )} km\n[${measurementPointLabel}]`;
                            }

                            return `${km.toFixed(2)} km`;
                          }
                        ),
                        datasets: [
                          {
                            label: "Elevation (m)",
                            data: elevationParsedData.elevation_data.map(
                              (point: any) => point.elevation
                            ),
                            borderColor: "#10b981",
                            backgroundColor: "rgba(16, 185, 129, 0.1)",
                            fill: true,
                            tension: 0.4,
                            // 🆕 Show measurement points (A, B, C, D) as purple diamonds
                            pointRadius: elevationParsedData.elevation_data.map(
                              (_: any, index: number) => {
                                const isMeasurementPoint = Array.from(
                                  pointToElevationIndexMap.values()
                                ).includes(index);
                                return isMeasurementPoint ? 9 : 0; // Smaller for inline
                              }
                            ),
                            pointBackgroundColor:
                              elevationParsedData.elevation_data.map(
                                (_: any, index: number) => {
                                  const isMeasurementPoint = Array.from(
                                    pointToElevationIndexMap.values()
                                  ).includes(index);
                                  return isMeasurementPoint
                                    ? "#8b5cf6"
                                    : "#10b981"; // Purple diamonds
                                }
                              ),
                            pointBorderWidth:
                              elevationParsedData.elevation_data.map(
                                (_: any, index: number) => {
                                  const isMeasurementPoint = Array.from(
                                    pointToElevationIndexMap.values()
                                  ).includes(index);
                                  return isMeasurementPoint ? 3 : 2; // Thicker border for measurement points
                                }
                              ),
                            pointStyle: elevationParsedData.elevation_data.map(
                              (_: any, index: number) => {
                                const isMeasurementPoint = Array.from(
                                  pointToElevationIndexMap.values()
                                ).includes(index);
                                return isMeasurementPoint
                                  ? "rectRot"
                                  : "circle"; // Diamond shape
                              }
                            ),
                            pointBorderColor: "#ffffff",
                            pointHoverRadius: 12,
                            pointHoverBackgroundColor: "#f59e0b",
                            pointHoverBorderColor: "#fff",
                            pointHoverBorderWidth: 3,
                            borderWidth: 3
                          }
                        ]
                      }}
                      options={
                        {
                          responsive: true,
                          maintainAspectRatio: false,
                          interaction: {
                            mode: "index" as const,
                            intersect: false
                          },
                          onHover: handleChartHover,
                          onClick: handleChartClick,
                          plugins: {
                            legend: { display: false },
                            tooltip: {
                              enabled: true,
                              backgroundColor: "rgba(0, 0, 0, 0.8)",
                              titleColor: "#fff",
                              bodyColor: "#fff",
                              borderColor: "#10b981",
                              borderWidth: 1,
                              padding: 12,
                              displayColors: false,
                              callbacks: {
                                title: (context: any) =>
                                  `Distance: ${context[0].label}`,
                                label: (context: any) =>
                                  `Elevation: ${context.parsed.y.toFixed(1)} m`
                              }
                            }
                          },
                          scales: {
                            x: {
                              grid: {
                                display: true,
                                color: "rgba(0, 0, 0, 0.05)"
                              },
                              ticks: {
                                maxRotation: 45,
                                minRotation: 45,
                                font: { size: 10 }
                              }
                            },
                            y: {
                              grid: {
                                display: true,
                                color: "rgba(0, 0, 0, 0.05)"
                              },
                              ticks: {
                                callback: (value: any) => `${value} m`,
                                font: { size: 10 }
                              },
                              title: {
                                display: true,
                                text: "Elevation (meters)",
                                font: { size: 12, weight: "bold" as const }
                              }
                            }
                          }
                        } as any
                      }
                    />
                  </div>

                  <div className="text-xs text-center text-gray-500 dark:text-gray-400 italic">
                    💡 Hover over chart to see details • Click to pin location
                    on map
                  </div>
                </div>
              </div>
            )}

            {/* 360 View Buttons for Start and End Points */}
            {startPoint && endPoint && on360ViewClick && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    console.log("🌐 360 View at START point:", startPoint);
                    on360ViewClick(startPoint.lat, startPoint.lng);
                  }}
                  className="py-2 px-3 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium text-xs shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-1"
                >
                  <span>🅰️</span>
                  Start Point
                </button>
                <button
                  onClick={() => {
                    console.log("🌐 360 View at END point:", endPoint);
                    on360ViewClick(endPoint.lat, endPoint.lng);
                  }}
                  className="py-2 px-3 bg-red-500 text-white rounded-lg hover:bg-red-600 font-medium text-xs shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-1"
                >
                  <span>🅱️</span>
                  End Point
                </button>
              </div>
            )}
          </div>
        );

      case "infrastructure":
        return (
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                🏗️ {data.item_name || "Infrastructure"}
              </h3>
            </div>

            <div className="space-y-2">
              {/* Type & Status */}
              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Type:
                </span>
                <span
                  className={`text-sm font-semibold px-2 py-1 rounded ${
                    data.item_type === "POP"
                      ? "bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400"
                      : "bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400"
                  }`}
                >
                  {data.item_type || "N/A"}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Status:
                </span>
                <span
                  className={`text-sm font-semibold px-2 py-1 rounded ${
                    data.status === "Active"
                      ? "bg-green-100 text-green-700"
                      : data.status === "Inactive"
                      ? "bg-gray-100 text-gray-700"
                      : data.status === "Maintenance"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {data.status || "N/A"}
                </span>
              </div>

              {/* Source */}
              <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Source:
                </span>
                <span
                  className={`text-sm font-semibold px-2 py-1 rounded ${
                    data.source === "KML"
                      ? "bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400"
                      : "bg-orange-100 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400"
                  }`}
                >
                  {data.source || "Manual"}
                </span>
              </div>

              {/* IDs */}
              {data.unique_id && (
                <div className="py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">
                    Unique ID:
                  </span>
                  <span className="text-xs font-mono text-gray-900 dark:text-white">
                    {data.unique_id}
                  </span>
                </div>
              )}

              {data.network_id && (
                <div className="py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">
                    Network ID:
                  </span>
                  <span className="text-xs font-mono text-gray-900 dark:text-white">
                    {data.network_id}
                  </span>
                </div>
              )}

              {/* Coordinates */}
              <div className="py-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">
                  Location:
                </span>
                <span className="text-xs font-mono text-gray-900 dark:text-white">
                  {Number(data.latitude).toFixed(6)},{" "}
                  {Number(data.longitude).toFixed(6)}
                </span>
              </div>

              {/* Contact Info */}
              {(data.contact_name || data.contact_phone) && (
                <div className="py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">
                    Contact:
                  </span>
                  <div className="text-sm text-gray-900 dark:text-white">
                    {data.contact_name && <div>{data.contact_name}</div>}
                    {data.contact_phone && (
                      <div className="text-xs">{data.contact_phone}</div>
                    )}
                  </div>
                </div>
              )}

              {/* Address */}
              {(data.address_street ||
                data.address_city ||
                data.address_state) && (
                <div className="py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">
                    Address:
                  </span>
                  <div className="text-xs text-gray-900 dark:text-white">
                    {data.address_street && <div>{data.address_street}</div>}
                    {(data.address_city || data.address_state) && (
                      <div>
                        {data.address_city}
                        {data.address_city && data.address_state && ", "}
                        {data.address_state}
                        {data.address_pincode && ` - ${data.address_pincode}`}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Technical Details */}
              {data.structure_type && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Structure:
                  </span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {data.structure_type}
                  </span>
                </div>
              )}

              {data.height && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Height:
                  </span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {data.height} m
                  </span>
                </div>
              )}

              {data.bandwidth && (
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Bandwidth:
                  </span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {data.bandwidth}
                  </span>
                </div>
              )}

              {/* Rental Information */}
              {data.is_rented && (
                <div className="py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">
                    Rental:
                  </span>
                  <div className="text-sm text-gray-900 dark:text-white">
                    {data.rent_amount && <div>₹{data.rent_amount}/month</div>}
                    {data.landlord_name && (
                      <div className="text-xs">
                        Landlord: {data.landlord_name}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Notes */}
              {data.notes && (
                <div className="py-2">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-1">
                    Notes:
                  </span>
                  <p className="text-xs text-gray-600 dark:text-gray-400 italic">
                    {data.notes}
                  </p>
                </div>
              )}
            </div>

            {/* ⭐ FIX: 360 View at infrastructure location */}
            {on360ViewClick && (
              <button
                onClick={() => {
                  const lat = Number(data.latitude);
                  const lng = Number(data.longitude);
                  console.log("🌐 360 View at infrastructure:", { lat, lng });
                  on360ViewClick(lat, lng);
                }}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-lg hover:from-green-600 hover:to-teal-700 font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                View 360° at Location
              </button>
            )}
          </div>
        );

      default:
        return (
          <div className="text-sm text-gray-500 dark:text-gray-400">
            No details available
          </div>
        );
    }
  };

  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsMinimized(false)}
          className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-full shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-105 flex items-center gap-2 font-semibold"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
            />
          </svg>
          View Details
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="fixed top-20 right-4 z-40 w-96 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border-2 border-blue-200 dark:border-blue-800 overflow-hidden animate-slideIn">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-3 flex items-center justify-between">
          <h2 className="text-white font-bold text-sm flex items-center gap-2">
            <svg
              className="w-5 h-5"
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
            Item Details
          </h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(true)}
              className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white"
              title="Minimize"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M20 12H4"
                />
              </svg>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white"
              title="Close"
            >
              <svg
                className="w-4 h-4"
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

        {/* Content */}
        <div className="p-4 max-h-[calc(100vh-200px)] overflow-y-auto custom-scrollbar">
          {renderContent()}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Viewing on map
          </span>
          <button
            onClick={onClose}
            className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium"
          >
            Clear from map
          </button>
        </div>
      </div>

      {/* 🆕 Fullscreen Modal */}
      {showFullscreenChart && hasElevationData && (
        <div className="fixed inset-0 z-[9999] bg-black bg-opacity-90 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-7xl max-h-[90vh] overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4 flex items-center justify-between">
              <h2 className="text-white font-bold text-lg flex items-center gap-3">
                <span className="text-2xl">⛰️</span>
                Elevation Profile - Fullscreen
              </h2>
              <button
                onClick={() => setShowFullscreenChart(false)}
                className="p-2 rounded-lg hover:bg-white/20 transition-colors text-white"
              >
                <svg
                  className="w-6 h-6"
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
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
              {/* Stats */}
              <div className="grid grid-cols-4 gap-4 mb-6">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    📏 Distance
                  </div>
                  <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                    {formatDistance(parsedData.total_distance)}
                  </div>
                </div>
                {parsedData.max_elevation !== undefined &&
                  !isNaN(parsedData.max_elevation) && (
                    <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-4 border border-green-200 dark:border-green-700">
                      <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        ⛰️ Max Elevation
                      </div>
                      <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                        {parsedData.max_elevation.toFixed(1)}m
                      </div>
                    </div>
                  )}
                {parsedData.min_elevation !== undefined &&
                  !isNaN(parsedData.min_elevation) && (
                    <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 dark:from-cyan-900/20 dark:to-cyan-800/20 rounded-lg p-4 border border-cyan-200 dark:border-cyan-700">
                      <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        🏞️ Min Elevation
                      </div>
                      <div className="text-2xl font-bold text-cyan-700 dark:text-cyan-400">
                        {parsedData.min_elevation.toFixed(1)}m
                      </div>
                    </div>
                  )}
                {parsedData.elevation_gain !== undefined &&
                  !isNaN(parsedData.elevation_gain) && (
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg p-4 border border-purple-200 dark:border-purple-700">
                      <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        ↗️ Elevation Gain
                      </div>
                      <div className="text-2xl font-bold text-purple-700 dark:text-purple-400">
                        +{parsedData.elevation_gain.toFixed(1)}m
                      </div>
                    </div>
                  )}
              </div>

              {/* Chart */}
              <div style={{ height: "500px" }}>
                <Line
                  data={{
                    labels: parsedData.elevation_data.map(
                      (point: any, index: number) => {
                        const km = point.distance / 1000;

                        // Check if this index corresponds to a measurement point (A, B, C, D)
                        const measurementPointLabel = Array.from(
                          pointToElevationIndexMap.entries()
                        ).find(([_, dataIndex]) => dataIndex === index)?.[0];

                        if (measurementPointLabel) {
                          return `${km.toFixed(
                            2
                          )} km\n[${measurementPointLabel}]`;
                        }

                        return `${km.toFixed(2)} km`;
                      }
                    ),
                    datasets: [
                      {
                        label: "Elevation (m)",
                        data: parsedData.elevation_data.map(
                          (point: any) => point.elevation
                        ),
                        borderColor: "#10b981",
                        backgroundColor: "rgba(16, 185, 129, 0.1)",
                        fill: true,
                        tension: 0.4,
                        // 🆕 Show measurement points (A, B, C, D) as purple diamonds
                        pointRadius: parsedData.elevation_data.map(
                          (_: any, index: number) => {
                            const isMeasurementPoint = Array.from(
                              pointToElevationIndexMap.values()
                            ).includes(index);
                            return isMeasurementPoint ? 12 : 0; // Larger for fullscreen
                          }
                        ),
                        pointBackgroundColor: parsedData.elevation_data.map(
                          (_: any, index: number) => {
                            const isMeasurementPoint = Array.from(
                              pointToElevationIndexMap.values()
                            ).includes(index);
                            return isMeasurementPoint ? "#8b5cf6" : "#10b981"; // Purple diamonds
                          }
                        ),
                        pointBorderWidth: parsedData.elevation_data.map(
                          (_: any, index: number) => {
                            const isMeasurementPoint = Array.from(
                              pointToElevationIndexMap.values()
                            ).includes(index);
                            return isMeasurementPoint ? 4 : 2; // Thicker border for measurement points
                          }
                        ),
                        pointStyle: parsedData.elevation_data.map(
                          (_: any, index: number) => {
                            const isMeasurementPoint = Array.from(
                              pointToElevationIndexMap.values()
                            ).includes(index);
                            return isMeasurementPoint ? "rectRot" : "circle"; // Diamond shape
                          }
                        ),
                        pointBorderColor: "#ffffff",
                        pointHoverRadius: 14,
                        pointHoverBackgroundColor: "#f59e0b",
                        pointHoverBorderColor: "#fff",
                        pointHoverBorderWidth: 4,
                        borderWidth: 3
                      }
                    ]
                  }}
                  options={
                    {
                      responsive: true,
                      maintainAspectRatio: false,
                      interaction: { mode: "index" as const, intersect: false },
                      onHover: handleChartHover,
                      onClick: handleChartClick,
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          enabled: true,
                          backgroundColor: "rgba(0, 0, 0, 0.8)",
                          titleColor: "#fff",
                          bodyColor: "#fff",
                          borderColor: "#10b981",
                          borderWidth: 1,
                          padding: 12,
                          displayColors: false,
                          callbacks: {
                            title: (context: any) =>
                              `Distance: ${context[0].label}`,
                            label: (context: any) =>
                              `Elevation: ${context.parsed.y.toFixed(1)} m`
                          }
                        }
                      },
                      scales: {
                        x: {
                          grid: { display: true, color: "rgba(0, 0, 0, 0.05)" },
                          ticks: { font: { size: 12 } }
                        },
                        y: {
                          grid: { display: true, color: "rgba(0, 0, 0, 0.05)" },
                          ticks: {
                            callback: (value: any) => `${value} m`,
                            font: { size: 12 }
                          },
                          title: {
                            display: true,
                            text: "Elevation (meters)",
                            font: { size: 14, weight: "bold" as const }
                          }
                        }
                      }
                    } as any
                  }
                />
              </div>

              <div className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400 italic">
                💡 Hover over chart to see details • Click to pin location on
                map
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🆕 Bottom Drawer */}
      {showBottomDrawer && hasElevationData && (
        <div
          className={`fixed bottom-0 left-0 right-0 z-[9998] bg-white dark:bg-gray-800 shadow-2xl border-t-2 border-green-500 transition-all duration-300 ${
            isDrawerMinimized ? "h-16" : "h-[400px]"
          }`}
        >
          {/* Drawer Header */}
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-3 flex items-center justify-between">
            <h3 className="text-white font-bold flex items-center gap-2">
              <span className="text-xl">📊</span>
              Elevation Profile
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsDrawerMinimized(!isDrawerMinimized)}
                className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white"
                title={isDrawerMinimized ? "Expand" : "Minimize"}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  {isDrawerMinimized ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 15l7-7 7 7"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  )}
                </svg>
              </button>
              <button
                onClick={() => setShowBottomDrawer(false)}
                className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white"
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

          {/* Drawer Content */}
          {!isDrawerMinimized && (
            <div className="p-4 overflow-y-auto h-[calc(400px-52px)]">
              {/* Stats */}
              <div className="grid grid-cols-4 gap-3 mb-4">
                {parsedData.max_elevation !== undefined &&
                  !isNaN(parsedData.max_elevation) && (
                    <div className="bg-green-50 dark:bg-green-900/20 rounded p-3 text-center border border-green-200 dark:border-green-700">
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        ⛰️ Max
                      </div>
                      <div className="text-lg font-bold text-green-700 dark:text-green-400">
                        {parsedData.max_elevation.toFixed(1)}m
                      </div>
                    </div>
                  )}
                {parsedData.min_elevation !== undefined &&
                  !isNaN(parsedData.min_elevation) && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded p-3 text-center border border-blue-200 dark:border-blue-700">
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        🏞️ Min
                      </div>
                      <div className="text-lg font-bold text-blue-700 dark:text-blue-400">
                        {parsedData.min_elevation.toFixed(1)}m
                      </div>
                    </div>
                  )}
                {parsedData.elevation_gain !== undefined &&
                  !isNaN(parsedData.elevation_gain) && (
                    <div className="bg-purple-50 dark:bg-purple-900/20 rounded p-3 text-center border border-purple-200 dark:border-purple-700">
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        ↗️ Gain
                      </div>
                      <div className="text-lg font-bold text-purple-700 dark:text-purple-400">
                        +{parsedData.elevation_gain.toFixed(1)}m
                      </div>
                    </div>
                  )}
                <div className="bg-gray-50 dark:bg-gray-700/20 rounded p-3 text-center border border-gray-200 dark:border-gray-600">
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    📏 Distance
                  </div>
                  <div className="text-lg font-bold text-gray-700 dark:text-gray-300">
                    {formatDistance(parsedData.total_distance)}
                  </div>
                </div>
              </div>

              {/* Chart */}
              <div style={{ height: "220px" }}>
                <Line
                  data={{
                    labels: parsedData.elevation_data.map(
                      (point: any, index: number) => {
                        const km = point.distance / 1000;

                        // Check if this index corresponds to a measurement point (A, B, C, D)
                        const measurementPointLabel = Array.from(
                          pointToElevationIndexMap.entries()
                        ).find(([_, dataIndex]) => dataIndex === index)?.[0];

                        if (measurementPointLabel) {
                          return `${km.toFixed(
                            2
                          )} km\n[${measurementPointLabel}]`;
                        }

                        return `${km.toFixed(2)} km`;
                      }
                    ),
                    datasets: [
                      {
                        label: "Elevation (m)",
                        data: parsedData.elevation_data.map(
                          (point: any) => point.elevation
                        ),
                        borderColor: "#10b981",
                        backgroundColor: "rgba(16, 185, 129, 0.1)",
                        fill: true,
                        tension: 0.4,
                        // 🆕 Show measurement points (A, B, C, D) as purple diamonds
                        pointRadius: parsedData.elevation_data.map(
                          (_: any, index: number) => {
                            const isMeasurementPoint = Array.from(
                              pointToElevationIndexMap.values()
                            ).includes(index);
                            return isMeasurementPoint ? 8 : 0; // Medium size for drawer
                          }
                        ),
                        pointBackgroundColor: parsedData.elevation_data.map(
                          (_: any, index: number) => {
                            const isMeasurementPoint = Array.from(
                              pointToElevationIndexMap.values()
                            ).includes(index);
                            return isMeasurementPoint ? "#8b5cf6" : "#10b981"; // Purple diamonds
                          }
                        ),
                        pointBorderWidth: parsedData.elevation_data.map(
                          (_: any, index: number) => {
                            const isMeasurementPoint = Array.from(
                              pointToElevationIndexMap.values()
                            ).includes(index);
                            return isMeasurementPoint ? 3 : 2; // Thicker border for measurement points
                          }
                        ),
                        pointStyle: parsedData.elevation_data.map(
                          (_: any, index: number) => {
                            const isMeasurementPoint = Array.from(
                              pointToElevationIndexMap.values()
                            ).includes(index);
                            return isMeasurementPoint ? "rectRot" : "circle"; // Diamond shape
                          }
                        ),
                        pointBorderColor: "#ffffff",
                        pointHoverRadius: 10,
                        pointHoverBackgroundColor: "#f59e0b",
                        pointHoverBorderColor: "#fff",
                        pointHoverBorderWidth: 3,
                        borderWidth: 3
                      }
                    ]
                  }}
                  options={
                    {
                      responsive: true,
                      maintainAspectRatio: false,
                      interaction: { mode: "index" as const, intersect: false },
                      onHover: handleChartHover,
                      onClick: handleChartClick,
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          enabled: true,
                          backgroundColor: "rgba(0, 0, 0, 0.8)",
                          titleColor: "#fff",
                          bodyColor: "#fff",
                          borderColor: "#10b981",
                          borderWidth: 1,
                          padding: 12,
                          displayColors: false,
                          callbacks: {
                            title: (context: any) =>
                              `Distance: ${context[0].label}`,
                            label: (context: any) =>
                              `Elevation: ${context.parsed.y.toFixed(1)} m`
                          }
                        }
                      },
                      scales: {
                        x: {
                          grid: { display: true, color: "rgba(0, 0, 0, 0.05)" },
                          ticks: {
                            maxRotation: 45,
                            minRotation: 45,
                            font: { size: 10 }
                          }
                        },
                        y: {
                          grid: { display: true, color: "rgba(0, 0, 0, 0.05)" },
                          ticks: {
                            callback: (value: any) => `${value} m`,
                            font: { size: 10 }
                          },
                          title: {
                            display: true,
                            text: "Elevation (meters)",
                            font: { size: 12, weight: "bold" as const }
                          }
                        }
                      }
                    } as any
                  }
                />
              </div>

              <div className="mt-3 text-center text-xs text-gray-500 dark:text-gray-400 italic">
                💡 Hover over chart to see details • Click to pin location on
                map
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default ViewOnMapDetails;
