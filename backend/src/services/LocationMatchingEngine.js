/**
 * LocationMatchingEngine
 * Calculates proximity and matches tools/seeds based on location
 */

export class LocationMatchingEngine {
  /**
   * Calculate distance between two coordinates using Haversine formula
   * @param {number} lat1 - User latitude
   * @param {number} lon1 - User longitude
   * @param {number} lat2 - Target latitude
   * @param {number} lon2 - Target longitude
   * @returns {number} Distance in kilometers
   */
  static calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  static toRad(deg) {
    return (deg * Math.PI) / 180;
  }

  /**
   * Find tools within radius and sort by distance/rating
   * @param {Array} tools - Array of tool objects with coordinates
   * @param {number} userLat - User latitude
   * @param {number} userLon - User longitude
   * @param {number} radiusKm - Search radius
   * @returns {Array} Sorted tools with distance
   */
  static findNearbyTools(tools, userLat, userLon, radiusKm = 5) {
    return tools
      .map((tool) => ({
        ...tool,
        distance: this.calculateDistance(
          userLat,
          userLon,
          tool.coordinates?.lat || tool.latitude,
          tool.coordinates?.lng || tool.longitude
        ),
      }))
      .filter((tool) => tool.distance <= radiusKm)
      .sort((a, b) => {
        // Sort by: availability first, then distance, then rating
        if (a.available !== b.available) {
          return Number(b.available) - Number(a.available);
        }
        if (a.distance !== b.distance) {
          return a.distance - b.distance;
        }
        return (b.rating || 0) - (a.rating || 0);
      });
  }

  /**
   * Get location-based climate zone
   * @param {number} latitude - Latitude coordinate
   * @param {number} longitude - Longitude coordinate
   * @returns {Object} Climate zone info
   */
  static getClimateZone(latitude, longitude) {
    // Kenya climate zones approximation
    const zones = [
      {
        name: 'Tropical Coast',
        bounds: { minLat: -4.5, maxLat: -3, minLon: 39, maxLon: 41.5 },
        crops: ['Coconut', 'Cashew', 'Mango', 'Cassava'],
        tools: ['Tractor', 'Sprayer', 'Harvester'],
      },
      {
        name: 'Central Highlands',
        bounds: { minLat: -1, maxLat: 0.5, minLon: 36, maxLon: 38 },
        crops: ['Maize', 'Beans', 'Potatoes', 'Wheat'],
        tools: ['Tractor', 'Plough', 'Seed Drill', 'Harvester'],
      },
      {
        name: 'Rift Valley',
        bounds: { minLat: -1, maxLat: 1.5, minLon: 34.5, maxLon: 36.5 },
        crops: ['Maize', 'Wheat', 'Barley', 'Pyrethrum'],
        tools: ['Tractor', 'Seed Drill', 'Sprayer', 'Grain Mill'],
      },
      {
        name: 'Semi-Arid',
        bounds: { minLat: -2, maxLat: 2, minLon: 32, maxLon: 34.5 },
        crops: ['Sorghum', 'Millet', 'Groundnuts', 'Livestock'],
        tools: ['Shallow Well', 'Solar Pump', 'Water Tank'],
      },
    ];

    const zone = zones.find(
      (z) =>
        latitude >= z.bounds.minLat &&
        latitude <= z.bounds.maxLat &&
        longitude >= z.bounds.minLon &&
        longitude <= z.bounds.maxLon
    );

    return (
      zone || {
        name: 'General',
        crops: ['Maize', 'Beans', 'Potatoes'],
        tools: ['Tractor', 'Plough', 'Sprayer'],
      }
    );
  }

  /**
   * Calculate travel time to tool (approximate)
   * @param {number} distanceKm - Distance in kilometers
   * @param {string} transport - 'vehicle', 'motorcycle', 'walk'
   * @returns {Object} {minutes: number, description: string}
   */
  static estimateTravelTime(distanceKm, transport = 'vehicle') {
    let speedKmh;
    switch (transport) {
      case 'walk':
        speedKmh = 5;
        break;
      case 'motorcycle':
        speedKmh = 40;
        break;
      case 'vehicle':
      default:
        speedKmh = 60;
        break;
    }

    const minutes = Math.round((distanceKm / speedKmh) * 60);
    return {
      minutes,
      description: `${minutes} min by ${transport}`,
    };
  }

  /**
   * Filter tools by availability and boost nearby available ones
   * @param {Array} tools - Array of tools
   * @param {number} userLat - User latitude
   * @param {number} userLon - User longitude
   * @returns {Array} Boosted and sorted tools
   */
  static boostNearbyAvailable(tools, userLat, userLon) {
    return tools.map((tool) => {
      const distance = this.calculateDistance(
        userLat,
        userLon,
        tool.coordinates?.lat || tool.latitude,
        tool.coordinates?.lng || tool.longitude
      );

      let boostScore = 0;
      if (tool.available) boostScore += 100;
      if (distance <= 2) boostScore += 50;
      if ((tool.rating || 0) >= 4.7) boostScore += 30;

      return {
        ...tool,
        distance,
        boostScore,
      };
    });
  }

  /**
   * Get geographic boundaries for a search
   * @param {number} lat - Center latitude
   * @param {number} lon - Center longitude
   * @param {number} radiusKm - Radius in km
   * @returns {Object} Bounding box
   */
  static getBoundingBox(lat, lon, radiusKm = 5) {
    const latDelta = radiusKm / 111; // 1 degree lat ≈ 111 km
    const lonDelta = radiusKm / (111 * Math.cos(this.toRad(lat)));

    return {
      minLat: lat - latDelta,
      maxLat: lat + latDelta,
      minLon: lon - lonDelta,
      maxLon: lon + lonDelta,
      center: { lat, lon },
      radiusKm,
    };
  }

  /**
   * Batch calculate distances for multiple targets
   * @param {number} userLat - User latitude
   * @param {number} userLon - User longitude
   * @param {Array} targets - Array of {lat, lng, id}
   * @returns {Array} Targets with calculated distances
   */
  static batchCalculateDistances(userLat, userLon, targets) {
    return targets.map((target) => ({
      ...target,
      distance: this.calculateDistance(
        userLat,
        userLon,
        target.lat,
        target.lng
      ),
    }));
  }
}
