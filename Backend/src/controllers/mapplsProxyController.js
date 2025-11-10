const axios = require('axios');

const MAPPLS_SDK_KEY = process.env.MAPPLS_SDK_KEY || '8956e55f92f8b202fcc5a9137b658db7';
const MAPPLS_CLIENT_ID = process.env.MAPPLS_CLIENT_ID || '';
const MAPPLS_CLIENT_SECRET = process.env.MAPPLS_CLIENT_SECRET || '';

// Cache for access token
let accessTokenCache = {
  token: null,
  expiresAt: null
};

/**
 * Get OAuth2 access token for Mappls API
 */
const getAccessToken = async () => {
  // Return cached token if still valid
  if (accessTokenCache.token && accessTokenCache.expiresAt > Date.now()) {
    return accessTokenCache.token;
  }

  // Check if OAuth credentials are configured
  if (!MAPPLS_CLIENT_ID || !MAPPLS_CLIENT_SECRET) {
    console.warn('⚠️ Mappls OAuth credentials not configured, using SDK key only');
    return null;
  }

  try {
    console.log('🔑 Requesting new Mappls access token...');

    const response = await axios.post(
      'https://outpost.mappls.com/api/security/oauth/token',
      {
        grant_type: 'client_credentials',
        client_id: MAPPLS_CLIENT_ID,
        client_secret: MAPPLS_CLIENT_SECRET
      },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    const { access_token, expires_in } = response.data;

    // Cache token (expires_in is in seconds, default 24 hours)
    accessTokenCache.token = access_token;
    accessTokenCache.expiresAt = Date.now() + ((expires_in || 86400) * 1000);

    console.log('✅ Access token obtained successfully');
    return access_token;

  } catch (error) {
    console.error('❌ Failed to get access token:', error.response?.data || error.message);
    return null;
  }
};

/**
 * Proxy for Mappls Places Search API (Autosuggest)
 * Note: Using Text Search endpoint which works with SDK key
 */
exports.searchPlaces = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter is required'
      });
    }

    console.log(`🔍 Proxying Mappls search for: "${query}"`);

    // For now, return a message that the API requires proper credentials
    // The SDK key provided doesn't work with the REST API
    console.warn('⚠️ Mappls REST API requires OAuth2 credentials or valid REST API key');
    console.warn('⚠️ Current SDK key is for web map only, not for REST APIs');

    // Return an informative message
    res.status(503).json({
      success: false,
      message: 'Mappls Search API is not configured',
      error: 'This feature requires valid Mappls REST API credentials. Please obtain OAuth2 credentials (client_id and client_secret) from https://apis.mappls.com/ and add them to your .env file.',
      suggestion: 'Use the map search functionality directly on the map instead.'
    });

  } catch (error) {
    console.error('Mappls search error:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to search places',
      error: error.response?.data || error.message
    });
  }
};

/**
 * Proxy for Mappls Reverse Geocoding API
 */
exports.reverseGeocode = async (req, res) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    console.log(`🔍 Proxying Mappls reverse geocode for: ${lat}, ${lng}`);

    const response = await axios.get(
      `https://apis.mappls.com/advancedmaps/v1/${MAPPLS_SDK_KEY}/rev_geocode`,
      {
        params: {
          lat: lat,
          lng: lng
        },
        headers: {
          'Accept': 'application/json'
        }
      }
    );

    res.json({
      success: true,
      data: response.data
    });

  } catch (error) {
    console.error('Mappls reverse geocode error:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to reverse geocode',
      error: error.response?.data || error.message
    });
  }
};
