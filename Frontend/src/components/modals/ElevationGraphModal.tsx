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
import {
  formatDistance,
  formatElevation,
  mapMeasurementPointsToElevationData,
  calculateSegmentElevationStats,
  getGradeColor,
  exportElevationToCSV,
  exportSegmentStatsToCSV,
  downloadCSV
} from "../../utils/elevationUtils";
import type { SegmentElevation } from "../../types/gisTools.types";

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

interface ElevationGraphModalProps {
  isOpen: boolean;
  onClose: () => void;
  measurementData: {
    measurement_name: string;
    total_distance: number;
    points?: Array<{ lat: number; lng: number; label?: string }>;
    elevation_data?: Array<{
      elevation: number;
      resolution: number;
      location: { lat: number; lng: number };
      distance: number;
    }>;
    max_elevation?: number;
    min_elevation?: number;
    elevation_gain?: number;
    elevation_loss?: number;
  };
}

/**
 * Elevation Graph Modal Component
 * Displays elevation profile with interactive chart and statistics
 * Used in GISDataHub to view saved measurements with elevation data
 */
const ElevationGraphModal: React.FC<ElevationGraphModalProps> = ({
  isOpen,
  onClose,
  measurementData
}) => {
  const chartRef = useRef<any>(null);
  const [pointToIndexMap, setPointToIndexMap] = useState<Map<string, number>>(
    new Map()
  );
  const [segmentStats, setSegmentStats] = useState<SegmentElevation[]>([]);
  const [showSegments, setShowSegments] = useState<boolean>(false);

  const {
    measurement_name,
    total_distance,
    points = [],
    elevation_data = [],
    max_elevation,
    min_elevation,
    elevation_gain,
    elevation_loss
  } = measurementData;

  // Calculate point mapping and segment stats when data is available
  useEffect(() => {
    if (elevation_data.length > 0 && points.length > 0) {
      // Create labels for points if not already labeled
      const labeledPoints = points.map((p, index) => ({
        ...p,
        label: p.label || String.fromCharCode(65 + index) // A, B, C, D...
      }));

      // Map measurement points to elevation data
      const mapping = mapMeasurementPointsToElevationData(
        labeledPoints,
        elevation_data
      );
      setPointToIndexMap(mapping);

      // Calculate segment statistics if we have distance segments
      if (labeledPoints.length >= 2) {
        const segments = [];
        for (let i = 0; i < labeledPoints.length - 1; i++) {
          segments.push({
            distance: 0, // Will be calculated from elevation data
            from: labeledPoints[i].label,
            to: labeledPoints[i + 1].label
          });
        }

        const stats = calculateSegmentElevationStats(
          labeledPoints,
          elevation_data,
          mapping,
          segments
        );
        setSegmentStats(stats);
      }
    }
  }, [elevation_data, points]);

  if (!isOpen || elevation_data.length === 0) return null;

  // Find high and low points
  const highPoint = elevation_data.reduce((max, point) => {
    const maxElev = Number(max.elevation) || 0;
    const pointElev = Number(point.elevation) || 0;
    return pointElev > maxElev ? point : max;
  });
  const lowPoint = elevation_data.reduce((min, point) => {
    const minElev = Number(min.elevation) || Infinity;
    const pointElev = Number(point.elevation) || Infinity;
    return pointElev < minElev ? point : min;
  });

  // Chart data configuration
  const chartData = {
    labels: elevation_data.map((_, index) => {
      const distance = (total_distance / elevation_data.length) * index;

      // Check if this index corresponds to a measurement point
      const measurementPointLabel = Array.from(pointToIndexMap.entries()).find(
        ([_, dataIndex]) => dataIndex === index
      )?.[0];

      if (measurementPointLabel) {
        return `${formatDistance(distance)}\n[${measurementPointLabel}]`;
      }

      return formatDistance(distance);
    }),
    datasets: [
      {
        label: "Elevation (m)",
        data: elevation_data.map((d) => Number(d.elevation) || 0),
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.15)",
        fill: true,
        tension: 0.4,
        borderWidth: 3,
        pointRadius: elevation_data.map((d, index) => {
          // Measurement points
          const isMeasurementPoint = Array.from(
            pointToIndexMap.values()
          ).includes(index);
          if (isMeasurementPoint) return 9;

          // High/Low points (use index comparison instead of value comparison for reliability)
          const dElev = Number(d.elevation) || 0;
          const dDist = Number(d.distance) || 0;
          const highElev = Number(highPoint?.elevation) || 0;
          const highDist = Number(highPoint?.distance) || 0;
          const lowElev = Number(lowPoint?.elevation) || 0;
          const lowDist = Number(lowPoint?.distance) || 0;

          if (
            Math.abs(dElev - highElev) < 0.1 &&
            Math.abs(dDist - highDist) < 0.1
          )
            return 8;
          if (
            Math.abs(dElev - lowElev) < 0.1 &&
            Math.abs(dDist - lowDist) < 0.1
          )
            return 8;

          return 0;
        }),
        pointBackgroundColor: elevation_data.map((d, index) => {
          // Measurement points - purple
          const isMeasurementPoint = Array.from(
            pointToIndexMap.values()
          ).includes(index);
          if (isMeasurementPoint) return "#8b5cf6";

          // High/Low points
          const dElev = Number(d.elevation) || 0;
          const dDist = Number(d.distance) || 0;
          const highElev = Number(highPoint?.elevation) || 0;
          const highDist = Number(highPoint?.distance) || 0;
          const lowElev = Number(lowPoint?.elevation) || 0;
          const lowDist = Number(lowPoint?.distance) || 0;

          // High point - green
          if (
            Math.abs(dElev - highElev) < 0.1 &&
            Math.abs(dDist - highDist) < 0.1
          )
            return "#10b981";

          // Low point - blue
          if (
            Math.abs(dElev - lowElev) < 0.1 &&
            Math.abs(dDist - lowDist) < 0.1
          )
            return "#3b82f6";

          return "rgb(59, 130, 246)";
        }),
        pointBorderColor: "#ffffff",
        pointBorderWidth: elevation_data.map((d, index) => {
          const isMeasurementPoint = Array.from(
            pointToIndexMap.values()
          ).includes(index);
          return isMeasurementPoint ? 3 : 2;
        }),
        pointStyle: elevation_data.map((d, index) => {
          const isMeasurementPoint = Array.from(
            pointToIndexMap.values()
          ).includes(index);
          return isMeasurementPoint ? "rectRot" : "circle";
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

  // Export handlers
  const handleExportElevation = () => {
    const csv = exportElevationToCSV(
      elevation_data,
      measurement_name,
      Number(total_distance) || 0,
      Number(max_elevation) || Number(highPoint?.elevation) || 0,
      Number(min_elevation) || Number(lowPoint?.elevation) || 0,
      Number(elevation_gain) || 0,
      Number(elevation_loss) || 0
    );
    downloadCSV(csv, `${measurement_name}_elevation.csv`);
  };

  const handleExportSegments = () => {
    if (segmentStats.length > 0) {
      const csv = exportSegmentStatsToCSV(segmentStats, measurement_name);
      downloadCSV(csv, `${measurement_name}_segments.csv`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
              <svg
                className="w-7 h-7 mr-3 text-blue-600"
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
              {measurement_name}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Elevation Profile - {formatDistance(total_distance)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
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

        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 bg-gray-50 dark:bg-gray-900/50">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
              Distance
            </div>
            <div className="text-lg font-bold text-gray-900 dark:text-white">
              {formatDistance(total_distance)}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-green-200 dark:border-green-800">
            <div className="text-xs text-green-600 dark:text-green-400 mb-1">
              ⛰️ Highest
            </div>
            <div className="text-lg font-bold text-green-700 dark:text-green-300">
              {formatElevation(
                Number(max_elevation) || Number(highPoint?.elevation) || 0
              )}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">
              🏞️ Lowest
            </div>
            <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
              {formatElevation(
                Number(min_elevation) || Number(lowPoint?.elevation) || 0
              )}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
            <div className="text-xs text-purple-600 dark:text-purple-400 mb-1">
              ↗️ Gain / ↘️ Loss
            </div>
            <div className="text-sm font-bold text-purple-700 dark:text-purple-300">
              {formatElevation(Number(elevation_gain) || 0)} /{" "}
              {formatElevation(Number(elevation_loss) || 0)}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="p-6">
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-inner">
            <div style={{ height: "400px" }}>
              <Line data={chartData} options={chartOptions} ref={chartRef} />
            </div>
          </div>
        </div>

        {/* Segment Statistics */}
        {segmentStats.length > 0 && (
          <div className="px-6 pb-4">
            <button
              onClick={() => setShowSegments(!showSegments)}
              className="flex items-center justify-between w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
            >
              <span className="font-semibold text-gray-900 dark:text-white">
                📊 Segment Analysis ({segmentStats.length} segments)
              </span>
              <svg
                className={`w-5 h-5 text-gray-600 dark:text-gray-400 transition-transform ${
                  showSegments ? "rotate-180" : ""
                }`}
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

            {showSegments && (
              <div className="mt-4 overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">
                        Segment
                      </th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-300">
                        Distance
                      </th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-300">
                        Elevation Δ
                      </th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-300">
                        Grade
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                    {segmentStats.map((segment, index) => (
                      <tr
                        key={index}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                      >
                        <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                          {segment.from} → {segment.to}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                          {formatDistance(segment.distance)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold ${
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
                          className="px-4 py-3 text-right font-bold"
                          style={{ color: getGradeColor(segment.grade) }}
                        >
                          {segment.grade.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Legend */}
        <div className="px-6 pb-4">
          <div className="flex flex-wrap gap-3 justify-center text-xs">
            <div className="flex items-center space-x-2 bg-purple-50 dark:bg-purple-900/20 px-3 py-2 rounded-lg border border-purple-200">
              <div
                className="w-4 h-4 bg-purple-600 border-2 border-white"
                style={{ transform: "rotate(45deg)" }}
              ></div>
              <span className="text-purple-700 dark:text-purple-300 font-semibold">
                Measurement Points
              </span>
            </div>
            <div className="flex items-center space-x-2 bg-green-50 dark:bg-green-900/20 px-3 py-2 rounded-lg border border-green-200">
              <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-white"></div>
              <span className="text-green-700 dark:text-green-300 font-semibold">
                Highest
              </span>
            </div>
            <div className="flex items-center space-x-2 bg-blue-50 dark:bg-blue-900/20 px-3 py-2 rounded-lg border border-blue-200">
              <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-white"></div>
              <span className="text-blue-700 dark:text-blue-300 font-semibold">
                Lowest
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between px-6 py-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700 rounded-b-xl">
          <div className="flex space-x-2">
            <button
              onClick={handleExportElevation}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-all flex items-center"
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Export Elevation CSV
            </button>
            {segmentStats.length > 0 && (
              <button
                onClick={handleExportSegments}
                className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-all flex items-center"
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                Export Segments CSV
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ElevationGraphModal;
