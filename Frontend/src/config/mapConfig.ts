/**
 * Phase 3: Map Infrastructure & Regional Control Configuration
 * Mappls (MapMyIndia) setup with India-specific restrictions and controls
 */

export interface MapConfig {
  center: { lat: number; lng: number };
  zoom: number;
  restriction?: {
    latLngBounds: typeof INDIA_BOUNDS;
    strictBounds: boolean;
  };
  customControls: {
    myLocation: boolean;
    centerToIndia: boolean;
    liveCoordinates: boolean;
    mapTypeSwitch: boolean;
  };
  disabledControls: string[];
  styles?: any[];
}

/**
 * India Center Coordinates
 */
export const INDIA_CENTER = {
  lat: 20.5937,
  lng: 78.9629
};

/**
 * India Bounding Box for Map Restrictions
 * Approximate boundaries covering entire India including island territories
 */
export const INDIA_BOUNDS = {
  north: 37.0, // Kashmir/Ladakh
  south: 6.0,  // Kanyakumari + Nicobar Islands
  east: 97.5,  // Arunachal Pradesh
  west: 68.0   // Gujarat
};

/**
 * Default Map Configuration
 */
export const DEFAULT_MAP_CONFIG: MapConfig = {
  center: INDIA_CENTER,
  zoom: 5,
  restriction: {
    latLngBounds: INDIA_BOUNDS,
    strictBounds: false // Allow some panning outside but snap back
  },
  customControls: {
    myLocation: true,
    centerToIndia: true,
    liveCoordinates: true,
    mapTypeSwitch: true
  },
  disabledControls: [
    'defaultZoom',
    'defaultPan',
    'streetView'
  ]
};

/**
 * Map Options for Mappls (MapMyIndia)
 */
export const getMapOptions = (config: MapConfig = DEFAULT_MAP_CONFIG): any => {
  return {
    center: config.center,
    zoom: config.zoom,

    // Enable controls
    zoomControl: true,
    location: true, // Mappls "My Location" control
    fullscreenControl: true,

    // Disable POI clicks
    clickableIcons: false,

    // Min/Max zoom
    minZoom: 4,
    maxZoom: 20,

    // Background color
    backgroundColor: '#f5f5f5',
  };
};

/**
 * Check if coordinates are within India bounds
 */
export const isWithinIndiaBounds = (lat: number, lng: number): boolean => {
  return (
    lat >= INDIA_BOUNDS.south &&
    lat <= INDIA_BOUNDS.north &&
    lng >= INDIA_BOUNDS.west &&
    lng <= INDIA_BOUNDS.east
  );
};

/**
 * Get distance from India center (in km)
 */
export const getDistanceFromCenter = (lat: number, lng: number): number => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat - INDIA_CENTER.lat) * Math.PI / 180;
  const dLng = (lng - INDIA_CENTER.lng) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(INDIA_CENTER.lat * Math.PI / 180) * Math.cos(lat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Format coordinates for display
 */
export const formatCoordinates = (lat: number, lng: number): string => {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';

  return `${Math.abs(lat).toFixed(6)}°${latDir}, ${Math.abs(lng).toFixed(6)}°${lngDir}`;
};

/**
 * Map Type Options for Mappls
 */
export const MAP_TYPES = [
  { id: 'standard', label: 'Standard', icon: '🗺️' },
  { id: 'hybrid', label: 'Hybrid', icon: '🛰️' },
  { id: 'night', label: 'Night', icon: '🌙' }
] as const;

/**
 * Custom Map Styles for Mappls
 * Note: Mappls has built-in map types (standard, hybrid, night)
 * These are kept for reference but Mappls uses map.setMapType() instead
 */
export const CUSTOM_MAP_STYLES = {
  standard: 'standard', // Default Mappls style
  hybrid: 'hybrid',     // Satellite with labels
  night: 'night'        // Dark mode
};

/**
 * Geofence Configuration
 */
export interface GeofenceConfig {
  enabled: boolean;
  alertOnExit: boolean;
  preventExit: boolean;
  boundaryColor: string;
  boundaryWidth: number;
}

export const DEFAULT_GEOFENCE_CONFIG: GeofenceConfig = {
  enabled: true,
  alertOnExit: true,
  preventExit: false, // Allow viewing but alert
  boundaryColor: '#FF0000',
  boundaryWidth: 2
};

/**
 * Error Messages
 */
export const MAP_ERROR_MESSAGES = {
  OUTSIDE_INDIA: 'Location is outside India boundaries',
  UNAUTHORIZED_REGION: 'You do not have access to this region',
  GEOFENCE_VIOLATION: 'Cannot place marker outside assigned regions',
  LOCATION_UNAVAILABLE: 'Location services unavailable',
  LOAD_ERROR: 'Failed to load map data'
};

/**
 * Control Button Styles
 */
export const CONTROL_BUTTON_STYLE = {
  backgroundColor: '#fff',
  border: 'none',
  borderRadius: '4px',
  boxShadow: 'rgba(0, 0, 0, 0.3) 0px 1px 4px -1px',
  cursor: 'pointer',
  fontSize: '14px',
  margin: '10px',
  padding: '10px',
  textAlign: 'center' as const,
  minWidth: '40px',
  height: '40px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};