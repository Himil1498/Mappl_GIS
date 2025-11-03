import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode
} from "react";
import { useAppSelector, useAppDispatch } from "../store";
import { setMapInstance, setViewport } from "../store/slices/mapSlice";
import { addNotification } from "../store/slices/uiSlice";
import { loadIndiaBoundary } from "../utils/indiaBoundaryCheck";

interface MapplsContextType {
  isLoaded: boolean;
  loadError: string | null;
  mapInstance: any | null;
  createMap: (
    container: string | HTMLElement,
    customOptions?: any
  ) => any;
  geocoder: any | null;
  placesService: any | null;
}

const MapplsContext = createContext<MapplsContextType | undefined>(
  undefined
);

interface MapplsProviderProps {
  children: ReactNode;
}

// Configuration for Mappls (MapMyIndia)
const MAPPLS_CONFIG = {
  sdkKey: process.env.REACT_APP_MAPPLS_SDK_KEY || "8956e55f92f8b202fcc5a9137b658db7",
  clientId: process.env.REACT_APP_MAPPLS_CLIENT_ID || "",
  clientSecret: process.env.REACT_APP_MAPPLS_CLIENT_SECRET || "",
  version: "3.0",
  layer: "vector"
};

// Default map options for Indian telecom companies
const getDefaultMapOptions = () => ({
  center: { lat: 20.5937, lng: 78.9629 }, // Center of India
  zoom: 5,
  zoomControl: true,
  location: true,
  fullscreenControl: true,
  clickableIcons: false,
  backgroundColor: "#f5f5f5"
});

export const MapplsProvider: React.FC<MapplsProviderProps> = ({
  children
}) => {
  const dispatch = useAppDispatch();
  const { mapInstance } = useAppSelector((state) => state.map);

  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [geocoder, setGeocoder] = useState<any>(null);
  const [placesService, setPlacesService] = useState<any>(null);

  useEffect(() => {
    const initializeMappls = async () => {
      try {
        // Check if Mappls SDK is already loaded
        if (!window.mappls) {
          // Create script element
          const script = document.createElement("script");
          script.src = `https://apis.mappls.com/advancedmaps/api/${MAPPLS_CONFIG.sdkKey}/map_sdk?layer=${MAPPLS_CONFIG.layer}&v=${MAPPLS_CONFIG.version}&callback=initMapplsSDK`;
          script.async = true;
          script.defer = true;

          // Create a promise that resolves when the SDK is loaded
          const loadPromise = new Promise((resolve, reject) => {
            // Define global callback function
            (window as any).initMapplsSDK = () => {
              resolve(true);
            };

            script.onerror = () => {
              reject(new Error("Failed to load Mappls SDK"));
            };
          });

          // Append script to document
          document.head.appendChild(script);

          // Wait for SDK to load
          await loadPromise;
        }

        // SDK is loaded
        setIsLoaded(true);
        setLoadError(null);

        // Initialize services if available
        if (window.mappls) {
          // Check if Mappls has geocoding service
          // Note: Mappls geocoding may require additional setup
          // For now, we'll set it to null and implement later if needed
          setGeocoder(null); // Will implement Mappls geocoding API separately
          setPlacesService(null); // Will implement Mappls Places API separately
        }

        // Load India boundary for GIS tool restrictions
        // TODO: Re-implement for Mappls (Google Maps dependency removed)
        // Mappls is India-focused so boundary checking may not be needed
        // try {
        //   await loadIndiaBoundary();
        //   console.log("India boundary loaded successfully");
        // } catch (error) {
        //   console.error("Failed to load India boundary:", error);
        // }
        console.log("India boundary check skipped (Mappls is India-focused)");

        dispatch(
          addNotification({
            type: "success",
            title: "Maps API Loaded",
            message: "Mappls API has been successfully loaded",
            autoClose: true,
            duration: 3000
          })
        );
      } catch (error) {
        const errorMsg =
          error instanceof Error
            ? error.message
            : "Unknown error occurred while loading Mappls API";
        setLoadError(errorMsg);
        setIsLoaded(false);

        dispatch(
          addNotification({
            type: "error",
            title: "Maps Initialization Error",
            message: errorMsg,
            autoClose: false
          })
        );
      }
    };

    initializeMappls();
  }, [dispatch]);

  const createMap = (
    container: string | HTMLElement,
    customOptions?: any
  ) => {
    if (!isLoaded || !window.mappls) {
      console.warn("Mappls API not loaded yet");
      return null;
    }

    try {
      const defaultOptions = getDefaultMapOptions();
      // Merge custom options with defaults (custom options take precedence)
      const mapOptions = { ...defaultOptions, ...customOptions };

      // Get container ID - Mappls requires the ID string, not the element
      let containerId: string;
      if (typeof container === 'string') {
        containerId = container;
      } else {
        // Extract ID from the element, or default to 'map'
        containerId = container.id || 'map';

        // If the element doesn't have an ID, set it
        if (!container.id) {
          container.id = 'map';
          console.log('Added ID "map" to container element');
        }
      }

      console.log('Creating Mappls map with container ID:', containerId);

      // Create Mappls map instance
      // Mappls is based on Leaflet, so the map creation is synchronous
      const map = new window.mappls.Map(containerId, mapOptions);

      // Verify map was created successfully
      if (!map || typeof map.on !== 'function') {
        throw new Error('Map object was not created properly or is missing event listener methods');
      }

      console.log('Map instance created, adding event listeners...');

      // Set up event listeners for map interactions
      // Mappls uses Leaflet's event system
      map.on("moveend", () => {
        try {
          const center = map.getCenter();
          if (center) {
            dispatch(
              setViewport({
                center: { lat: center.lat, lng: center.lng },
                zoom: map.getZoom() || 5
              })
            );
          }
        } catch (err) {
          console.error('Error in moveend handler:', err);
        }
      });

      map.on("zoomend", () => {
        try {
          const center = map.getCenter();
          if (center) {
            dispatch(
              setViewport({
                center: { lat: center.lat, lng: center.lng },
                zoom: map.getZoom() || 5
              })
            );
          }
        } catch (err) {
          console.error('Error in zoomend handler:', err);
        }
      });

      // Store map instance in Redux
      dispatch(setMapInstance(map));

      console.log("Mappls map created successfully");
      return map;
    } catch (error) {
      console.error("Error creating map:", error);
      const errorMsg =
        error instanceof Error
          ? error.message
          : "Failed to create map instance";

      dispatch(
        addNotification({
          type: "error",
          title: "Map Creation Error",
          message: errorMsg,
          autoClose: false
        })
      );

      return null;
    }
  };

  const contextValue: MapplsContextType = {
    isLoaded,
    loadError,
    mapInstance,
    createMap,
    geocoder,
    placesService
  };

  return (
    <MapplsContext.Provider value={contextValue}>
      {children}
    </MapplsContext.Provider>
  );
};

export const useMappls = () => {
  const context = useContext(MapplsContext);
  if (context === undefined) {
    throw new Error("useMappls must be used within a MapplsProvider");
  }
  return context;
};

// For backward compatibility, export as useGoogleMaps too
// This allows existing code to work without changes
export const useGoogleMaps = useMappls;

// Extend window interface for TypeScript
declare global {
  interface Window {
    mappls: any;
    initMapplsSDK?: () => void;
  }
}
