/**
 * Phase 4: GIS Tools Type Definitions
 * Complete type system for all GIS tools
 */

// ===== 4.1 Distance Measurement Tool =====
export interface DistanceMeasurement {
  id: string | number;
  name?: string;
  measurement_name?: string; // Backend field
  points: Array<{
    lat: number;
    lng: number;
    label: string; // A, B, C, etc.
  }>;
  totalDistance?: number; // in meters
  total_distance?: number; // Backend field
  segments?: Array<{
    distance: number; // in meters
    from: string; // point label
    to: string; // point label
  }>;
  createdAt?: Date;
  created_at?: string | Date; // Backend field
  updatedAt?: Date;
  updated_at?: string | Date; // Backend field
  streetViewEnabled?: boolean;
  color?: string;
  description?: string;
  notes?: string; // Backend field
  username?: string; // Backend field
  user_id?: number; // Backend field
  // Elevation data (optional)
  elevation_data?: Array<{
    elevation: number; // in meters
    resolution: number;
    location: {
      lat: number;
      lng: number;
    };
    distance: number; // from start point in meters
  }>;
  min_elevation?: number;
  max_elevation?: number;
  elevation_gain?: number;
  elevation_loss?: number;
}

// Segment-wise elevation statistics
export interface SegmentElevation {
  from: string; // Point label (e.g., "A")
  to: string; // Point label (e.g., "B")
  fromElevation: number; // Starting elevation in meters
  toElevation: number; // Ending elevation in meters
  elevationChange: number; // Positive for gain, negative for loss
  gain: number; // Positive elevation change only
  loss: number; // Absolute value of negative elevation change
  grade: number; // Percentage grade (elevation change / distance * 100)
  distance: number; // Segment distance in meters
}

// ===== 4.2 Polygon Drawing Tool =====
export interface PolygonData {
  id: string | number;
  name?: string;
  polygon_name?: string; // Backend field
  vertices?: Array<{
    lat: number;
    lng: number;
  }>;
  coordinates?: Array<{
    lat: number;
    lng: number;
  }>; // Backend field (alias for vertices)
  area?: number; // in square meters
  perimeter?: number; // in meters
  color?: string;
  fill_color?: string; // Backend field
  stroke_color?: string; // Backend field
  fillOpacity?: number;
  strokeWeight?: number;
  createdAt?: Date;
  created_at?: string | Date; // Backend field
  updatedAt?: Date;
  updated_at?: string | Date; // Backend field
  description?: string;
  notes?: string; // Backend field
  username?: string; // Backend field
  user_id?: number; // Backend field
}

// Type alias for backward compatibility
export type PolygonDrawing = PolygonData;

// ===== 4.3 Radius (Circle) Drawing Tool =====
export interface CircleData {
  id: string | number;
  name?: string;
  circle_name?: string; // Backend field
  center?: {
    lat: number;
    lng: number;
  };
  center_lat?: number; // Backend field
  center_lng?: number; // Backend field
  radius?: number; // in meters
  perimeter?: number; // in meters
  area?: number; // in square meters
  color?: string;
  fill_color?: string; // Backend field
  stroke_color?: string; // Backend field
  fillOpacity?: number;
  strokeWeight?: number;
  createdAt?: Date;
  created_at?: string | Date; // Backend field
  updatedAt?: Date;
  updated_at?: string | Date; // Backend field
  description?: string;
  notes?: string; // Backend field
  username?: string; // Backend field
  user_id?: number; // Backend field
}

// Type alias for backward compatibility
export type CircleDrawing = CircleData;

// ===== 4.4 Elevation Profile Tool =====
export interface ElevationProfile {
  id: string | number;
  name?: string;
  profile_name?: string; // Backend field
  points?: Array<{
    lat: number;
    lng: number;
  }>;
  elevationData?: Array<{
    elevation: number; // in meters
    resolution: number;
    location: {
      lat: number;
      lng: number;
    };
    distance: number; // from start point in meters
  }>;
  elevation_data?: Array<{
    elevation: number; // in meters
    resolution: number;
    location: {
      lat: number;
      lng: number;
    };
    distance: number; // from start point in meters
  }>; // Backend field
  highPoint?: {
    elevation: number;
    location: {
      lat: number;
      lng: number;
    };
  };
  lowPoint?: {
    elevation: number;
    location: {
      lat: number;
      lng: number;
    };
  };
  totalDistance?: number;
  total_distance?: number; // Backend field
  elevationGain?: number; // total ascent
  elevation_gain?: number; // Backend field
  elevationLoss?: number; // total descent
  elevation_loss?: number; // Backend field
  min_elevation?: number; // Backend field
  max_elevation?: number; // Backend field
  graph?: {
    type: "line";
    data: any;
    options: any;
  };
  createdAt?: Date;
  created_at?: string | Date; // Backend field
  updatedAt?: Date;
  updated_at?: string | Date; // Backend field
  description?: string;
  notes?: string; // Backend field
  username?: string; // Backend field
  user_id?: number; // Backend field
}

// ===== 4.5 Sector RF Tool =====
export interface SectorRFData {
  id: string | number;
  name?: string;
  sector_name?: string; // Backend field
  center?: {
    lat: number;
    lng: number;
  };
  tower_lat?: number; // Backend field
  tower_lng?: number; // Backend field
  radius?: number; // in meters
  azimuth?: number; // direction in degrees (0-360, 0 = North)
  beamwidth?: number; // angle width in degrees (e.g., 30, 60, 90, 120)

  // Tower/Site information
  towerId?: string;
  towerName?: string;
  sectorName?: string; // e.g., "Sector A", "Alpha"

  // RF Technical Details
  frequency?: number; // in MHz
  bandwidth?: number; // in MHz
  technology?: "2G" | "3G" | "4G" | "5G" | "Wi-Fi" | "Other";
  antennaHeight?: number; // in meters
  transmitPower?: number; // in dBm
  gain?: number; // antenna gain in dBi
  tilt?: number; // mechanical/electrical tilt in degrees

  // Coverage area calculations
  area?: number; // in square meters
  arcLength?: number; // length of the arc in meters

  // Visualization
  color?: string;
  fill_color?: string; // Backend field
  stroke_color?: string; // Backend field
  fillOpacity?: number;
  strokeWeight?: number;

  // Metadata
  createdAt?: Date;
  created_at?: string | Date; // Backend field
  updatedAt?: Date;
  updated_at?: string | Date; // Backend field
  createdBy?: string;
  description?: string;
  notes?: string; // Backend field
  username?: string; // Backend field
  user_id?: number; // Backend field
  status?: "Active" | "Inactive" | "Planned" | "Testing";
}

// Type alias for backward compatibility
export type SectorRF = SectorRFData;

// ===== 4.6 Infrastructure Management Tool =====
export type InfrastructureType = "POP" | "SubPOP";
export type InfrastructureSource = "KML" | "Manual";

export interface Infrastructure {
  id: string;
  type: InfrastructureType;
  name: string;
  uniqueId: string; // e.g., "POP.3mRVeZ" or "SUBPOP.4nKLpQ"
  networkId: string; // e.g., "BHARAT-POP.3mRVeZ"
  refCode?: string; // Reference Code
  coordinates: {
    lat: number;
    lng: number;
  };
  address: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    landmark?: string;
  };
  contactName: string;
  contactNo: string;
  contactEmail?: string;

  // Rental Information
  isRented: boolean;
  rentAmount?: number;
  agreementDates?: {
    start: Date;
    end: Date;
  };
  landlordName?: string;
  landlordContact?: string;
  natureOfBusiness?: string;
  owner?: string;

  // Technical Details
  structureType: "Tower" | "Building" | "Ground" | "Rooftop" | "Other";
  height?: number; // in meters
  upsAvailability: boolean;
  upsCapacity?: string;
  backupCapacity: string; // battery backup hours or KVA
  powerSource: "Grid" | "Solar" | "Hybrid" | "Generator";

  // Equipment Details
  equipmentList?: Array<{
    name: string;
    model: string;
    quantity: number;
    installDate?: Date;
  }>;

  // Connectivity
  connectedTo?: string[]; // IDs of connected POPs
  bandwidth?: string;

  // Metadata
  source: InfrastructureSource;
  kmlFileName?: string; // if from KML
  createdBy?: string;
  createdOn: Date;
  updatedOn: Date;
  status: "Active" | "Inactive" | "Maintenance" | "Planned" | "RFS";
  notes?: string;
}

// ===== Tool State Management =====
export interface GISToolsState {
  distanceMeasurements: DistanceMeasurement[];
  polygons: PolygonData[];
  circles: CircleData[];
  elevationProfiles: ElevationProfile[];
  infrastructures: Infrastructure[];
  sectorRFs: SectorRFData[];

  // Active tool
  activeTool: GISToolType | null;

  // Selected items
  selectedItem: {
    type: GISToolType;
    id: string;
  } | null;
}

export type GISToolType =
  | "distance"
  | "polygon"
  | "circle"
  | "elevation"
  | "infrastructure"
  | "sectorRF"
  | "none";

// ===== Tool Actions =====
export interface ToolAction {
  type: "create" | "edit" | "delete" | "view" | "undo";
  toolType: GISToolType;
  data?: any;
}

// ===== KML Import =====
export interface KMLImportResult {
  success: boolean;
  itemsImported: number;
  errors: string[];
  infrastructures: Infrastructure[];
}

// ===== Filter Options =====
export interface InfrastructureFilters {
  type?: InfrastructureType;
  source?: InfrastructureSource;
  status?: Infrastructure["status"];
  state?: string;
  city?: string;
  searchTerm?: string;
}

// ===== Chart Configuration =====
export interface ChartConfig {
  type: "line" | "bar" | "scatter";
  data: {
    labels: string[];
    datasets: Array<{
      label: string;
      data: number[];
      borderColor?: string;
      backgroundColor?: string;
      fill?: boolean;
    }>;
  };
  options: {
    responsive: boolean;
    maintainAspectRatio: boolean;
    scales?: any;
    plugins?: any;
  };
}

// ===== Export/Import =====
export interface GISToolsExport {
  version: string;
  exportDate: Date;
  distanceMeasurements: DistanceMeasurement[];
  polygons: PolygonData[];
  circles: CircleData[];
  elevationProfiles: ElevationProfile[];
  infrastructures: Infrastructure[];
}

// ===== Phase 5: Data Hub =====
export type DataHubEntryType =
  | "Distance"
  | "Polygon"
  | "Circle"
  | "Elevation"
  | "Infrastructure"
  | "SectorRF";
export type DataHubSource = "Manual" | "Import";
export type ExportFormat = "XLSX" | "CSV" | "KML" | "KMZ" | "JSON";

export interface DataHubEntry {
  id: string;
  type: DataHubEntryType;
  name: string;
  createdAt: Date;
  savedAt: Date;
  fileSize: number; // in bytes
  source: DataHubSource;
  data:
    | DistanceMeasurement
    | PolygonData
    | CircleData
    | ElevationProfile
    | Infrastructure
    | SectorRFData;
  description?: string;
  tags?: string[];
  userId?: number; // User who created this entry
  username?: string; // Username of creator
}

export interface DataHubStats {
  totalEntries: number;
  totalSize: number; // in bytes
  byType: {
    Distance: number;
    Polygon: number;
    Circle: number;
    Elevation: number;
    Infrastructure: number;
    SectorRF: number;
  };
  bySource: {
    Manual: number;
    Import: number;
  };
}

export interface DataHubFilters {
  type?: DataHubEntryType;
  source?: DataHubSource;
  dateFrom?: Date;
  dateTo?: Date;
  searchTerm?: string;
  tags?: string[];
}

export interface ExportOptions {
  format: ExportFormat;
  includeMetadata: boolean;
  selectedIds?: string[];
}

// ===== Undo/Redo History =====
export interface HistoryState {
  past: GISToolsState[];
  present: GISToolsState;
  future: GISToolsState[];
}

// ===== Tool Configuration =====
export interface ToolConfig {
  distanceMeasurement: {
    defaultColor: string;
    showLabels: boolean;
    streetViewEnabled: boolean;
    maxPoints: number;
  };
  polygon: {
    defaultColor: string;
    defaultFillOpacity: number;
    defaultStrokeWeight: number;
    minVertices: number;
  };
  circle: {
    defaultColor: string;
    defaultFillOpacity: number;
    defaultStrokeWeight: number;
    minRadius: number;
    maxRadius: number;
  };
  elevation: {
    samplePoints: number;
    chartHeight: number;
    showGrid: boolean;
  };
  infrastructure: {
    popIcon: string;
    subPopIcon: string;
    kmlPopIcon: string;
    kmlSubPopIcon: string;
  };
  sectorRF: {
    defaultColor: string;
    defaultFillOpacity: number;
    defaultStrokeWeight: number;
    defaultRadius: number; // in meters
    defaultBeamwidth: number; // in degrees
    minRadius: number;
    maxRadius: number;
    presetBeamwidths: number[]; // e.g., [30, 60, 90, 120, 180]
  };
}

// ===== Service Exports =====
// These are placeholder service objects for components that import them
// The actual implementation is handled by the components themselves

export const gisToolsService = {
  // Placeholder for general GIS tools service
  fetchAll: (params?: any) => Promise.resolve([]),
  save: (data?: any) => Promise.resolve({}),
  delete: (id?: any) => Promise.resolve({}),
  getAllUserData: (userId?: any) => Promise.resolve({
    distanceMeasurements: [],
    polygonDrawings: [],
    circleDrawings: [],
    sectorRF: [],
    elevationProfiles: []
  }),
  getAllAggregated: (params?: any) => Promise.resolve({
    total: 0,
    distanceMeasurements: [],
    polygonDrawings: [],
    circleDrawings: [],
    sectorRF: [],
    elevationProfiles: []
  }),
};

export const distanceMeasurementService = {
  // Placeholder for distance measurement service
  create: (data?: any) => Promise.resolve({}),
  update: (id?: any, data?: any) => Promise.resolve({}),
  delete: (id?: any) => Promise.resolve({}),
  fetchAll: (params?: any) => Promise.resolve([]),
};

export const polygonDrawingService = {
  // Placeholder for polygon drawing service
  create: (data?: any) => Promise.resolve({}),
  update: (id?: any, data?: any) => Promise.resolve({}),
  delete: (id?: any) => Promise.resolve({}),
  fetchAll: (params?: any) => Promise.resolve([]),
};

export const circleDrawingService = {
  // Placeholder for circle drawing service
  create: (data?: any) => Promise.resolve({}),
  update: (id?: any, data?: any) => Promise.resolve({}),
  delete: (id?: any) => Promise.resolve({}),
  fetchAll: (params?: any) => Promise.resolve([]),
};

export const elevationProfileService = {
  // Placeholder for elevation profile service
  create: (data?: any) => Promise.resolve({}),
  update: (id?: any, data?: any) => Promise.resolve({}),
  delete: (id?: any) => Promise.resolve({}),
  fetchAll: (params?: any) => Promise.resolve([]),
};

export const sectorRFService = {
  // Placeholder for sector RF service
  create: (data?: any) => Promise.resolve({}),
  update: (id?: any, data?: any) => Promise.resolve({}),
  delete: (id?: any) => Promise.resolve({}),
  fetchAll: (params?: any) => Promise.resolve([]),
};

// ===== End of Phase 4: GIS Tools Type Definitions ===== 