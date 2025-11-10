import React, { useState, useEffect } from "react";

interface MapControlsPanelProps {
  map: any | null; // Mappls/Leaflet map instance
  onOpenSettings?: () => void;
}

// Map type styles for Mappls (tile layer styles)
const MAPPLS_MAP_STYLES: Record<string, string> = {
  standard: "standard",   // Default vector map
  hybrid: "hybrid",       // Satellite + labels
  satellite: "satellite", // Pure satellite imagery
  terrain: "terrain"      // Terrain/topographic
};

/**
 * Custom Map Controls Panel
 * Provides zoom, location, India bounds, fullscreen, and map type controls
 */
const MapControlsPanel: React.FC<MapControlsPanelProps> = ({
  map,
  onOpenSettings
}) => {
  const [isMapTypeOpen, setIsMapTypeOpen] = useState(false);
  const [currentMapType, setCurrentMapType] = useState<string>("standard");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTileLayer, setCurrentTileLayer] = useState<any>(null);
  const mapTypeRef = React.useRef<HTMLDivElement>(null);

  // Close map type dropdown on outside click
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        mapTypeRef.current &&
        !mapTypeRef.current.contains(event.target as Node)
      ) {
        setIsMapTypeOpen(false);
      }
    };

    if (isMapTypeOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isMapTypeOpen]);

  // Map type options for Mappls
  const mapTypes = [
    { id: "standard", name: "Standard", icon: "🗺️" },
    { id: "hybrid", name: "Hybrid", icon: "🌍" },
    { id: "satellite", name: "Satellite", icon: "🛰️" },
    { id: "terrain", name: "Terrain", icon: "⛰️" }
  ];

  /**
   * Zoom In
   * Uses Mappls native API
   */
  const handleZoomIn = () => {
    if (!map) {
      console.error('❌ Zoom In: Map instance is null');
      return;
    }

    try {
      const currentZoom = map.getZoom();
      console.log('📍 Current zoom:', currentZoom, '→ Zooming to:', currentZoom + 1);
      map.setZoom(currentZoom + 1);
      console.log('✅ Zoomed in successfully');
    } catch (error) {
      console.error('❌ Error zooming in:', error);
      alert('Error zooming in. Please refresh the page.');
    }
  };

  /**
   * Zoom Out
   * Uses Mappls native API
   */
  const handleZoomOut = () => {
    if (!map) {
      console.error('❌ Zoom Out: Map instance is null');
      return;
    }

    try {
      const currentZoom = map.getZoom();
      console.log('📍 Current zoom:', currentZoom, '→ Zooming to:', currentZoom - 1);
      map.setZoom(currentZoom - 1);
      console.log('✅ Zoomed out successfully');
    } catch (error) {
      console.error('❌ Error zooming out:', error);
      alert('Error zooming out. Please refresh the page.');
    }
  };

  /**
   * Get User's Live Location
   * Uses browser geolocation API and Mappls Marker
   */
  const handleMyLocation = async () => {
    console.log('📍 Getting user location...');

    if (!map) {
      console.error('❌ Map instance is null');
      alert("Error: Map is not ready. Please refresh the page.");
      return;
    }

    if (!window.mappls) {
      console.error('❌ Mappls API is not available');
      alert("Error: Map library not loaded. Please refresh the page.");
      return;
    }

    // Use browser geolocation
    if (navigator.geolocation) {
      console.log('🔍 Requesting location permission...');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          console.log('✅ Location obtained:', { lat, lng });

          try {
            console.log('🎯 Setting map center and zoom to user location');

            // Pan to location and zoom using Mappls API
            map.setCenter({ lat, lng });
            map.setZoom(15);

            console.log('📍 Creating location marker at:', { lat, lng });

            // Create marker using Mappls API
            const marker = new window.mappls.Marker({
              map: map,
              position: { lat, lng },
              title: "Your Location",
              draggable: false,
              icon: {
                path: window.mappls.SymbolPath?.CIRCLE || 'CIRCLE',
                scale: 12,
                fillColor: '#4285F4',
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 3
              }
            });

            console.log('✅ Marker created, adding info window');

            // Add info window - must include content in constructor
            const infoWindow = new window.mappls.InfoWindow({
              content: `
                <div style="padding: 10px; text-align: center;">
                  <strong>📍 Your Location</strong><br/>
                  <small>Latitude: ${lat.toFixed(6)}</small><br/>
                  <small>Longitude: ${lng.toFixed(6)}</small><br/>
                  <small style="color: #666; font-size: 11px;">Accuracy: ${position.coords.accuracy.toFixed(0)}m</small>
                </div>
              `,
              position: { lng, lat }
            });

            // Show info window
            infoWindow.open(map);

            console.log('✅ Location marker and info window added successfully');
          } catch (error) {
            console.error('❌ Error adding location marker:', error);
            console.error('Error details:', error);
            alert("Error: Could not add location marker to map. Check console for details.");
          }
        },
        (error) => {
          console.error('❌ Geolocation error:', error);
          alert(
            `Error: Could not get your location. ${error.message}\nPlease check your location permissions.`
          );
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      console.error('❌ Geolocation not supported');
      alert("Error: Your browser doesn't support geolocation.");
    }
  };

  /**
   * Resize map to show entire India
   * Uses Mappls fitBounds API
   */
  const handleResizeToIndia = () => {
    console.log('🗺️ Resizing map to show India...');

    if (!map) {
      console.error('❌ Map instance is null');
      alert("Error: Map is not ready. Please refresh the page.");
      return;
    }

    if (!window.mappls) {
      console.error('❌ Mappls API is not available');
      alert("Error: Map library not loaded. Please refresh the page.");
      return;
    }

    try {
      // India bounds using Mappls LatLngBounds
      const indiaBounds = new window.mappls.LatLngBounds(
        { lat: 7.0, lng: 68.5 },  // Southwest
        { lat: 35.0, lng: 97.0 }  // Northeast
      );

      console.log('🎯 Fitting bounds to India');
      map.fitBounds(indiaBounds);
      console.log('✅ Map resized to India');
    } catch (error) {
      console.error('❌ Error resizing map:', error);
      alert("Error: Could not resize map to India.");
    }
  };

  /**
   * Toggle Fullscreen
   */
  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  /**
   * Change Map Type for Mappls
   * Uses Mappls setMapTypeId API
   */
  const handleMapTypeChange = (typeId: string) => {
    if (!map) {
      console.error('❌ Map instance is null');
      return;
    }

    console.log(`🗺️ Changing map type to: ${typeId}`);

    try {
      // Map our type IDs to Mappls MapTypeId
      let mapTypeId: 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

      switch (typeId) {
        case 'satellite':
          mapTypeId = 'satellite';
          break;
        case 'hybrid':
          mapTypeId = 'hybrid';
          break;
        case 'terrain':
          mapTypeId = 'terrain';
          break;
        case 'standard':
        default:
          mapTypeId = 'roadmap';
          break;
      }

      console.log(`🎯 Setting Mappls map type to: ${mapTypeId}`);

      // Use Mappls native setMapTypeId method
      if (map.setMapTypeId) {
        map.setMapTypeId(mapTypeId);
        setCurrentMapType(typeId);
        setIsMapTypeOpen(false);
        console.log(`✅ Map type changed to ${typeId}`);
      } else {
        console.error('❌ setMapTypeId method not available on map');
        alert('Error: Map type change is not supported by this map instance.');
      }
    } catch (error) {
      console.error('❌ Error changing map type:', error);
      alert(`Error changing map type: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  /**
   * Refresh Map - Force re-render and tile reload
   * If map is null (navigated away and back), reload the page to recreate map
   */
  const handleRefreshMap = () => {
    if (!map) {
      console.warn(
        "⚠️ Map instance is missing - reloading page to recreate map"
      );
      // Force page reload to recreate map
      window.location.reload();
      return;
    }

    console.log("🔄 Refreshing map...");

    try {
      // Store current state
      const currentCenter = map.getCenter();
      const currentZoom = map.getZoom();

      if (currentCenter && currentZoom) {
        // Leaflet method to invalidate and redraw
        if (map.invalidateSize) {
          map.invalidateSize();
        }

        // Force reload by slightly changing zoom
        const tempZoom = currentZoom + 0.001;
        map.setZoom(tempZoom);

        // Reset to original state after a brief delay
        setTimeout(() => {
          map.setZoom(currentZoom);
          map.setView([currentCenter.lat, currentCenter.lng], currentZoom);
          console.log("✅ Map refreshed successfully");
        }, 50);
      }
    } catch (error) {
      console.error("Error refreshing map:", error);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  return (
    <div className="flex items-center space-x-2">
      {/* Zoom Controls - Horizontal */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden flex">
        <button
          onClick={handleZoomIn}
          className="w-10 h-10 flex items-center justify-center text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border-r border-gray-200 dark:border-gray-700"
          title="Zoom In"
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
              d="M12 4v16m8-8H4"
            />
          </svg>
        </button>
        <button
          onClick={handleZoomOut}
          className="w-10 h-10 flex items-center justify-center text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          title="Zoom Out"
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
              d="M20 12H4"
            />
          </svg>
        </button>
      </div>

      {/* My Location */}
      <button
        onClick={handleMyLocation}
        className="w-10 h-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        title="My Location"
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
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      </button>

      {/* Resize to India */}
      <button
        onClick={handleResizeToIndia}
        className="w-10 h-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center text-orange-600 dark:text-orange-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        title="Fit to India"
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
            d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
          />
        </svg>
      </button>

      {/* Fullscreen */}
      <button
        onClick={handleFullscreen}
        className="w-10 h-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center text-purple-600 dark:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
      >
        {isFullscreen ? (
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
              d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25"
            />
          </svg>
        ) : (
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
              d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
            />
          </svg>
        )}
      </button>

      {/* Refresh Map */}
      <button
        onClick={handleRefreshMap}
        className="w-10 h-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        title="Refresh Map"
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
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
      </button>

      {/* Boundary Settings */}
      {onOpenSettings && (
        <button
          onClick={onOpenSettings}
          className="w-10 h-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center text-indigo-600 dark:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          title="Boundary Settings"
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
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        </button>
      )}

      {/* Map Type Selector (Collapsible) */}
      <div className="relative" ref={mapTypeRef}>
        <button
          onClick={() => setIsMapTypeOpen(!isMapTypeOpen)}
          className="w-10 h-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center text-green-600 dark:text-green-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          title="Map Type"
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
              d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"
            />
          </svg>
        </button>

        {/* Map Type Dropdown - Drops Down Instead of Right */}
        {isMapTypeOpen && (
          <div className="absolute top-12 left-0 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50 min-w-[140px]">
            {mapTypes.map((type) => (
              <button
                key={type.id}
                onClick={() => handleMapTypeChange(type.id)}
                className={`w-full px-4 py-2 text-left text-sm flex items-center space-x-2 transition-colors ${
                  currentMapType === type.id
                    ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                <span>{type.icon}</span>
                <span>{type.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MapControlsPanel;
