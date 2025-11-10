/// <reference path="./types/mappls.d.ts" />

// This file provides global type declarations for the application
// It ensures that google.maps types are available everywhere for backward compatibility

// Leaflet type declarations (Mappls is based on Leaflet)
declare global {
  interface Window {
    L: any; // Leaflet is available globally via Mappls SDK
    indiaGeoJson?: any; // India state boundaries GeoJSON
  }
}
