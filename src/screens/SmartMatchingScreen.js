import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import * as Location from 'expo-location';

const { width } = Dimensions.get('window');

const SmartMatchingScreen = () => {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('tools'); // tools, seeds, trends, all
  const [matchingData, setMatchingData] = useState(null);
  const [nearbyTools, setNearbyTools] = useState([]);
  const [seedRecommendations, setSeedRecommendations] = useState([]);
  const [demandTrends, setDemandTrends] = useState(null);
  const [season, setSeason] = useState('long-rains');
  const [error, setError] = useState(null);

  useEffect(() => {
    initializeLocation();
  }, []);

  const initializeLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission denied');
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation.coords);
    } catch (err) {
      setError('Failed to get location: ' + err.message);
    }
  };

  const fetchSmartMatching = async () => {
    if (!location) {
      setError('Location not available');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `http://localhost:4000/api/matches/smart?latitude=${location.latitude}&longitude=${location.longitude}&season=${season}&radiusKm=5`,
        {
          headers: {
            Authorization: 'Bearer demo-token-1',
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        setMatchingData(data.matching);
        setNearbyTools(data.matching.nearbyTools || []);
        setSeedRecommendations(data.matching.seedRecommendations || {});
        setDemandTrends(data.matching.demandTrends || {});
      } else {
        setError(data.message || 'Failed to fetch matching data');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (location) {
      fetchSmartMatching();
    }
  }, [season]);

  const renderNearbyTools = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>📍 Nearby Tools</Text>
      {nearbyTools.length === 0 ? (
        <Text style={styles.emptyText}>No tools found nearby</Text>
      ) : (
        nearbyTools.map((tool) => (
          <TouchableOpacity key={tool.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.toolName}>{tool.name}</Text>
              <Text style={styles.distance}>{tool.distance.toFixed(1)} km</Text>
            </View>
            <Text style={styles.owner}>Owner: {tool.owner}</Text>
            <Text style={styles.rating}>⭐ {tool.rating}</Text>
            <Text style={styles.rate}>KES {tool.dailyRate}/day</Text>
            <View style={styles.statusRow}>
              <Text style={tool.available ? styles.available : styles.unavailable}>
                {tool.available ? '✓ Available' : `${tool.availability}`}
              </Text>
            </View>
          </TouchableOpacity>
        ))
      )}
    </View>
  );

  const renderSeedRecommendations = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>🌱 Recommended Seeds</Text>
      {!seedRecommendations.recommendations || seedRecommendations.recommendations.length === 0 ? (
        <Text style={styles.emptyText}>No recommendations available</Text>
      ) : (
        seedRecommendations.recommendations.map((seed, idx) => (
          <TouchableOpacity key={seed.id || idx} style={styles.card}>
            <Text style={styles.seedName}>{seed.name}</Text>
            <View style={styles.gridRow}>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Yield</Text>
                <Text style={styles.value}>{seed.expectedYield} bags/acre</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Period</Text>
                <Text style={styles.value}>{seed.growingPeriod} days</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Fit</Text>
                <Text style={styles.value}>{seed.suitability}%</Text>
              </View>
            </View>
            <Text style={styles.reason}>{seed.reason || 'Recommended for your location and season'}</Text>
            <Text style={styles.price}>KES {seed.pricePerKg}/kg</Text>
          </TouchableOpacity>
        ))
      )}
    </View>
  );

  const renderDemandTrends = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>📈 Market Trends</Text>
      {!demandTrends ? (
        <Text style={styles.emptyText}>No trends data available</Text>
      ) : (
        <View style={styles.card}>
          <View style={styles.trendRow}>
            <Text style={styles.label}>Current Demand:</Text>
            <Text style={styles.demandBadge}>{demandTrends.currentDemand}</Text>
          </View>
          <View style={styles.trendRow}>
            <Text style={styles.label}>Price Trend:</Text>
            <Text style={styles.trendArrow}>{demandTrends.priceTrend}</Text>
          </View>
          <View style={styles.trendRow}>
            <Text style={styles.label}>Predicted Demand:</Text>
            <Text style={styles.predictionBadge}>{demandTrends.predictedDemand}</Text>
          </View>
          <View style={styles.trendRow}>
            <Text style={styles.label}>Peak Months:</Text>
            <Text style={styles.months}>{demandTrends.peakMonths?.join(', ')}</Text>
          </View>
          <View style={styles.recommendation}>
            <Text style={styles.recommendationText}>💡 {demandTrends.recommendedInventory}</Text>
          </View>
        </View>
      )}
    </View>
  );

  const renderAISummary = () => (
    matchingData && matchingData.aiSummary && (
      <View style={styles.aiSummary}>
        <Text style={styles.aiTitle}>🤖 AI Recommendation</Text>
        <Text style={styles.aiText}>{matchingData.aiSummary}</Text>
        {matchingData.nextBestActions && (
          <View style={styles.actionItems}>
            {matchingData.nextBestActions.map((action, idx) => (
              <Text key={idx} style={styles.actionItem}>
                {idx + 1}. {action}
              </Text>
            ))}
          </View>
        )}
      </View>
    )
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🎯 Smart Matching</Text>
        <Text style={styles.subtitle}>AI-powered recommendations for you</Text>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.controls}>
        <View style={styles.seasonPicker}>
          <TouchableOpacity
            style={[styles.seasonBtn, season === 'long-rains' && styles.activeSeason]}
            onPress={() => setSeason('long-rains')}
          >
            <Text style={styles.seasonBtnText}>Long Rains</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.seasonBtn, season === 'short-rains' && styles.activeSeason]}
            onPress={() => setSeason('short-rains')}
          >
            <Text style={styles.seasonBtnText}>Short Rains</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.seasonBtn, season === 'dry-season' && styles.activeSeason]}
            onPress={() => setSeason('dry-season')}
          >
            <Text style={styles.seasonBtnText}>Dry</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.refreshBtn} onPress={fetchSmartMatching} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.refreshBtnText}>🔄 Refresh</Text>
          )}
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={styles.loadingText}>Finding best matches for you...</Text>
        </View>
      )}

      {!loading && matchingData && (
        <>
          {renderAISummary()}

          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'tools' && styles.activeTab]}
              onPress={() => setActiveTab('tools')}
            >
              <Text style={styles.tabText}>Tools</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'seeds' && styles.activeTab]}
              onPress={() => setActiveTab('seeds')}
            >
              <Text style={styles.tabText}>Seeds</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'trends' && styles.activeTab]}
              onPress={() => setActiveTab('trends')}
            >
              <Text style={styles.tabText}>Trends</Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'tools' && renderNearbyTools()}
          {activeTab === 'seeds' && renderSeedRecommendations()}
          {activeTab === 'trends' && renderDemandTrends()}
        </>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>Location: {location ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : 'N/A'}</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  header: {
    backgroundColor: '#16a34a',
    padding: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: '#e0f7e0',
    marginTop: 5,
  },
  controls: {
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  seasonPicker: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  seasonBtn: {
    flex: 1,
    paddingVertical: 10,
    marginHorizontal: 5,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  activeSeason: {
    backgroundColor: '#16a34a',
  },
  seasonBtnText: {
    color: '#333',
    fontWeight: '600',
    fontSize: 12,
  },
  refreshBtn: {
    backgroundColor: '#16a34a',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  refreshBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  errorBox: {
    margin: 15,
    padding: 12,
    backgroundColor: '#fee',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#c33',
  },
  errorText: {
    color: '#c33',
    fontSize: 14,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    color: '#666',
    fontSize: 14,
  },
  aiSummary: {
    margin: 15,
    padding: 15,
    backgroundColor: '#e8f5e9',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#16a34a',
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1b5e20',
    marginBottom: 10,
  },
  aiText: {
    fontSize: 14,
    color: '#2e7d32',
    lineHeight: 20,
    marginBottom: 10,
  },
  actionItems: {
    marginTop: 10,
  },
  actionItem: {
    fontSize: 13,
    color: '#1b5e20',
    marginVertical: 5,
    fontWeight: '500',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#16a34a',
  },
  tabText: {
    fontWeight: '600',
    color: '#666',
  },
  section: {
    padding: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#16a34a',
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  toolName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  distance: {
    fontSize: 14,
    color: '#16a34a',
    fontWeight: '600',
  },
  owner: {
    fontSize: 13,
    color: '#666',
    marginVertical: 4,
  },
  rating: {
    fontSize: 13,
    color: '#ff9800',
    marginVertical: 2,
  },
  rate: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#16a34a',
    marginVertical: 4,
  },
  statusRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  available: {
    color: '#16a34a',
    fontWeight: '600',
    fontSize: 13,
  },
  unavailable: {
    color: '#c33',
    fontWeight: '600',
    fontSize: 13,
  },
  seedName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  gridItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  label: {
    fontSize: 12,
    color: '#999',
    marginBottom: 5,
  },
  value: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#16a34a',
  },
  reason: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  price: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ff9800',
  },
  trendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  demandBadge: {
    backgroundColor: '#ff9800',
    color: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: 'bold',
  },
  predictionBadge: {
    backgroundColor: '#16a34a',
    color: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: 'bold',
  },
  trendArrow: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  months: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  recommendation: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  recommendationText: {
    fontSize: 13,
    color: '#1b5e20',
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 20,
  },
  footer: {
    padding: 15,
    backgroundColor: '#f0f0f0',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    marginTop: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});

export default SmartMatchingScreen;
