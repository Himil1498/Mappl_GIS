/**
 * Map Provider Abstraction Layer
 * Provides a unified interface for Mappls (MapMyIndia) map operations
 * This abstraction layer makes it easier to use Mappls API consistently
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface MarkerOptions {
  position: LatLng;
  map: any;
  title?: string;
  draggable?: boolean;
  icon?: {
    html?: string;
    width?: number;
    height?: number;
    url?: string;
  };
  zIndex?: number;
}

export interface PolylineOptions {
  path: LatLng[];
  map: any;
  strokeColor?: string;
  strokeOpacity?: number;
  strokeWeight?: number;
  editable?: boolean;
  draggable?: boolean;
}

export interface PolygonOptions {
  paths: LatLng[];
  map: any;
  strokeColor?: string;
  strokeOpacity?: number;
  strokeWeight?: number;
  fillColor?: string;
  fillOpacity?: number;
  editable?: boolean;
  draggable?: boolean;
}

export interface CircleOptions {
  center: LatLng;
  radius: number; // in meters
  map: any;
  strokeColor?: string;
  strokeOpacity?: number;
  strokeWeight?: number;
  fillColor?: string;
  fillOpacity?: number;
  editable?: boolean;
  draggable?: boolean;
}

export interface InfoWindowOptions {
  position: LatLng;
  content: string;
  map: any;
}

/**
 * MapProvider class - Wrapper for Mappls API
 */
export class MapProvider {
  /**
   * Create a marker
   */
  static createMarker(options: MarkerOptions): any {
    if (!window.mappls) {
      console.error('Mappls SDK not loaded');
      return null;
    }

    const markerOptions: any = {
      position: options.position,
      map: options.map,
    };

    if (options.title) {
      markerOptions.title = options.title;
    }

    if (options.draggable) {
      markerOptions.draggable = options.draggable;
    }

    if (options.icon) {
      markerOptions.icon = options.icon;
    }

    if (options.zIndex !== undefined) {
      markerOptions.zIndex = options.zIndex;
    }

    return new window.mappls.Marker(markerOptions);
  }

  /**
   * Create a polyline
   */
  static createPolyline(options: PolylineOptions): any {
    if (!window.mappls) {
      console.error('Mappls SDK not loaded');
      return null;
    }

    const polylineOptions: any = {
      path: options.path,
      map: options.map,
      strokeColor: options.strokeColor || '#FF0000',
      strokeOpacity: options.strokeOpacity !== undefined ? options.strokeOpacity : 1.0,
      strokeWeight: options.strokeWeight || 2,
    };

    if (options.editable) {
      polylineOptions.editable = options.editable;
    }

    if (options.draggable) {
      polylineOptions.draggable = options.draggable;
    }

    return new window.mappls.Polyline(polylineOptions);
  }

  /**
   * Create a polygon
   */
  static createPolygon(options: PolygonOptions): any {
    if (!window.mappls) {
      console.error('Mappls SDK not loaded');
      return null;
    }

    const polygonOptions: any = {
      paths: options.paths,
      map: options.map,
      strokeColor: options.strokeColor || '#FF0000',
      strokeOpacity: options.strokeOpacity !== undefined ? options.strokeOpacity : 1.0,
      strokeWeight: options.strokeWeight || 2,
      fillColor: options.fillColor || '#FF0000',
      fillOpacity: options.fillOpacity !== undefined ? options.fillOpacity : 0.35,
    };

    if (options.editable) {
      polygonOptions.editable = options.editable;
    }

    if (options.draggable) {
      polygonOptions.draggable = options.draggable;
    }

    return new window.mappls.Polygon(polygonOptions);
  }

  /**
   * Create a circle
   */
  static createCircle(options: CircleOptions): any {
    if (!window.mappls) {
      console.error('Mappls SDK not loaded');
      return null;
    }

    const circleOptions: any = {
      center: options.center,
      radius: options.radius,
      map: options.map,
      strokeColor: options.strokeColor || '#FF0000',
      strokeOpacity: options.strokeOpacity !== undefined ? options.strokeOpacity : 1.0,
      strokeWeight: options.strokeWeight || 2,
      fillColor: options.fillColor || '#FF0000',
      fillOpacity: options.fillOpacity !== undefined ? options.fillOpacity : 0.35,
    };

    if (options.editable) {
      circleOptions.editable = options.editable;
    }

    if (options.draggable) {
      circleOptions.draggable = options.draggable;
    }

    return new window.mappls.Circle(circleOptions);
  }

  /**
   * Create an info window
   */
  static createInfoWindow(options: InfoWindowOptions): any {
    if (!window.mappls) {
      console.error('Mappls SDK not loaded');
      return null;
    }

    return new window.mappls.InfoWindow({
      position: options.position,
      content: options.content,
      map: options.map,
    });
  }

  /**
   * Calculate distance between two points using Haversine formula
   * Returns distance in meters
   */
  static calculateDistance(point1: LatLng, point2: LatLng): number {
    const R = 6371000; // Earth's radius in meters
    const lat1 = point1.lat * Math.PI / 180;
    const lat2 = point2.lat * Math.PI / 180;
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLng = (point2.lng - point1.lng) * Math.PI / 180;

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Calculate total distance for a path
   * Returns distance in meters
   */
  static calculatePathDistance(path: LatLng[]): number {
    if (path.length < 2) return 0;

    let totalDistance = 0;
    for (let i = 0; i < path.length - 1; i++) {
      totalDistance += this.calculateDistance(path[i], path[i + 1]);
    }
    return totalDistance;
  }

  /**
   * Calculate area of a polygon using Shoelace formula
   * Returns area in square meters
   */
  static calculatePolygonArea(path: LatLng[]): number {
    if (path.length < 3) return 0;

    const R = 6371000; // Earth's radius in meters
    let area = 0;

    for (let i = 0; i < path.length; i++) {
      const j = (i + 1) % path.length;
      const xi = path[i].lng * Math.PI / 180;
      const yi = path[i].lat * Math.PI / 180;
      const xj = path[j].lng * Math.PI / 180;
      const yj = path[j].lat * Math.PI / 180;

      area += xi * Math.sin(yj) - xj * Math.sin(yi);
    }

    area = Math.abs(area * R * R / 2);
    return area;
  }

  /**
   * Calculate perimeter of a polygon
   * Returns perimeter in meters
   */
  static calculatePolygonPerimeter(path: LatLng[]): number {
    if (path.length < 2) return 0;

    let perimeter = 0;
    for (let i = 0; i < path.length; i++) {
      const j = (i + 1) % path.length;
      perimeter += this.calculateDistance(path[i], path[j]);
    }
    return perimeter;
  }

  /**
   * Calculate circle area
   * Returns area in square meters
   */
  static calculateCircleArea(radius: number): number {
    return Math.PI * radius * radius;
  }

  /**
   * Calculate circle perimeter (circumference)
   * Returns perimeter in meters
   */
  static calculateCirclePerimeter(radius: number): number {
    return 2 * Math.PI * radius;
  }

  /**
   * Format distance for display
   */
  static formatDistance(meters: number): string {
    if (meters < 1000) {
      return `${meters.toFixed(2)} m`;
    } else {
      return `${(meters / 1000).toFixed(2)} km`;
    }
  }

  /**
   * Format area for display
   */
  static formatArea(squareMeters: number): string {
    if (squareMeters < 10000) {
      return `${squareMeters.toFixed(2)} m²`;
    } else if (squareMeters < 1000000) {
      return `${(squareMeters / 10000).toFixed(2)} ha`;
    } else {
      return `${(squareMeters / 1000000).toFixed(2)} km²`;
    }
  }

  /**
   * Add click listener to map
   */
  static addClickListener(map: any, callback: (event: any) => void): void {
    if (!map) return;
    map.on('click', callback);
  }

  /**
   * Add mousemove listener to map
   */
  static addMouseMoveListener(map: any, callback: (event: any) => void): void {
    if (!map) return;
    map.on('mousemove', callback);
  }

  /**
   * Remove listener from map
   */
  static removeListener(map: any, eventName: string, callback: (event: any) => void): void {
    if (!map) return;
    map.off(eventName, callback);
  }

  /**
   * Set map center
   */
  static setCenter(map: any, center: LatLng): void {
    if (!map) return;
    map.setCenter(center);
  }

  /**
   * Set map zoom
   */
  static setZoom(map: any, zoom: number): void {
    if (!map) return;
    map.setZoom(zoom);
  }

  /**
   * Get map center
   */
  static getCenter(map: any): LatLng | null {
    if (!map) return null;
    const center = map.getCenter();
    return center ? { lat: center.lat, lng: center.lng } : null;
  }

  /**
   * Get map zoom
   */
  static getZoom(map: any): number | null {
    if (!map) return null;
    return map.getZoom();
  }

  /**
   * Set map type (style)
   */
  static setMapType(map: any, type: 'standard' | 'hybrid' | 'night'): void {
    if (!map) return;

    // Mappls uses different method for setting map type
    // Map types: 'standard', 'hybrid', 'satellite', 'terrain', 'night'
    if (map.setMapType) {
      map.setMapType(type);
    }
  }

  /**
   * Fit bounds to show all markers/shapes
   */
  static fitBounds(map: any, bounds: { north: number; south: number; east: number; west: number }): void {
    if (!map) return;

    if (map.fitBounds) {
      map.fitBounds(bounds);
    }
  }

  /**
   * Pan to a location
   */
  static panTo(map: any, location: LatLng): void {
    if (!map) return;
    map.panTo(location);
  }

  /**
   * Remove overlay from map
   */
  static removeOverlay(overlay: any): void {
    if (!overlay) return;
    if (overlay.setMap) {
      overlay.setMap(null);
    } else if (overlay.remove) {
      overlay.remove();
    }
  }

  /**
   * Get bounds from path
   */
  static getBoundsFromPath(path: LatLng[]): { north: number; south: number; east: number; west: number } | null {
    if (path.length === 0) return null;

    let north = path[0].lat;
    let south = path[0].lat;
    let east = path[0].lng;
    let west = path[0].lng;

    path.forEach(point => {
      if (point.lat > north) north = point.lat;
      if (point.lat < south) south = point.lat;
      if (point.lng > east) east = point.lng;
      if (point.lng < west) west = point.lng;
    });

    return { north, south, east, west };
  }

  /**
   * Convert Mappls event to standard format
   */
  static getLatLngFromEvent(event: any): LatLng | null {
    if (!event) return null;

    // Mappls event structure
    if (event.lngLat) {
      return {
        lat: event.lngLat.lat,
        lng: event.lngLat.lng
      };
    }

    // Fallback
    return null;
  }
}

export default MapProvider;
