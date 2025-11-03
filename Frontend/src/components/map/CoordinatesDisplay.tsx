import React, { useState, useEffect } from "react";

interface CoordinatesDisplayProps {
  map: any | null; // Mappls or other map provider instance
}

/**
 * Coordinates Display - Shows live coordinates on map hover
 * Positioned at bottom-right of map
 */
const CoordinatesDisplay: React.FC<CoordinatesDisplayProps> = ({ map }) => {
  const [coordinates, setCoordinates] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  useEffect(() => {
    if (!map) return;

    // Add mousemove listener to map (Mappls uses Leaflet events)
    const handleMouseMove = (event: any) => {
      if (event.latlng) {
        // Leaflet format
        setCoordinates({
          lat: event.latlng.lat,
          lng: event.latlng.lng
        });
      }
    };

    const handleMouseOut = () => {
      setCoordinates(null);
    };

    // Mappls (Leaflet) uses .on() for event listeners
    map.on("mousemove", handleMouseMove);
    map.on("mouseout", handleMouseOut);

    // Cleanup listeners on unmount
    return () => {
      if (map.off) {
        map.off("mousemove", handleMouseMove);
        map.off("mouseout", handleMouseOut);
      }
    };
  }, [map]);

  // Format coordinates for display
  const formatCoordinate = (value: number, isLat: boolean): string => {
    const direction = isLat ? (value >= 0 ? "N" : "S") : value >= 0 ? "E" : "W";
    return `${Math.abs(value).toFixed(6)}° ${direction}`;
  };

  if (!coordinates) {
    return null; // Don't show anything when mouse is not on map
  }

  return (
    <div className="fixed bottom-2 right-2 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 px-4 py-2 z-10">
      <div className="flex items-center space-x-3 text-sm">
        <div className="flex items-center space-x-1">
          <span className="text-gray-500 dark:text-gray-400 font-medium">
            Lat:
          </span>
          <span className="text-gray-900 dark:text-white font-mono">
            {formatCoordinate(coordinates.lat, true)}
          </span>
        </div>
        <div className="w-px h-4 bg-gray-300 dark:bg-gray-600"></div>
        <div className="flex items-center space-x-1">
          <span className="text-gray-500 dark:text-gray-400 font-medium">
            Lng:
          </span>
          <span className="text-gray-900 dark:text-white font-mono">
            {formatCoordinate(coordinates.lng, false)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default CoordinatesDisplay;
