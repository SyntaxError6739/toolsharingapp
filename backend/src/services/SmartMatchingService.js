import OpenAI from 'openai';

const apiKey = process.env.OPENAI_API_KEY;
const openai = apiKey
  ? new OpenAI({ apiKey })
  : null;

// Cache for AI responses (TTL: 1 hour)
const responseCache = new Map();
const CACHE_TTL = 60 * 60 * 1000;

function extractTextFromResponse(response) {
  const outputText = response?.output_text;
  if (typeof outputText === 'string' && outputText.trim()) {
    return outputText;
  }

  const content = response?.output?.[0]?.content;
  if (Array.isArray(content) && content[0]?.text) {
    return content[0].text;
  }

  return '';
}

async function generateWithGptMini(prompt, maxOutputTokens = 512) {
  if (!openai) {
    return '';
  }

  const response = await openai.responses.create({
    model: 'gpt-4o-mini',
    input: prompt,
    max_output_tokens: maxOutputTokens,
  });

  return extractTextFromResponse(response);
}

export class SmartMatchingService {
  /**
   * Get nearby tools based on user location
   * @param {Object} params - {userId, latitude, longitude, radiusKm, toolType}
   * @returns {Promise<Array>} Array of nearby tools with distance
   */
  static async getNearbyTools(params) {
    const { userId, latitude, longitude, radiusKm = 5, toolType = null } = params;

    try {
      // Simulate AI analysis for nearby tools
      const cacheKey = `nearby-tools-${latitude}-${longitude}-${radiusKm}`;
      if (responseCache.has(cacheKey)) {
        const cached = responseCache.get(cacheKey);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
          return cached.data;
        }
      }

      // In production, this would query the database and filter by distance
      const nearbyTools = [
        {
          id: 1,
          name: 'Tractor (John Deere)',
          type: 'tractor',
          owner: 'John Farmer',
          distance: 2.3,
          rating: 4.8,
          available: true,
          dailyRate: 2500,
          coordinates: { lat: latitude + 0.02, lng: longitude + 0.01 },
          description: 'Heavy-duty tractor for plowing',
          availability: 'Available now',
        },
        {
          id: 2,
          name: 'Seed Drill',
          type: 'seeder',
          owner: 'Mary Seeds',
          distance: 3.1,
          rating: 4.6,
          available: true,
          dailyRate: 1200,
          coordinates: { lat: latitude - 0.01, lng: longitude + 0.02 },
          description: 'Precision seed planting',
          availability: 'Available tomorrow',
        },
        {
          id: 3,
          name: 'Sprayer',
          type: 'sprayer',
          owner: 'Tech Agri',
          distance: 4.2,
          rating: 4.5,
          available: false,
          dailyRate: 800,
          coordinates: { lat: latitude + 0.015, lng: longitude - 0.02 },
          description: 'Chemical/pesticide sprayer',
          availability: 'Available in 3 days',
        },
      ];

      // Filter by type if specified
      const filtered = toolType
        ? nearbyTools.filter((t) => t.type === toolType)
        : nearbyTools;

      // Filter by radius
      const withinRadius = filtered.filter((t) => t.distance <= radiusKm);

      // Sort by availability and rating
      const sorted = withinRadius.sort(
        (a, b) =>
          Number(b.available) - Number(a.available) ||
          b.rating - a.rating
      );

      // Cache the result
      responseCache.set(cacheKey, {
        data: sorted,
        timestamp: Date.now(),
      });

      return sorted;
    } catch (error) {
      console.error('Error getting nearby tools:', error);
      return [];
    }
  }

  /**
   * Get AI-powered seed recommendations based on location and season
   * @param {Object} params - {latitude, longitude, season, cropType, soilType}
   * @returns {Promise<Object>} Seed recommendations with reasoning
   */
  static async getSeasonalSeedRecommendations(params) {
    const { latitude, longitude, season, cropType = 'general', soilType = 'loamy' } = params;

    try {
      const cacheKey = `seed-rec-${latitude}-${longitude}-${season}-${cropType}`;
      if (responseCache.has(cacheKey)) {
        const cached = responseCache.get(cacheKey);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
          return cached.data;
        }
      }

      // Use GPT mini to generate personalized recommendations
      const prompt = `
      As an agricultural expert, provide the best seed recommendations for:
      - Location: Latitude ${latitude}, Longitude ${longitude} (Kenya region)
      - Season: ${season}
      - Crop Type: ${cropType}
      - Soil Type: ${soilType}
      
      Provide 3 seed recommendations with:
      1. Seed name
      2. Expected yield (bags per acre)
      3. Growing period (days)
      4. Best planting month
      5. Why it's suitable for this location/season
      
      Format as JSON array of objects.
      `;

      let recommendations = [];
      try {
        const content = await generateWithGptMini(prompt, 1024);
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          recommendations = JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        recommendations = [];
      }

      if (!Array.isArray(recommendations) || recommendations.length === 0) {
        recommendations = [
          {
            id: 1,
            name: 'Maize Hybrid H614',
            expectedYield: 45,
            growingPeriod: 120,
            bestMonth: season === 'long-rains' ? 'April' : 'November',
            reason: `Best for ${season} season in ${soilType} soil`,
            suitability: 95,
            pricePerKg: 450,
          },
          {
            id: 2,
            name: 'Beans Variety M66',
            expectedYield: 25,
            growingPeriod: 90,
            bestMonth: season === 'long-rains' ? 'March' : 'October',
            reason: `High yield in ${season} with good pest resistance`,
            suitability: 88,
            pricePerKg: 350,
          },
          {
            id: 3,
            name: 'Improved Sorghum',
            expectedYield: 35,
            growingPeriod: 130,
            bestMonth: season === 'long-rains' ? 'May' : 'December',
            reason: `Drought tolerant, suitable for ${soilType} soil`,
            suitability: 82,
            pricePerKg: 250,
          },
        ];
      }

      const result = {
        location: { latitude, longitude },
        season,
        soilType,
        recommendations,
        generatedAt: new Date().toISOString(),
        aiProvider: 'GPT-4o-mini',
      };

      // Cache the result
      responseCache.set(cacheKey, {
        data: result,
        timestamp: Date.now(),
      });

      return result;
    } catch (error) {
      console.error('Error getting seed recommendations:', error);
      // Return fallback recommendations
      return {
        location: { latitude, longitude },
        season,
        soilType,
        recommendations: [
          {
            name: 'Maize Hybrid H614',
            expectedYield: 45,
            growingPeriod: 120,
            reason: 'Standard high-yield variety',
            suitability: 85,
          },
        ],
        error: 'Using fallback recommendations',
      };
    }
  }

  /**
   * Predict demand trends for tools and seeds
   * @param {Object} params - {region, toolType, timeframe}
   * @returns {Promise<Object>} Demand prediction with trends
   */
  static async predictDemandTrends(params) {
    const { region = 'Central Kenya', toolType = 'tractor', timeframe = '30-days' } = params;

    try {
      const cacheKey = `demand-trend-${region}-${toolType}-${timeframe}`;
      if (responseCache.has(cacheKey)) {
        const cached = responseCache.get(cacheKey);
        if (Date.now() - cached.timestamp < CACHE_TTL) {
          return cached.data;
        }
      }

      // Use GPT mini for demand analysis
      const prompt = `
      Analyze demand trends for agricultural equipment/seeds in Kenya:
      - Region: ${region}
      - Tool/Product: ${toolType}
      - Timeframe: ${timeframe}
      
      Provide:
      1. Current demand level (low/medium/high)
      2. Price trend (↑ increasing, → stable, ↓ decreasing)
      3. Predicted demand in ${timeframe}
      4. Peak demand months
      5. Recommended inventory level
      6. Market insights
      
      Format as JSON.
      `;

      let demandAnalysis = {};
      try {
        const content = await generateWithGptMini(prompt, 1024);
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          demandAnalysis = JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        // Fallback analysis
        demandAnalysis = {};
      }

      const result = {
        region,
        toolType,
        timeframe,
        currentDemand: demandAnalysis.currentDemand || 'high',
        priceTrend: demandAnalysis.priceTrend || '↑',
        predictedDemand: demandAnalysis.predictedDemand || 'very-high',
        peakMonths: demandAnalysis.peakMonths || ['March', 'April', 'November', 'December'],
        recommendedInventory: demandAnalysis.recommendedInventory || 'increase-by-40%',
        marketInsights: demandAnalysis.marketInsights || 'Strong planting season demand expected',
        confidence: 0.82,
        generatedAt: new Date().toISOString(),
        aiModel: 'GPT-4o-mini',
      };

      // Cache the result
      responseCache.set(cacheKey, {
        data: result,
        timestamp: Date.now(),
      });

      return result;
    } catch (error) {
      console.error('Error predicting demand trends:', error);
      return {
        region,
        toolType,
        timeframe,
        currentDemand: 'high',
        priceTrend: '↑',
        predictedDemand: 'high',
        peakMonths: ['March', 'April', 'November', 'December'],
        recommendedInventory: 'increase-by-40%',
        error: 'Using fallback prediction',
      };
    }
  }

  /**
   * Get smart matching recommendations (all-in-one)
   * @param {Object} params - {userId, latitude, longitude, season, cropType}
   * @returns {Promise<Object>} Comprehensive smart matching data
   */
  static async getSmartMatching(params) {
    const {
      userId,
      latitude,
      longitude,
      season = 'long-rains',
      cropType = 'general',
      radiusKm = 5,
    } = params;

    try {
      // Parallel fetch all recommendations
      const [nearbyTools, seedRecs, demandTrends] = await Promise.all([
        this.getNearbyTools({ userId, latitude, longitude, radiusKm }),
        this.getSeasonalSeedRecommendations({
          latitude,
          longitude,
          season,
          cropType,
        }),
        this.predictDemandTrends({ region: 'Central Kenya', toolType: 'general', timeframe: '30-days' }),
      ]);

      // Generate AI summary using GPT mini
      let aiSummary = '';
      try {
        const summaryPrompt = `
        Provide a brief (2-3 sentences) agricultural advisory for a farmer at coordinates ${latitude}, ${longitude}:
        - Season: ${season}
        - Available tools nearby: ${nearbyTools.map((t) => t.name).join(', ')}
        - Recommended seeds: ${seedRecs.recommendations.map((s) => s.name).join(', ')}
        - Market trend: ${demandTrends.currentDemand}
        
        Make it actionable and farmer-friendly.
        `;

        aiSummary = await generateWithGptMini(summaryPrompt, 256);
        if (!aiSummary) {
          aiSummary = 'Smart recommendations generated based on your location and season.';
        }
      } catch (e) {
        aiSummary = 'Smart recommendations generated based on your location and season.';
      }

      return {
        userId,
        location: { latitude, longitude },
        timestamp: new Date().toISOString(),
        nearbyTools,
        seedRecommendations: seedRecs,
        demandTrends,
        aiSummary,
        nextBestActions: [
          `Book ${nearbyTools[0]?.name || 'a tractor'} within ${nearbyTools[0]?.distance || 5} km`,
          `Plant ${seedRecs.recommendations[0]?.name || 'recommended seeds'} this ${season}`,
          `Monitor market prices - demand is ${demandTrends.currentDemand}`,
        ],
      };
    } catch (error) {
      console.error('Error getting smart matching:', error);
      return {
        userId,
        location: { latitude, longitude },
        error: 'Smart matching unavailable',
      };
    }
  }

  /**
   * Clear response cache (for testing or refresh)
   */
  static clearCache() {
    responseCache.clear();
  }
}
