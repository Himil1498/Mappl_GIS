import React, { useState, useEffect } from 'react';
import { useAppSelector } from '../../store';
import { getUserAssignedRegions } from '../../utils/regionMapping';

interface BoundarySettings {
  enabled: boolean;
  color: string;
  opacity: number;
  dimWhenToolActive: boolean;
  dimmedOpacity: number;
}

export interface MapPreferences {
  default_zoom: number;
  default_center: { lat: number; lng: number } | null;
  default_region_id: number | null;
  boundary: BoundarySettings;
}

interface MapSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  settings: BoundarySettings;
  onSettingsChange: (settings: BoundarySettings) => void;
  map: any | null; // Mappls map instance
  currentPreferences?: MapPreferences;
  onSaveAllPreferences?: (prefs: MapPreferences) => void;
}

const MapSettings: React.FC<MapSettingsProps> = ({
  isOpen,
  onClose,
  settings,
  onSettingsChange,
  map,
  currentPreferences,
  onSaveAllPreferences
}) => {
  const { user } = useAppSelector((state) => state.auth);
  const [localSettings, setLocalSettings] = useState<BoundarySettings>(settings);
  const [activeTab, setActiveTab] = useState<'view' | 'boundary'>('view');

  // Default View Preferences
  const [defaultZoom, setDefaultZoom] = useState<number>(
    currentPreferences?.default_zoom || 10
  );
  const [defaultCenter, setDefaultCenter] = useState<{ lat: number; lng: number } | null>(
    currentPreferences?.default_center || null
  );
  const [defaultRegionId, setDefaultRegionId] = useState<number | null>(
    currentPreferences?.default_region_id || null
  );
  const [assignedRegions, setAssignedRegions] = useState<string[]>([]);
  const [useCurrentView, setUseCurrentView] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  // Load user's assigned regions
  useEffect(() => {
    const loadRegions = async () => {
      if (user) {
        const regions = await getUserAssignedRegions(user);
        setAssignedRegions(regions);
      }
    };
    loadRegions();
  }, [user]);

  // Update current preferences when props change
  useEffect(() => {
    if (currentPreferences) {
      setDefaultZoom(currentPreferences.default_zoom || 10);
      setDefaultCenter(currentPreferences.default_center);
      setDefaultRegionId(currentPreferences.default_region_id);
    }
  }, [currentPreferences]);

  const handleSave = async () => {
    setIsSaving(true);

    // Save boundary settings (old behavior)
    onSettingsChange(localSettings);
    localStorage.setItem('mapBoundarySettings', JSON.stringify(localSettings));

    // Save all preferences if callback provided
    if (onSaveAllPreferences) {
      const allPreferences: MapPreferences = {
        default_zoom: defaultZoom,
        default_center: defaultCenter,
        default_region_id: defaultRegionId,
        boundary: localSettings
      };
      await onSaveAllPreferences(allPreferences);
    }

    setTimeout(() => {
      setIsSaving(false);
      onClose();
    }, 500);
  };

  const handleReset = () => {
    if (activeTab === 'boundary') {
      const defaultSettings: BoundarySettings = {
        enabled: true,
        color: '#3B82F6',
        opacity: 0.5,
        dimWhenToolActive: true,
        dimmedOpacity: 0.2
      };
      setLocalSettings(defaultSettings);
    } else {
      // Reset view preferences to system defaults
      setDefaultZoom(10);
      setDefaultCenter(null);
      setDefaultRegionId(null);
      setUseCurrentView(false);
    }
  };

  const handleSaveCurrentView = () => {
    if (map) {
      const center = map.getCenter();
      const zoom = map.getZoom();

      if (center && zoom) {
        setDefaultCenter({ lat: center.lat(), lng: center.lng() });
        setDefaultZoom(zoom);
        setUseCurrentView(true);
      }
    }
  };

  const handleCenterOnRegion = (regionName: string) => {
    // Region centers mapping (approximate centers for major Indian states)
    const regionCenters: { [key: string]: { lat: number; lng: number } } = {
      'Andhra Pradesh': { lat: 15.9129, lng: 79.7400 },
      'Arunachal Pradesh': { lat: 28.2180, lng: 94.7278 },
      'Assam': { lat: 26.2006, lng: 92.9376 },
      'Bihar': { lat: 25.0961, lng: 85.3131 },
      'Chhattisgarh': { lat: 21.2787, lng: 81.8661 },
      'Goa': { lat: 15.2993, lng: 74.1240 },
      'Gujarat': { lat: 22.2587, lng: 71.1924 },
      'Haryana': { lat: 29.0588, lng: 76.0856 },
      'Himachal Pradesh': { lat: 31.1048, lng: 77.1734 },
      'Jharkhand': { lat: 23.6102, lng: 85.2799 },
      'Karnataka': { lat: 15.3173, lng: 75.7139 },
      'Kerala': { lat: 10.8505, lng: 76.2711 },
      'Madhya Pradesh': { lat: 22.9734, lng: 78.6569 },
      'Maharashtra': { lat: 19.7515, lng: 75.7139 },
      'Manipur': { lat: 24.6637, lng: 93.9063 },
      'Meghalaya': { lat: 25.4670, lng: 91.3662 },
      'Mizoram': { lat: 23.1645, lng: 92.9376 },
      'Nagaland': { lat: 26.1584, lng: 94.5624 },
      'Odisha': { lat: 20.9517, lng: 85.0985 },
      'Punjab': { lat: 31.1471, lng: 75.3412 },
      'Rajasthan': { lat: 27.0238, lng: 74.2179 },
      'Sikkim': { lat: 27.5330, lng: 88.5122 },
      'Tamil Nadu': { lat: 11.1271, lng: 78.6569 },
      'Telangana': { lat: 18.1124, lng: 79.0193 },
      'Tripura': { lat: 23.9408, lng: 91.9882 },
      'Uttar Pradesh': { lat: 26.8467, lng: 80.9462 },
      'Uttarakhand': { lat: 30.0668, lng: 79.0193 },
      'West Bengal': { lat: 22.9868, lng: 87.8550 },
      'Delhi': { lat: 28.7041, lng: 77.1025 },
      'Jammu and Kashmir': { lat: 33.7782, lng: 76.5762 },
      'Ladakh': { lat: 34.1526, lng: 77.5771 },
      'Andaman and Nicobar Islands': { lat: 11.7401, lng: 92.6586 },
      'Chandigarh': { lat: 30.7333, lng: 76.7794 },
      'Dadra and Nagar Haveli and Daman and Diu': { lat: 20.1809, lng: 73.0169 },
      'Lakshadweep': { lat: 10.5667, lng: 72.6417 },
      'Puducherry': { lat: 11.9416, lng: 79.8083 }
    };

    const center = regionCenters[regionName];
    if (center) {
      setDefaultCenter(center);
      setDefaultZoom(8); // Appropriate zoom for state level
      setUseCurrentView(false);
    }
  };

  const getZoomLevelLabel = (zoom: number) => {
    if (zoom <= 5) return 'Country Level';
    if (zoom <= 8) return 'State Level';
    if (zoom <= 11) return 'Region Level';
    if (zoom <= 14) return 'City Level';
    if (zoom <= 16) return 'District Level';
    return 'Street Level';
  };

  if (!isOpen) return null;

  // Preset colors with labels
  const presetColors = [
    { name: 'Blue', value: '#3B82F6', gradient: 'from-blue-400 to-blue-600' },
    { name: 'Green', value: '#10B981', gradient: 'from-green-400 to-green-600' },
    { name: 'Purple', value: '#8B5CF6', gradient: 'from-purple-400 to-purple-600' },
    { name: 'Red', value: '#EF4444', gradient: 'from-red-400 to-red-600' },
    { name: 'Orange', value: '#F59E0B', gradient: 'from-orange-400 to-orange-600' },
    { name: 'Pink', value: '#EC4899', gradient: 'from-pink-400 to-pink-600' },
    { name: 'Cyan', value: '#06B6D4', gradient: 'from-cyan-400 to-cyan-600' },
    { name: 'Indigo', value: '#6366F1', gradient: 'from-indigo-400 to-indigo-600' }
  ];

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden flex flex-col animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Gradient */}
        <div className="relative bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-600 px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 backdrop-blur-sm rounded-xl">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Map Preferences</h2>
                <p className="text-blue-100 text-sm">Customize your map experience</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/20 transition-all duration-200 group"
            >
              <svg className="w-6 h-6 text-white group-hover:rotate-90 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setActiveTab('view')}
              className={`flex-1 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 ${
                activeTab === 'view'
                  ? 'bg-white text-blue-600 shadow-lg'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Default View
              </span>
            </button>
            <button
              onClick={() => setActiveTab('boundary')}
              className={`flex-1 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 ${
                activeTab === 'boundary'
                  ? 'bg-white text-blue-600 shadow-lg'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                Boundary Styling
              </span>
            </button>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50 dark:bg-gray-900/50">
          {activeTab === 'view' ? (
            <>
              {/* Info Banner */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                      Personalize Your Map View
                    </h4>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      Set your preferred default position and zoom level. The map will open to this view every time you log in.
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleSaveCurrentView}
                  disabled={!map}
                  className="group relative overflow-hidden flex items-center justify-center gap-2 px-4 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-semibold">Save Current View</span>
                </button>

                <button
                  onClick={() => {
                    setDefaultCenter(null);
                    setDefaultZoom(10);
                    setUseCurrentView(false);
                  }}
                  className="group relative overflow-hidden flex items-center justify-center gap-2 px-4 py-4 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-md hover:shadow-lg border border-gray-200 dark:border-gray-700 transform hover:-translate-y-0.5"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span className="text-sm font-semibold">Use System Default</span>
                </button>
              </div>

              {/* Default Zoom with Enhanced Styling */}
              <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                    </svg>
                    Default Zoom Level
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">{defaultZoom}</span>
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-md">
                      {getZoomLevelLabel(defaultZoom)}
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min="4"
                  max="18"
                  value={defaultZoom}
                  onChange={(e) => setDefaultZoom(parseInt(e.target.value))}
                  className="w-full h-3 bg-gradient-to-r from-blue-200 via-blue-400 to-blue-600 rounded-lg appearance-none cursor-pointer slider-thumb"
                  style={{
                    background: `linear-gradient(to right, #93C5FD ${((defaultZoom - 4) / 14) * 100}%, #E5E7EB ${((defaultZoom - 4) / 14) * 100}%)`
                  }}
                />
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-2 px-1">
                  <span className="flex flex-col items-center">
                    <span className="font-medium">4</span>
                    <span className="text-[10px]">Country</span>
                  </span>
                  <span className="flex flex-col items-center">
                    <span className="font-medium">8</span>
                    <span className="text-[10px]">State</span>
                  </span>
                  <span className="flex flex-col items-center">
                    <span className="font-medium">12</span>
                    <span className="text-[10px]">City</span>
                  </span>
                  <span className="flex flex-col items-center">
                    <span className="font-medium">18</span>
                    <span className="text-[10px]">Street</span>
                  </span>
                </div>
              </div>

              {/* Default Center Display with Enhanced Card */}
              <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Default Center Position
                </label>
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                  {defaultCenter ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg">
                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Latitude:</span>
                        <span className="text-sm font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-md">
                          {defaultCenter.lat.toFixed(6)}°
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg">
                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Longitude:</span>
                        <span className="text-sm font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-md">
                          {defaultCenter.lng.toFixed(6)}°
                        </span>
                      </div>
                      {useCurrentView && (
                        <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                          <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span className="text-sm font-medium text-green-700 dark:text-green-400">
                            Using current map view
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <svg className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                        Using system default (All India view)
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Region Selection with Enhanced Grid */}
              {assignedRegions.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                  <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Quick Jump to Assigned Region
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                    {assignedRegions.map((region) => (
                      <button
                        key={region}
                        onClick={() => handleCenterOnRegion(region)}
                        className="group px-3 py-2.5 text-left text-sm bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600 hover:from-blue-50 hover:to-blue-100 dark:hover:from-blue-900/30 dark:hover:to-blue-800/30 text-gray-900 dark:text-white rounded-lg transition-all border border-gray-200 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-md transform hover:-translate-y-0.5"
                      >
                        <span className="flex items-center gap-2">
                          <svg className="w-3 h-3 text-gray-400 group-hover:text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                          </svg>
                          <span className="font-medium">{region}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-3 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Click a region to center the map there
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Boundary Settings Tab with Enhanced UI */}
              {/* Enable/Disable Boundaries */}
              <div className="bg-gradient-to-r from-white to-gray-50 dark:from-gray-800 dark:to-gray-700 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Show Boundaries
                    </label>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Display region boundaries on the map
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setLocalSettings({ ...localSettings, enabled: !localSettings.enabled })
                    }
                    className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${
                      localSettings.enabled ? 'bg-gradient-to-r from-blue-600 to-blue-700' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform ${
                        localSettings.enabled ? 'translate-x-8' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Color Picker with Enhanced Grid */}
              <div className={`transition-all duration-200 ${localSettings.enabled ? '' : 'opacity-50 pointer-events-none'}`}>
                <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                  <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                    </svg>
                    Boundary Color
                  </label>
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {presetColors.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => setLocalSettings({ ...localSettings, color: color.value })}
                        className={`group relative h-14 rounded-xl overflow-hidden transition-all ${
                          localSettings.color === color.value
                            ? 'ring-4 ring-blue-500 ring-offset-2 dark:ring-offset-gray-800 scale-105'
                            : 'hover:scale-105 ring-2 ring-gray-200 dark:ring-gray-600'
                        }`}
                        title={color.name}
                      >
                        <div className={`absolute inset-0 bg-gradient-to-br ${color.gradient}`}></div>
                        {localSettings.color === color.value && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <label className="text-xs font-medium text-gray-600 dark:text-gray-400">Custom Color:</label>
                    <input
                      type="color"
                      value={localSettings.color}
                      onChange={(e) =>
                        setLocalSettings({ ...localSettings, color: e.target.value })
                      }
                      className="h-10 w-24 rounded-lg border-2 border-gray-300 dark:border-gray-600 cursor-pointer"
                    />
                    <span className="text-xs font-mono font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700">
                      {localSettings.color}
                    </span>
                  </div>
                </div>
              </div>

              {/* Opacity Slider with Enhanced Styling */}
              <div className={`transition-all duration-200 ${localSettings.enabled ? '' : 'opacity-50 pointer-events-none'}`}>
                <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-semibold text-gray-900 dark:text-white">
                      Normal Opacity
                    </label>
                    <span className="text-xl font-bold text-blue-600 dark:text-blue-400">
                      {Math.round(localSettings.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={localSettings.opacity * 100}
                    onChange={(e) =>
                      setLocalSettings({ ...localSettings, opacity: parseInt(e.target.value) / 100 })
                    }
                    className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
                    <span>Transparent</span>
                    <span>Opaque</span>
                  </div>

                  {/* Preview */}
                  <div className="mt-4 h-20 rounded-xl border-2 border-gray-300 dark:border-gray-600 relative overflow-hidden shadow-inner">
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundColor: localSettings.color,
                        opacity: localSettings.opacity
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-semibold text-white bg-black/50 backdrop-blur-sm px-4 py-2 rounded-lg">
                        Normal View Preview
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dim When Tool Active */}
              <div className={`transition-all duration-200 ${localSettings.enabled ? '' : 'opacity-50 pointer-events-none'}`}>
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={localSettings.dimWhenToolActive}
                      onChange={(e) =>
                        setLocalSettings({ ...localSettings, dimWhenToolActive: e.target.checked })
                      }
                      className="mt-1 h-5 w-5 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <div>
                      <label className="text-sm font-semibold text-gray-900 dark:text-white">
                        Auto-Dim When Tool Active
                      </label>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        Automatically reduce boundary opacity when using GIS tools to minimize distraction
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dimmed Opacity Slider */}
              {localSettings.enabled && localSettings.dimWhenToolActive && (
                <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700 animate-slideDown">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-semibold text-gray-900 dark:text-white">
                      Dimmed Opacity (Tool Active)
                    </label>
                    <span className="text-xl font-bold text-blue-600 dark:text-blue-400">
                      {Math.round(localSettings.dimmedOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={localSettings.dimmedOpacity * 100}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        dimmedOpacity: parseInt(e.target.value) / 100
                      })
                    }
                    className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
                    <span>Hidden</span>
                    <span>Subtle</span>
                  </div>

                  {/* Dimmed Preview */}
                  <div className="mt-4 h-20 rounded-xl border-2 border-gray-300 dark:border-gray-600 relative overflow-hidden shadow-inner">
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundColor: localSettings.color,
                        opacity: localSettings.dimmedOpacity
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-semibold text-white bg-black/50 backdrop-blur-sm px-4 py-2 rounded-lg">
                        Dimmed View Preview
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer with Enhanced Buttons */}
        <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-6 py-4 flex gap-3">
          <button
            onClick={handleReset}
            className="flex-1 px-4 py-3 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-2 border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-600 transition-all font-semibold flex items-center justify-center gap-2 hover:shadow-md"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reset to Default
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all font-semibold flex items-center justify-center gap-2 shadow-lg hover:shadow-xl disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Save All Preferences
              </>
            )}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes slideDown {
          from { transform: translateY(-10px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #3B82F6;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #2563EB;
        }
        input[type="range"]::-webkit-slider-thumb {
          appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4);
          border: 2px solid white;
        }
        input[type="range"]::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%);
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4);
          border: 2px solid white;
        }
      `}</style>
    </div>
  );
};

export default MapSettings;
