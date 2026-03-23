/**
 * SeasonalSeedRecommender
 * Provides seed recommendations based on location, season, and soil type
 */

export class SeasonalSeedRecommender {
  // Kenya crop calendar
  static CROP_CALENDAR = {
    'long-rains': {
      months: ['March', 'April', 'May', 'June'],
      mainCrops: ['Maize', 'Beans', 'Potatoes', 'Peas'],
      secondaryCrops: ['Kale', 'Tomatoes', 'Peppers'],
      optimalTemp: '18-25°C',
      expectedRainfall: '500-800mm',
    },
    'short-rains': {
      months: ['October', 'November', 'December'],
      mainCrops: ['Maize', 'Millet', 'Sorghum', 'Groundnuts'],
      secondaryCrops: ['Beans', 'Kale', 'Spinach'],
      optimalTemp: '20-28°C',
      expectedRainfall: '200-400mm',
    },
    'dry-season': {
      months: ['July', 'August', 'September', 'January', 'February'],
      mainCrops: ['Irrigation crops', 'Potatoes', 'Wheat'],
      secondaryCrops: ['Carrots', 'Onions', 'Cabbage'],
      optimalTemp: '15-22°C',
      expectedRainfall: '<100mm',
    },
  };

  // Seed varieties database
  static SEED_DATABASE = {
    Maize: [
      {
        id: 1,
        name: 'Maize Hybrid H614',
        expectedYield: 45,
        growingPeriod: 120,
        seasons: ['long-rains', 'short-rains'],
        soilTypes: ['loamy', 'clay-loam', 'volcanic'],
        regions: ['Central Highlands', 'Rift Valley'],
        pricePerKg: 450,
        pestResistance: 'High',
        droughtTolerance: 'Medium',
        suitability: 95,
      },
      {
        id: 2,
        name: 'Hybrid 513',
        expectedYield: 50,
        growingPeriod: 110,
        seasons: ['long-rains', 'short-rains'],
        soilTypes: ['loamy', 'sandy-loam'],
        regions: ['Rift Valley', 'Western Kenya'],
        pricePerKg: 500,
        pestResistance: 'Very High',
        droughtTolerance: 'Low',
        suitability: 92,
      },
    ],
    Beans: [
      {
        id: 3,
        name: 'Beans Variety M66',
        expectedYield: 25,
        growingPeriod: 90,
        seasons: ['long-rains', 'short-rains'],
        soilTypes: ['loamy', 'clay-loam'],
        regions: ['Central Highlands', 'Western Kenya'],
        pricePerKg: 350,
        pestResistance: 'High',
        droughtTolerance: 'Medium',
        suitability: 88,
      },
      {
        id: 4,
        name: 'Mwea Beans',
        expectedYield: 30,
        growingPeriod: 85,
        seasons: ['short-rains', 'dry-season'],
        soilTypes: ['loamy', 'sandy'],
        regions: ['Rift Valley', 'Eastern Kenya'],
        pricePerKg: 380,
        pestResistance: 'High',
        droughtTolerance: 'High',
        suitability: 90,
      },
    ],
    Sorghum: [
      {
        id: 5,
        name: 'Improved Sorghum',
        expectedYield: 35,
        growingPeriod: 130,
        seasons: ['short-rains', 'dry-season'],
        soilTypes: ['loamy', 'sandy', 'clay'],
        regions: ['Semi-Arid', 'Rift Valley'],
        pricePerKg: 250,
        pestResistance: 'High',
        droughtTolerance: 'Very High',
        suitability: 92,
      },
    ],
    Potatoes: [
      {
        id: 6,
        name: 'Russet Potatoes',
        expectedYield: 40,
        growingPeriod: 90,
        seasons: ['long-rains', 'dry-season'],
        soilTypes: ['loamy', 'sandy-loam'],
        regions: ['Central Highlands', 'Western Kenya'],
        pricePerKg: 800,
        pestResistance: 'Medium',
        droughtTolerance: 'Low',
        suitability: 85,
      },
    ],
    Vegetables: [
      {
        id: 7,
        name: 'Kale (Sukuma Wiki)',
        expectedYield: 50,
        growingPeriod: 60,
        seasons: ['long-rains', 'short-rains', 'dry-season'],
        soilTypes: ['loamy', 'clay-loam'],
        regions: ['All regions'],
        pricePerKg: 1200,
        pestResistance: 'Medium',
        droughtTolerance: 'Low',
        suitability: 94,
      },
      {
        id: 8,
        name: 'Tomatoes',
        expectedYield: 60,
        growingPeriod: 80,
        seasons: ['long-rains', 'short-rains'],
        soilTypes: ['loamy', 'sandy-loam'],
        regions: ['Central Highlands', 'Tropical Coast'],
        pricePerKg: 2000,
        pestResistance: 'Low',
        droughtTolerance: 'Very Low',
        suitability: 80,
      },
    ],
  };

  /**
   * Get seasonal seed recommendations
   * @param {Object} params - {latitude, longitude, season, cropType, soilType}
   * @returns {Array} Recommended seeds
   */
  static getRecommendations(params) {
    const { latitude, longitude, season, cropType = 'general', soilType = 'loamy' } = params;

    const seasonData = this.CROP_CALENDAR[season] || this.CROP_CALENDAR['long-rains'];

    // Get appropriate crop types for this season
    let targetCrops = seasonData.mainCrops;
    if (cropType === 'vegetables') {
      targetCrops = ['Vegetables'];
    } else if (cropType !== 'general') {
      targetCrops = [cropType];
    }

    const recommendations = [];

    // Find seeds matching criteria
    for (const cropType of targetCrops) {
      const seedVarieties = this.SEED_DATABASE[cropType] || [];
      for (const seed of seedVarieties) {
        // Check if seed matches soil type and season
        if (seed.soilTypes.includes(soilType) && seed.seasons.includes(season)) {
          recommendations.push({
            ...seed,
            season,
            soilType,
            reason: this.generateRecommendationReason(seed, season, soilType, latitude, longitude),
          });
        }
      }
    }

    // Sort by suitability and expected yield
    return recommendations
      .sort((a, b) => b.suitability - a.suitability || b.expectedYield - a.expectedYield)
      .slice(0, 5); // Return top 5
  }

  /**
   * Generate human-readable recommendation reason
   */
  static generateRecommendationReason(seed, season, soilType, lat, lon) {
    const seasonData = this.CROP_CALENDAR[season];
    const factors = [];

    if (seed.droughtTolerance === 'Very High' && season === 'dry-season') {
      factors.push('Excellent drought tolerance');
    }
    if (seed.seasons.includes(season)) {
      factors.push(`Optimal for ${season}`);
    }
    if (seed.soilTypes.includes(soilType)) {
      factors.push(`Perfect for ${soilType} soil`);
    }
    if (seed.pestResistance === 'Very High') {
      factors.push('Strong pest resistance');
    }
    if (seed.expectedYield >= 40) {
      factors.push('High yield potential');
    }

    return factors.join('. ') + '.';
  }

  /**
   * Get climate zone recommendations
   */
  static getClimateZoneRecommendations(zone) {
    const recommendations = [];

    for (const cropName of zone.crops) {
      const seeds = this.SEED_DATABASE[cropName] || [];
      recommendations.push(...seeds.slice(0, 2)); // Top 2 per crop
    }

    return recommendations.sort((a, b) => b.suitability - a.suitability).slice(0, 5);
  }

  /**
   * Check seed availability for planting
   */
  static checkPlantingReadiness(season) {
    const seasonData = this.CROP_CALENDAR[season];
    return {
      season,
      months: seasonData.months,
      mainCrops: seasonData.mainCrops,
      temperature: seasonData.optimalTemp,
      rainfall: seasonData.expectedRainfall,
      readinessScore: 95, // 1-100
      plantingAdvice: `Best planting time: ${seasonData.months.join(', ')}`,
    };
  }

  /**
   * Get multi-season crop rotation plan
   */
  static getCropRotationPlan(startingSeason = 'long-rains') {
    const seasons = Object.keys(this.CROP_CALENDAR);
    const startIdx = seasons.indexOf(startingSeason);

    const rotation = [];
    for (let i = 0; i < 3; i++) {
      const season = seasons[(startIdx + i) % seasons.length];
      const seasonData = this.CROP_CALENDAR[season];
      rotation.push({
        season,
        months: seasonData.months,
        suggestedCrops: seasonData.mainCrops,
        estimatedIncome: this.estimateSeasonalIncome(season),
      });
    }

    return rotation;
  }

  /**
   * Estimate seasonal income (rough approximation)
   */
  static estimateSeasonalIncome(season) {
    const incomeEstimates = {
      'long-rains': 'KES 25,000 - 45,000 per acre',
      'short-rains': 'KES 15,000 - 30,000 per acre',
      'dry-season': 'KES 30,000 - 60,000 per acre (with irrigation)',
    };
    return incomeEstimates[season] || 'Variable';
  }

  /**
   * Get seed sourcing information
   */
  static getSeedSourcingInfo(seedName) {
    return {
      seedName,
      recommendedSuppliers: ['Kenya Seed Company', 'Syngenta Kenya', 'Local Agricultural Cooperatives'],
      certifiedSources: ['KEPHIS certified', 'KNBS verified'],
      pricingRange: 'KES 200 - 600 per kg',
      storageLife: '6-12 months',
      germination: '85-95%',
    };
  }

  /**
   * Calculate expected yield and profit
   */
  static calculateExpectedYield(seed, areaAcres, marketPrice) {
    const totalYield = seed.expectedYield * areaAcres;
    const totalIncome = totalYield * (marketPrice || 5000); // Default price per bag
    const seedCost = seed.pricePerKg * (areaAcres * 25); // ~25 kg per acre
    const estimatedProfit = totalIncome - seedCost;

    return {
      seedName: seed.name,
      areaAcres,
      expectedYieldBags: totalYield,
      estimatedIncome: totalIncome,
      seedCost,
      estimatedProfit,
      profitMargin: `${((estimatedProfit / totalIncome) * 100).toFixed(1)}%`,
    };
  }
}
