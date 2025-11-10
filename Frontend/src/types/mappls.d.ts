/**
 * Type definitions for Mappl India Maps API
 * Documentation: https://apis.mappls.com/advancedmaps/doc/interactive-map-api
 */

declare namespace mappls {
  // ============= Core Types =============

  interface LatLngLiteral {
    lat: number;
    lng: number;
  }

  class LatLng {
    constructor(lat: number, lng: number);
    lat(): number;
    lng(): number;
    equals(other: LatLng): boolean;
    toString(): string;
  }

  class LatLngBounds {
    constructor(sw?: LatLng | LatLngLiteral, ne?: LatLng | LatLngLiteral);
    extend(point: LatLng | LatLngLiteral): LatLngBounds;
    union(other: LatLngBounds): LatLngBounds;
    getCenter(): LatLng;
    getNorthEast(): LatLng;
    getSouthWest(): LatLng;
    contains(latLng: LatLng | LatLngLiteral): boolean;
    isEmpty(): boolean;
    toSpan(): LatLng;
    toString(): string;
  }

  // ============= Map Types =============

  type MapTypeId = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

  enum ControlPosition {
    BOTTOM_CENTER = 'BOTTOM_CENTER',
    BOTTOM_LEFT = 'BOTTOM_LEFT',
    BOTTOM_RIGHT = 'BOTTOM_RIGHT',
    LEFT_BOTTOM = 'LEFT_BOTTOM',
    LEFT_CENTER = 'LEFT_CENTER',
    LEFT_TOP = 'LEFT_TOP',
    RIGHT_BOTTOM = 'RIGHT_BOTTOM',
    RIGHT_CENTER = 'RIGHT_CENTER',
    RIGHT_TOP = 'RIGHT_TOP',
    TOP_CENTER = 'TOP_CENTER',
    TOP_LEFT = 'TOP_LEFT',
    TOP_RIGHT = 'TOP_RIGHT'
  }

  interface MapOptions {
    center?: LatLng | LatLngLiteral;
    zoom?: number;
    zoomControl?: boolean;
    mapTypeControl?: boolean;
    scaleControl?: boolean;
    streetViewControl?: boolean;
    rotateControl?: boolean;
    fullscreenControl?: boolean;
    disableDefaultUI?: boolean;
    gestureHandling?: 'greedy' | 'cooperative' | 'none' | 'auto';
    keyboardShortcuts?: boolean;
    mapTypeId?: MapTypeId;
    clickableIcons?: boolean;
    draggable?: boolean;
    scrollwheel?: boolean;
    styles?: MapTypeStyle[];
    restriction?: MapRestriction;
    minZoom?: number;
    maxZoom?: number;
  }

  interface MapTypeStyle {
    featureType?: string;
    elementType?: string;
    stylers?: Array<{ [key: string]: any }>;
  }

  interface MapRestriction {
    latLngBounds: LatLngBounds | LatLngBoundsLiteral;
    strictBounds?: boolean;
  }

  interface LatLngBoundsLiteral {
    north: number;
    south: number;
    east: number;
    west: number;
  }

  interface MapControls {
    [position: string]: MVCArray<HTMLElement>;
  }

  class Map {
    constructor(container: HTMLElement, options?: MapOptions);
    controls: MapControls;
    setCenter(center: LatLng | LatLngLiteral): void;
    getCenter(): LatLng;
    setZoom(zoom: number): void;
    getZoom(): number;
    panTo(latLng: LatLng | LatLngLiteral): void;
    panBy(x: number, y: number): void;
    fitBounds(bounds: LatLngBounds | LatLngBoundsLiteral, padding?: number | Padding): void;
    getBounds(): LatLngBounds | undefined;
    setMapTypeId(mapTypeId: MapTypeId): void;
    getMapTypeId(): MapTypeId;
    setOptions(options: MapOptions): void;
    addListener(eventName: string, handler: (...args: any[]) => void): MapsEventListener;
    on(eventName: string, handler: (...args: any[]) => void): void;
    off(eventName: string, handler?: (...args: any[]) => void): void;
    remove(): void;
  }

  interface Padding {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
  }

  interface MapsEventListener {
    remove(): void;
  }

  // ============= Marker Types =============

  class Size {
    constructor(width: number, height: number, widthUnit?: string, heightUnit?: string);
    width: number;
    height: number;
    equals(other: Size): boolean;
    toString(): string;
  }

  class Point {
    constructor(x: number, y: number);
    x: number;
    y: number;
    equals(other: Point): boolean;
    toString(): string;
  }

  interface Icon {
    url?: string;
    path?: SymbolPath | string;
    scale?: number;
    fillColor?: string;
    fillOpacity?: number;
    strokeColor?: string;
    strokeWeight?: number;
    strokeOpacity?: number;
    rotation?: number;
    anchor?: Point;
    labelOrigin?: Point;
    size?: Size;
    scaledSize?: Size;
    origin?: Point;
  }

  enum SymbolPath {
    CIRCLE = 'CIRCLE',
    FORWARD_CLOSED_ARROW = 'FORWARD_CLOSED_ARROW',
    FORWARD_OPEN_ARROW = 'FORWARD_OPEN_ARROW',
    BACKWARD_CLOSED_ARROW = 'BACKWARD_CLOSED_ARROW',
    BACKWARD_OPEN_ARROW = 'BACKWARD_OPEN_ARROW'
  }

  enum Animation {
    BOUNCE = 'BOUNCE',
    DROP = 'DROP'
  }

  interface MarkerLabel {
    text: string;
    color?: string;
    fontWeight?: string;
    fontSize?: string;
    fontFamily?: string;
  }

  interface MarkerOptions {
    position?: LatLng | LatLngLiteral;
    map?: Map | null;
    title?: string;
    label?: string | MarkerLabel;
    icon?: string | Icon;
    animation?: Animation;
    draggable?: boolean;
    clickable?: boolean;
    visible?: boolean;
    zIndex?: number;
    opacity?: number;
    optimized?: boolean;
  }

  class Marker extends MVCObject {
    constructor(options: MarkerOptions);
    setMap(map: Map | null): void;
    getMap(): Map | null;
    setPosition(position: LatLng | LatLngLiteral): void;
    getPosition(): LatLng | undefined;
    setTitle(title: string): void;
    getTitle(): string;
    setIcon(icon: string | Icon): void;
    getIcon(): string | Icon | undefined;
    setLabel(label: string | MarkerLabel): void;
    getLabel(): string | MarkerLabel | undefined;
    setDraggable(draggable: boolean): void;
    getDraggable(): boolean;
    setVisible(visible: boolean): void;
    getVisible(): boolean;
    setAnimation(animation: Animation | null): void;
    getAnimation(): Animation | null;
    addListener(eventName: string, handler: (...args: any[]) => void): MapsEventListener;
  }

  // ============= Polyline Types =============

  interface PolylineOptions {
    path?: Array<LatLng | LatLngLiteral> | MVCArray<LatLng | LatLngLiteral>;
    map?: Map | null;
    strokeColor?: string;
    strokeOpacity?: number;
    strokeWeight?: number;
    geodesic?: boolean;
    visible?: boolean;
    clickable?: boolean;
    draggable?: boolean;
    editable?: boolean;
    zIndex?: number;
  }

  class Polyline {
    constructor(options: PolylineOptions);
    setMap(map: Map | null): void;
    getMap(): Map | null;
    setPath(path: Array<LatLng | LatLngLiteral> | MVCArray<LatLng | LatLngLiteral>): void;
    getPath(): MVCArray<LatLng>;
    setOptions(options: PolylineOptions): void;
    addListener(eventName: string, handler: (...args: any[]) => void): MapsEventListener;
  }

  // ============= Polygon Types =============

  interface PolygonOptions {
    paths?: Array<LatLng | LatLngLiteral> | Array<Array<LatLng | LatLngLiteral>> | MVCArray<LatLng | LatLngLiteral>;
    map?: Map | null;
    strokeColor?: string;
    strokeOpacity?: number;
    strokeWeight?: number;
    fillColor?: string;
    fillOpacity?: number;
    geodesic?: boolean;
    visible?: boolean;
    clickable?: boolean;
    draggable?: boolean;
    editable?: boolean;
    zIndex?: number;
  }

  class Polygon {
    constructor(options: PolygonOptions);
    setMap(map: Map | null): void;
    getMap(): Map | null;
    setPath(path: Array<LatLng | LatLngLiteral> | MVCArray<LatLng | LatLngLiteral>): void;
    setPaths(paths: Array<Array<LatLng | LatLngLiteral>>): void;
    getPath(): MVCArray<LatLng>;
    getPaths(): MVCArray<MVCArray<LatLng>>;
    setOptions(options: PolygonOptions): void;
    addListener(eventName: string, handler: (...args: any[]) => void): MapsEventListener;
  }

  // ============= Circle Types =============

  interface CircleOptions {
    center?: LatLng | LatLngLiteral;
    radius?: number;
    map?: Map | null;
    strokeColor?: string;
    strokeOpacity?: number;
    strokeWeight?: number;
    fillColor?: string;
    fillOpacity?: number;
    visible?: boolean;
    clickable?: boolean;
    draggable?: boolean;
    editable?: boolean;
    zIndex?: number;
  }

  class Circle {
    constructor(options: CircleOptions);
    setMap(map: Map | null): void;
    getMap(): Map | null;
    setCenter(center: LatLng | LatLngLiteral): void;
    getCenter(): LatLng;
    setRadius(radius: number): void;
    getRadius(): number;
    getBounds(): LatLngBounds;
    setOptions(options: CircleOptions): void;
    addListener(eventName: string, handler: (...args: any[]) => void): MapsEventListener;
  }

  // ============= InfoWindow Types =============

  interface InfoWindowOptions {
    content?: string | HTMLElement;
    position?: LatLng | LatLngLiteral;
    maxWidth?: number;
    pixelOffset?: Size;
    zIndex?: number;
    disableAutoPan?: boolean;
    minWidth?: number;
  }

  class InfoWindow {
    constructor(options?: InfoWindowOptions);
    open(map?: Map | null, anchor?: Marker): void;
    close(): void;
    setContent(content: string | HTMLElement): void;
    getContent(): string | HTMLElement | undefined;
    setPosition(position: LatLng | LatLngLiteral): void;
    getPosition(): LatLng | undefined;
    setOptions(options: InfoWindowOptions): void;
    addListener(eventName: string, handler: (...args: any[]) => void): MapsEventListener;
  }

  // ============= MVC Object and Array =============

  class MVCObject {
    addListener(eventName: string, handler: (...args: any[]) => void): MapsEventListener;
    bindTo(key: string, target: MVCObject, targetKey?: string, noNotify?: boolean): void;
    get(key: string): any;
    notify(key: string): void;
    set(key: string, value: any): void;
    setValues(values: any): void;
    unbind(key: string): void;
    unbindAll(): void;
  }

  class MVCArray<T> extends MVCObject {
    constructor(array?: T[]);
    clear(): void;
    forEach(callback: (elem: T, i: number) => void): void;
    getArray(): T[];
    getAt(i: number): T;
    getLength(): number;
    insertAt(i: number, elem: T): void;
    pop(): T;
    push(elem: T): number;
    removeAt(i: number): T;
    setAt(i: number, elem: T): void;
  }

  // ============= Event Types =============

  namespace event {
    function addListener(
      instance: any,
      eventName: string,
      handler: (...args: any[]) => void
    ): MapsEventListener;

    function addListenerOnce(
      instance: any,
      eventName: string,
      handler: (...args: any[]) => void
    ): MapsEventListener;

    function clearInstanceListeners(instance: any): void;
    function clearListeners(instance: any, eventName: string): void;
    function removeListener(listener: MapsEventListener): void;
    function trigger(instance: any, eventName: string, ...args: any[]): void;
  }

  // ============= Geometry Library =============

  namespace geometry {
    namespace spherical {
      function computeDistanceBetween(from: LatLng, to: LatLng, radius?: number): number;
      function computeHeading(from: LatLng, to: LatLng): number;
      function computeOffset(from: LatLng, distance: number, heading: number, radius?: number): LatLng;
      function computeOffsetOrigin(to: LatLng, distance: number, heading: number, radius?: number): LatLng;
      function computeLength(path: Array<LatLng>, radius?: number): number;
      function computeArea(path: Array<LatLng>, radius?: number): number;
      function interpolate(from: LatLng, to: LatLng, fraction: number): LatLng;
    }
  }

  // ============= Geocoding =============

  interface GeocoderRequest {
    address?: string;
    location?: LatLng | LatLngLiteral;
    placeId?: string;
    bounds?: LatLngBounds | LatLngBoundsLiteral;
    region?: string;
    componentRestrictions?: {
      country?: string | string[];
      postalCode?: string;
      route?: string;
      locality?: string;
      administrativeArea?: string;
    };
  }

  interface GeocoderResult {
    address_components: GeocoderAddressComponent[];
    formatted_address: string;
    geometry: GeocoderGeometry;
    place_id: string;
    types: string[];
  }

  interface GeocoderAddressComponent {
    long_name: string;
    short_name: string;
    types: string[];
  }

  interface GeocoderGeometry {
    location: LatLng;
    location_type: string;
    viewport: LatLngBounds;
    bounds?: LatLngBounds;
  }

  enum GeocoderStatus {
    OK = 'OK',
    ZERO_RESULTS = 'ZERO_RESULTS',
    ERROR = 'ERROR'
  }

  class Geocoder {
    geocode(
      request: GeocoderRequest,
      callback: (results: GeocoderResult[], status: GeocoderStatus) => void
    ): void;
  }

  // ============= Directions =============

  interface DirectionsRequest {
    origin: string | LatLng | LatLngLiteral;
    destination: string | LatLng | LatLngLiteral;
    travelMode: TravelMode;
    waypoints?: DirectionsWaypoint[];
    optimizeWaypoints?: boolean;
    provideRouteAlternatives?: boolean;
    avoidHighways?: boolean;
    avoidTolls?: boolean;
  }

  interface DirectionsWaypoint {
    location: string | LatLng | LatLngLiteral;
    stopover?: boolean;
  }

  enum TravelMode {
    DRIVING = 'DRIVING',
    WALKING = 'WALKING',
    BICYCLING = 'BICYCLING',
    TRANSIT = 'TRANSIT'
  }

  interface DirectionsResult {
    routes: DirectionsRoute[];
    geocoded_waypoints: DirectionsGeocodedWaypoint[];
  }

  interface DirectionsRoute {
    legs: DirectionsLeg[];
    overview_path: LatLng[];
    overview_polyline: string;
    bounds: LatLngBounds;
    summary: string;
  }

  interface DirectionsLeg {
    start_address: string;
    end_address: string;
    start_location: LatLng;
    end_location: LatLng;
    distance: Distance;
    duration: Duration;
    steps: DirectionsStep[];
  }

  interface DirectionsStep {
    instructions: string;
    distance: Distance;
    duration: Duration;
    start_location: LatLng;
    end_location: LatLng;
    path: LatLng[];
  }

  interface Distance {
    text: string;
    value: number;
  }

  interface Duration {
    text: string;
    value: number;
  }

  interface DirectionsGeocodedWaypoint {
    place_id: string;
    types: string[];
  }

  enum DirectionsStatus {
    OK = 'OK',
    NOT_FOUND = 'NOT_FOUND',
    ZERO_RESULTS = 'ZERO_RESULTS',
    ERROR = 'ERROR'
  }

  class DirectionsService {
    route(
      request: DirectionsRequest,
      callback: (result: DirectionsResult, status: DirectionsStatus) => void
    ): void;
  }

  // ============= Places =============

  namespace places {
    interface PlaceResult {
      name: string;
      formatted_address?: string;
      geometry?: PlaceGeometry;
      place_id?: string;
      types?: string[];
      address_components?: GeocoderAddressComponent[];
    }

    interface PlaceGeometry {
      location: LatLng;
      viewport: LatLngBounds;
    }

    interface AutocompletePrediction {
      description: string;
      matched_substrings: Array<{
        length: number;
        offset: number;
      }>;
      place_id: string;
      reference: string;
      structured_formatting: {
        main_text: string;
        main_text_matched_substrings: Array<{
          length: number;
          offset: number;
        }>;
        secondary_text: string;
      };
      terms: Array<{
        offset: number;
        value: string;
      }>;
      types: string[];
    }

    interface AutocompleteRequest {
      input: string;
      offset?: number;
      location?: LatLng | LatLngLiteral;
      radius?: number;
      bounds?: LatLngBounds | LatLngBoundsLiteral;
      types?: string[];
      componentRestrictions?: {
        country: string | string[];
      };
    }

    class AutocompleteService {
      getPlacePredictions(
        request: AutocompleteRequest,
        callback: (
          predictions: AutocompletePrediction[] | null,
          status: PlacesServiceStatus
        ) => void
      ): void;
      getQueryPredictions(
        request: AutocompleteRequest,
        callback: (
          predictions: AutocompletePrediction[] | null,
          status: PlacesServiceStatus
        ) => void
      ): void;
    }

    class PlacesService {
      constructor(map: Map);
      findPlaceFromQuery(
        request: FindPlaceFromQueryRequest,
        callback: (results: PlaceResult[], status: PlacesServiceStatus) => void
      ): void;
      getDetails(
        request: PlaceDetailsRequest,
        callback: (result: PlaceResult, status: PlacesServiceStatus) => void
      ): void;
      nearbySearch(
        request: NearbySearchRequest,
        callback: (results: PlaceResult[], status: PlacesServiceStatus) => void
      ): void;
      textSearch(
        request: TextSearchRequest,
        callback: (results: PlaceResult[], status: PlacesServiceStatus) => void
      ): void;
    }

    interface FindPlaceFromQueryRequest {
      query: string;
      fields: string[];
      locationBias?: LatLng | LatLngBounds;
    }

    interface PlaceDetailsRequest {
      placeId: string;
      fields?: string[];
    }

    interface NearbySearchRequest {
      location: LatLng | LatLngLiteral;
      radius: number;
      type?: string;
      keyword?: string;
    }

    interface TextSearchRequest {
      query: string;
      location?: LatLng | LatLngLiteral;
      radius?: number;
    }

    enum PlacesServiceStatus {
      OK = 'OK',
      ZERO_RESULTS = 'ZERO_RESULTS',
      NOT_FOUND = 'NOT_FOUND',
      ERROR = 'ERROR'
    }
  }
}

// Make google.maps available globally as an alias to mappls
declare global {
  interface Window {
    mappls: typeof mappls;
    google: any;
  }

  namespace google {
    namespace maps {
      // Re-export all mappls types
      export type LatLng = mappls.LatLng;
      export type LatLngLiteral = mappls.LatLngLiteral;
      export type LatLngBounds = mappls.LatLngBounds;
      export type LatLngBoundsLiteral = mappls.LatLngBoundsLiteral;
      export type MapTypeId = mappls.MapTypeId;
      export type MapOptions = mappls.MapOptions;
      export type Map = mappls.Map;
      export type MapControls = mappls.MapControls;
      export type ControlPosition = mappls.ControlPosition;
      export type Marker = mappls.Marker;
      export type MarkerOptions = mappls.MarkerOptions;
      export type MarkerLabel = mappls.MarkerLabel;
      export type Icon = mappls.Icon;
      export type Size = mappls.Size;
      export type Point = mappls.Point;
      export type SymbolPath = mappls.SymbolPath;
      export type Animation = mappls.Animation;
      export type Polyline = mappls.Polyline;
      export type PolylineOptions = mappls.PolylineOptions;
      export type Polygon = mappls.Polygon;
      export type PolygonOptions = mappls.PolygonOptions;
      export type Circle = mappls.Circle;
      export type CircleOptions = mappls.CircleOptions;
      export type InfoWindow = mappls.InfoWindow;
      export type InfoWindowOptions = mappls.InfoWindowOptions;
      export type MVCObject = mappls.MVCObject;
      export type MVCArray<T> = mappls.MVCArray<T>;
      export type MapsEventListener = mappls.MapsEventListener;
      export type Geocoder = mappls.Geocoder;
      export type GeocoderRequest = mappls.GeocoderRequest;
      export type GeocoderResult = mappls.GeocoderResult;
      export type GeocoderAddressComponent = mappls.GeocoderAddressComponent;
      export type GeocoderGeometry = mappls.GeocoderGeometry;
      export type GeocoderStatus = mappls.GeocoderStatus;
      export type DirectionsService = mappls.DirectionsService;
      export type DirectionsRequest = mappls.DirectionsRequest;
      export type DirectionsResult = mappls.DirectionsResult;
      export type DirectionsRoute = mappls.DirectionsRoute;
      export type DirectionsLeg = mappls.DirectionsLeg;
      export type DirectionsStep = mappls.DirectionsStep;
      export type DirectionsWaypoint = mappls.DirectionsWaypoint;
      export type DirectionsGeocodedWaypoint = mappls.DirectionsGeocodedWaypoint;
      export type Distance = mappls.Distance;
      export type Duration = mappls.Duration;
      export type TravelMode = mappls.TravelMode;
      export type DirectionsStatus = mappls.DirectionsStatus;
      export type Padding = mappls.Padding;
      export type MapTypeStyle = mappls.MapTypeStyle;
      export type MapRestriction = mappls.MapRestriction;

      export namespace event {
        export function addListener(
          instance: any,
          eventName: string,
          handler: (...args: any[]) => void
        ): MapsEventListener;

        export function addListenerOnce(
          instance: any,
          eventName: string,
          handler: (...args: any[]) => void
        ): MapsEventListener;

        export function clearInstanceListeners(instance: any): void;
        export function clearListeners(instance: any, eventName: string): void;
        export function removeListener(listener: MapsEventListener): void;
        export function trigger(instance: any, eventName: string, ...args: any[]): void;
      }

      export namespace geometry {
        export namespace spherical {
          export function computeDistanceBetween(from: LatLng, to: LatLng, radius?: number): number;
          export function computeHeading(from: LatLng, to: LatLng): number;
          export function computeOffset(from: LatLng, distance: number, heading: number, radius?: number): LatLng;
          export function computeOffsetOrigin(to: LatLng, distance: number, heading: number, radius?: number): LatLng;
          export function computeLength(path: Array<LatLng>, radius?: number): number;
          export function computeArea(path: Array<LatLng>, radius?: number): number;
          export function interpolate(from: LatLng, to: LatLng, fraction: number): LatLng;
        }
      }

      export namespace places {
        export type PlacesService = mappls.places.PlacesService;
        export type PlaceResult = mappls.places.PlaceResult;
        export type PlaceGeometry = mappls.places.PlaceGeometry;
        export type AutocompletePrediction = mappls.places.AutocompletePrediction;
        export type AutocompleteRequest = mappls.places.AutocompleteRequest;
        export type AutocompleteService = mappls.places.AutocompleteService;
        export type FindPlaceFromQueryRequest = mappls.places.FindPlaceFromQueryRequest;
        export type PlaceDetailsRequest = mappls.places.PlaceDetailsRequest;
        export type NearbySearchRequest = mappls.places.NearbySearchRequest;
        export type TextSearchRequest = mappls.places.TextSearchRequest;
        export type PlacesServiceStatus = mappls.places.PlacesServiceStatus;

        // Constructor values
        export const PlacesService: typeof mappls.places.PlacesService;
        export const AutocompleteService: typeof mappls.places.AutocompleteService;
        export const PlacesServiceStatus: typeof mappls.places.PlacesServiceStatus;
      }

      // Constants and enums
      export const SymbolPath: typeof mappls.SymbolPath;
      export const Animation: typeof mappls.Animation;
      export const ControlPosition: typeof mappls.ControlPosition;
      export const GeocoderStatus: typeof mappls.GeocoderStatus;
      export const TravelMode: typeof mappls.TravelMode;
      export const DirectionsStatus: typeof mappls.DirectionsStatus;

      // Constructor values (for instanceof checks and new keyword)
      export const LatLng: typeof mappls.LatLng;
      export const LatLngBounds: typeof mappls.LatLngBounds;
      export const Map: typeof mappls.Map;
      export const Marker: typeof mappls.Marker;
      export const Polyline: typeof mappls.Polyline;
      export const Polygon: typeof mappls.Polygon;
      export const Circle: typeof mappls.Circle;
      export const InfoWindow: typeof mappls.InfoWindow;
      export const Size: typeof mappls.Size;
      export const Point: typeof mappls.Point;
      export const MVCObject: typeof mappls.MVCObject;
      export const MVCArray: typeof mappls.MVCArray;
      export const Geocoder: typeof mappls.Geocoder;
      export const DirectionsService: typeof mappls.DirectionsService;
    }
  }
}

export = mappls;
export as namespace mappls;
