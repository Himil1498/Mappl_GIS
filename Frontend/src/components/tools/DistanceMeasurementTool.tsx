// import React, { useState, useEffect, useRef } from "react";
// import { Line } from "react-chartjs-2";
// import {
//   Chart as ChartJS,
//   CategoryScale,
//   LinearScale,
//   PointElement,
//   LineElement,
//   Title,
//   Tooltip,
//   Legend,
//   Filler
// } from "chart.js";
// import type {
//   DistanceMeasurement,
//   SegmentElevation
// } from "../../types/gisTools.types";
// import {
//   isPointInsideIndia,
//   showOutsideIndiaWarning
// } from "../../utils/indiaBoundaryCheck";
// import { isPointInAssignedRegion } from "../../utils/regionMapping";
// import NotificationDialog from "../common/NotificationDialog";
// import { trackToolUsage } from "../../services/analyticsService";
// import { useAppSelector } from "../../store";
// import { distanceMeasurementService } from "../../services/gisToolsService";
// import { showToast, toastMessages } from "../../utils/toast";
// import * as apiService from "../../services/apiService";
// import {
//   mapMeasurementPointsToElevationData,
//   calculateSegmentElevationStats,
//   formatElevation,
//   formatDistance as formatDistanceUtil,
//   calculateHaversineDistance,
//   getGradeColor,
//   exportElevationToCSV,
//   exportSegmentStatsToCSV,
//   downloadCSV,
//   validateElevationData,
//   exportElevationToKML,
//   exportElevationToGPX,
//   downloadKML,
//   downloadGPX
// } from "../../utils/elevationUtils";

// // Register Chart.js components
// ChartJS.register(
//   CategoryScale,
//   LinearScale,
//   PointElement,
//   LineElement,
//   Title,
//   Tooltip,
//   Legend,
//   Filler
// );

// // Extend window interface for Mappls API
// declare global {
//   interface Window {
//     mappls: any;
//   }
// }

// interface DistanceMeasurementToolProps {
//   map: any | null; // Mapple map instance
//   onSave?: (measurement: DistanceMeasurement) => void;
//   onClose?: () => void;
// }

// /**
//  * Distance Measurement Tool - Mapple Maps Version
//  * Features:
//  * - Multi-point distance measurement with real-time labels
//  * - Elevation profile integration
//  * - Export to various formats
//  */
// const DistanceMeasurementTool: React.FC<DistanceMeasurementToolProps> = ({
//   map,
//   onSave,
//   onClose
// }) => {
//   const { user } = useAppSelector((state) => state.auth);
//   const [startTime] = useState<number>(Date.now());
//   const [points, setPoints] = useState<
//     Array<{ lat: number; lng: number; label: string }>
//   >([]);
//   const [markers, setMarkers] = useState<any[]>([]); // Leaflet markers
//   const [polyline, setPolyline] = useState<any | null>(null); // Leaflet polyline
//   const [distanceLabels, setDistanceLabels] = useState<any[]>([]); // Leaflet markers
//   const [totalDistance, setTotalDistance] = useState<number>(0);
//   const [segments, setSegments] = useState<
//     Array<{ distance: number; from: string; to: string }>
//   >([]);
//   const [name, setName] = useState<string>("");
//   const [description, setDescription] = useState<string>("");
//   const [streetViewEnabled, setStreetViewEnabled] = useState<boolean>(false); // Disabled for Mapple
//   const [showSaveDialog, setShowSaveDialog] = useState<boolean>(false);
//   const [currentStreetViewPoint, setCurrentStreetViewPoint] = useState<
//     number | null
//   >(null);
//   const [streetViewAvailability, setStreetViewAvailability] = useState<
//     Map<number, boolean>
//   >(new Map());
//   const [showStreetViewCoverage, setShowStreetViewCoverage] =
//     useState<boolean>(false);
//   const [coverageLayer, setCoverageLayer] = useState<any | null>(null); // Not used in Mapple
//   const [showRealView, setShowRealView] = useState<boolean>(false);
//   const [realViewLocation, setRealViewLocation] = useState<{
//     lat: number;
//     lng: number;
//     label: string;
//   } | null>(null);
//   const [notification, setNotification] = useState<{
//     isOpen: boolean;
//     type: "success" | "error" | "warning" | "info";
//     title: string;
//     message: string;
//   }>({
//     isOpen: false,
//     type: "info",
//     title: "",
//     message: ""
//   });
//   const [saving, setSaving] = useState<boolean>(false);

//   // Elevation states
//   const [elevationData, setElevationData] = useState<any[]>([]);
//   const [highPoint, setHighPoint] = useState<any>(null);
//   const [lowPoint, setLowPoint] = useState<any>(null);
//   const [elevationGain, setElevationGain] = useState<number>(0);
//   const [elevationLoss, setElevationLoss] = useState<number>(0);
//   const [loadingElevation, setLoadingElevation] = useState<boolean>(false);
//   const [showElevationGraph, setShowElevationGraph] = useState<boolean>(false);
//   const [showElevationDrawer, setShowElevationDrawer] =
//     useState<boolean>(false);
//   const [isDrawerMinimized, setIsDrawerMinimized] = useState<boolean>(false);
//   const [showFullGraph, setShowFullGraph] = useState<boolean>(false);
//   const [highPointMarker, setHighPointMarker] = useState<any | null>(null); // Leaflet marker
//   const [lowPointMarker, setLowPointMarker] = useState<any | null>(null); // Leaflet marker
//   const [hoverMarker, setHoverMarker] = useState<any | null>(null); // Leaflet marker
//   const [hoveredDataIndex, setHoveredDataIndex] = useState<number | null>(null);
//   const [hoverInfoWindow, setHoverInfoWindow] = useState<any | null>(null); // Leaflet popup
//   const [isHoverEnabled, setIsHoverEnabled] = useState<boolean>(true);
//   const [pinnedMarker, setPinnedMarker] = useState<any | null>(null); // Leaflet marker
//   const [pinnedInfoWindow, setPinnedInfoWindow] = useState<any | null>(null); // Leaflet popup
//   const [isToolboxCollapsed, setIsToolboxCollapsed] = useState<boolean>(false);
//   const elevatorRef = useRef<any | null>(null); // For elevation service (use Mapple API)
//   const chartRef = useRef<any>(null);

//   // 🆕 NEW: Point-to-elevation mapping and segment statistics
//   const [pointToElevationIndexMap, setPointToElevationIndexMap] = useState<
//     Map<string, number>
//   >(new Map());
//   const [segmentElevationStats, setSegmentElevationStats] = useState<
//     SegmentElevation[]
//   >([]);
//   const [showElevationPrompt, setShowElevationPrompt] =
//     useState<boolean>(false);

//   // Initialize Elevation Service
//   // TODO: Replace with Mapple Elevation API
//   // Google Maps Elevation Service is not available in Mapple
//   useEffect(() => {
//     // Elevation service disabled - need to implement Mapple API alternative
//     // if (map && !elevatorRef.current) {
//     //   elevatorRef.current = new google.maps.ElevationService();
//     // }
//   }, [map]);

//   // Initialize hover marker and info window for elevation graph
//   // Note: Mappls markers will be created lazily when first needed
//   // (Mappls doesn't support map: null in constructor)
//   useEffect(() => {
//     // Markers will be created on-demand when hover/click events occur
//     setHoverInfoWindow(null);
//   }, [map]);

//   // Initialize pinned marker and info window for graph clicks
//   // Note: Mappls markers will be created lazily when first needed
//   useEffect(() => {
//     // Markers will be created on-demand when graph is clicked
//     setPinnedInfoWindow(null);
//   }, [map]);

//   // Initialize click listener
//   useEffect(() => {
//     if (!map) {
//       console.warn("⚠️ Map not initialized for click listener");
//       return;
//     }

//     console.log("✅ Setting up map click listener");

//     const clickHandler = (e: any) => {
//       console.log("🖱️ Map clicked:", e);

//       // Mappls uses lngLat instead of latlng
//       if (e.lngLat) {
//         const lat = e.lngLat.lat;
//         const lng = e.lngLat.lng;
//         console.log("📍 Coordinates:", { lat, lng });
//         addPoint(lat, lng);
//       } else if (e.latlng) {
//         // Fallback for standard Leaflet
//         console.log("📍 LatLng (Leaflet):", e.latlng);
//         addPoint(e.latlng.lat, e.latlng.lng);
//       } else {
//         console.error("❌ No coordinates in click event", e);
//       }
//     };

//     map.on("click", clickHandler);
//     console.log("✅ Click listener registered");

//     return () => {
//       console.log("🧹 Removing click listener");
//       map.off("click", clickHandler);
//     };
//   }, [map, points]);

//   // Handle Street View coverage layer
//   // DISABLED: Street View not available in Mapple Maps
//   useEffect(() => {
//     // Street View functionality disabled for Mapple Maps
//     // if (!map) return;
//     // if (showStreetViewCoverage && streetViewEnabled) {
//     //   const layer = new google.maps.StreetViewCoverageLayer();
//     //   layer.setMap(map);
//     //   setCoverageLayer(layer);
//     // } else if (coverageLayer) {
//     //   coverageLayer.setMap(null);
//     //   setCoverageLayer(null);
//     // }
//     // return () => {
//     //   if (coverageLayer) coverageLayer.setMap(null);
//     // };
//   }, [showStreetViewCoverage, streetViewEnabled, map, coverageLayer]);

//   // Check Street View availability for each point
//   // DISABLED: Street View not available in Mapple Maps
//   useEffect(() => {
//     // Street View functionality disabled for Mapple Maps
//     // if (!map || !streetViewEnabled || points.length === 0) return;
//     // const streetViewService = new google.maps.StreetViewService();
//     // const availability = new Map<number, boolean>();
//     //
//     // points.forEach((point, index) => {
//     //   streetViewService.getPanorama(
//     //     {
//     //       location: { lat: point.lat, lng: point.lng },
//     //       radius: 50,
//     //       source: google.maps.StreetViewSource.OUTDOOR
//     //     },
//     //     (data, status) => {
//     //       availability.set(index, status === google.maps.StreetViewStatus.OK);
//     //       setStreetViewAvailability(new Map(availability));
//     //     }
//     //   );
//     // });
//   }, [points, streetViewEnabled, map]);

//   // Update polyline when points change
//   useEffect(() => {
//     if (!map) return;
//     // Remove old polyline and labels (Leaflet)
//     if (polyline && polyline.remove) {
//       polyline.remove();
//     }
//     distanceLabels.forEach((label) => {
//       if (label && label.remove) label.remove();
//     });
//     setDistanceLabels([]);

//     if (points.length >= 2 && window.mappls) {
//       // Create Mappls polyline
//       const pathCoordinates = points.map((p) => ({ lat: p.lat, lng: p.lng }));
//       const newPolyline = new window.mappls.Polyline({
//         map: map,
//         path: pathCoordinates,
//         strokeColor: "#FF0000",
//         strokeWeight: 6,
//         strokeOpacity: 1.0
//       });
//       setPolyline(newPolyline);
//       calculateDistancesWithLabels();

//       // 🆕 PROMPT USER to fetch elevation data (removed auto-fetch)
//       if (
//         elevationData.length === 0 &&
//         !loadingElevation &&
//         !showElevationPrompt
//       ) {
//         setTimeout(() => {
//           setShowElevationPrompt(true);
//         }, 500);
//       }
//     } else {
//       setPolyline(null);
//       setTotalDistance(0);
//       setSegments([]);
//       setShowElevationPrompt(false);
//     }
//   }, [points, map]);

//   // Street view visibility and position listeners
//   // DISABLED: Street View not available in Mapple Maps
//   useEffect(() => {
//     // Street View functionality disabled for Mapple Maps
//     /*
//     if (!map) return;
//     const panorama = map.getStreetView();

//     const visibilityListener = panorama.addListener("visible_changed", () => {
//       const isVisible = panorama.getVisible();
//       if (isVisible) {
//         setTimeout(() => {
//           if (polyline) {
//             const path = polyline.getPath();
//             const pathArray = [];
//             for (let i = 0; i < path.getLength(); i++) {
//               const point = path.getAt(i);
//               pathArray.push({ lat: point.lat(), lng: point.lng() });
//             }
//             polyline.setMap(null);
//             const newPolyline = new google.maps.Polyline({
//               path: pathArray,
//               geodesic: true,
//               strokeColor: "#FF0000",
//               strokeOpacity: 1.0,
//               strokeWeight: 8,
//               map: map,
//               zIndex: 999999,
//               clickable: true,
//               visible: true
//             });
//             setPolyline(newPolyline);
//           }
//           markers.forEach((marker, index) => {
//             const isCurrentPoint = currentStreetViewPoint === index;
//             marker.setOptions({
//               zIndex: isCurrentPoint ? 1000002 : 1000000,
//               optimized: false,
//               visible: true,
//               animation: isCurrentPoint ? google.maps.Animation.BOUNCE : null
//             });
//           });
//           distanceLabels.forEach((label) => {
//             label.setOptions({
//               zIndex: 1000001,
//               optimized: false,
//               visible: true
//             });
//           });
//         }, 100);
//       } else {
//         setCurrentStreetViewPoint(null);
//         markers.forEach((marker) => marker.setAnimation(null));
//       }
//     });

//     const positionListener = panorama.addListener("position_changed", () => {
//       if (panorama.getVisible()) {
//         const position = panorama.getPosition();
//         if (position) {
//           let nearestIndex = -1;
//           let minDistance = Infinity;
//           points.forEach((point, index) => {
//             const distance = calculateHaversineDistance(
//               position.lat(),
//               position.lng(),
//               point.lat,
//               point.lng
//             );
//             if (distance < minDistance) {
//               minDistance = distance;
//               nearestIndex = index;
//             }
//           });
//           if (nearestIndex !== -1 && minDistance < 100) {
//             setCurrentStreetViewPoint(nearestIndex);
//           }
//         }
//         // Redraw dotted lines when panning/moving in Street View
//         drawDottedLineInStreetView();
//       }
//     });

//     const povListener = panorama.addListener("pov_changed", () => {
//       if (panorama.getVisible()) {
//         // Redraw when heading/pitch changes
//         drawDottedLineInStreetView();
//       }
//     });

//     return () => {
//       google.maps.event.removeListener(visibilityListener);
//       google.maps.event.removeListener(positionListener);
//       google.maps.event.removeListener(povListener);

//       // Clean up canvas overlay when exiting Street View
//       const canvas = document.getElementById(
//         "street-view-canvas-overlay"
//       ) as HTMLCanvasElement;
//       if (canvas) {
//         canvas.remove();
//       }
//     };
//     */
//   }, [map, polyline, markers, distanceLabels, points, currentStreetViewPoint]);

//   // Keyboard shortcuts for Street View navigation
//   useEffect(() => {
//     const handleKeyPress = (e: KeyboardEvent) => {
//       if (!streetViewEnabled || currentStreetViewPoint === null) return;
//       const panorama = map?.getStreetView();
//       if (!panorama?.getVisible()) return;

//       switch (e.key) {
//         case "ArrowRight":
//         case "n":
//         case "N":
//           e.preventDefault();
//           navigateToNextPoint();
//           break;
//         case "ArrowLeft":
//         case "p":
//         case "P":
//           e.preventDefault();
//           navigateToPreviousPoint();
//           break;
//         case "Escape":
//           e.preventDefault();
//           exitStreetView();
//           break;
//       }
//     };
//     window.addEventListener("keydown", handleKeyPress);
//     return () => window.removeEventListener("keydown", handleKeyPress);
//   }, [streetViewEnabled, currentStreetViewPoint, points, map]);

//   // Enhanced Google Maps-style marker creation
//   const addPoint = async (lat: number, lng: number) => {
//     console.log("🎯 Click detected:", { lat, lng });

//     // Check India boundary (skip if boundary data not loaded)
//     try {
//       if (isPointInsideIndia && !isPointInsideIndia(lat, lng)) {
//         console.warn("⚠️ Point outside India boundary");
//         showOutsideIndiaWarning();
//         return;
//       }
//     } catch (error) {
//       console.log("ℹ️ Boundary check skipped (not loaded)");
//     }

//     // Check region access (skip for now to allow testing)
//     try {
//       const regionCheck = await isPointInAssignedRegion(lat, lng, user);
//       if (!regionCheck.allowed) {
//         console.warn("⚠️ Region access denied:", regionCheck.message);
//         showToast.warning(
//           regionCheck.message || "Testing mode: Adding point anyway"
//         );
//       }
//     } catch (error) {
//       console.log("ℹ️ Region check skipped:", error);
//     }

//     const pointIndex = points.length;
//     const label = String.fromCharCode(65 + pointIndex);
//     const newPoint = { lat, lng, label };

//     console.log("✅ Adding point:", newPoint);
//     setPoints((prev) => [...prev, newPoint]);

//     // Create Google Maps-style marker
//     if (map && window.mappls) {
//       console.log("📍 Creating Mappls marker at:", { lat, lng, label });

//       try {
//         // Professional Google-style marker
//         const marker = new window.mappls.Marker({
//           position: { lat, lng },
//           map: map,
//           title: `Point ${label}`,
//           draggable: true,
//           html: `
//           <div class="gm-marker-wrapper" style="position: relative; cursor: pointer;">
//             <!-- Google-style pin -->
//             <svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
//               <defs>
//                 <linearGradient id="pinGradient${pointIndex}" x1="0%" y1="0%" x2="0%" y2="100%">
//                   <stop offset="0%" style="stop-color:#EA4335;stop-opacity:1" />
//                   <stop offset="100%" style="stop-color:#C5221F;stop-opacity:1" />
//                 </linearGradient>
//               </defs>
//               <!-- Pin shape -->
//               <path d="M16 0C9.373 0 4 5.373 4 12c0 8.5 12 30 12 30s12-21.5 12-30c0-6.627-5.373-12-12-12z"
//                     fill="url(#pinGradient${pointIndex})"
//                     stroke="white"
//                     stroke-width="1.5"/>
//               <!-- Inner circle for letter -->
//               <circle cx="16" cy="12" r="8" fill="white"/>
//             </svg>

//             <!-- Letter label -->
//             <div style="
//               position: absolute;
//               top: 4px;
//               left: 50%;
//               transform: translateX(-50%);
//               font-size: 14px;
//               font-weight: 700;
//               color: #C5221F;
//               font-family: 'Roboto', Arial, sans-serif;
//               user-select: none;
//               pointer-events: none;
//             ">${label}</div>
//           </div>

//           <style>
//             .gm-marker-wrapper:hover svg {
//               filter: drop-shadow(0 4px 8px rgba(0,0,0,0.4));
//               transform: scale(1.1);
//               transition: all 0.2s ease;
//             }

//             .gm-marker-wrapper:active svg {
//               transform: scale(0.95);
//             }
//           </style>
//         `
//         });

//         // Add dragend listener
//         marker.addListener("dragend", () => {
//           const newPos = marker.getPosition();
//           if (newPos) {
//             updatePoint(pointIndex, newPos.lat, newPos.lng);
//             showToast.success(`Point ${label} repositioned`);
//           }
//         });

//         // Add click listener for info popup
//         marker.addListener("click", () => {
//           const popupContent = `
//           <div style="padding: 12px; font-family: 'Roboto', Arial, sans-serif; min-width: 200px;">
//             <div style="font-size: 16px; font-weight: 500; color: #202124; margin-bottom: 8px;">
//               Point ${label}
//             </div>
//             <div style="font-size: 13px; color: #5f6368; margin-bottom: 4px;">
//               ${lat.toFixed(6)}, ${lng.toFixed(6)}
//             </div>
//             <div style="font-size: 12px; color: #80868b; margin-top: 8px; padding-top: 8px; border-top: 1px solid #e8eaed;">
//               Drag to reposition
//             </div>
//           </div>
//         `;

//           marker.setPopup({ content: popupContent, maxWidth: 280 });
//           marker.openPopup();
//         });

//         console.log("✅ Marker created successfully:", label);
//         setMarkers((prev) => [...prev, marker]);
//       } catch (error) {
//         console.error("❌ Error creating marker:", error);
//         const errorMessage =
//           error instanceof Error ? error.message : "Unknown error";
//         showToast.error("Failed to create marker: " + errorMessage);
//       }
//     } else {
//       console.error("❌ Mappls SDK not loaded");
//       showToast.error("Map SDK not loaded");
//     }
//   };

//   const updatePoint = (index: number, lat: number, lng: number) => {
//     setPoints((prev) => {
//       const updated = [...prev];
//       updated[index] = { ...updated[index], lat, lng };
//       return updated;
//     });
//   };

//   const undoLastPoint = () => {
//     if (points.length === 0) return;
//     const lastMarker = markers[markers.length - 1];
//     if (lastMarker && lastMarker.remove) {
//       lastMarker.remove();
//     }
//     setPoints((prev) => prev.slice(0, -1));
//     setMarkers((prev) => prev.slice(0, -1));
//   };

//   const calculateHaversineDistance = (
//     lat1: number,
//     lng1: number,
//     lat2: number,
//     lng2: number
//   ): number => {
//     const R = 6371000;
//     const dLat = (lat2 - lat1) * (Math.PI / 180);
//     const dLng = (lng2 - lng1) * (Math.PI / 180);
//     const a =
//       Math.sin(dLat / 2) * Math.sin(dLat / 2) +
//       Math.cos(lat1 * (Math.PI / 180)) *
//         Math.cos(lat2 * (Math.PI / 180)) *
//         Math.sin(dLng / 2) *
//         Math.sin(dLng / 2);
//     const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
//     return R * c;
//   };

//   // Google Maps-style distance labels (updated)
//   const calculateDistancesWithLabels = () => {
//     if (points.length < 2) {
//       setTotalDistance(0);
//       setSegments([]);
//       return;
//     }

//     let total = 0;
//     const newSegments: Array<{ distance: number; from: string; to: string }> =
//       [];
//     const newLabels: any[] = [];

//     for (let i = 0; i < points.length - 1; i++) {
//       const distance = calculateHaversineDistance(
//         points[i].lat,
//         points[i].lng,
//         points[i + 1].lat,
//         points[i + 1].lng
//       );

//       newSegments.push({
//         distance,
//         from: points[i].label,
//         to: points[i + 1].label
//       });

//       const midLat = (points[i].lat + points[i + 1].lat) / 2;
//       const midLng = (points[i].lng + points[i + 1].lng) / 2;

//       // Clean distance label with no background
//       if (window.mappls) {
//         const distanceText = formatDistance(distance);

//         const labelMarker = new window.mappls.Marker({
//           position: { lat: midLat, lng: midLng },
//           map: map,
//           html: `
//           <div class="gm-distance-label" style="
//             color: #202124;
//             font-family: 'Roboto', Arial, sans-serif;
//             font-size: 14px;
//             font-weight: 700;
//             padding: 4px 8px;
//             white-space: nowrap;
//             cursor: pointer;
//             user-select: none;
//             text-shadow:
//               -1px -1px 0 #fff,
//               1px -1px 0 #fff,
//               -1px 1px 0 #fff,
//               1px 1px 0 #fff,
//               0 0 3px rgba(255,255,255,0.8);
//             transition: all 0.2s ease;
//           ">${distanceText}</div>

//           <style>
//             .gm-distance-label:hover {
//               transform: scale(1.1);
//               text-shadow:
//                 -1.5px -1.5px 0 #fff,
//                 1.5px -1.5px 0 #fff,
//                 -1.5px 1.5px 0 #fff,
//                 1.5px 1.5px 0 #fff,
//                 0 0 5px rgba(255,255,255,1);
//             }
//           </style>
//         `
//         });

//         // Click to show segment details
//         labelMarker.addListener("click", () => {
//           const popupContent = `
//           <div style="padding: 12px; font-family: 'Roboto', Arial, sans-serif; min-width: 200px;">
//             <div style="font-size: 14px; font-weight: 500; color: #202124; margin-bottom: 8px;">
//               ${points[i].label} → ${points[i + 1].label}
//             </div>
//             <div style="font-size: 16px; font-weight: 500; color: #1a73e8; margin-bottom: 8px;">
//               ${distanceText}
//             </div>
//             <div style="font-size: 12px; color: #5f6368;">
//               Segment ${i + 1} of ${points.length - 1}
//             </div>
//           </div>
//         `;

//           labelMarker.setPopup({ content: popupContent, maxWidth: 280 });
//           labelMarker.openPopup();
//         });

//         newLabels.push(labelMarker);
//       }
//       total += distance;
//     }

//     setTotalDistance(total);
//     setSegments(newSegments);
//     setDistanceLabels(newLabels);
//   };

//   // ✅ Fetch elevation data using backend API (Mappls/Open Elevation)
//   const fetchElevationForPoints = async () => {
//     // ✅ Validation checks
//     if (points.length < 2) {
//       showToast.error("Need at least 2 points to fetch elevation data");
//       return;
//     }

//     setLoadingElevation(true);
//     setShowElevationPrompt(false); // Close prompt once started

//     try {
//       // ✅ Calculate appropriate sample count
//       const minSamples = points.length * 2; // At least 2 samples per segment
//       const samples = Math.max(minSamples, 50);

//       // ✅ Warn if distance is too short
//       if (totalDistance < 10) {
//         showToast.warning(
//           "Distance may be too short for accurate elevation profiling"
//         );
//       }

//       console.log(
//         `📊 Fetching elevation for ${points.length} points with ${samples} samples...`
//       );

//       // Call backend API
//       const response = await apiService.calculateElevation(
//         points.map((p) => ({ lat: p.lat, lng: p.lng })),
//         samples
//       );

//       if (response.success && response.data) {
//         const { results, statistics } = response.data;

//         // ✅ Validate result count
//         if (results.length < points.length) {
//           showToast.error(
//             `Insufficient elevation data: got ${results.length} samples for ${points.length} points`
//           );
//           setLoadingElevation(false);
//           return;
//         }

//         // ✅ Validate data quality
//         const validResults = results.filter((r: any) => r.elevation != null);
//         if (validResults.length < results.length * 0.9) {
//           showToast.warning("Some elevation data may be inaccurate or missing");
//         }

//         // Process and display elevation data
//         processElevationData(results);
//         setShowElevationGraph(true);
//         setShowElevationDrawer(true);
//         setIsDrawerMinimized(false);
//         showToast.success("📊 Elevation profile generated successfully!");
//       } else {
//         console.error("Elevation request failed:", response.error);
//         showToast.error(response.error || "Failed to fetch elevation data");
//       }

//       setLoadingElevation(false);
//     } catch (error) {
//       console.error("Error fetching elevation:", error);
//       const errorMsg = error instanceof Error ? error.message : "Unknown error";
//       showToast.error(`Error: ${errorMsg}`);
//       setLoadingElevation(false);
//     }
//   };

//   const processElevationData = (results: any[]) => {
//     const processedData = results.map((result, index) => {
//       const distanceFromStart = (totalDistance / results.length) * index;
//       return {
//         elevation: result.elevation,
//         resolution: result.resolution || 0,
//         location: {
//           lat: result.location?.lat || result.location?.lat?.() || 0,
//           lng: result.location?.lng || result.location?.lng?.() || 0
//         },
//         distance: distanceFromStart
//       };
//     });

//     setElevationData(processedData);

//     // 🆕 Create point-to-elevation mapping for measurement points (A, B, C, D)
//     const mapping = mapMeasurementPointsToElevationData(points, processedData);
//     setPointToElevationIndexMap(mapping);

//     // 🆕 Calculate segment-wise elevation statistics
//     const segmentStats = calculateSegmentElevationStats(
//       points,
//       processedData,
//       mapping,
//       segments
//     );
//     setSegmentElevationStats(segmentStats);

//     // 🆕 Validate elevation data quality
//     const validation = validateElevationData(processedData);
//     if (!validation.valid && validation.warnings.length > 0) {
//       console.warn("Elevation data quality warnings:", validation.warnings);
//     }

//     let high = processedData[0];
//     let low = processedData[0];
//     processedData.forEach((point) => {
//       if (point.elevation > high.elevation) high = point;
//       if (point.elevation < low.elevation) low = point;
//     });

//     setHighPoint(high);
//     setLowPoint(low);

//     if (map && window.L) {
//       // Remove old markers
//       if (highPointMarker && highPointMarker.remove) {
//         highPointMarker.remove();
//       }
//       if (lowPointMarker && lowPointMarker.remove) {
//         lowPointMarker.remove();
//       }

//       // Create high point marker (Mappls)
//       const highMarker = new window.mappls.Marker({
//         position: { lat: high.location.lat, lng: high.location.lng },
//         map: map,
//         title: `High Point: ${high.elevation.toFixed(2)}m`,
//         icon: {
//           html: `<div style="
//             width: 32px;
//             height: 32px;
//             background-color: #10b981;
//             border: 3px solid white;
//             border-radius: 50%;
//             box-shadow: 0 2px 6px rgba(0,0,0,0.3);
//             display: flex;
//             align-items: center;
//             justify-content: center;
//             font-size: 16px;
//             font-weight: bold;
//             color: white;
//           ">H</div>`,
//           width: 32,
//           height: 32
//         }
//       });

//       const highPopupContent = `<div style="padding: 10px; font-family: system-ui;">
//         <div style="color: #10b981; font-weight: bold; font-size: 14px; margin-bottom: 4px;">⛰️ HIGHEST POINT</div>
//         <div style="font-size: 16px; font-weight: bold; margin-bottom: 4px;">${high.elevation.toFixed(
//           1
//         )} m</div>
//         <div style="color: #666; font-size: 12px;">${formatDistance(
//           high.distance
//         )} from start</div>
//       </div>`;

//       highMarker.setPopup({ content: highPopupContent, maxWidth: 300 });
//       highMarker.addListener("click", () => {
//         highMarker.openPopup();
//       });

//       // Create low point marker (Mappls)
//       const lowMarker = new window.mappls.Marker({
//         position: { lat: low.location.lat, lng: low.location.lng },
//         map: map,
//         title: `Low Point: ${low.elevation.toFixed(2)}m`,
//         icon: {
//           html: `<div style="
//             width: 32px;
//             height: 32px;
//             background-color: #3b82f6;
//             border: 3px solid white;
//             border-radius: 50%;
//             box-shadow: 0 2px 6px rgba(0,0,0,0.3);
//             display: flex;
//             align-items: center;
//             justify-content: center;
//             font-size: 16px;
//             font-weight: bold;
//             color: white;
//           ">L</div>`,
//           width: 32,
//           height: 32
//         }
//       });

//       const lowPopupContent = `<div style="padding: 10px; font-family: system-ui;">
//         <div style="color: #3b82f6; font-weight: bold; font-size: 14px; margin-bottom: 4px;">🏞️ LOWEST POINT</div>
//         <div style="font-size: 16px; font-weight: bold; margin-bottom: 4px;">${low.elevation.toFixed(
//           1
//         )} m</div>
//         <div style="color: #666; font-size: 12px;">${formatDistance(
//           low.distance
//         )} from start</div>
//       </div>`;

//       lowMarker.setPopup({ content: lowPopupContent, maxWidth: 300 });
//       lowMarker.addListener("click", () => {
//         lowMarker.openPopup();
//       });

//       setHighPointMarker(highMarker);
//       setLowPointMarker(lowMarker);
//     }

//     let gain = 0;
//     let loss = 0;
//     for (let i = 1; i < processedData.length; i++) {
//       const diff = processedData[i].elevation - processedData[i - 1].elevation;
//       if (diff > 0) gain += diff;
//       else loss += Math.abs(diff);
//     }

//     setElevationGain(gain);
//     setElevationLoss(loss);
//   };

//   const handleGraphHover = (event: any, chartElements: any[]) => {
//     if (!map || !hoverMarker || !hoverInfoWindow || elevationData.length === 0)
//       return;
//     if (!isHoverEnabled) return;

//     if (chartElements.length > 0) {
//       const dataIndex = chartElements[0].index;
//       const dataPoint = elevationData[dataIndex];

//       if (dataPoint) {
//         setHoveredDataIndex(dataIndex);

//         const position = {
//           lat: dataPoint.location.lat,
//           lng: dataPoint.location.lng
//         };

//         hoverMarker.setPosition(position);
//         // Note: Mappls markers are already on the map when created

//         const content = `<div style="padding: 10px; min-width: 160px; font-family: system-ui;">
//           <div style="color: #f59e0b; font-weight: bold; font-size: 13px; margin-bottom: 6px;">📍 Hover Location</div>
//           <div style="font-size: 15px; font-weight: bold; margin-bottom: 2px;">Elevation: ${dataPoint.elevation.toFixed(
//             1
//           )} m</div>
//           <div style="color: #666; font-size: 12px; margin-bottom: 4px;">Distance: ${formatDistance(
//             dataPoint.distance
//           )}</div>
//           <div style="color: #999; font-size: 11px; border-top: 1px solid #eee; padding-top: 4px; margin-top: 4px;">
//             ${dataPoint.location.lat.toFixed(
//               6
//             )}, ${dataPoint.location.lng.toFixed(6)}
//           </div>
//         </div>`;

//         hoverInfoWindow.setContent(content);
//         hoverInfoWindow.open(map, hoverMarker);
//       }
//     } else {
//       // Hide hover marker by removing it
//       if (hoverMarker && hoverMarker.remove) {
//         hoverMarker.remove();
//         setHoverMarker(null); // Will be recreated when needed
//       }
//       hoverInfoWindow.close();
//       setHoveredDataIndex(null);
//     }
//   };

//   const handleGraphClick = (event: any, chartElements: any[]) => {
//     if (!map || elevationData.length === 0 || !window.mappls) return;

//     if (chartElements.length > 0) {
//       const dataIndex = chartElements[0].index;
//       const dataPoint = elevationData[dataIndex];

//       if (dataPoint) {
//         const position = {
//           lat: dataPoint.location.lat,
//           lng: dataPoint.location.lng
//         };

//         // Create pinned marker lazily if it doesn't exist
//         let currentMarker = pinnedMarker;
//         if (!currentMarker) {
//           currentMarker = new window.mappls.Marker({
//             position: position,
//             map: map,
//             icon: {
//               html: `<div style="
//                 width: 28px;
//                 height: 28px;
//                 background-color: #ef4444;
//                 border: 2px solid white;
//                 border-radius: 50%;
//                 box-shadow: 0 2px 6px rgba(0,0,0,0.3);
//                 display: flex;
//                 align-items: center;
//                 justify-content: center;
//                 font-size: 16px;
//               ">📍</div>`,
//               width: 28,
//               height: 28
//             }
//           });
//           setPinnedMarker(currentMarker);
//         } else {
//           // Update existing marker position and add to map
//           currentMarker.setPosition(position);
//           if (!currentMarker.getMap()) {
//             currentMarker.setMap(map);
//           }
//         }

//         // 🆕 Enhanced info window with better styling and elevation context
//         const minElev = lowPoint?.elevation;
//         const maxElev = highPoint?.elevation;
//         const elevationDiff =
//           minElev !== undefined ? dataPoint.elevation - minElev : 0;
//         const elevationFromMax =
//           maxElev !== undefined ? maxElev - dataPoint.elevation : 0;

//         const content = `<div style="padding: 14px; min-width: 220px; font-family: system-ui; background: linear-gradient(to bottom, #f0fdf4 0%, #ffffff 100%);">
//           <div style="color: #10b981; font-weight: bold; font-size: 15px; margin-bottom: 10px; display: flex; align-items: center; border-bottom: 2px solid #10b981; padding-bottom: 8px;">
//             <span style="font-size: 20px; margin-right: 8px;">📍</span> Elevation Point
//           </div>
//           <div style="font-size: 18px; font-weight: bold; margin-bottom: 6px; color: #059669; display: flex; align-items: center;">
//             <span style="font-size: 24px; margin-right: 6px;">⛰️</span> ${dataPoint.elevation.toFixed(
//               1
//             )} m
//           </div>
//           <div style="color: #666; font-size: 13px; margin-bottom: 4px; display: flex; align-items: center;">
//             <span style="margin-right: 6px;">📏</span> Distance: ${formatDistance(
//               dataPoint.distance
//             )}
//           </div>
//           ${
//             minElev !== undefined
//               ? `
//             <div style="color: #6366f1; font-size: 12px; margin-bottom: 4px;">
//               🔼 ${elevationDiff.toFixed(1)}m above lowest point
//             </div>
//           `
//               : ""
//           }
//           ${
//             maxElev !== undefined
//               ? `
//             <div style="color: #dc2626; font-size: 12px; margin-bottom: 4px;">
//               🔽 ${elevationFromMax.toFixed(1)}m below highest point
//             </div>
//           `
//               : ""
//           }
//           <div style="color: #999; font-size: 11px; border-top: 1px solid #e5e7eb; padding-top: 8px; margin-top: 8px; display: flex; align-items: center;">
//             <span style="margin-right: 4px;">📌</span> ${dataPoint.location.lat.toFixed(
//               6
//             )}, ${dataPoint.location.lng.toFixed(6)}
//           </div>
//           <div style="color: #10b981; font-size: 10px; margin-top: 10px; font-style: italic; text-align: center; background: #f0fdf4; padding: 6px; border-radius: 4px;">
//             💡 Click chart again to move pin
//           </div>
//         </div>`;

//         // Bind and open popup (Mappls)
//         currentMarker.setPopup({ content: content, maxWidth: 300 });
//         currentMarker.openPopup();

//         // Pan map to pinned location
//         map.panTo([position.lat, position.lng]);
//       }
//     }
//   };

//   const formatElevation = (meters: number): string => {
//     return `${meters.toFixed(1)} m`;
//   };

//   const clearAll = () => {
//     // Remove all markers using Mappls API
//     markers.forEach((marker) => {
//       if (marker && marker.remove) marker.remove();
//     });
//     if (polyline && polyline.remove) polyline.remove();
//     distanceLabels.forEach((label) => {
//       if (label && label.remove) label.remove();
//     });
//     if (highPointMarker && highPointMarker.remove) highPointMarker.remove();
//     if (lowPointMarker && lowPointMarker.remove) lowPointMarker.remove();
//     if (hoverMarker && hoverMarker.remove) hoverMarker.remove();
//     if (hoverInfoWindow) hoverInfoWindow.close();
//     if (pinnedMarker && pinnedMarker.remove) pinnedMarker.remove();
//     if (pinnedInfoWindow) pinnedInfoWindow.close();

//     setPoints([]);
//     setMarkers([]);
//     setPolyline(null);
//     setDistanceLabels([]);
//     setTotalDistance(0);
//     setSegments([]);
//     setElevationData([]);
//     setHighPoint(null);
//     setLowPoint(null);
//     setHighPointMarker(null);
//     setLowPointMarker(null);
//     setHoveredDataIndex(null);
//     setElevationGain(0);
//     setElevationLoss(0);
//     setShowElevationGraph(false);
//     setShowElevationDrawer(false);
//     setShowFullGraph(false);
//   };

//   const handleSave = async () => {
//     if (points.length < 2) {
//       showToast.warning("Please add at least 2 points to measure distance");
//       return;
//     }
//     if (!name.trim()) {
//       showToast.warning("Please enter a name for this measurement");
//       return;
//     }

//     const measurement: DistanceMeasurement = {
//       id: `dist_${Date.now()}`,
//       name: name.trim(),
//       points,
//       totalDistance,
//       segments,
//       createdAt: new Date(),
//       updatedAt: new Date(),
//       streetViewEnabled,
//       color: "#FF0000",
//       description: description.trim() || undefined
//     };

//     if (onSave) onSave(measurement);

//     setSaving(true);
//     try {
//       const savedMeasurement = await distanceMeasurementService.create({
//         measurement_name: name.trim(),
//         points: points,
//         total_distance: totalDistance,
//         unit: "meters",
//         notes: description.trim(),
//         elevation_data: elevationData.length > 0 ? elevationData : undefined,
//         min_elevation: lowPoint ? lowPoint.elevation : undefined,
//         max_elevation: highPoint ? highPoint.elevation : undefined,
//         elevation_gain: elevationGain > 0 ? elevationGain : undefined,
//         elevation_loss: elevationLoss > 0 ? elevationLoss : undefined
//       });

//       if (savedMeasurement) {
//         const duration = Math.round((Date.now() - startTime) / 1000);
//         trackToolUsage({
//           toolName: "distance-measurement",
//           userId: user?.id || "guest",
//           userName: user?.name || "Guest User",
//           duration
//         });
//         showToast.success("Distance measurement saved with elevation data!");
//         clearAll();
//         setShowSaveDialog(false);
//         setName("");
//         setDescription("");
//       }
//     } catch (error) {
//       showToast.error("Failed to save measurement.");
//     } finally {
//       setSaving(false);
//     }
//   };

//   const formatDistance = (meters: number): string => {
//     return meters < 1000
//       ? `${meters.toFixed(2)} m`
//       : `${(meters / 1000).toFixed(2)} km`;
//   };

//   // FUTURE ENHANCEMENT: Implement Mappls RealView integration
//   // Mappls offers RealView API - India's 360-degree panoramic street imagery service
//   // API: https://about.mappls.com/api/realview-api/
//   const openStreetView = (lat: number, lng: number, pointIndex?: number) => {
//     showToast.info("💡 360° view coming soon via Mappls RealView API");
//     return;
//     /*
//     if (!map || !streetViewEnabled) return;
//     const streetViewService = new google.maps.StreetViewService();
//     streetViewService.getPanorama(
//       {
//         location: { lat, lng },
//         radius: 50,
//         source: google.maps.StreetViewSource.OUTDOOR
//       },
//       (data, status) => {
//         if (
//           status === google.maps.StreetViewStatus.OK &&
//           data?.location?.latLng
//         ) {
//           const panorama = map.getStreetView();
//           const panoLatLng = data.location.latLng;
//           const heading = google.maps.geometry.spherical.computeHeading(
//             panoLatLng,
//             new google.maps.LatLng(lat, lng)
//           );
//           panorama.setOptions({
//             position: panoLatLng,
//             pov: { heading, pitch: 0 },
//             zoom: 1,
//             visible: true,
//             enableCloseButton: true,
//             addressControl: true,
//             linksControl: true,
//             panControl: true,
//             zoomControl: true,
//             fullscreenControl: true,
//             motionTracking: true,
//             motionTrackingControl: true
//           });
//           if (pointIndex !== undefined) setCurrentStreetViewPoint(pointIndex);
//         } else {
//           showToast.warning(
//             "Street View not available here. Enable coverage layer to see available areas."
//           );
//         }
//       }
//     );
//     */
//   };

//   // FUTURE ENHANCEMENT: Implement Mappls RealView navigation
//   const navigateToNextPoint = () => {
//     showToast.info("💡 360° navigation coming soon");
//     /*
//     if (currentStreetViewPoint === null || points.length === 0) return;
//     const nextIndex = (currentStreetViewPoint + 1) % points.length;
//     openStreetView(points[nextIndex].lat, points[nextIndex].lng, nextIndex);
//     */
//   };

//   // FUTURE ENHANCEMENT: Implement Mappls RealView navigation
//   const navigateToPreviousPoint = () => {
//     showToast.info("💡 360° navigation coming soon");
//     /*
//     if (currentStreetViewPoint === null || points.length === 0) return;
//     const prevIndex =
//       currentStreetViewPoint === 0
//         ? points.length - 1
//         : currentStreetViewPoint - 1;
//     openStreetView(points[prevIndex].lat, points[prevIndex].lng, prevIndex);
//     */
//   };

//   // DISABLED: Street View not available in Mapple Maps
//   const exitStreetView = () => {
//     // Street View not available
//     /*
//     if (!map) return;
//     map.getStreetView().setVisible(false);
//     setCurrentStreetViewPoint(null);
//     */
//   };

//   // DISABLED: Street View not available in Mapple Maps
//   const drawDottedLineInStreetView = () => {
//     // Street View not available
//     /*
//     if (!map || points.length < 2) return;

//     const panorama = map.getStreetView();
//     if (!panorama.getVisible()) return;

//     // The polyline is already rendered by Google Maps in Street View
//     // This function ensures the polyline remains visible and properly styled
//     if (polyline) {
//       polyline.setOptions({
//         strokeColor: "#00FF00",
//         strokeOpacity: 1.0,
//         strokeWeight: 8,
//         zIndex: 999999,
//         visible: true
//       });
//     }

//     // Ensure markers are visible in Street View
//     markers.forEach((marker, index) => {
//       const isCurrentPoint = currentStreetViewPoint === index;
//       marker.setOptions({
//         zIndex: isCurrentPoint ? 1000002 : 1000000,
//         optimized: false,
//         visible: true,
//         animation: isCurrentPoint ? google.maps.Animation.BOUNCE : null
//       });
//     });

//     // Ensure distance labels are visible
//     distanceLabels.forEach((label) => {
//       label.setOptions({
//         zIndex: 1000001,
//         optimized: false,
//         visible: true
//       });
//     });
//     */
//   };

//   // Chart data
//   const chartData = {
//     labels: elevationData.map((_: any, index: number) => {
//       const distance = (totalDistance / elevationData.length) * index;

//       // 🆕 Check if this index corresponds to a measurement point
//       const measurementPointLabel = Array.from(
//         pointToElevationIndexMap.entries()
//       ).find(([_, dataIndex]) => dataIndex === index)?.[0];

//       if (measurementPointLabel) {
//         return `${formatDistance(distance)}\n[${measurementPointLabel}]`;
//       }

//       return formatDistance(distance);
//     }),
//     datasets: [
//       {
//         label: "Elevation (m)",
//         data: elevationData.map((d: any) => d.elevation),
//         borderColor: "rgb(59, 130, 246)",
//         backgroundColor: "rgba(59, 130, 246, 0.15)",
//         fill: true,
//         tension: 0.4,
//         borderWidth: 3,
//         // 🆕 Enhanced pointRadius to show measurement points (A, B, C, D)
//         pointRadius: elevationData.map((d: any, index: number) => {
//           if (hoveredDataIndex === index) return 12;

//           // Show measurement points (A, B, C, D)
//           const isMeasurementPoint = Array.from(
//             pointToElevationIndexMap.values()
//           ).includes(index);
//           if (isMeasurementPoint) return 9;

//           if (
//             highPoint &&
//             d.elevation === highPoint.elevation &&
//             d.distance === highPoint.distance
//           )
//             return 8;
//           if (
//             lowPoint &&
//             d.elevation === lowPoint.elevation &&
//             d.distance === lowPoint.distance
//           )
//             return 8;
//           return 0;
//         }),
//         // 🆕 Enhanced pointBackgroundColor for measurement points
//         pointBackgroundColor: elevationData.map((d: any, index: number) => {
//           if (hoveredDataIndex === index) return "#f59e0b";

//           // Purple for measurement points (A, B, C, D)
//           const isMeasurementPoint = Array.from(
//             pointToElevationIndexMap.values()
//           ).includes(index);
//           if (isMeasurementPoint) return "#8b5cf6";

//           if (
//             highPoint &&
//             d.elevation === highPoint.elevation &&
//             d.distance === highPoint.distance
//           )
//             return "#10b981";
//           if (
//             lowPoint &&
//             d.elevation === lowPoint.elevation &&
//             d.distance === lowPoint.distance
//           )
//             return "#3b82f6";
//           return "rgb(59, 130, 246)";
//         }),
//         pointBorderColor: "#ffffff",
//         // 🆕 Thicker border for measurement points
//         pointBorderWidth: elevationData.map((d: any, index: number) => {
//           const isMeasurementPoint = Array.from(
//             pointToElevationIndexMap.values()
//           ).includes(index);
//           return isMeasurementPoint ? 3 : 2;
//         }),
//         // 🆕 Diamond shape for measurement points
//         pointStyle: elevationData.map((d: any, index: number) => {
//           const isMeasurementPoint = Array.from(
//             pointToElevationIndexMap.values()
//           ).includes(index);
//           return isMeasurementPoint ? "rectRot" : "circle";
//         }),
//         pointHoverRadius: 12,
//         pointHoverBackgroundColor: "#f59e0b",
//         pointHoverBorderWidth: 3
//       }
//     ]
//   };

//   // Chart options
//   const chartOptions = {
//     responsive: true,
//     maintainAspectRatio: false,
//     onHover: handleGraphHover,
//     onClick: handleGraphClick,
//     plugins: {
//       legend: {
//         display: false
//       },
//       tooltip: {
//         mode: "index" as const,
//         intersect: false,
//         backgroundColor: "rgba(0, 0, 0, 0.8)",
//         padding: 12,
//         bodyFont: {
//           size: 13
//         },
//         titleFont: {
//           size: 14,
//           weight: "bold" as const
//         },
//         callbacks: {
//           title: function () {
//             return "Elevation Point";
//           },
//           label: function (context: any) {
//             return `${context.parsed.y.toFixed(1)} m`;
//           }
//         }
//       }
//     },
//     scales: {
//       x: {
//         display: true,
//         grid: {
//           display: true,
//           color: "rgba(0, 0, 0, 0.05)"
//         },
//         title: {
//           display: true,
//           text: "Distance from Start Point",
//           font: {
//             size: 13,
//             weight: "bold" as const
//           },
//           color: "#374151"
//         },
//         ticks: {
//           maxTicksLimit: 10,
//           color: "#6b7280"
//         }
//       },
//       y: {
//         display: true,
//         grid: {
//           display: true,
//           color: "rgba(0, 0, 0, 0.05)"
//         },
//         title: {
//           display: true,
//           text: "Elevation (meters)",
//           font: {
//             size: 13,
//             weight: "bold" as const
//           },
//           color: "#374151"
//         },
//         ticks: {
//           color: "#6b7280"
//         }
//       }
//     },
//     interaction: {
//       mode: "nearest" as const,
//       axis: "x" as const,
//       intersect: false
//     }
//   };

//   return (
//     <>
//       {/* Collapsed Toolbox */}
//       {isToolboxCollapsed && (
//         <div className="fixed top-16 right-4 bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 rounded-lg shadow-2xl border-2 border-blue-400 dark:border-blue-500 p-3 z-40">
//           <div className="flex items-center space-x-3">
//             <div className="flex items-center space-x-2">
//               <svg
//                 className="w-5 h-5 text-white"
//                 fill="none"
//                 stroke="currentColor"
//                 viewBox="0 0 24 24"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   strokeWidth={2}
//                   d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
//                 />
//               </svg>
//               <span className="text-white font-bold text-sm">
//                 Distance Tool
//               </span>
//             </div>

//             {points.length > 0 && (
//               <>
//                 <div className="flex items-center space-x-2 px-2 py-1 bg-white/20 rounded text-white text-xs font-bold">
//                   <span>{points.length} pts</span>
//                   {totalDistance > 0 && (
//                     <>
//                       <span>•</span>
//                       <span>{formatDistance(totalDistance)}</span>
//                     </>
//                   )}
//                   {/* 🆕 Elevation Data Indicator Badge */}
//                   {elevationData.length > 0 && (
//                     <>
//                       <span>•</span>
//                       <span
//                         className="flex items-center gap-1"
//                         title="Elevation data available"
//                       >
//                         📊
//                         <span className="text-green-300">Elevation</span>
//                       </span>
//                     </>
//                   )}
//                 </div>

//                 {/* Quick Actions */}
//                 <div className="flex items-center space-x-1">
//                   {/* 🆕 Toggle Elevation Chart Quick Button */}
//                   {elevationData.length > 0 && (
//                     <button
//                       onClick={() =>
//                         setShowElevationDrawer(!showElevationDrawer)
//                       }
//                       className={`p-1.5 ${
//                         showElevationDrawer
//                           ? "bg-green-500/80 hover:bg-green-500"
//                           : "bg-white/20 hover:bg-white/30"
//                       } rounded transition-all`}
//                       title={
//                         showElevationDrawer
//                           ? "Hide elevation chart"
//                           : "Show elevation chart"
//                       }
//                     >
//                       <svg
//                         className="w-3.5 h-3.5 text-white"
//                         fill="none"
//                         stroke="currentColor"
//                         viewBox="0 0 24 24"
//                       >
//                         <path
//                           strokeLinecap="round"
//                           strokeLinejoin="round"
//                           strokeWidth={2}
//                           d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
//                         />
//                       </svg>
//                     </button>
//                   )}
//                   <button
//                     onClick={undoLastPoint}
//                     className="p-1.5 bg-white/20 hover:bg-white/30 rounded transition-all"
//                     title="Undo last point"
//                   >
//                     <svg
//                       className="w-3.5 h-3.5 text-white"
//                       fill="none"
//                       stroke="currentColor"
//                       viewBox="0 0 24 24"
//                     >
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         strokeWidth={2}
//                         d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
//                       />
//                     </svg>
//                   </button>
//                   <button
//                     onClick={clearAll}
//                     className="p-1.5 bg-red-500/80 hover:bg-red-500 rounded transition-all"
//                     title="Clear all"
//                   >
//                     <svg
//                       className="w-3.5 h-3.5 text-white"
//                       fill="none"
//                       stroke="currentColor"
//                       viewBox="0 0 24 24"
//                     >
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         strokeWidth={2}
//                         d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
//                       />
//                     </svg>
//                   </button>
//                 </div>
//               </>
//             )}

//             <button
//               onClick={() => setIsToolboxCollapsed(false)}
//               className="ml-2 p-1.5 bg-white/20 hover:bg-white/30 rounded transition-all"
//               title="Expand toolbox"
//             >
//               <svg
//                 className="w-4 h-4 text-white"
//                 fill="none"
//                 stroke="currentColor"
//                 viewBox="0 0 24 24"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   strokeWidth={2}
//                   d="M19 9l-7 7-7-7"
//                 />
//               </svg>
//             </button>
//           </div>
//         </div>
//       )}

//       {/* Expanded Toolbox */}
//       {!isToolboxCollapsed && (
//         <div className="fixed top-16 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-4 max-w-md z-40 max-h-[80vh] overflow-y-auto">
//           <div className="flex items-center justify-between mb-4">
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
//               <svg
//                 className="w-5 h-5 mr-2"
//                 fill="none"
//                 stroke="currentColor"
//                 viewBox="0 0 24 24"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   strokeWidth={2}
//                   d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
//                 />
//               </svg>
//               Distance Measurement
//             </h3>
//             <div className="flex items-center space-x-2">
//               <button
//                 onClick={() => setIsToolboxCollapsed(true)}
//                 className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-all"
//                 title="Collapse to top"
//               >
//                 <svg
//                   className="w-5 h-5"
//                   fill="none"
//                   stroke="currentColor"
//                   viewBox="0 0 24 24"
//                 >
//                   <path
//                     strokeLinecap="round"
//                     strokeLinejoin="round"
//                     strokeWidth={2}
//                     d="M5 15l7-7 7 7"
//                   />
//                 </svg>
//               </button>
//               {onClose && (
//                 <button
//                   onClick={onClose}
//                   className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
//                 >
//                   <svg
//                     className="w-5 h-5"
//                     fill="none"
//                     stroke="currentColor"
//                     viewBox="0 0 24 24"
//                   >
//                     <path
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       strokeWidth={2}
//                       d="M6 18L18 6M6 6l12 12"
//                     />
//                   </svg>
//                 </button>
//               )}
//             </div>
//           </div>

//           <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md">
//             <p className="text-sm text-blue-800 dark:text-blue-200">
//               Click on the map to add measurement points. Points will be labeled
//               A, B, C, etc.
//             </p>
//           </div>

//           {points.length >= 2 && (
//             <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-md">
//               <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
//                 Total Distance
//               </div>
//               <div className="text-2xl font-bold text-green-600 dark:text-green-400">
//                 {formatDistance(totalDistance)}
//               </div>
//             </div>
//           )}

//           {/* 🆕 Enhanced Segments Table with Elevation Data */}
//           {segmentElevationStats.length > 0 ? (
//             <div className="mb-4">
//               <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
//                 Segment Analysis
//               </h4>
//               <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
//                 <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-xs">
//                   <thead className="bg-gray-50 dark:bg-gray-900">
//                     <tr>
//                       <th className="px-2 py-2 text-left font-medium text-gray-500 dark:text-gray-400 uppercase">
//                         Segment
//                       </th>
//                       <th className="px-2 py-2 text-right font-medium text-gray-500 dark:text-gray-400 uppercase">
//                         Distance
//                       </th>
//                       <th className="px-2 py-2 text-right font-medium text-gray-500 dark:text-gray-400 uppercase">
//                         Elev Δ
//                       </th>
//                       <th className="px-2 py-2 text-right font-medium text-gray-500 dark:text-gray-400 uppercase">
//                         Grade
//                       </th>
//                     </tr>
//                   </thead>
//                   <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
//                     {segmentElevationStats.map((segment, index) => (
//                       <tr key={index}>
//                         <td className="px-2 py-2 font-semibold text-gray-900 dark:text-white">
//                           {segment.from} → {segment.to}
//                         </td>
//                         <td className="px-2 py-2 text-right text-gray-900 dark:text-white">
//                           {formatDistance(segment.distance)}
//                         </td>
//                         <td
//                           className={`px-2 py-2 text-right font-bold ${
//                             segment.elevationChange > 0
//                               ? "text-green-600 dark:text-green-400"
//                               : segment.elevationChange < 0
//                               ? "text-red-600 dark:text-red-400"
//                               : "text-gray-600 dark:text-gray-400"
//                           }`}
//                         >
//                           {segment.elevationChange > 0
//                             ? "↑"
//                             : segment.elevationChange < 0
//                             ? "↓"
//                             : "→"}
//                           {Math.abs(segment.elevationChange).toFixed(1)}m
//                         </td>
//                         <td
//                           className={`px-2 py-2 text-right font-bold`}
//                           style={{ color: getGradeColor(segment.grade) }}
//                         >
//                           {segment.grade.toFixed(1)}%
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             </div>
//           ) : (
//             segments.length > 0 && (
//               <div className="mb-4">
//                 <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
//                   Segments
//                 </h4>
//                 <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
//                   <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
//                     <thead className="bg-gray-50 dark:bg-gray-900">
//                       <tr>
//                         <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
//                           From
//                         </th>
//                         <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
//                           To
//                         </th>
//                         <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
//                           Distance
//                         </th>
//                       </tr>
//                     </thead>
//                     <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
//                       {segments.map((segment, index) => (
//                         <tr key={index}>
//                           <td className="px-3 py-2 text-sm text-gray-900 dark:text-white">
//                             {segment.from}
//                           </td>
//                           <td className="px-3 py-2 text-sm text-gray-900 dark:text-white">
//                             {segment.to}
//                           </td>
//                           <td className="px-3 py-2 text-sm text-right text-gray-900 dark:text-white">
//                             {formatDistance(segment.distance)}
//                           </td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 </div>
//               </div>
//             )
//           )}

//           {points.length > 0 && (
//             <div className="mb-4">
//               <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
//                 Points ({points.length})
//               </h4>
//               <div className="max-h-32 overflow-y-auto space-y-1">
//                 {points.map((point, index) => {
//                   const isAvailable = streetViewAvailability.get(index);
//                   const isCurrent = currentStreetViewPoint === index;
//                   return (
//                     <div
//                       key={index}
//                       className={`flex items-center justify-between text-xs p-2 rounded transition-colors ${
//                         isCurrent
//                           ? "bg-blue-100 dark:bg-blue-900 border-2 border-blue-500"
//                           : "bg-gray-50 dark:bg-gray-900"
//                       }`}
//                     >
//                       <span className="font-medium text-gray-700 dark:text-gray-300">
//                         Point {point.label}
//                       </span>
//                       <span className="text-gray-500 dark:text-gray-400 text-xs">
//                         {point.lat.toFixed(6)}, {point.lng.toFixed(6)}
//                       </span>
//                       {streetViewEnabled && (
//                         <div className="flex items-center space-x-1">
//                           {isAvailable !== undefined && (
//                             <span
//                               title={
//                                 isAvailable
//                                   ? "Street View Available"
//                                   : "Street View Unavailable"
//                               }
//                               className={`w-2 h-2 rounded-full ${
//                                 isAvailable ? "bg-green-500" : "bg-red-500"
//                               }`}
//                             />
//                           )}
//                           <button
//                             onClick={() =>
//                               openStreetView(point.lat, point.lng, index)
//                             }
//                             className="text-blue-600 hover:text-blue-800 dark:text-blue-400 p-1 disabled:opacity-50"
//                             title="Open Street View"
//                             disabled={isAvailable === false}
//                           >
//                             <svg
//                               className="w-4 h-4"
//                               fill="none"
//                               stroke="currentColor"
//                               viewBox="0 0 24 24"
//                             >
//                               <path
//                                 strokeLinecap="round"
//                                 strokeLinejoin="round"
//                                 strokeWidth={2}
//                                 d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
//                               />
//                               <path
//                                 strokeLinecap="round"
//                                 strokeLinejoin="round"
//                                 strokeWidth={2}
//                                 d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
//                               />
//                             </svg>
//                           </button>
//                         </div>
//                       )}
//                     </div>
//                   );
//                 })}
//               </div>
//             </div>
//           )}

//           <div className="mb-4 space-y-3">
//             <label className="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300">
//               <input
//                 type="checkbox"
//                 checked={streetViewEnabled}
//                 onChange={(e) => setStreetViewEnabled(e.target.checked)}
//                 className="rounded border-gray-300 dark:border-gray-600"
//               />
//               <span>Enable Street View</span>
//             </label>

//             {streetViewEnabled && (
//               <>
//                 <label className="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300">
//                   <input
//                     type="checkbox"
//                     checked={showStreetViewCoverage}
//                     onChange={(e) =>
//                       setShowStreetViewCoverage(e.target.checked)
//                     }
//                     className="rounded border-gray-300 dark:border-gray-600"
//                   />
//                   <span>Show Coverage Layer</span>
//                 </label>

//                 {currentStreetViewPoint !== null && (
//                   <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-200 dark:border-blue-800">
//                     <div className="flex items-center justify-between mb-2">
//                       <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
//                         Viewing Point {points[currentStreetViewPoint]?.label}
//                       </span>
//                       <button
//                         onClick={exitStreetView}
//                         className="text-blue-600 hover:text-blue-800 dark:text-blue-400"
//                         title="Exit Street View"
//                       >
//                         <svg
//                           className="w-4 h-4"
//                           fill="none"
//                           stroke="currentColor"
//                           viewBox="0 0 24 24"
//                         >
//                           <path
//                             strokeLinecap="round"
//                             strokeLinejoin="round"
//                             strokeWidth={2}
//                             d="M6 18L18 6M6 6l12 12"
//                           />
//                         </svg>
//                       </button>
//                     </div>
//                     <div className="flex space-x-2 mb-2">
//                       <button
//                         onClick={navigateToPreviousPoint}
//                         className="flex-1 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-white dark:bg-gray-800 rounded border border-blue-300 hover:bg-blue-50 dark:hover:bg-gray-700"
//                         title="Previous Point (← or P)"
//                       >
//                         ← Previous
//                       </button>
//                       <button
//                         onClick={navigateToNextPoint}
//                         className="flex-1 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-white dark:bg-gray-800 rounded border border-blue-300 hover:bg-blue-50 dark:hover:bg-gray-700"
//                         title="Next Point (→ or N)"
//                       >
//                         Next →
//                       </button>
//                     </div>
//                     <div className="text-xs text-blue-600 dark:text-blue-400">
//                       Keyboard: arrow keys or N/P to navigate, ESC to exit
//                     </div>
//                   </div>
//                 )}
//               </>
//             )}
//           </div>

//           {/* 🆕 Elevation Prompt - User Confirmation */}
//           {showElevationPrompt && points.length >= 2 && !showElevationGraph && (
//             <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-200 dark:border-blue-700">
//               <p className="text-sm text-blue-800 dark:text-blue-200 mb-2 font-medium">
//                 📊 Would you like to fetch elevation data for this measurement?
//               </p>
//               <div className="flex space-x-2">
//                 <button
//                   onClick={() => {
//                     fetchElevationForPoints();
//                   }}
//                   disabled={loadingElevation}
//                   className="flex-1 px-3 py-1.5 text-xs font-bold bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 transition-all"
//                 >
//                   {loadingElevation ? "Loading..." : "Yes, Get Elevation"}
//                 </button>
//                 <button
//                   onClick={() => setShowElevationPrompt(false)}
//                   className="flex-1 px-3 py-1.5 text-xs font-bold bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded hover:bg-gray-400 dark:hover:bg-gray-500 transition-all"
//                 >
//                   Not Now
//                 </button>
//               </div>
//             </div>
//           )}

//           {/* Elevation Button (Manual Trigger) */}
//           {points.length >= 2 &&
//             !showElevationGraph &&
//             !showElevationPrompt && (
//               <div className="mb-4">
//                 <button
//                   onClick={fetchElevationForPoints}
//                   disabled={loadingElevation}
//                   className="w-full px-3 py-2 text-sm font-medium text-white bg-gradient-to-r from-green-600 to-green-700 rounded-md hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
//                 >
//                   {loadingElevation ? (
//                     <>
//                       <svg
//                         className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
//                         fill="none"
//                         viewBox="0 0 24 24"
//                       >
//                         <circle
//                           className="opacity-25"
//                           cx="12"
//                           cy="12"
//                           r="10"
//                           stroke="currentColor"
//                           strokeWidth="4"
//                         ></circle>
//                         <path
//                           className="opacity-75"
//                           fill="currentColor"
//                           d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
//                         ></path>
//                       </svg>
//                       Loading Elevation...
//                     </>
//                   ) : (
//                     <>
//                       <svg
//                         className="w-4 h-4 mr-2"
//                         fill="none"
//                         stroke="currentColor"
//                         viewBox="0 0 24 24"
//                       >
//                         <path
//                           strokeLinecap="round"
//                           strokeLinejoin="round"
//                           strokeWidth={2}
//                           d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
//                         />
//                       </svg>
//                       Get Elevation Data
//                     </>
//                   )}
//                 </button>
//               </div>
//             )}

//           {/* Elevation Statistics */}
//           {showElevationGraph && elevationData.length > 0 && (
//             <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-md border border-blue-200 dark:border-blue-800">
//               <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center">
//                 <svg
//                   className="w-4 h-4 mr-1 text-blue-600"
//                   fill="none"
//                   stroke="currentColor"
//                   viewBox="0 0 24 24"
//                 >
//                   <path
//                     strokeLinecap="round"
//                     strokeLinejoin="round"
//                     strokeWidth={2}
//                     d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
//                   />
//                 </svg>
//                 Elevation Stats
//               </h4>
//               <div className="grid grid-cols-2 gap-2 text-xs">
//                 {highPoint && (
//                   <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded">
//                     <div className="text-green-600 dark:text-green-400 font-medium">
//                       ⛰️ Highest
//                     </div>
//                     <div className="text-green-700 dark:text-green-300 font-bold">
//                       {formatElevation(highPoint.elevation)}
//                     </div>
//                   </div>
//                 )}
//                 {lowPoint && (
//                   <div className="bg-cyan-50 dark:bg-cyan-900/20 p-2 rounded">
//                     <div className="text-cyan-600 dark:text-cyan-400 font-medium">
//                       🏞️ Lowest
//                     </div>
//                     <div className="text-cyan-700 dark:text-cyan-300 font-bold">
//                       {formatElevation(lowPoint.elevation)}
//                     </div>
//                   </div>
//                 )}
//                 <div className="bg-purple-50 dark:bg-purple-900/20 p-2 rounded">
//                   <div className="text-purple-600 dark:text-purple-400 font-medium">
//                     ↑ Gain
//                   </div>
//                   <div className="text-purple-700 dark:text-purple-300 font-bold">
//                     {formatElevation(elevationGain)}
//                   </div>
//                 </div>
//                 <div className="bg-orange-50 dark:bg-orange-900/20 p-2 rounded">
//                   <div className="text-orange-600 dark:text-orange-400 font-medium">
//                     ↓ Loss
//                   </div>
//                   <div className="text-orange-700 dark:text-orange-300 font-bold">
//                     {formatElevation(elevationLoss)}
//                   </div>
//                 </div>
//               </div>
//               <div className="flex space-x-2 mt-2">
//                 <button
//                   onClick={() => setShowElevationDrawer(true)}
//                   className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-green-600 to-green-700 rounded hover:from-green-700 hover:to-green-800 flex items-center justify-center"
//                 >
//                   <svg
//                     className="w-3.5 h-3.5 mr-1"
//                     fill="none"
//                     stroke="currentColor"
//                     viewBox="0 0 24 24"
//                   >
//                     <path
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       strokeWidth={2}
//                       d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
//                     />
//                   </svg>
//                   Show Graph
//                 </button>
//                 <button
//                   onClick={() => setShowFullGraph(true)}
//                   className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-blue-700 rounded hover:from-blue-700 hover:to-blue-800 flex items-center justify-center"
//                 >
//                   <svg
//                     className="w-3.5 h-3.5 mr-1"
//                     fill="none"
//                     stroke="currentColor"
//                     viewBox="0 0 24 24"
//                   >
//                     <path
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       strokeWidth={2}
//                       d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
//                     />
//                   </svg>
//                   Fullscreen
//                 </button>
//               </div>
//             </div>
//           )}

//           <div className="flex space-x-2">
//             <button
//               onClick={undoLastPoint}
//               disabled={points.length === 0}
//               className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
//             >
//               Undo
//             </button>
//             <button
//               onClick={clearAll}
//               disabled={points.length === 0}
//               className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
//             >
//               Clear
//             </button>
//             <button
//               onClick={() => setShowSaveDialog(true)}
//               disabled={points.length < 2 || saving}
//               className="flex-1 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
//             >
//               {saving ? "Saving..." : "Save"}
//             </button>
//           </div>

//           {showSaveDialog && (
//             <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
//               <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
//                 <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
//                   Save Distance Measurement
//                 </h3>
//                 <div className="space-y-4 mb-4">
//                   <div>
//                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
//                       Name
//                     </label>
//                     <input
//                       type="text"
//                       value={name}
//                       onChange={(e) => setName(e.target.value)}
//                       placeholder="Enter measurement name"
//                       className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
//                       autoFocus
//                     />
//                   </div>
//                   <div>
//                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
//                       Description
//                     </label>
//                     <textarea
//                       value={description}
//                       onChange={(e) => setDescription(e.target.value)}
//                       placeholder="Enter description (optional)"
//                       rows={3}
//                       className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
//                     />
//                   </div>
//                 </div>
//                 <div className="flex space-x-2">
//                   <button
//                     onClick={() => setShowSaveDialog(false)}
//                     className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
//                   >
//                     Cancel
//                   </button>
//                   <button
//                     onClick={handleSave}
//                     disabled={saving}
//                     className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
//                   >
//                     {saving ? "Saving..." : "Save"}
//                   </button>
//                 </div>
//               </div>
//             </div>
//           )}

//           <NotificationDialog
//             isOpen={notification.isOpen}
//             onClose={() => setNotification({ ...notification, isOpen: false })}
//             type={notification.type}
//             title={notification.title}
//             message={notification.message}
//             autoClose={true}
//             autoCloseDelay={3000}
//           />
//         </div>
//       )}

//       {/* Collapsible Bottom Drawer for Elevation Graph */}
//       {showElevationDrawer && elevationData.length > 0 && (
//         <div
//           className={`fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 shadow-2xl border-t-2 border-gray-300 dark:border-gray-600 z-50 transition-all duration-300 ${
//             isDrawerMinimized ? "h-16" : "h-80"
//           }`}
//         >
//           <div className="h-full flex flex-col p-3">
//             {/* Drawer Header */}
//             <div className="flex items-center justify-between mb-2">
//               <div className="flex items-center space-x-3">
//                 <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center">
//                   <svg
//                     className="w-4 h-4 mr-2 text-blue-600"
//                     fill="none"
//                     stroke="currentColor"
//                     viewBox="0 0 24 24"
//                   >
//                     <path
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       strokeWidth={2}
//                       d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
//                     />
//                   </svg>
//                   Elevation Profile
//                 </h3>

//                 {/* Stats inline when minimized */}
//                 {isDrawerMinimized && (
//                   <div className="flex items-center space-x-2 text-xs font-semibold">
//                     <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
//                       {formatDistance(totalDistance)}
//                     </span>
//                     {highPoint && (
//                       <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded">
//                         ⛰️ {formatElevation(highPoint.elevation)}
//                       </span>
//                     )}
//                     {lowPoint && (
//                       <span className="px-2 py-1 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 rounded">
//                         🏞️ {formatElevation(lowPoint.elevation)}
//                       </span>
//                     )}
//                   </div>
//                 )}
//               </div>

//               <div className="flex items-center space-x-2">
//                 {/* Export Dropdown */}
//                 {!isDrawerMinimized && (
//                   <div className="relative group">
//                     <button
//                       className="flex items-center space-x-1 px-2 py-1 rounded text-xs font-bold shadow-sm transition-all bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700"
//                       title="Export elevation data"
//                     >
//                       <svg
//                         className="w-3 h-3"
//                         fill="none"
//                         stroke="currentColor"
//                         viewBox="0 0 24 24"
//                       >
//                         <path
//                           strokeLinecap="round"
//                           strokeLinejoin="round"
//                           strokeWidth={2}
//                           d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
//                         />
//                       </svg>
//                       <span>Export</span>
//                       <svg
//                         className="w-3 h-3"
//                         fill="currentColor"
//                         viewBox="0 0 20 20"
//                       >
//                         <path
//                           fillRule="evenodd"
//                           d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
//                           clipRule="evenodd"
//                         />
//                       </svg>
//                     </button>
//                     <div className="absolute top-full mt-1 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 min-w-[120px]">
//                       <button
//                         onClick={() => {
//                           const measurementName =
//                             name || `Distance_Measurement_${Date.now()}`;
//                           const kmlContent = exportElevationToKML(
//                             elevationData,
//                             points,
//                             measurementName,
//                             totalDistance,
//                             highPoint?.elevation || 0,
//                             lowPoint?.elevation || 0,
//                             elevationGain,
//                             elevationLoss
//                           );
//                           downloadKML(kmlContent, measurementName);
//                           showToast.success("KML exported!");
//                         }}
//                         className="w-full px-3 py-2 text-left text-xs font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 flex items-center space-x-2"
//                       >
//                         <span>📍</span>
//                         <span>KML</span>
//                       </button>
//                       <button
//                         onClick={() => {
//                           const measurementName =
//                             name || `Distance_Measurement_${Date.now()}`;
//                           const gpxContent = exportElevationToGPX(
//                             elevationData,
//                             points,
//                             measurementName,
//                             totalDistance,
//                             highPoint?.elevation || 0,
//                             lowPoint?.elevation || 0,
//                             elevationGain,
//                             elevationLoss
//                           );
//                           downloadGPX(gpxContent, measurementName);
//                           showToast.success("GPX exported!");
//                         }}
//                         className="w-full px-3 py-2 text-left text-xs font-semibold text-orange-700 dark:text-orange-300 hover:bg-orange-50 dark:hover:bg-orange-900/20 flex items-center space-x-2"
//                       >
//                         <span>🗺️</span>
//                         <span>GPX</span>
//                       </button>
//                       <button
//                         onClick={() => {
//                           const measurementName =
//                             name || `Distance_Measurement_${Date.now()}`;
//                           const csvContent = exportElevationToCSV(
//                             elevationData,
//                             measurementName,
//                             totalDistance,
//                             highPoint?.elevation || 0,
//                             lowPoint?.elevation || 0,
//                             elevationGain,
//                             elevationLoss
//                           );
//                           downloadCSV(csvContent, `${measurementName}.csv`);
//                           showToast.success("CSV exported!");
//                         }}
//                         className="w-full px-3 py-2 text-left text-xs font-semibold text-green-700 dark:text-green-300 hover:bg-green-50 dark:hover:bg-green-900/20 flex items-center space-x-2"
//                       >
//                         <span>📊</span>
//                         <span>CSV</span>
//                       </button>
//                     </div>
//                   </div>
//                 )}

//                 {/* Hover Toggle */}
//                 {!isDrawerMinimized && (
//                   <button
//                     onClick={() => {
//                       const newState = !isHoverEnabled;
//                       setIsHoverEnabled(newState);
//                       if (!newState) {
//                         if (hoverMarker && hoverMarker.remove) {
//                           hoverMarker.remove();
//                           setHoverMarker(null);
//                         }
//                         if (hoverInfoWindow) hoverInfoWindow.close();
//                         setHoveredDataIndex(null);
//                       }
//                     }}
//                     className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-bold shadow-sm transition-all ${
//                       isHoverEnabled
//                         ? "bg-gradient-to-r from-amber-400 to-orange-500 text-white ring-2 ring-amber-300"
//                         : "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400 hover:bg-gray-300"
//                     }`}
//                     title={
//                       isHoverEnabled ? "Live preview ON" : "Live preview OFF"
//                     }
//                   >
//                     <svg
//                       className="w-3 h-3"
//                       viewBox="0 0 24 24"
//                       fill="currentColor"
//                     >
//                       <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
//                     </svg>
//                     <span>{isHoverEnabled ? "LIVE" : "OFF"}</span>
//                   </button>
//                 )}

//                 {/* Minimize/Maximize Button */}
//                 <button
//                   onClick={() => setIsDrawerMinimized(!isDrawerMinimized)}
//                   className="px-2 py-1 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded text-xs font-bold shadow-sm"
//                   title={isDrawerMinimized ? "Maximize" : "Minimize"}
//                 >
//                   <svg
//                     className="w-4 h-4"
//                     fill="none"
//                     stroke="currentColor"
//                     viewBox="0 0 24 24"
//                   >
//                     {isDrawerMinimized ? (
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         strokeWidth={2}
//                         d="M5 15l7-7 7 7"
//                       />
//                     ) : (
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         strokeWidth={2}
//                         d="M19 9l-7 7-7-7"
//                       />
//                     )}
//                   </svg>
//                 </button>

//                 {/* Close Button */}
//                 <button
//                   onClick={() => setShowElevationDrawer(false)}
//                   className="px-2 py-1 bg-red-500 hover:bg-red-600 text-white rounded text-xs font-bold shadow-sm"
//                   title="Close"
//                 >
//                   <svg
//                     className="w-4 h-4"
//                     fill="none"
//                     stroke="currentColor"
//                     viewBox="0 0 24 24"
//                   >
//                     <path
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       strokeWidth={2}
//                       d="M6 18L18 6M6 6l12 12"
//                     />
//                   </svg>
//                 </button>
//               </div>
//             </div>

//             {/* Graph Section */}
//             {!isDrawerMinimized && (
//               <div className="flex-1 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700 shadow-inner overflow-hidden">
//                 <Line data={chartData} options={chartOptions} ref={chartRef} />
//               </div>
//             )}
//           </div>
//         </div>
//       )}

//       {/* Fullscreen Elevation Graph Modal */}
//       {showFullGraph && elevationData.length > 0 && (
//         <div className="fixed inset-0 top-16 bg-black bg-opacity-95 flex items-center justify-center z-50 backdrop-blur-sm">
//           <div className="bg-white dark:bg-gray-800 w-full h-full p-8 flex flex-col">
//             <div className="flex items-center justify-between mb-6">
//               <div>
//                 <h3 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
//                   <svg
//                     className="w-8 h-8 mr-3 text-blue-600"
//                     fill="none"
//                     stroke="currentColor"
//                     viewBox="0 0 24 24"
//                   >
//                     <path
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       strokeWidth={2}
//                       d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
//                     />
//                   </svg>
//                   Distance Measurement - Elevation Profile
//                 </h3>
//                 <div className="flex items-center space-x-6 mt-2 text-sm text-gray-600 dark:text-gray-400">
//                   <span className="flex items-center">
//                     <svg
//                       className="w-4 h-4 mr-1 text-blue-600"
//                       fill="currentColor"
//                       viewBox="0 0 20 20"
//                     >
//                       <path
//                         fillRule="evenodd"
//                         d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
//                         clipRule="evenodd"
//                       />
//                     </svg>
//                     <strong className="mr-1">Distance:</strong>{" "}
//                     {formatDistance(totalDistance)}
//                   </span>
//                   <span className="flex items-center">
//                     <strong className="mr-1 text-green-600">⛰️ High:</strong>{" "}
//                     {highPoint ? formatElevation(highPoint.elevation) : "N/A"}
//                   </span>
//                   <span className="flex items-center">
//                     <strong className="mr-1 text-blue-600">🏞️ Low:</strong>{" "}
//                     {lowPoint ? formatElevation(lowPoint.elevation) : "N/A"}
//                   </span>
//                 </div>
//                 <div className="mt-3 space-y-1">
//                   <p className="text-sm text-amber-600 dark:text-amber-400 flex items-center font-semibold">
//                     <span className="inline-block w-2 h-2 bg-amber-500 rounded-full mr-2 animate-pulse"></span>
//                     Hover over graph to preview location on map
//                   </p>
//                   <p className="text-sm text-red-600 dark:text-red-400 flex items-center font-semibold">
//                     <span className="inline-block w-2 h-2 bg-red-500 rounded-full mr-2 animate-pulse"></span>
//                     Click on graph to pin location marker
//                   </p>
//                 </div>
//               </div>
//               <div className="flex items-center space-x-2">
//                 {/* Export Buttons */}
//                 <div className="flex items-center space-x-2 mr-4">
//                   <button
//                     onClick={() => {
//                       const measurementName =
//                         name || `Distance_Measurement_${Date.now()}`;
//                       const kmlContent = exportElevationToKML(
//                         elevationData,
//                         points,
//                         measurementName,
//                         totalDistance,
//                         highPoint?.elevation || 0,
//                         lowPoint?.elevation || 0,
//                         elevationGain,
//                         elevationLoss
//                       );
//                       downloadKML(kmlContent, measurementName);
//                       showToast.success("KML file downloaded successfully!");
//                     }}
//                     className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-4 py-2 rounded-lg transition-all flex items-center space-x-2 font-semibold shadow-md text-sm"
//                     title="Export to KML format"
//                   >
//                     <svg
//                       className="w-4 h-4"
//                       fill="none"
//                       stroke="currentColor"
//                       viewBox="0 0 24 24"
//                     >
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         strokeWidth={2}
//                         d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
//                       />
//                     </svg>
//                     <span>KML</span>
//                   </button>
//                   <button
//                     onClick={() => {
//                       const measurementName =
//                         name || `Distance_Measurement_${Date.now()}`;
//                       const gpxContent = exportElevationToGPX(
//                         elevationData,
//                         points,
//                         measurementName,
//                         totalDistance,
//                         highPoint?.elevation || 0,
//                         lowPoint?.elevation || 0,
//                         elevationGain,
//                         elevationLoss
//                       );
//                       downloadGPX(gpxContent, measurementName);
//                       showToast.success("GPX file downloaded successfully!");
//                     }}
//                     className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-4 py-2 rounded-lg transition-all flex items-center space-x-2 font-semibold shadow-md text-sm"
//                     title="Export to GPX format"
//                   >
//                     <svg
//                       className="w-4 h-4"
//                       fill="none"
//                       stroke="currentColor"
//                       viewBox="0 0 24 24"
//                     >
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         strokeWidth={2}
//                         d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
//                       />
//                     </svg>
//                     <span>GPX</span>
//                   </button>
//                   <button
//                     onClick={() => {
//                       const measurementName =
//                         name || `Distance_Measurement_${Date.now()}`;
//                       const csvContent = exportElevationToCSV(
//                         elevationData,
//                         measurementName,
//                         totalDistance,
//                         highPoint?.elevation || 0,
//                         lowPoint?.elevation || 0,
//                         elevationGain,
//                         elevationLoss
//                       );
//                       downloadCSV(csvContent, `${measurementName}.csv`);
//                       showToast.success("CSV file downloaded successfully!");
//                     }}
//                     className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-4 py-2 rounded-lg transition-all flex items-center space-x-2 font-semibold shadow-md text-sm"
//                     title="Export to CSV format"
//                   >
//                     <svg
//                       className="w-4 h-4"
//                       fill="none"
//                       stroke="currentColor"
//                       viewBox="0 0 24 24"
//                     >
//                       <path
//                         strokeLinecap="round"
//                         strokeLinejoin="round"
//                         strokeWidth={2}
//                         d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
//                       />
//                     </svg>
//                     <span>CSV</span>
//                   </button>
//                 </div>
//                 <button
//                   onClick={() => setShowFullGraph(false)}
//                   className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-3 rounded-xl transition-all flex items-center space-x-2 font-bold shadow-lg"
//                 >
//                   <svg
//                     className="w-5 h-5"
//                     fill="none"
//                     stroke="currentColor"
//                     viewBox="0 0 24 24"
//                   >
//                     <path
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                       strokeWidth={2}
//                       d="M6 18L18 6M6 6l12 12"
//                     />
//                   </svg>
//                   <span>Close</span>
//                 </button>
//               </div>
//             </div>

//             <div className="flex-1 min-h-0 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-2xl">
//               <Line
//                 data={chartData}
//                 options={{
//                   ...chartOptions,
//                   onClick: handleGraphClick,
//                   onHover: handleGraphHover
//                 }}
//               />
//             </div>

//             {/* Legend */}
//             <div className="mt-6 flex justify-center items-center space-x-8 text-sm flex-wrap gap-3">
//               {/* 🆕 Measurement Points Legend */}
//               <div className="flex items-center space-x-2 bg-purple-50 dark:bg-purple-900/20 px-4 py-2 rounded-lg border border-purple-200 dark:border-purple-800">
//                 <div
//                   className="w-5 h-5 bg-purple-600 border-2 border-white shadow-sm"
//                   style={{ transform: "rotate(45deg)" }}
//                 ></div>
//                 <span className="text-purple-700 dark:text-purple-300 font-semibold">
//                   Measurement Points (A, B, C, D)
//                 </span>
//               </div>
//               <div className="flex items-center space-x-2 bg-green-50 dark:bg-green-900/20 px-4 py-2 rounded-lg border border-green-200 dark:border-green-800">
//                 <div className="w-5 h-5 rounded-full bg-green-500 border-2 border-white shadow-sm"></div>
//                 <span className="text-green-700 dark:text-green-300 font-semibold">
//                   Highest Point
//                 </span>
//               </div>
//               <div className="flex items-center space-x-2 bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-lg border border-blue-200 dark:border-blue-800">
//                 <div className="w-5 h-5 rounded-full bg-blue-500 border-2 border-white shadow-sm"></div>
//                 <span className="text-blue-700 dark:text-blue-300 font-semibold">
//                   Lowest Point
//                 </span>
//               </div>
//               <div className="flex items-center space-x-2 bg-amber-50 dark:bg-amber-900/20 px-4 py-2 rounded-lg border border-amber-200 dark:border-amber-800">
//                 <svg
//                   className="w-5 h-5"
//                   viewBox="0 0 24 24"
//                   fill="#f59e0b"
//                   stroke="white"
//                   strokeWidth="2"
//                 >
//                   <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
//                 </svg>
//                 <span className="text-amber-700 dark:text-amber-300 font-semibold">
//                   Hover Point
//                 </span>
//               </div>
//               <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-lg border border-red-200 dark:border-red-800">
//                 <svg
//                   className="w-6 h-6"
//                   viewBox="0 0 24 24"
//                   fill="#ef4444"
//                   stroke="white"
//                   strokeWidth="2"
//                 >
//                   <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
//                 </svg>
//                 <span className="text-red-700 dark:text-red-300 font-semibold">
//                   Pinned Point (Click)
//                 </span>
//               </div>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* 3D Tilted View Panel */}
//       {showRealView && realViewLocation && map && (
//         <div className="fixed bottom-4 right-4 w-[500px] bg-white dark:bg-gray-800 rounded-lg shadow-2xl border-2 border-purple-500 overflow-hidden z-50">
//           {/* Header */}
//           <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-4 py-3 flex items-center justify-between">
//             <div className="flex items-center space-x-2">
//               <svg
//                 className="w-5 h-5 text-white"
//                 fill="none"
//                 stroke="currentColor"
//                 viewBox="0 0 24 24"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   strokeWidth={2}
//                   d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
//                 />
//               </svg>
//               <h3 className="text-white font-bold text-sm">
//                 3D View - Point {realViewLocation.label}
//               </h3>
//             </div>
//             <button
//               onClick={() => {
//                 // Reset map view to default
//                 if (map) {
//                   map.setPitch(0);
//                   map.setBearing(0);
//                 }
//                 setShowRealView(false);
//                 setRealViewLocation(null);
//               }}
//               className="text-white hover:bg-purple-700 p-1 rounded transition-colors"
//               title="Close 3D View"
//             >
//               <svg
//                 className="w-5 h-5"
//                 fill="none"
//                 stroke="currentColor"
//                 viewBox="0 0 24 24"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   strokeWidth={2}
//                   d="M6 18L18 6M6 6l12 12"
//                 />
//               </svg>
//             </button>
//           </div>

//           {/* Content */}
//           <div className="p-4">
//             {/* Location Info */}
//             <div className="bg-gray-100 dark:bg-gray-700 px-3 py-2 rounded-lg mb-3 text-xs text-gray-700 dark:text-gray-300">
//               <div className="flex items-center justify-between">
//                 <div>
//                   <strong>Latitude:</strong> {realViewLocation.lat.toFixed(6)}
//                 </div>
//                 <div>
//                   <strong>Longitude:</strong> {realViewLocation.lng.toFixed(6)}
//                 </div>
//               </div>
//             </div>

//             {/* 3D View Info */}
//             <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
//               <div className="flex items-start space-x-3">
//                 <svg
//                   className="w-8 h-8 text-purple-500 flex-shrink-0 mt-1"
//                   fill="none"
//                   stroke="currentColor"
//                   viewBox="0 0 24 24"
//                 >
//                   <path
//                     strokeLinecap="round"
//                     strokeLinejoin="round"
//                     strokeWidth={2}
//                     d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
//                   />
//                 </svg>
//                 <div>
//                   <h4 className="text-sm font-bold text-purple-800 dark:text-purple-300 mb-2">
//                     3D Tilted View Active
//                   </h4>
//                   <p className="text-xs text-purple-700 dark:text-purple-400 mb-3">
//                     The map has been tilted to 60° and centered on Point{" "}
//                     {realViewLocation.label}. All measurement points and
//                     polylines are visible in 3D perspective.
//                   </p>
//                   <div className="space-y-1 text-xs text-purple-600 dark:text-purple-400">
//                     <div className="flex items-center space-x-2">
//                       <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
//                       <span>
//                         <strong>Pitch:</strong> 60° (tilted view)
//                       </span>
//                     </div>
//                     <div className="flex items-center space-x-2">
//                       <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
//                       <span>
//                         <strong>Zoom:</strong> Level 18 (detailed)
//                       </span>
//                     </div>
//                     <div className="flex items-center space-x-2">
//                       <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
//                       <span>
//                         <strong>Bearing:</strong> 0° (north-up)
//                       </span>
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* Control Buttons */}
//             <div className="mt-3 grid grid-cols-2 gap-2">
//               <button
//                 onClick={() => {
//                   if (map) {
//                     map.setPitch(0);
//                     showToast(toastMessages.success("Pitch reset to 0°"));
//                   }
//                 }}
//                 className="px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded text-xs font-semibold text-gray-700 dark:text-gray-300 transition-colors"
//               >
//                 Reset Pitch
//               </button>
//               <button
//                 onClick={() => {
//                   if (map) {
//                     const currentBearing = map.getBearing() || 0;
//                     map.setBearing(currentBearing + 90);
//                     showToast(toastMessages.success("Rotated 90°"));
//                   }
//                 }}
//                 className="px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded text-xs font-semibold text-gray-700 dark:text-gray-300 transition-colors"
//               >
//                 Rotate 90°
//               </button>
//             </div>

//             {/* Measurement Info */}
//             {points.length > 0 && (
//               <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
//                 <div className="text-xs text-blue-800 dark:text-blue-300">
//                   <strong>Active Measurements:</strong>
//                   <div className="mt-1 space-y-1">
//                     <div>{points.length} measurement points visible</div>
//                     {totalDistance > 0 && (
//                       <div>
//                         Total distance: {formatDistanceUtil(totalDistance)}
//                       </div>
//                     )}
//                   </div>
//                 </div>
//               </div>
//             )}
//           </div>
//         </div>
//       )}
//     </>
//   );
// };

// export default DistanceMeasurementTool;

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
import type {
  DistanceMeasurement,
  SegmentElevation
} from "../../types/gisTools.types";
import {
  isPointInsideIndia,
  showOutsideIndiaWarning
} from "../../utils/indiaBoundaryCheck";
import { isPointInAssignedRegion } from "../../utils/regionMapping";
import NotificationDialog from "../common/NotificationDialog";
import { trackToolUsage } from "../../services/analyticsService";
import { useAppSelector } from "../../store";
import { distanceMeasurementService } from "../../services/gisToolsService";
import { showToast, toastMessages } from "../../utils/toast";
import * as apiService from "../../services/apiService";
import {
  mapMeasurementPointsToElevationData,
  calculateSegmentElevationStats,
  formatElevation,
  formatDistance as formatDistanceUtil,
  calculateHaversineDistance,
  getGradeColor,
  exportElevationToCSV,
  exportSegmentStatsToCSV,
  downloadCSV,
  validateElevationData,
  exportElevationToKML,
  exportElevationToGPX,
  downloadKML,
  downloadGPX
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

// Extend window interface for Mappls API
declare global {
  interface Window {
    mappls: any;
  }
}

interface DistanceMeasurementToolProps {
  map: any | null;
  onSave?: (measurement: DistanceMeasurement) => void;
  onClose?: () => void;
}

/**
 * Distance Measurement Tool - Mappls Maps Version with 3D View
 * Features:
 * - Multi-point distance measurement with real-time labels
 * - Elevation profile integration
 * - 3D View with tilted perspective
 * - Export to various formats (KML, GPX, CSV)
 */
const DistanceMeasurementTool: React.FC<DistanceMeasurementToolProps> = ({
  map,
  onSave,
  onClose
}) => {
  const { user } = useAppSelector((state) => state.auth);
  const [startTime] = useState<number>(Date.now());
  const [points, setPoints] = useState<
    Array<{ lat: number; lng: number; label: string }>
  >([]);
  const [markers, setMarkers] = useState<any[]>([]);
  const [polyline, setPolyline] = useState<any | null>(null);
  const [distanceLabels, setDistanceLabels] = useState<any[]>([]);
  const [totalDistance, setTotalDistance] = useState<number>(0);
  const [segments, setSegments] = useState<
    Array<{ distance: number; from: string; to: string }>
  >([]);
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");

  // 🆕 3D View States (replacing Street View)
  const [view3DEnabled, setView3DEnabled] = useState<boolean>(false);
  const [show3DView, setShow3DView] = useState<boolean>(false);
  const [view3DLocation, setView3DLocation] = useState<{
    lat: number;
    lng: number;
    label: string;
  } | null>(null);
  const [currentPitch, setCurrentPitch] = useState<number>(0);
  const [currentBearing, setCurrentBearing] = useState<number>(0);
  const [current3DPointIndex, setCurrent3DPointIndex] = useState<number | null>(
    null
  );

  // 🆕 Edit mode state
  const [isEditMode, setIsEditMode] = useState<boolean>(false);

  const [showSaveDialog, setShowSaveDialog] = useState<boolean>(false);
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

  // Elevation states
  const [elevationData, setElevationData] = useState<any[]>([]);
  const [highPoint, setHighPoint] = useState<any>(null);
  const [lowPoint, setLowPoint] = useState<any>(null);
  const [elevationGain, setElevationGain] = useState<number>(0);
  const [elevationLoss, setElevationLoss] = useState<number>(0);
  const [loadingElevation, setLoadingElevation] = useState<boolean>(false);
  const [showElevationGraph, setShowElevationGraph] = useState<boolean>(false);
  const [showElevationDrawer, setShowElevationDrawer] =
    useState<boolean>(false);
  const [isDrawerMinimized, setIsDrawerMinimized] = useState<boolean>(false);
  const [showFullGraph, setShowFullGraph] = useState<boolean>(false);
  const [highPointMarker, setHighPointMarker] = useState<any | null>(null);
  const [lowPointMarker, setLowPointMarker] = useState<any | null>(null);
  const [hoverMarker, setHoverMarker] = useState<any | null>(null);
  const [hoveredDataIndex, setHoveredDataIndex] = useState<number | null>(null);
  const [hoverInfoWindow, setHoverInfoWindow] = useState<any | null>(null);
  const [isHoverEnabled, setIsHoverEnabled] = useState<boolean>(true);
  const [pinnedMarker, setPinnedMarker] = useState<any | null>(null);
  const [pinnedInfoWindow, setPinnedInfoWindow] = useState<any | null>(null);
  const [isToolboxCollapsed, setIsToolboxCollapsed] = useState<boolean>(false);
  const elevatorRef = useRef<any | null>(null);
  const chartRef = useRef<any>(null);
  const polylineRef = useRef<any | null>(null);
  const distanceLabelsRef = useRef<any[]>([]);
  const markersRef = useRef<any[]>([]);

  // Point-to-elevation mapping and segment statistics
  const [pointToElevationIndexMap, setPointToElevationIndexMap] = useState<
    Map<string, number>
  >(new Map());
  const [segmentElevationStats, setSegmentElevationStats] = useState<
    SegmentElevation[]
  >([]);
  const [showElevationPrompt, setShowElevationPrompt] =
    useState<boolean>(false);

  // Initialize click listener
  useEffect(() => {
    if (!map) {
      console.warn("⚠️ Map not initialized for click listener");
      return;
    }

    console.log("✅ Setting up map click listener");

    const clickHandler = (e: any) => {
      if (show3DView) return;

      console.log("🖱️ Map clicked:", e);

      if (e.lngLat) {
        const lat = e.lngLat.lat;
        const lng = e.lngLat.lng;
        console.log("📍 Coordinates:", { lat, lng });
        addPoint(lat, lng);
      } else if (e.latlng) {
        console.log("📍 LatLng (Leaflet):", e.latlng);
        addPoint(e.latlng.lat, e.latlng.lng);
      } else {
        console.error("❌ No coordinates in click event", e);
      }
    };

    map.on("click", clickHandler);
    console.log("✅ Click listener registered");

    return () => {
      console.log("🧹 Removing click listener");
      map.off("click", clickHandler);
    };
  }, [map, points, show3DView]);

  // Update polyline when points change
  useEffect(() => {
    if (!map) return;

    // Remove existing polyline using ref
    if (polylineRef.current) {
      try {
        // Try multiple removal methods to ensure polyline is removed
        if (polylineRef.current.setMap) {
          polylineRef.current.setMap(null);
        }
        if (polylineRef.current.remove) {
          polylineRef.current.remove();
        }
      } catch (e) {
        console.warn("Error removing polyline in useEffect:", e);
      }
      polylineRef.current = null;
      setPolyline(null);
    }

    // Remove existing distance labels using ref
    distanceLabelsRef.current.forEach((label) => {
      if (label && label.remove) {
        try {
          label.remove();
        } catch (e) {
          console.warn("Error removing label in useEffect:", e);
        }
      }
    });
    distanceLabelsRef.current = [];
    setDistanceLabels([]);

    if (points.length >= 2 && window.mappls) {
      const pathCoordinates = points.map((p) => ({ lat: p.lat, lng: p.lng }));
      const newPolyline = new window.mappls.Polyline({
        map: map,
        path: pathCoordinates,
        strokeColor: "#FF0000",
        strokeWeight: 6,
        strokeOpacity: 1.0
      });
      polylineRef.current = newPolyline;
      setPolyline(newPolyline);
      calculateDistancesWithLabels();

      if (
        elevationData.length === 0 &&
        !loadingElevation &&
        !showElevationPrompt
      ) {
        setTimeout(() => {
          setShowElevationPrompt(true);
        }, 500);
      }
    } else {
      polylineRef.current = null;
      setPolyline(null);
      setTotalDistance(0);
      setSegments([]);
      setShowElevationPrompt(false);
    }
  }, [points, map]);

  // 🆕 Update marker draggability when edit mode changes
  useEffect(() => {
    if (!window.mappls) return;

    markers.forEach((marker) => {
      if (marker && marker.setDraggable) {
        marker.setDraggable(isEditMode);
      }
    });

    if (isEditMode) {
      showToast.info("✏️ Edit mode enabled - Drag markers to reposition");
    } else {
      showToast.info("🔒 Edit mode disabled - Points are locked");
    }
  }, [isEditMode, markers]);

  // 🆕 Keyboard shortcuts for 3D View navigation
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!view3DEnabled || current3DPointIndex === null || !show3DView) return;

      switch (e.key) {
        case "ArrowRight":
        case "n":
        case "N":
          e.preventDefault();
          navigateToNext3DPoint();
          break;
        case "ArrowLeft":
        case "p":
        case "P":
          e.preventDefault();
          navigateToPrevious3DPoint();
          break;
        case "Escape":
          e.preventDefault();
          exit3DView();
          break;
      }
    };
    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [view3DEnabled, current3DPointIndex, points, map, show3DView]);

  // Enhanced marker creation
  const addPoint = async (lat: number, lng: number) => {
    console.log("🎯 Click detected:", { lat, lng });

    try {
      if (isPointInsideIndia && !isPointInsideIndia(lat, lng)) {
        console.warn("⚠️ Point outside India boundary");
        showOutsideIndiaWarning();
        return;
      }
    } catch (error) {
      console.log("ℹ️ Boundary check skipped (not loaded)");
    }

    try {
      const regionCheck = await isPointInAssignedRegion(lat, lng, user);
      if (!regionCheck.allowed) {
        console.warn("⚠️ Region access denied:", regionCheck.message);
        showToast.error(
          regionCheck.message || "You don't have access to this region"
        );
        return; // BLOCK: Stop execution - don't add point
      }
    } catch (error) {
      console.error("ℹ️ Region check failed:", error);
      showToast.error("Unable to verify region access. Please try again.");
      return; // BLOCK: Stop execution on error
    }

    const pointIndex = points.length;
    const label = String.fromCharCode(65 + pointIndex);
    const newPoint = { lat, lng, label };

    console.log("✅ Adding point:", newPoint);
    setPoints((prev) => [...prev, newPoint]);

    if (map && window.mappls) {
      console.log("📍 Creating Mappls marker at:", { lat, lng, label });

      try {
        const marker = new window.mappls.Marker({
          position: { lat, lng },
          map: map,
          title: `Point ${label}`,
          draggable: isEditMode, // 🆕 Only draggable in edit mode
          html: `
          <div class="gm-marker-wrapper" style="position: relative; cursor: pointer;">
            <svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
              <defs>
                <linearGradient id="pinGradient${pointIndex}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#EA4335;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#C5221F;stop-opacity:1" />
                </linearGradient>
              </defs>
              <path d="M16 0C9.373 0 4 5.373 4 12c0 8.5 12 30 12 30s12-21.5 12-30c0-6.627-5.373-12-12-12z" 
                    fill="url(#pinGradient${pointIndex})" 
                    stroke="white" 
                    stroke-width="1.5"/>
              <circle cx="16" cy="12" r="8" fill="white"/>
            </svg>
            <div style="
              position: absolute;
              top: 4px;
              left: 50%;
              transform: translateX(-50%);
              font-size: 14px;
              font-weight: 700;
              color: #C5221F;
              font-family: 'Roboto', Arial, sans-serif;
              user-select: none;
              pointer-events: none;
            ">${label}</div>
          </div>
          <style>
            .gm-marker-wrapper:hover svg {
              filter: drop-shadow(0 4px 8px rgba(0,0,0,0.4));
              transform: scale(1.1);
              transition: all 0.2s ease;
            }
            .gm-marker-wrapper:active svg {
              transform: scale(0.95);
            }
          </style>
        `
        });

        marker.addListener("dragend", () => {
          const newPos = marker.getPosition();
          if (newPos) {
            updatePoint(pointIndex, newPos.lat, newPos.lng);
            showToast.success(`Point ${label} repositioned`);
          }
        });

        marker.addListener("click", () => {
          const popupContent = `
          <div style="padding: 12px; font-family: 'Roboto', Arial, sans-serif; min-width: 200px;">
            <div style="font-size: 16px; font-weight: 500; color: #202124; margin-bottom: 8px;">
              Point ${label}
            </div>
            <div style="font-size: 13px; color: #5f6368; margin-bottom: 4px;">
              ${lat.toFixed(6)}, ${lng.toFixed(6)}
            </div>
            ${
              view3DEnabled
                ? `
            <button 
              onclick="window.activate3DViewForPoint(${pointIndex})"
              style="
                margin-top: 8px;
                width: 100%;
                padding: 8px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border: none;
                border-radius: 6px;
                font-weight: 600;
                font-size: 12px;
                cursor: pointer;
                transition: all 0.2s;
              "
              onmouseover="this.style.transform='scale(1.05)'"
              onmouseout="this.style.transform='scale(1)'"
            >
              🌐 View in 3D
            </button>
            `
                : ""
            }
            <div style="font-size: 12px; color: #80868b; margin-top: 8px; padding-top: 8px; border-top: 1px solid #e8eaed;">
              ${
                isEditMode
                  ? "✏️ Edit mode: Drag to reposition"
                  : "🔒 Locked (Enable edit mode to move)"
              }
            </div>
          </div>
        `;

          marker.setPopup({ content: popupContent, maxWidth: 280 });
          marker.openPopup();
        });

        console.log("✅ Marker created successfully:", label);
        setMarkers((prev) => {
          const newMarkers = [...prev, marker];
          markersRef.current = newMarkers;
          return newMarkers;
        });
      } catch (error) {
        console.error("❌ Error creating marker:", error);
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        showToast.error("Failed to create marker: " + errorMessage);
      }
    } else {
      console.error("❌ Mappls SDK not loaded");
      showToast.error("Map SDK not loaded");
    }
  };

  const updatePoint = (index: number, lat: number, lng: number) => {
    setPoints((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], lat, lng };
      return updated;
    });
  };

  const undoLastPoint = () => {
    if (points.length === 0) return;

    // Remove last marker using ref
    const lastMarker = markersRef.current[markersRef.current.length - 1];
    if (lastMarker && lastMarker.remove) {
      try {
        lastMarker.remove();
      } catch (e) {
        console.warn("Error removing marker in undo:", e);
      }
    }

    // Update markers ref
    markersRef.current = markersRef.current.slice(0, -1);

    // Update points and markers state - this will trigger the useEffect to redraw polyline and labels
    setPoints((prev) => prev.slice(0, -1));
    setMarkers((prev) => prev.slice(0, -1));

    showToast.success("Last point removed");
  };

  const calculateHaversineDistance = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number => {
    const R = 6371000;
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

  const calculateDistancesWithLabels = () => {
    if (points.length < 2) {
      setTotalDistance(0);
      setSegments([]);
      return;
    }

    let total = 0;
    const newSegments: Array<{ distance: number; from: string; to: string }> =
      [];
    const newLabels: any[] = [];

    for (let i = 0; i < points.length - 1; i++) {
      const distance = calculateHaversineDistance(
        points[i].lat,
        points[i].lng,
        points[i + 1].lat,
        points[i + 1].lng
      );

      newSegments.push({
        distance,
        from: points[i].label,
        to: points[i + 1].label
      });

      const midLat = (points[i].lat + points[i + 1].lat) / 2;
      const midLng = (points[i].lng + points[i + 1].lng) / 2;

      if (window.mappls) {
        const distanceText = formatDistance(distance);

        const labelMarker = new window.mappls.Marker({
          position: { lat: midLat, lng: midLng },
          map: map,
          html: `
          <div class="gm-distance-label" style="
            color: #202124;
            font-family: 'Roboto', Arial, sans-serif;
            font-size: 14px;
            font-weight: 700;
            padding: 4px 8px;
            white-space: nowrap;
            cursor: pointer;
            user-select: none;
            text-shadow: 
              -1px -1px 0 #fff,
              1px -1px 0 #fff,
              -1px 1px 0 #fff,
              1px 1px 0 #fff,
              0 0 3px rgba(255,255,255,0.8);
            transition: all 0.2s ease;
          ">${distanceText}</div>
          <style>
            .gm-distance-label:hover {
              transform: scale(1.1);
              text-shadow: 
                -1.5px -1.5px 0 #fff,
                1.5px -1.5px 0 #fff,
                -1.5px 1.5px 0 #fff,
                1.5px 1.5px 0 #fff,
                0 0 5px rgba(255,255,255,1);
            }
          </style>
        `
        });

        labelMarker.addListener("click", () => {
          const popupContent = `
          <div style="padding: 12px; font-family: 'Roboto', Arial, sans-serif; min-width: 200px;">
            <div style="font-size: 14px; font-weight: 500; color: #202124; margin-bottom: 8px;">
              ${points[i].label} → ${points[i + 1].label}
            </div>
            <div style="font-size: 16px; font-weight: 500; color: #1a73e8; margin-bottom: 8px;">
              ${distanceText}
            </div>
            <div style="font-size: 12px; color: #5f6368;">
              Segment ${i + 1} of ${points.length - 1}
            </div>
          </div>
        `;

          labelMarker.setPopup({ content: popupContent, maxWidth: 280 });
          labelMarker.openPopup();
        });

        newLabels.push(labelMarker);
      }
      total += distance;
    }

    setTotalDistance(total);
    setSegments(newSegments);
    setDistanceLabels(newLabels);
    distanceLabelsRef.current = newLabels;
  };

  const fetchElevationForPoints = async () => {
    if (points.length < 2) {
      showToast.error("Need at least 2 points to fetch elevation data");
      return;
    }

    setLoadingElevation(true);
    setShowElevationPrompt(false);

    try {
      const minSamples = points.length * 2;
      const samples = Math.max(minSamples, 50);

      if (totalDistance < 10) {
        showToast.warning(
          "Distance may be too short for accurate elevation profiling"
        );
      }

      console.log(
        `📊 Fetching elevation for ${points.length} points with ${samples} samples...`
      );

      const response = await apiService.calculateElevation(
        points.map((p) => ({ lat: p.lat, lng: p.lng })),
        samples
      );

      if (response.success && response.data) {
        const { results, statistics } = response.data;

        if (results.length < points.length) {
          showToast.error(
            `Insufficient elevation data: got ${results.length} samples for ${points.length} points`
          );
          setLoadingElevation(false);
          return;
        }

        const validResults = results.filter((r: any) => r.elevation != null);
        if (validResults.length < results.length * 0.9) {
          showToast.warning("Some elevation data may be inaccurate or missing");
        }

        processElevationData(results);
        setShowElevationGraph(true);
        setShowElevationDrawer(true);
        setIsDrawerMinimized(false);
        showToast.success("📊 Elevation profile generated successfully!");
      } else {
        console.error("Elevation request failed:", response.error);
        showToast.error(response.error || "Failed to fetch elevation data");
      }

      setLoadingElevation(false);
    } catch (error) {
      console.error("Error fetching elevation:", error);
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      showToast.error(`Error: ${errorMsg}`);
      setLoadingElevation(false);
    }
  };

  const processElevationData = (results: any[]) => {
    const processedData = results.map((result, index) => {
      const distanceFromStart = (totalDistance / results.length) * index;
      return {
        elevation: result.elevation,
        resolution: result.resolution || 0,
        location: {
          lat: result.location?.lat || result.location?.lat?.() || 0,
          lng: result.location?.lng || result.location?.lng?.() || 0
        },
        distance: distanceFromStart
      };
    });

    setElevationData(processedData);

    const mapping = mapMeasurementPointsToElevationData(points, processedData);
    setPointToElevationIndexMap(mapping);

    const segmentStats = calculateSegmentElevationStats(
      points,
      processedData,
      mapping,
      segments
    );
    setSegmentElevationStats(segmentStats);

    const validation = validateElevationData(processedData);
    if (!validation.valid && validation.warnings.length > 0) {
      console.warn("Elevation data quality warnings:", validation.warnings);
    }

    let high = processedData[0];
    let low = processedData[0];
    processedData.forEach((point) => {
      if (point.elevation > high.elevation) high = point;
      if (point.elevation < low.elevation) low = point;
    });

    setHighPoint(high);
    setLowPoint(low);

    if (map && window.mappls) {
      if (highPointMarker && highPointMarker.remove) {
        highPointMarker.remove();
      }
      if (lowPointMarker && lowPointMarker.remove) {
        lowPointMarker.remove();
      }

      const highMarker = new window.mappls.Marker({
        position: { lat: high.location.lat, lng: high.location.lng },
        map: map,
        title: `High Point: ${high.elevation.toFixed(2)}m`,
        html: `<div style="
          width: 32px;
          height: 32px;
          background-color: #10b981;
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          font-weight: bold;
          color: white;
        ">H</div>`
      });

      const highPopupContent = `<div style="padding: 10px; font-family: system-ui;">
        <div style="color: #10b981; font-weight: bold; font-size: 14px; margin-bottom: 4px;">⛰️ HIGHEST POINT</div>
        <div style="font-size: 16px; font-weight: bold; margin-bottom: 4px;">${high.elevation.toFixed(
          1
        )} m</div>
        <div style="color: #666; font-size: 12px;">${formatDistance(
          high.distance
        )} from start</div>
      </div>`;

      highMarker.setPopup({ content: highPopupContent, maxWidth: 300 });
      highMarker.addListener("click", () => {
        highMarker.openPopup();
      });

      const lowMarker = new window.mappls.Marker({
        position: { lat: low.location.lat, lng: low.location.lng },
        map: map,
        title: `Low Point: ${low.elevation.toFixed(2)}m`,
        html: `<div style="
          width: 32px;
          height: 32px;
          background-color: #3b82f6;
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          font-weight: bold;
          color: white;
        ">L</div>`
      });

      const lowPopupContent = `<div style="padding: 10px; font-family: system-ui;">
        <div style="color: #3b82f6; font-weight: bold; font-size: 14px; margin-bottom: 4px;">🏞️ LOWEST POINT</div>
        <div style="font-size: 16px; font-weight: bold; margin-bottom: 4px;">${low.elevation.toFixed(
          1
        )} m</div>
        <div style="color: #666; font-size: 12px;">${formatDistance(
          low.distance
        )} from start</div>
      </div>`;

      lowMarker.setPopup({ content: lowPopupContent, maxWidth: 300 });
      lowMarker.addListener("click", () => {
        lowMarker.openPopup();
      });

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
  };

  const handleGraphHover = (event: any, chartElements: any[]) => {
    if (!map || !hoverMarker || !hoverInfoWindow || elevationData.length === 0)
      return;
    if (!isHoverEnabled) return;

    if (chartElements.length > 0) {
      const dataIndex = chartElements[0].index;
      const dataPoint = elevationData[dataIndex];

      if (dataPoint) {
        setHoveredDataIndex(dataIndex);

        const position = {
          lat: dataPoint.location.lat,
          lng: dataPoint.location.lng
        };

        hoverMarker.setPosition(position);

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

        hoverInfoWindow.setContent(content);
        hoverInfoWindow.open(map, hoverMarker);
      }
    } else {
      if (hoverMarker && hoverMarker.remove) {
        hoverMarker.remove();
        setHoverMarker(null);
      }
      hoverInfoWindow.close();
      setHoveredDataIndex(null);
    }
  };

  const handleGraphClick = (event: any, chartElements: any[]) => {
    if (!map || elevationData.length === 0 || !window.mappls) return;

    if (chartElements.length > 0) {
      const dataIndex = chartElements[0].index;
      const dataPoint = elevationData[dataIndex];

      if (dataPoint) {
        const position = {
          lat: dataPoint.location.lat,
          lng: dataPoint.location.lng
        };

        let currentMarker = pinnedMarker;
        if (!currentMarker) {
          currentMarker = new window.mappls.Marker({
            position: position,
            map: map,
            html: `<div style="
              width: 28px;
              height: 28px;
              background-color: #ef4444;
              border: 2px solid white;
              border-radius: 50%;
              box-shadow: 0 2px 6px rgba(0,0,0,0.3);
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 16px;
            ">📍</div>`
          });
          setPinnedMarker(currentMarker);
        } else {
          currentMarker.setPosition(position);
          if (!currentMarker.getMap()) {
            currentMarker.setMap(map);
          }
        }

        const minElev = lowPoint?.elevation;
        const maxElev = highPoint?.elevation;
        const elevationDiff =
          minElev !== undefined ? dataPoint.elevation - minElev : 0;
        const elevationFromMax =
          maxElev !== undefined ? maxElev - dataPoint.elevation : 0;

        const content = `<div style="padding: 14px; min-width: 220px; font-family: system-ui; background: linear-gradient(to bottom, #f0fdf4 0%, #ffffff 100%);">
          <div style="color: #10b981; font-weight: bold; font-size: 15px; margin-bottom: 10px; display: flex; align-items: center; border-bottom: 2px solid #10b981; padding-bottom: 8px;">
            <span style="font-size: 20px; margin-right: 8px;">📍</span> Elevation Point
          </div>
          <div style="font-size: 18px; font-weight: bold; margin-bottom: 6px; color: #059669; display: flex; align-items: center;">
            <span style="font-size: 24px; margin-right: 6px;">⛰️</span> ${dataPoint.elevation.toFixed(
              1
            )} m
          </div>
          <div style="color: #666; font-size: 13px; margin-bottom: 4px; display: flex; align-items: center;">
            <span style="margin-right: 6px;">📏</span> Distance: ${formatDistance(
              dataPoint.distance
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
          <div style="color: #999; font-size: 11px; border-top: 1px solid #e5e7eb; padding-top: 8px; margin-top: 8px; display: flex; align-items: center;">
            <span style="margin-right: 4px;">📌</span> ${dataPoint.location.lat.toFixed(
              6
            )}, ${dataPoint.location.lng.toFixed(6)}
          </div>
          <div style="color: #10b981; font-size: 10px; margin-top: 10px; font-style: italic; text-align: center; background: #f0fdf4; padding: 6px; border-radius: 4px;">
            💡 Click chart again to move pin
          </div>
        </div>`;

        currentMarker.setPopup({ content: content, maxWidth: 300 });
        currentMarker.openPopup();

        map.panTo([position.lat, position.lng]);
      }
    }
  };

  const formatElevation = (meters: number): string => {
    return `${meters.toFixed(1)} m`;
  };

  const clearAll = () => {
    // Remove all markers using ref
    markersRef.current.forEach((marker) => {
      if (marker && marker.remove) {
        try {
          marker.remove();
        } catch (e) {
          console.warn("Error removing marker:", e);
        }
      }
    });
    markersRef.current = [];

    // Remove polyline using ref
    if (polylineRef.current) {
      try {
        if (polylineRef.current.setMap) polylineRef.current.setMap(null);
        if (polylineRef.current.remove) polylineRef.current.remove();
      } catch (e) {
        console.warn("Error removing polyline:", e);
      }
      polylineRef.current = null;
    }

    // Remove distance labels using ref
    distanceLabelsRef.current.forEach((label) => {
      if (label && label.remove) {
        try {
          label.remove();
        } catch (e) {
          console.warn("Error removing label:", e);
        }
      }
    });
    distanceLabelsRef.current = [];

    // Remove elevation markers
    if (highPointMarker) {
      try {
        if (highPointMarker.remove) highPointMarker.remove();
      } catch (e) {
        console.warn("Error removing highPointMarker:", e);
      }
    }
    if (lowPointMarker) {
      try {
        if (lowPointMarker.remove) lowPointMarker.remove();
      } catch (e) {
        console.warn("Error removing lowPointMarker:", e);
      }
    }
    if (hoverMarker) {
      try {
        if (hoverMarker.remove) hoverMarker.remove();
      } catch (e) {
        console.warn("Error removing hoverMarker:", e);
      }
    }
    if (hoverInfoWindow) {
      try {
        hoverInfoWindow.close();
      } catch (e) {
        console.warn("Error closing hoverInfoWindow:", e);
      }
    }
    if (pinnedMarker) {
      try {
        if (pinnedMarker.remove) pinnedMarker.remove();
      } catch (e) {
        console.warn("Error removing pinnedMarker:", e);
      }
    }
    if (pinnedInfoWindow) {
      try {
        pinnedInfoWindow.close();
      } catch (e) {
        console.warn("Error closing pinnedInfoWindow:", e);
      }
    }

    // Clear all state
    setPoints([]);
    setMarkers([]);
    setPolyline(null);
    setDistanceLabels([]);
    setTotalDistance(0);
    setSegments([]);
    setElevationData([]);
    setHighPoint(null);
    setLowPoint(null);
    setHighPointMarker(null);
    setLowPointMarker(null);
    setHoveredDataIndex(null);
    setElevationGain(0);
    setElevationLoss(0);
    setShowElevationGraph(false);
    setShowElevationDrawer(false);
    setShowFullGraph(false);

    exit3DView();
  };

  const handleSave = async () => {
    if (points.length < 2) {
      showToast.warning("Please add at least 2 points to measure distance");
      return;
    }
    if (!name.trim()) {
      showToast.warning("Please enter a name for this measurement");
      return;
    }

    const measurement: DistanceMeasurement = {
      id: `dist_${Date.now()}`,
      name: name.trim(),
      points,
      totalDistance,
      segments,
      createdAt: new Date(),
      updatedAt: new Date(),
      streetViewEnabled: view3DEnabled,
      color: "#FF0000",
      description: description.trim() || undefined
    };

    if (onSave) onSave(measurement);

    setSaving(true);
    try {
      const savedMeasurement = await distanceMeasurementService.create({
        measurement_name: name.trim(),
        points: points,
        total_distance: totalDistance,
        unit: "meters",
        notes: description.trim(),
        elevation_data: elevationData.length > 0 ? elevationData : undefined,
        min_elevation: lowPoint ? lowPoint.elevation : undefined,
        max_elevation: highPoint ? highPoint.elevation : undefined,
        elevation_gain: elevationGain > 0 ? elevationGain : undefined,
        elevation_loss: elevationLoss > 0 ? elevationLoss : undefined
      });

      if (savedMeasurement) {
        const duration = Math.round((Date.now() - startTime) / 1000);
        trackToolUsage({
          toolName: "distance-measurement",
          userId: user?.id || "guest",
          userName: user?.name || "Guest User",
          duration
        });
        showToast.success("Distance measurement saved with elevation data!");
        clearAll();
        setShowSaveDialog(false);
        setName("");
        setDescription("");
      }
    } catch (error) {
      showToast.error("Failed to save measurement.");
    } finally {
      setSaving(false);
    }
  };

  const formatDistance = (meters: number): string => {
    return meters < 1000
      ? `${meters.toFixed(2)} m`
      : `${(meters / 1000).toFixed(2)} km`;
  };

  // 🆕 3D VIEW FUNCTIONS

  useEffect(() => {
    (window as any).activate3DViewForPoint = (pointIndex: number) => {
      if (points[pointIndex]) {
        const point = points[pointIndex];
        activate3DView(point.lat, point.lng, point.label, pointIndex);
      }
    };

    return () => {
      delete (window as any).activate3DViewForPoint;
    };
  }, [points]);

  const activate3DView = (
    lat: number,
    lng: number,
    label: string,
    pointIndex: number
  ) => {
    if (!map) {
      showToast.error("Map not initialized");
      return;
    }

    if (points.length < 2) {
      showToast.warning("Add at least 2 points before activating 3D view");
      return;
    }

    try {
      setView3DLocation({ lat, lng, label });
      setShow3DView(true);
      setCurrent3DPointIndex(pointIndex);

      map.flyTo({
        center: [lng, lat],
        zoom: 18,
        pitch: 60,
        bearing: 0,
        essential: true,
        duration: 2000
      });

      setCurrentPitch(60);
      setCurrentBearing(0);

      showToast.success(`🌐 3D view activated at Point ${label}`);
    } catch (error) {
      console.error("Error activating 3D view:", error);
      showToast.error("Failed to activate 3D view");
    }
  };

  const exit3DView = () => {
    if (!map) return;

    try {
      map.flyTo({
        pitch: 0,
        bearing: 0,
        essential: true,
        duration: 1000
      });

      setShow3DView(false);
      setView3DLocation(null);
      setCurrent3DPointIndex(null);
      setCurrentPitch(0);
      setCurrentBearing(0);

      showToast.success("Exited 3D view");
    } catch (error) {
      console.error("Error exiting 3D view:", error);
    }
  };

  const navigateToNext3DPoint = () => {
    if (current3DPointIndex === null || points.length === 0) return;
    const nextIndex = (current3DPointIndex + 1) % points.length;
    const nextPoint = points[nextIndex];
    activate3DView(nextPoint.lat, nextPoint.lng, nextPoint.label, nextIndex);
  };

  const navigateToPrevious3DPoint = () => {
    if (current3DPointIndex === null || points.length === 0) return;
    const prevIndex =
      current3DPointIndex === 0 ? points.length - 1 : current3DPointIndex - 1;
    const prevPoint = points[prevIndex];
    activate3DView(prevPoint.lat, prevPoint.lng, prevPoint.label, prevIndex);
  };

  const rotate3DView = (degrees: number) => {
    if (!map || !show3DView) return;

    const currentBearingValue = map.getBearing() || 0;
    const newBearing = currentBearingValue + degrees;

    map.easeTo({
      bearing: newBearing,
      duration: 500
    });

    setCurrentBearing(newBearing);
    showToast.success(
      `Rotated ${degrees > 0 ? "clockwise" : "counter-clockwise"} by ${Math.abs(
        degrees
      )}°`
    );
  };

  const adjust3DPitch = (newPitch: number) => {
    if (!map || !show3DView) return;

    map.easeTo({
      pitch: newPitch,
      duration: 500
    });

    setCurrentPitch(newPitch);
    showToast.success(`Pitch adjusted to ${newPitch}°`);
  };

  const chartData = {
    labels: elevationData.map((_: any, index: number) => {
      const distance = (totalDistance / elevationData.length) * index;

      const measurementPointLabel = Array.from(
        pointToElevationIndexMap.entries()
      ).find(([_, dataIndex]) => dataIndex === index)?.[0];

      if (measurementPointLabel) {
        return `${formatDistance(distance)}\n[${measurementPointLabel}]`;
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
          if (hoveredDataIndex === index) return 12;

          const isMeasurementPoint = Array.from(
            pointToElevationIndexMap.values()
          ).includes(index);
          if (isMeasurementPoint) return 9;

          if (
            highPoint &&
            d.elevation === highPoint.elevation &&
            d.distance === highPoint.distance
          )
            return 8;
          if (
            lowPoint &&
            d.elevation === lowPoint.elevation &&
            d.distance === lowPoint.distance
          )
            return 8;
          return 0;
        }),
        pointBackgroundColor: elevationData.map((d: any, index: number) => {
          if (hoveredDataIndex === index) return "#f59e0b";

          const isMeasurementPoint = Array.from(
            pointToElevationIndexMap.values()
          ).includes(index);
          if (isMeasurementPoint) return "#8b5cf6";

          if (
            highPoint &&
            d.elevation === highPoint.elevation &&
            d.distance === highPoint.distance
          )
            return "#10b981";
          if (
            lowPoint &&
            d.elevation === lowPoint.elevation &&
            d.distance === lowPoint.distance
          )
            return "#3b82f6";
          return "rgb(59, 130, 246)";
        }),
        pointBorderColor: "#ffffff",
        pointBorderWidth: elevationData.map((d: any, index: number) => {
          const isMeasurementPoint = Array.from(
            pointToElevationIndexMap.values()
          ).includes(index);
          return isMeasurementPoint ? 3 : 2;
        }),
        pointStyle: elevationData.map((d: any, index: number) => {
          const isMeasurementPoint = Array.from(
            pointToElevationIndexMap.values()
          ).includes(index);
          return isMeasurementPoint ? "rectRot" : "circle";
        }),
        pointHoverRadius: 12,
        pointHoverBackgroundColor: "#f59e0b",
        pointHoverBorderWidth: 3
      }
    ]
  };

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
      {/* Collapsed Toolbox */}
      {isToolboxCollapsed && (
        <div className="fixed top-16 right-4 bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 rounded-lg shadow-2xl border-2 border-blue-400 dark:border-blue-500 p-3 z-40">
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
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              <span className="text-white font-bold text-sm">
                Distance Tool
              </span>
            </div>

            {points.length > 0 && (
              <>
                <div className="flex items-center space-x-2 px-2 py-1 bg-white/20 rounded text-white text-xs font-bold">
                  <span>{points.length} pts</span>
                  {totalDistance > 0 && (
                    <>
                      <span>•</span>
                      <span>{formatDistance(totalDistance)}</span>
                    </>
                  )}
                  {elevationData.length > 0 && (
                    <>
                      <span>•</span>
                      <span
                        className="flex items-center gap-1"
                        title="Elevation data available"
                      >
                        📊
                        <span className="text-green-300">Elevation</span>
                      </span>
                    </>
                  )}
                  {show3DView && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-purple-300">
                        🌐 3D Active
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center space-x-1">
                  {elevationData.length > 0 && (
                    <button
                      onClick={() =>
                        setShowElevationDrawer(!showElevationDrawer)
                      }
                      className={`p-1.5 ${
                        showElevationDrawer
                          ? "bg-green-500/80 hover:bg-green-500"
                          : "bg-white/20 hover:bg-white/30"
                      } rounded transition-all`}
                      title={
                        showElevationDrawer
                          ? "Hide elevation chart"
                          : "Show elevation chart"
                      }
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
                          d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
                        />
                      </svg>
                    </button>
                  )}
                  {/* 🆕 Edit Mode Toggle */}
                  <button
                    onClick={() => setIsEditMode(!isEditMode)}
                    className={`p-1.5 ${
                      isEditMode
                        ? "bg-yellow-500/80 hover:bg-yellow-500"
                        : "bg-white/20 hover:bg-white/30"
                    } rounded transition-all`}
                    title={
                      isEditMode
                        ? "Disable edit mode"
                        : "Enable edit mode - Drag points to move"
                    }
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
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                  </button>
                  {show3DView && (
                    <button
                      onClick={exit3DView}
                      className="p-1.5 bg-purple-500/80 hover:bg-purple-500 rounded transition-all"
                      title="Exit 3D view"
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
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  )}
                  <button
                    onClick={undoLastPoint}
                    className="p-1.5 bg-white/20 hover:bg-white/30 rounded transition-all"
                    title="Undo last point"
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
                        d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                      />
                    </svg>
                  </button>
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
                  d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                />
              </svg>
              Distance Measurement
            </h3>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setIsToolboxCollapsed(true)}
                className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-all"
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
                  onClick={() => {
                    clearAll();
                    if (onClose) onClose();
                  }}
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

          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              {show3DView
                ? "🌐 3D View Active - Navigate with arrow keys or click points"
                : "Click on the map to add measurement points. Points will be labeled A, B, C, etc."}
            </p>
          </div>

          {points.length >= 2 && (
            <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-md">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                Total Distance
              </div>
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {formatDistance(totalDistance)}
              </div>
            </div>
          )}

          {/* Segments Table */}
          {segmentElevationStats.length > 0 ? (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Segment Analysis
              </h4>
              <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-2 py-2 text-left font-medium text-gray-500 dark:text-gray-400 uppercase">
                        Segment
                      </th>
                      <th className="px-2 py-2 text-right font-medium text-gray-500 dark:text-gray-400 uppercase">
                        Distance
                      </th>
                      <th className="px-2 py-2 text-right font-medium text-gray-500 dark:text-gray-400 uppercase">
                        Elev Δ
                      </th>
                      <th className="px-2 py-2 text-right font-medium text-gray-500 dark:text-gray-400 uppercase">
                        Grade
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                    {segmentElevationStats.map((segment, index) => (
                      <tr key={index}>
                        <td className="px-2 py-2 font-semibold text-gray-900 dark:text-white">
                          {segment.from} → {segment.to}
                        </td>
                        <td className="px-2 py-2 text-right text-gray-900 dark:text-white">
                          {formatDistance(segment.distance)}
                        </td>
                        <td
                          className={`px-2 py-2 text-right font-bold ${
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
                          className={`px-2 py-2 text-right font-bold`}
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
          ) : (
            segments.length > 0 && (
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Segments
                </h4>
                <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                          From
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                          To
                        </th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                          Distance
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                      {segments.map((segment, index) => (
                        <tr key={index}>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-white">
                            {segment.from}
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-white">
                            {segment.to}
                          </td>
                          <td className="px-3 py-2 text-sm text-right text-gray-900 dark:text-white">
                            {formatDistance(segment.distance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          )}

          {points.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Points ({points.length})
              </h4>
              <div className="max-h-32 overflow-y-auto space-y-1">
                {points.map((point, index) => {
                  const isCurrent = current3DPointIndex === index;
                  return (
                    <div
                      key={index}
                      className={`flex items-center justify-between text-xs p-2 rounded transition-colors ${
                        isCurrent
                          ? "bg-purple-100 dark:bg-purple-900 border-2 border-purple-500"
                          : "bg-gray-50 dark:bg-gray-900"
                      }`}
                    >
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Point {point.label}
                      </span>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">
                        {point.lat.toFixed(6)}, {point.lng.toFixed(6)}
                      </span>
                      {view3DEnabled && (
                        <button
                          onClick={() =>
                            activate3DView(
                              point.lat,
                              point.lng,
                              point.label,
                              index
                            )
                          }
                          className="text-purple-600 hover:text-purple-800 dark:text-purple-400 p-1"
                          title="View in 3D"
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
                              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                            />
                          </svg>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mb-4 space-y-3">
            {/* 🆕 3D View Toggle */}
            <label className="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={view3DEnabled}
                onChange={(e) => {
                  setView3DEnabled(e.target.checked);
                  if (!e.target.checked && show3DView) {
                    exit3DView();
                  }
                }}
                className="rounded border-gray-300 dark:border-gray-600"
              />
              <span className="flex items-center">
                <svg
                  className="w-4 h-4 mr-1 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                  />
                </svg>
                Enable 3D View
              </span>
            </label>

            {view3DEnabled && show3DView && (
              <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-md border border-purple-200 dark:border-purple-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-purple-800 dark:text-purple-200">
                    🌐 Viewing Point {view3DLocation?.label}
                  </span>
                  <button
                    onClick={exit3DView}
                    className="text-purple-600 hover:text-purple-800 dark:text-purple-400"
                    title="Exit 3D View"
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
                </div>
                <div className="flex space-x-2 mb-2">
                  <button
                    onClick={navigateToPrevious3DPoint}
                    className="flex-1 px-3 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 bg-white dark:bg-gray-800 rounded border border-purple-300 hover:bg-purple-50 dark:hover:bg-gray-700"
                    title="Previous Point (← or P)"
                  >
                    ← Previous
                  </button>
                  <button
                    onClick={navigateToNext3DPoint}
                    className="flex-1 px-3 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 bg-white dark:bg-gray-800 rounded border border-purple-300 hover:bg-purple-50 dark:hover:bg-gray-700"
                    title="Next Point (→ or N)"
                  >
                    Next →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <button
                    onClick={() => rotate3DView(-90)}
                    className="px-2 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 bg-white dark:bg-gray-800 rounded border border-purple-300 hover:bg-purple-50"
                    title="Rotate left 90°"
                  >
                    ↺ Rotate Left
                  </button>
                  <button
                    onClick={() => rotate3DView(90)}
                    className="px-2 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 bg-white dark:bg-gray-800 rounded border border-purple-300 hover:bg-purple-50"
                    title="Rotate right 90°"
                  >
                    Rotate Right ↻
                  </button>
                  <button
                    onClick={() => adjust3DPitch(0)}
                    className="px-2 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 bg-white dark:bg-gray-800 rounded border border-purple-300 hover:bg-purple-50"
                    title="Reset pitch to 0°"
                  >
                    Reset Pitch
                  </button>
                  <button
                    onClick={() => adjust3DPitch(75)}
                    className="px-2 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 bg-white dark:bg-gray-800 rounded border border-purple-300 hover:bg-purple-50"
                    title="Maximum tilt (75°)"
                  >
                    Max Tilt
                  </button>
                </div>
                <div className="text-xs text-purple-600 dark:text-purple-400">
                  Keyboard: Arrow keys or N/P to navigate, ESC to exit
                </div>
                <div className="mt-2 text-xs text-purple-700 dark:text-purple-300 space-y-1">
                  <div>Pitch: {currentPitch}°</div>
                  <div>Bearing: {currentBearing.toFixed(0)}°</div>
                </div>
              </div>
            )}
          </div>

          {/* Elevation Prompt */}
          {showElevationPrompt && points.length >= 2 && !showElevationGraph && (
            <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-200 dark:border-blue-700">
              <p className="text-sm text-blue-800 dark:text-blue-200 mb-2 font-medium">
                📊 Would you like to fetch elevation data for this measurement?
              </p>
              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    fetchElevationForPoints();
                  }}
                  disabled={loadingElevation}
                  className="flex-1 px-3 py-1.5 text-xs font-bold bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 transition-all"
                >
                  {loadingElevation ? "Loading..." : "Yes, Get Elevation"}
                </button>
                <button
                  onClick={() => setShowElevationPrompt(false)}
                  className="flex-1 px-3 py-1.5 text-xs font-bold bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded hover:bg-gray-400 dark:hover:bg-gray-500 transition-all"
                >
                  Not Now
                </button>
              </div>
            </div>
          )}

          {/* Elevation Button */}
          {points.length >= 2 &&
            !showElevationGraph &&
            !showElevationPrompt && (
              <div className="mb-4">
                <button
                  onClick={fetchElevationForPoints}
                  disabled={loadingElevation}
                  className="w-full px-3 py-2 text-sm font-medium text-white bg-gradient-to-r from-green-600 to-green-700 rounded-md hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {loadingElevation ? (
                    <>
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
                      Loading Elevation...
                    </>
                  ) : (
                    <>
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
                          d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
                        />
                      </svg>
                      Get Elevation Data
                    </>
                  )}
                </button>
              </div>
            )}

          {/* Elevation Statistics */}
          {showElevationGraph && elevationData.length > 0 && (
            <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-md border border-blue-200 dark:border-blue-800">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                <svg
                  className="w-4 h-4 mr-1 text-blue-600"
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
                Elevation Stats
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {highPoint && (
                  <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded">
                    <div className="text-green-600 dark:text-green-400 font-medium">
                      ⛰️ Highest
                    </div>
                    <div className="text-green-700 dark:text-green-300 font-bold">
                      {formatElevation(highPoint.elevation)}
                    </div>
                  </div>
                )}
                {lowPoint && (
                  <div className="bg-cyan-50 dark:bg-cyan-900/20 p-2 rounded">
                    <div className="text-cyan-600 dark:text-cyan-400 font-medium">
                      🏞️ Lowest
                    </div>
                    <div className="text-cyan-700 dark:text-cyan-300 font-bold">
                      {formatElevation(lowPoint.elevation)}
                    </div>
                  </div>
                )}
                <div className="bg-purple-50 dark:bg-purple-900/20 p-2 rounded">
                  <div className="text-purple-600 dark:text-purple-400 font-medium">
                    ↑ Gain
                  </div>
                  <div className="text-purple-700 dark:text-purple-300 font-bold">
                    {formatElevation(elevationGain)}
                  </div>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/20 p-2 rounded">
                  <div className="text-orange-600 dark:text-orange-400 font-medium">
                    ↓ Loss
                  </div>
                  <div className="text-orange-700 dark:text-orange-300 font-bold">
                    {formatElevation(elevationLoss)}
                  </div>
                </div>
              </div>
              <div className="flex space-x-2 mt-2">
                <button
                  onClick={() => setShowElevationDrawer(true)}
                  className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-green-600 to-green-700 rounded hover:from-green-700 hover:to-green-800 flex items-center justify-center"
                >
                  <svg
                    className="w-3.5 h-3.5 mr-1"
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
                  Show Graph
                </button>
                <button
                  onClick={() => setShowFullGraph(true)}
                  className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-blue-700 rounded hover:from-blue-700 hover:to-blue-800 flex items-center justify-center"
                >
                  <svg
                    className="w-3.5 h-3.5 mr-1"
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
                  Fullscreen
                </button>
              </div>
            </div>
          )}

          {/* 🆕 Edit Mode Toggle Button */}
          {points.length > 0 && (
            <div className="mb-3">
              <button
                onClick={() => setIsEditMode(!isEditMode)}
                className={`w-full px-3 py-2 text-sm font-medium rounded-md transition-all flex items-center justify-center ${
                  isEditMode
                    ? "bg-gradient-to-r from-yellow-500 to-yellow-600 text-white hover:from-yellow-600 hover:to-yellow-700"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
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
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                {isEditMode
                  ? "✏️ Edit Mode: ON - Drag to Move"
                  : "🔒 Edit Mode: OFF - Click to Enable"}
              </button>
            </div>
          )}

          <div className="flex space-x-2">
            <button
              onClick={undoLastPoint}
              disabled={points.length === 0}
              className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Undo
            </button>
            <button
              onClick={clearAll}
              disabled={points.length === 0}
              className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Clear
            </button>
            <button
              onClick={() => setShowSaveDialog(true)}
              disabled={points.length < 2 || saving}
              className="flex-1 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>

          {showSaveDialog && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Save Distance Measurement
                </h3>
                <div className="space-y-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter measurement name"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="flex space-x-2">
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

          <NotificationDialog
            isOpen={notification.isOpen}
            onClose={() => setNotification({ ...notification, isOpen: false })}
            type={notification.type}
            title={notification.title}
            message={notification.message}
            autoClose={true}
            autoCloseDelay={3000}
          />
        </div>
      )}

      {/* Collapsible Bottom Drawer for Elevation Graph */}
      {showElevationDrawer && elevationData.length > 0 && (
        <div
          className={`fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 shadow-2xl border-t-2 border-gray-300 dark:border-gray-600 z-50 transition-all duration-300 ${
            isDrawerMinimized ? "h-16" : "h-80"
          }`}
        >
          <div className="h-full flex flex-col p-3">
            {/* Drawer Header */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-3">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center">
                  <svg
                    className="w-4 h-4 mr-2 text-blue-600"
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

                {/* Stats inline when minimized */}
                {isDrawerMinimized && (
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
              </div>

              <div className="flex items-center space-x-2">
                {/* Export Dropdown */}
                {!isDrawerMinimized && (
                  <div className="relative group">
                    <button
                      className="flex items-center space-x-1 px-2 py-1 rounded text-xs font-bold shadow-sm transition-all bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700"
                      title="Export elevation data"
                    >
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
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                        />
                      </svg>
                      <span>Export</span>
                      <svg
                        className="w-3 h-3"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                    <div className="absolute top-full mt-1 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 min-w-[120px]">
                      <button
                        onClick={() => {
                          const measurementName =
                            name || `Distance_Measurement_${Date.now()}`;
                          const kmlContent = exportElevationToKML(
                            elevationData,
                            points,
                            measurementName,
                            totalDistance,
                            highPoint?.elevation || 0,
                            lowPoint?.elevation || 0,
                            elevationGain,
                            elevationLoss
                          );
                          downloadKML(kmlContent, measurementName);
                          showToast.success("KML exported!");
                        }}
                        className="w-full px-3 py-2 text-left text-xs font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 flex items-center space-x-2"
                      >
                        <span>📍</span>
                        <span>KML</span>
                      </button>
                      <button
                        onClick={() => {
                          const measurementName =
                            name || `Distance_Measurement_${Date.now()}`;
                          const gpxContent = exportElevationToGPX(
                            elevationData,
                            points,
                            measurementName,
                            totalDistance,
                            highPoint?.elevation || 0,
                            lowPoint?.elevation || 0,
                            elevationGain,
                            elevationLoss
                          );
                          downloadGPX(gpxContent, measurementName);
                          showToast.success("GPX exported!");
                        }}
                        className="w-full px-3 py-2 text-left text-xs font-semibold text-orange-700 dark:text-orange-300 hover:bg-orange-50 dark:hover:bg-orange-900/20 flex items-center space-x-2"
                      >
                        <span>🗺️</span>
                        <span>GPX</span>
                      </button>
                      <button
                        onClick={() => {
                          const measurementName =
                            name || `Distance_Measurement_${Date.now()}`;
                          const csvContent = exportElevationToCSV(
                            elevationData,
                            measurementName,
                            totalDistance,
                            highPoint?.elevation || 0,
                            lowPoint?.elevation || 0,
                            elevationGain,
                            elevationLoss
                          );
                          downloadCSV(csvContent, `${measurementName}.csv`);
                          showToast.success("CSV exported!");
                        }}
                        className="w-full px-3 py-2 text-left text-xs font-semibold text-green-700 dark:text-green-300 hover:bg-green-50 dark:hover:bg-green-900/20 flex items-center space-x-2"
                      >
                        <span>📊</span>
                        <span>CSV</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Hover Toggle */}
                {!isDrawerMinimized && (
                  <button
                    onClick={() => {
                      const newState = !isHoverEnabled;
                      setIsHoverEnabled(newState);
                      if (!newState) {
                        if (hoverMarker && hoverMarker.remove) {
                          hoverMarker.remove();
                          setHoverMarker(null);
                        }
                        if (hoverInfoWindow) hoverInfoWindow.close();
                        setHoveredDataIndex(null);
                      }
                    }}
                    className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-bold shadow-sm transition-all ${
                      isHoverEnabled
                        ? "bg-gradient-to-r from-amber-400 to-orange-500 text-white ring-2 ring-amber-300"
                        : "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400 hover:bg-gray-300"
                    }`}
                    title={
                      isHoverEnabled ? "Live preview ON" : "Live preview OFF"
                    }
                  >
                    <svg
                      className="w-3 h-3"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                    </svg>
                    <span>{isHoverEnabled ? "LIVE" : "OFF"}</span>
                  </button>
                )}

                {/* Minimize/Maximize Button */}
                <button
                  onClick={() => setIsDrawerMinimized(!isDrawerMinimized)}
                  className="px-2 py-1 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded text-xs font-bold shadow-sm"
                  title={isDrawerMinimized ? "Maximize" : "Minimize"}
                >
                  <svg
                    className="w-4 h-4"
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

                {/* Close Button */}
                <button
                  onClick={() => setShowElevationDrawer(false)}
                  className="px-2 py-1 bg-red-500 hover:bg-red-600 text-white rounded text-xs font-bold shadow-sm"
                  title="Close"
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
              </div>
            </div>

            {/* Graph Section */}
            {!isDrawerMinimized && (
              <div className="flex-1 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700 shadow-inner overflow-hidden">
                <Line data={chartData} options={chartOptions} ref={chartRef} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Elevation Graph Modal */}
      {showFullGraph && elevationData.length > 0 && (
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
                  Distance Measurement - Elevation Profile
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
                <div className="mt-3 space-y-1">
                  <p className="text-sm text-amber-600 dark:text-amber-400 flex items-center font-semibold">
                    <span className="inline-block w-2 h-2 bg-amber-500 rounded-full mr-2 animate-pulse"></span>
                    Hover over graph to preview location on map
                  </p>
                  <p className="text-sm text-red-600 dark:text-red-400 flex items-center font-semibold">
                    <span className="inline-block w-2 h-2 bg-red-500 rounded-full mr-2 animate-pulse"></span>
                    Click on graph to pin location marker
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {/* Export Buttons */}
                <div className="flex items-center space-x-2 mr-4">
                  <button
                    onClick={() => {
                      const measurementName =
                        name || `Distance_Measurement_${Date.now()}`;
                      const kmlContent = exportElevationToKML(
                        elevationData,
                        points,
                        measurementName,
                        totalDistance,
                        highPoint?.elevation || 0,
                        lowPoint?.elevation || 0,
                        elevationGain,
                        elevationLoss
                      );
                      downloadKML(kmlContent, measurementName);
                      showToast.success("KML file downloaded successfully!");
                    }}
                    className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-4 py-2 rounded-lg transition-all flex items-center space-x-2 font-semibold shadow-md text-sm"
                    title="Export to KML format"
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
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                    <span>KML</span>
                  </button>
                  <button
                    onClick={() => {
                      const measurementName =
                        name || `Distance_Measurement_${Date.now()}`;
                      const gpxContent = exportElevationToGPX(
                        elevationData,
                        points,
                        measurementName,
                        totalDistance,
                        highPoint?.elevation || 0,
                        lowPoint?.elevation || 0,
                        elevationGain,
                        elevationLoss
                      );
                      downloadGPX(gpxContent, measurementName);
                      showToast.success("GPX file downloaded successfully!");
                    }}
                    className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-4 py-2 rounded-lg transition-all flex items-center space-x-2 font-semibold shadow-md text-sm"
                    title="Export to GPX format"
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
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                    <span>GPX</span>
                  </button>
                  <button
                    onClick={() => {
                      const measurementName =
                        name || `Distance_Measurement_${Date.now()}`;
                      const csvContent = exportElevationToCSV(
                        elevationData,
                        measurementName,
                        totalDistance,
                        highPoint?.elevation || 0,
                        lowPoint?.elevation || 0,
                        elevationGain,
                        elevationLoss
                      );
                      downloadCSV(csvContent, `${measurementName}.csv`);
                      showToast.success("CSV file downloaded successfully!");
                    }}
                    className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-4 py-2 rounded-lg transition-all flex items-center space-x-2 font-semibold shadow-md text-sm"
                    title="Export to CSV format"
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
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                    <span>CSV</span>
                  </button>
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
            </div>

            <div className="flex-1 min-h-0 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-2xl">
              <Line
                data={chartData}
                options={{
                  ...chartOptions,
                  onClick: handleGraphClick,
                  onHover: handleGraphHover
                }}
              />
            </div>

            {/* Legend */}
            <div className="mt-6 flex justify-center items-center space-x-8 text-sm flex-wrap gap-3">
              {/* Measurement Points Legend */}
              <div className="flex items-center space-x-2 bg-purple-50 dark:bg-purple-900/20 px-4 py-2 rounded-lg border border-purple-200 dark:border-purple-800">
                <div
                  className="w-5 h-5 bg-purple-600 border-2 border-white shadow-sm"
                  style={{ transform: "rotate(45deg)" }}
                ></div>
                <span className="text-purple-700 dark:text-purple-300 font-semibold">
                  Measurement Points (A, B, C, D)
                </span>
              </div>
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
              <div className="flex items-center space-x-2 bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-lg border border-red-200 dark:border-red-800">
                <svg
                  className="w-6 h-6"
                  viewBox="0 0 24 24"
                  fill="#ef4444"
                  stroke="white"
                  strokeWidth="2"
                >
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
                <span className="text-red-700 dark:text-red-300 font-semibold">
                  Pinned Point (Click)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🆕 3D View Info Panel */}
      {show3DView && view3DLocation && map && (
        <div className="fixed bottom-4 right-4 w-[500px] bg-white dark:bg-gray-800 rounded-lg shadow-2xl border-2 border-purple-500 overflow-hidden z-50">
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-4 py-3 flex items-center justify-between">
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
                  d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                />
              </svg>
              <h3 className="text-white font-bold text-sm">
                🌐 3D View - Point {view3DLocation.label}
              </h3>
            </div>
            <button
              onClick={exit3DView}
              className="text-white hover:bg-purple-700 p-1 rounded transition-colors"
              title="Close 3D View"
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

          <div className="p-4">
            <div className="bg-gray-100 dark:bg-gray-700 px-3 py-2 rounded-lg mb-3 text-xs text-gray-700 dark:text-gray-300">
              <div className="flex items-center justify-between">
                <div>
                  <strong>Lat:</strong> {view3DLocation.lat.toFixed(6)}
                </div>
                <div>
                  <strong>Lng:</strong> {view3DLocation.lng.toFixed(6)}
                </div>
              </div>
            </div>

            <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4 mb-3">
              <div className="text-xs text-purple-700 dark:text-purple-400 space-y-1">
                <div>
                  <strong>Pitch:</strong> {currentPitch}° (tilted view)
                </div>
                <div>
                  <strong>Bearing:</strong> {currentBearing.toFixed(0)}°
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                onClick={() => adjust3DPitch(0)}
                className="px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 rounded text-xs font-semibold"
              >
                Reset Pitch
              </button>
              <button
                onClick={() => rotate3DView(90)}
                className="px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 rounded text-xs font-semibold"
              >
                Rotate 90°
              </button>
              <button
                onClick={navigateToPrevious3DPoint}
                className="px-3 py-2 bg-purple-100 dark:bg-purple-900/30 rounded text-xs font-semibold"
              >
                ← Previous
              </button>
              <button
                onClick={navigateToNext3DPoint}
                className="px-3 py-2 bg-purple-100 dark:bg-purple-900/30 rounded text-xs font-semibold"
              >
                Next →
              </button>
            </div>

            {points.length > 0 && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                <div className="text-xs text-blue-800 dark:text-blue-300">
                  <strong>Active Measurements:</strong>
                  <div className="mt-1 space-y-1">
                    <div>
                      ✓ {points.length} measurement points visible in 3D
                    </div>
                    {totalDistance > 0 && (
                      <div>
                        ✓ Total distance: {formatDistanceUtil(totalDistance)}
                      </div>
                    )}
                    {segments.length > 0 && (
                      <div>
                        ✓ {segments.length} segments with distance labels
                      </div>
                    )}
                    {elevationData.length > 0 && (
                      <div>✓ Elevation profile available</div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default DistanceMeasurementTool; 