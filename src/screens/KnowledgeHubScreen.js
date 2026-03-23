import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const defaultTips = [
  {
    id: 1,
    title: 'Soil Test Before Planting',
    description: 'Use a quick soil test kit each season to adjust fertilizer rates and avoid input waste.',
    author: 'Grace Wanjiku · Nakuru',
  },
  {
    id: 2,
    title: 'Rotate Crops to Break Pest Cycles',
    description: 'Alternate maize with legumes to improve soil structure and reduce recurring pests naturally.',
    author: 'Peter Otieno · Kisumu',
  },
  {
    id: 3,
    title: 'Group Input Purchases',
    description: 'Use chama groups to buy seeds and fertilizer in bulk and reduce transport costs.',
    author: 'Mary Chebet · Bomet',
  },
];

const defaultTechniques = [
  {
    id: 1,
    name: 'Zai Pits for Dry Areas',
    county: 'Baringo',
    howTo: 'Dig small pits, fill with compost, and plant directly to retain moisture and improve early growth.',
  },
  {
    id: 2,
    name: 'Push-Pull Pest Management',
    county: 'Trans Nzoia',
    howTo: 'Intercrop maize with desmodium and border with napier to naturally control stem borers.',
  },
  {
    id: 3,
    name: 'Mulch + Drip Combo',
    county: 'Kiambu',
    howTo: 'Use crop residue mulch with drip lines to minimize evaporation and cut water use.',
  },
];

export default function KnowledgeHubScreen({ videos = [] }) {
  const videoItems = Array.isArray(videos) ? videos : [];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Knowledge Hub</Text>
        <Text style={styles.headerTitle}>Learn from Farmers</Text>
        <Text style={styles.headerSubtitle}>Tips, tutorials, and local techniques shared by the community.</Text>
      </View>

      <View style={styles.pad16}>
        <View style={styles.cardNoMargin}>
          <Text style={styles.valueText}>🌾 Practical Tips</Text>
          {defaultTips.map((tip) => (
            <View key={tip.id} style={styles.reviewRow}>
              <Text style={styles.valueText}>{tip.title}</Text>
              <Text style={styles.subText}>{tip.description}</Text>
              <Text style={styles.subText}>Shared by {tip.author}</Text>
            </View>
          ))}
        </View>

        <View style={styles.cardNoMargin}>
          <Text style={styles.valueText}>🎥 Short Tutorials</Text>
          {!videoItems.length ? <Text style={styles.subText}>No tutorials added yet.</Text> : null}
          {videoItems.map((video) => (
            <TouchableOpacity key={video.id} style={styles.reviewRow}>
              <Text style={styles.valueText}>{video.thumb || '▶'} {video.title}</Text>
              <Text style={styles.subText}>Duration: {video.duration} · {Number(video.views || 0).toLocaleString()} views</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.cardNoMargin}>
          <Text style={styles.valueText}>🧠 Local Farming Techniques</Text>
          {defaultTechniques.map((entry) => (
            <View key={entry.id} style={styles.reviewRow}>
              <View style={styles.rowBetween}>
                <Text style={styles.valueText}>{entry.name}</Text>
                <Text style={[styles.tag, styles.tagSeed]}>{entry.county}</Text>
              </View>
              <Text style={styles.subText}>{entry.howTo}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}