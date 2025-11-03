const axios = require('axios');

/**
 * Elevation Service
 * Handles elevation data fetching from multiple providers
 * - Mappls Elevation API (primary, when configured)
 * - Open Elevation API (fallback, free and open-source)
 */

class ElevationService {
  constructor() {
    this.mapplsToken = null;
    this.tokenExpiry = null;
    this.mapplsClientId = process.env.MAPPLS_CLIENT_ID;
    this.mapplsClientSecret = process.env.MAPPLS_CLIENT_SECRET;

    // Mappls API endpoints (update with actual endpoints when available)
    this.mapplsAuthUrl = 'https://outpost.mappls.com/api/security/oauth/token';
    this.mapplsElevationUrl = 'https://apis.mappls.com/advancedmaps/v1/elevation'; // Placeholder

    // Open Elevation API (free fallback)
    this.openElevationUrl = 'https://api.open-elevation.com/api/v1/lookup';
  }

  /**
   * Get Mappls OAuth2 access token
   */
  async getMapplsToken() {
    // Return cached token if valid
    if (this.mapplsToken && this.tokenExpiry && Date.now() < this.tokenExpiry) {
      return this.mapplsToken;
    }

    if (!this.mapplsClientId || !this.mapplsClientSecret) {
      console.log('Mappls credentials not configured, using fallback');
      return null;
    }

    try {
      const response = await axios.post(this.mapplsAuthUrl, {
        grant_type: 'client_credentials',
        client_id: this.mapplsClientId,
        client_secret: this.mapplsClientSecret
      });

      this.mapplsToken = response.data.access_token;
      // Token valid for 24 hours, set expiry to 23 hours for safety
      this.tokenExpiry = Date.now() + (23 * 60 * 60 * 1000);

      console.log('✅ Mappls token obtained successfully');
      return this.mapplsToken;
    } catch (error) {
      console.error('❌ Failed to get Mappls token:', error.message);
      return null;
    }
  }

  /**
   * Fetch elevation data from Mappls API
   * @param {Array} locations - Array of {lat, lng} objects
   */
  async fetchFromMappls(locations) {
    const token = await this.getMapplsToken();
    if (!token) {
      throw new Error('Mappls authentication failed');
    }

    // Mappls API format (update based on actual API documentation)
    // This is a placeholder implementation
    const coordinates = locations.map(loc => `${loc.lat},${loc.lng}`).join('|');

    try {
      const response = await axios.get(this.mapplsElevationUrl, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        params: {
          locations: coordinates
        }
      });

      // Parse Mappls response format
      return response.data.results || response.data;
    } catch (error) {
      console.error('Mappls elevation API error:', error.message);
      throw error;
    }
  }

  /**
   * Fetch elevation data from Open Elevation API (free fallback)
   * @param {Array} locations - Array of {lat, lng} objects
   */
  async fetchFromOpenElevation(locations) {
    try {
      const response = await axios.post(this.openElevationUrl, {
        locations: locations.map(loc => ({
          latitude: loc.lat,
          longitude: loc.lng
        }))
      });

      return response.data.results.map(result => ({
        elevation: result.elevation,
        location: {
          lat: result.latitude,
          lng: result.longitude
        }
      }));
    } catch (error) {
      console.error('Open Elevation API error:', error.message);
      throw error;
    }
  }

  /**
   * Get elevation data along a path with smart sampling
   * @param {Array} path - Array of {lat, lng} waypoints
   * @param {Number} samples - Number of samples (default 100)
   */
  async getElevationAlongPath(path, samples = 100) {
    if (!path || path.length < 2) {
      throw new Error('Path must contain at least 2 points');
    }

    // Generate interpolated points along the path
    const sampledPoints = this.interpolatePath(path, samples);

    // Try Mappls first, fallback to Open Elevation
    try {
      console.log(`📊 Fetching elevation for ${sampledPoints.length} points...`);

      // Try Mappls API first (if configured)
      if (this.mapplsClientId && this.mapplsClientSecret) {
        try {
          console.log('Attempting Mappls Elevation API...');
          const mapplsData = await this.fetchFromMappls(sampledPoints);
          console.log('✅ Elevation data from Mappls');
          return mapplsData;
        } catch (mapplsError) {
          console.log('⚠️ Mappls API unavailable, using fallback');
        }
      }

      // Fallback to Open Elevation
      console.log('Using Open Elevation API...');

      // Open Elevation has a limit, so we batch requests if needed
      const batchSize = 100;
      const results = [];

      for (let i = 0; i < sampledPoints.length; i += batchSize) {
        const batch = sampledPoints.slice(i, i + batchSize);
        const batchResults = await this.fetchFromOpenElevation(batch);
        results.push(...batchResults);

        // Rate limiting - small delay between batches
        if (i + batchSize < sampledPoints.length) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      console.log(`✅ Elevation data fetched successfully (${results.length} points)`);
      return results;
    } catch (error) {
      console.error('❌ All elevation APIs failed:', error.message);
      throw new Error('Failed to fetch elevation data from all providers');
    }
  }

  /**
   * Interpolate points along a path for elevation sampling
   * @param {Array} path - Array of {lat, lng} waypoints
   * @param {Number} samples - Number of samples to generate
   */
  interpolatePath(path, samples) {
    const points = [];

    // Calculate total distance
    const segments = [];
    let totalDistance = 0;

    for (let i = 0; i < path.length - 1; i++) {
      const distance = this.haversineDistance(
        path[i].lat, path[i].lng,
        path[i + 1].lat, path[i + 1].lng
      );
      segments.push({ start: path[i], end: path[i + 1], distance });
      totalDistance += distance;
    }

    // Distribute samples proportionally across segments
    const distancePerSample = totalDistance / (samples - 1);

    points.push({ lat: path[0].lat, lng: path[0].lng });

    let currentDistance = 0;
    let segmentIndex = 0;
    let distanceInSegment = 0;

    for (let i = 1; i < samples - 1; i++) {
      const targetDistance = i * distancePerSample;

      // Find the right segment
      while (segmentIndex < segments.length &&
             currentDistance + segments[segmentIndex].distance < targetDistance) {
        currentDistance += segments[segmentIndex].distance;
        segmentIndex++;
        distanceInSegment = 0;
      }

      if (segmentIndex >= segments.length) break;

      const segment = segments[segmentIndex];
      distanceInSegment = targetDistance - currentDistance;
      const ratio = distanceInSegment / segment.distance;

      // Linear interpolation
      const lat = segment.start.lat + (segment.end.lat - segment.start.lat) * ratio;
      const lng = segment.start.lng + (segment.end.lng - segment.start.lng) * ratio;

      points.push({ lat, lng });
    }

    // Always include the last point
    points.push({ lat: path[path.length - 1].lat, lng: path[path.length - 1].lng });

    return points;
  }

  /**
   * Calculate distance between two points using Haversine formula
   * @returns {Number} Distance in meters
   */
  haversineDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000; // Earth's radius in meters
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }
}

module.exports = new ElevationService();
