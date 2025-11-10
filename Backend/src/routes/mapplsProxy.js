const express = require('express');
const router = express.Router();
const mapplsProxyController = require('../controllers/mapplsProxyController');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

// Search places
router.get('/search', mapplsProxyController.searchPlaces);

// Reverse geocode
router.get('/reverse-geocode', mapplsProxyController.reverseGeocode);

module.exports = router;
