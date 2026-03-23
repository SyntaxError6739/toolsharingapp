/**
 * DemandPredictionEngine
 * Analyzes historical patterns and predicts market demand trends
 */

export class DemandPredictionEngine {
  // Historical demand patterns (simulated data)
  static HISTORICAL_DATA = {
    tools: {
      tractor: [
        { month: 'January', demand: 45, price: 3000, trend: 'stable' },
        { month: 'February', demand: 52, price: 2950, trend: 'up' },
        { month: 'March', demand: 85, price: 3100, trend: 'up' },
        { month: 'April', demand: 92, price: 3200, trend: 'peak' },
        { month: 'May', demand: 88, price: 3150, trend: 'stable' },
        { month: 'June', demand: 65, price: 3000, trend: 'down' },
        { month: 'July', demand: 45, price: 2900, trend: 'down' },
        { month: 'August', demand: 42, price: 2850, trend: 'low' },
        { month: 'September', demand: 55, price: 2950, trend: 'up' },
        { month: 'October', demand: 72, price: 3050, trend: 'up' },
        { month: 'November', demand: 88, price: 3150, trend: 'peak' },
        { month: 'December', demand: 78, price: 3100, trend: 'stable' },
      ],
      sprayer: [
        { month: 'January', demand: 25, price: 1200, trend: 'low' },
        { month: 'February', demand: 28, price: 1150, trend: 'stable' },
        { month: 'March', demand: 45, price: 1300, trend: 'up' },
        { month: 'April', demand: 62, price: 1400, trend: 'peak' },
        { month: 'May', demand: 58, price: 1350, trend: 'stable' },
        { month: 'June', demand: 42, price: 1250, trend: 'down' },
        { month: 'July', demand: 30, price: 1150, trend: 'low' },
        { month: 'August', demand: 28, price: 1100, trend: 'low' },
        { month: 'September', demand: 38, price: 1200, trend: 'up' },
        { month: 'October', demand: 52, price: 1300, trend: 'up' },
        { month: 'November', demand: 60, price: 1400, trend: 'peak' },
        { month: 'December', demand: 48, price: 1300, trend: 'stable' },
      ],
      'seed-drill': [
        { month: 'January', demand: 15, price: 800, trend: 'low' },
        { month: 'February', demand: 20, price: 850, trend: 'up' },
        { month: 'March', demand: 40, price: 950, trend: 'up' },
        { month: 'April', demand: 55, price: 1050, trend: 'peak' },
        { month: 'May', demand: 50, price: 1000, trend: 'stable' },
        { month: 'June', demand: 32, price: 900, trend: 'down' },
        { month: 'July', demand: 18, price: 800, trend: 'low' },
        { month: 'August', demand: 15, price: 750, trend: 'low' },
        { month: 'September', demand: 25, price: 850, trend: 'up' },
        { month: 'October', demand: 45, price: 950, trend: 'up' },
        { month: 'November', demand: 58, price: 1050, trend: 'peak' },
        { month: 'December', demand: 42, price: 950, trend: 'stable' },
      ],
    },
    seeds: {
      maize: [
        { month: 'January', demand: 35, price: 450, trend: 'low' },
        { month: 'February', demand: 48, price: 480, trend: 'up' },
        { month: 'March', demand: 72, price: 520, trend: 'peak' },
        { month: 'April', demand: 85, price: 550, trend: 'peak' },
        { month: 'May', demand: 65, price: 500, trend: 'down' },
        { month: 'June', demand: 35, price: 420, trend: 'down' },
        { month: 'July', demand: 25, price: 400, trend: 'low' },
        { month: 'August', demand: 28, price: 410, trend: 'low' },
        { month: 'September', demand: 42, price: 470, trend: 'up' },
        { month: 'October', demand: 68, price: 510, trend: 'peak' },
        { month: 'November', demand: 82, price: 550, trend: 'peak' },
        { month: 'December', demand: 58, price: 480, trend: 'stable' },
      ],
      beans: [
        { month: 'January', demand: 25, price: 350, trend: 'low' },
        { month: 'February', demand: 32, price: 370, trend: 'up' },
        { month: 'March', demand: 52, price: 400, trend: 'up' },
        { month: 'April', demand: 65, price: 420, trend: 'peak' },
        { month: 'May', demand: 55, price: 410, trend: 'stable' },
        { month: 'June', demand: 35, price: 380, trend: 'down' },
        { month: 'July', demand: 20, price: 350, trend: 'low' },
        { month: 'August', demand: 22, price: 360, trend: 'low' },
        { month: 'September', demand: 38, price: 390, trend: 'up' },
        { month: 'October', demand: 58, price: 410, trend: 'peak' },
        { month: 'November', demand: 70, price: 440, trend: 'peak' },
        { month: 'December', demand: 48, price: 400, trend: 'stable' },
      ],
    },
  };

  /**
   * Predict demand for next 30 days
   */
  static predict30DayDemand(category, itemType) {
    const data = category === 'tools' 
      ? this.HISTORICAL_DATA.tools[itemType]
      : this.HISTORICAL_DATA.seeds[itemType];

    if (!data) {
      return this.getDefaultPrediction();
    }

    // Calculate average for upcoming period
    const currentMonth = new Date().getMonth();
    const nextMonths = [];
    for (let i = 1; i <= 3; i++) {
      nextMonths.push(data[(currentMonth + i) % 12]);
    }

    const avgDemand = Math.round(
      nextMonths.reduce((sum, m) => sum + m.demand, 0) / nextMonths.length
    );
    const demandTrend = this.calculateTrend(nextMonths);

    return {
      category,
      itemType,
      forecast30Days: {
        predictedDemand: this.getDemandLevel(avgDemand),
        demandScore: avgDemand,
        trend: demandTrend,
        confidence: 0.78,
      },
      priceProjection: {
        currentAvgPrice: nextMonths[0].price,
        projectedPrice: Math.round(nextMonths[0].price * (1 + demandTrend / 100)),
        direction: demandTrend > 0 ? '↑' : demandTrend < 0 ? '↓' : '→',
      },
      seasonalFactor: this.getSeasonalFactor(currentMonth),
    };
  }

  /**
   * Predict demand for next 90 days
   */
  static predict90DayDemand(category, itemType) {
    const data = category === 'tools'
      ? this.HISTORICAL_DATA.tools[itemType]
      : this.HISTORICAL_DATA.seeds[itemType];

    if (!data) {
      return this.getDefaultPrediction();
    }

    const currentMonth = new Date().getMonth();
    const nextMonths = [];
    for (let i = 1; i <= 4; i++) {
      nextMonths.push(data[(currentMonth + i) % 12]);
    }

    const avgDemand = Math.round(
      nextMonths.reduce((sum, m) => sum + m.demand, 0) / nextMonths.length
    );
    const peakMonth = nextMonths.reduce((max, m) =>
      m.demand > max.demand ? m : max
    );

    return {
      category,
      itemType,
      forecast90Days: {
        predictedDemand: this.getDemandLevel(avgDemand),
        demandScore: avgDemand,
        peakDemandMonth: peakMonth.month,
        peakDemandScore: peakMonth.demand,
        trend: this.calculateTrend(nextMonths),
        confidence: 0.72,
      },
      recommendations: this.generateRecommendations(category, itemType, peakMonth.demand),
    };
  }

  /**
   * Get regional demand variations
   */
  static getRegionalDemand(region, itemType) {
    const regionFactors = {
      'Central Highlands': 1.2, // Higher agricultural activity
      'Rift Valley': 1.15,
      'Western Kenya': 1.1,
      'Tropical Coast': 0.9,
      'Semi-Arid': 0.7,
    };

    const factor = regionFactors[region] || 1.0;
    const baseData = this.HISTORICAL_DATA.tools[itemType] || 
                     this.HISTORICAL_DATA.seeds[itemType] ||
                     { demand: 50 };

    return {
      region,
      itemType,
      adjustedDemandScore: Math.round(baseData.demand * factor),
      regionalMultiplier: factor,
      demandLevel: this.getDemandLevel(Math.round(baseData.demand * factor)),
      marketOpportunity: factor > 1.1 ? 'High' : factor > 0.95 ? 'Medium' : 'Low',
    };
  }

  /**
   * Get market insights and actionable recommendations
   */
  static getMarketInsights(category, itemType) {
    const demand30 = this.predict30DayDemand(category, itemType);
    const demand90 = this.predict90DayDemand(category, itemType);

    return {
      summary: `${itemType} demand is ${demand30.forecast30Days.demandTrend > 0 ? 'increasing' : 'stable/decreasing'}`,
      currentStatus: {
        demandLevel: demand30.forecast30Days.predictedDemand,
        trend: demand30.forecast30Days.trend,
        priceMovement: demand30.priceProjection.direction,
      },
      recommendations: [
        demand30.forecast30Days.demandTrend > 0
          ? `Increase inventory by 30-40% to meet growing demand`
          : `Maintain current inventory levels`,
        `Peak demand expected in ${demand90.forecast90Days.peakDemandMonth}`,
        `Price projection: ${demand30.priceProjection.direction} ${Math.abs(Math.round(demand30.priceProjection.currentAvgPrice * 0.1))} KES`,
        `Market opportunity score: ${Math.round(demand30.forecast30Days.demandScore * 0.8)}/100`,
      ],
      actionItems: [
        `Monitor inventory levels daily during peak season`,
        `Adjust pricing strategy based on demand trends`,
        `Prepare for seasonal shifts in demand patterns`,
        `Build relationships with suppliers for peak periods`,
      ],
    };
  }

  /**
   * Predict tool utilization and earnings
   */
  static predictToolUtilization(toolType, toolCost, dailyRate) {
    const demandData = this.HISTORICAL_DATA.tools[toolType];
    if (!demandData) return {};

    const avgDemandScore = Math.round(
      demandData.reduce((sum, m) => sum + m.demand, 0) / demandData.length
    );

    // Estimate utilization percentage
    const utilizationRate = (avgDemandScore / 100) * 0.8; // Conservative estimate
    const daysPerYear = 365;
    const workingDays = daysPerYear * utilizationRate;
    const annualEarnings = workingDays * dailyRate;
    const breakEvenMonths = Math.round((toolCost / annualEarnings) * 12);

    return {
      toolType,
      toolCost,
      dailyRate,
      estimatedUtilizationRate: `${(utilizationRate * 100).toFixed(1)}%`,
      estimatedWorkingDaysPerYear: Math.round(workingDays),
      projectedAnnualEarnings: annualEarnings,
      breakEvenMonths: breakEvenMonths > 0 ? breakEvenMonths : 1,
      ROI: `${((annualEarnings / toolCost) * 100).toFixed(1)}%`,
      recommendation: breakEvenMonths <= 12 ? 'Good investment' : 'Review pricing strategy',
    };
  }

  /**
   * Helper methods
   */
  static calculateTrend(monthData) {
    if (monthData.length < 2) return 0;
    const first = monthData[0].demand;
    const last = monthData[monthData.length - 1].demand;
    return Math.round(((last - first) / first) * 100);
  }

  static getDemandLevel(score) {
    if (score >= 75) return 'Very High';
    if (score >= 60) return 'High';
    if (score >= 40) return 'Medium';
    if (score >= 25) return 'Low';
    return 'Very Low';
  }

  static getSeasonalFactor(month) {
    const factors = {
      0: 'Pre-planting (Low)',
      1: 'Pre-planting (Growing)',
      2: 'Peak planting season (High)',
      3: 'Peak planting season (Very High)',
      4: 'Post-planting (High)',
      5: 'Maintenance (Medium)',
      6: 'Low season (Low)',
      7: 'Low season (Very Low)',
      8: 'Pre-harvest (Medium)',
      9: 'Harvest prep (High)',
      10: 'Peak season (Very High)',
      11: 'Year-end (High)',
    };
    return factors[month] || 'Unknown';
  }

  static generateRecommendations(category, itemType, peakDemand) {
    return [
      `Stock up 40% more inventory before peak season`,
      `Train additional staff for high-demand periods`,
      `Negotiate better supplier deals for bulk orders`,
      `Implement dynamic pricing for peak periods`,
      `Create promotional campaigns 2-3 months before peak`,
    ];
  }

  static getDefaultPrediction() {
    return {
      predictedDemand: 'Medium',
      demandScore: 50,
      trend: 0,
      confidence: 0.5,
      message: 'Limited historical data available',
    };
  }
}
