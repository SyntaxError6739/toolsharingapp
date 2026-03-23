import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { RemoteImage } from '../components/RemoteImage';
import { appStyles as styles } from '../styles/appStyles';
import ScreenHeader from '../components/ScreenHeader';
import { stars } from '../utils/format';

export default function ListingsScreen({
  activeFilter,
  setActiveFilter,
  filteredListings,
  onOpenBooking,
  onOpenListingDetails,
  selectedCounty,
  selectedProvince,
}) {
  const filters = [
    { id: 'all', label: 'All Resources' },
    { id: 'fertilizers', label: '🧪 Fertilizers' },
    { id: 'feeds', label: '🐄 Animal Feeds' },
    { id: 'pesticides', label: '🧴 Pesticides' },
    { id: 'irrigation-tools', label: '💧 Irrigation Tools' },
    { id: 'personnel', label: '👷 Qualified Personnel' },
    { id: 'seeds', label: '🌱 Seeds' },
    { id: 'tools', label: '🔧 Tools' },
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <ScreenHeader eyebrow='Marketplace' title='Farm Inputs & Services' />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {filters.map((filter) => (
          <TouchableOpacity
            key={filter.id}
            style={[styles.filterPill, activeFilter === filter.id ? styles.filterPillActive : null]}
            onPress={() => setActiveFilter(filter.id)}
          >
            <Text style={[styles.filterPillText, activeFilter === filter.id ? styles.filterPillTextActive : null]}>
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {selectedCounty ? (
        <View style={styles.locationAppliedWrap}>
          <Text style={styles.locationAppliedText}>📍 Showing results for {selectedCounty}, {selectedProvince}</Text>
        </View>
      ) : null}

      {filteredListings.map((item) => (
        <View key={item.id} style={styles.card}>
          <TouchableOpacity onPress={() => onOpenListingDetails?.(item)}>
          <View style={styles.rowGap12}>
            <RemoteImage uri={item.image} style={styles.itemIconWrap} resizeMode='cover' />
            <View style={styles.flex1}>
              <View style={styles.rowBetween}>
                <Text style={[styles.tag, item.mode === 'hire' ? styles.tagTool : styles.tagSeed]}>{item.mode === 'hire' ? 'Hire' : 'Buy'}</Text>
                <Text style={[styles.tag, item.available ? styles.tagAvail : styles.tagUnavail]}>{item.available ? 'Available' : 'Unavailable'}</Text>
              </View>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.subText}>📍 {item.location} · {item.owner}</Text>
              <View style={styles.rowBetween}>
                <Text style={styles.price}>KES {item.price}<Text style={styles.unit}>/{item.unit}</Text></Text>
                <Text style={styles.subText}>{stars(item.rating)} {item.rating}</Text>
              </View>
            </View>
          </View>
          </TouchableOpacity>
          <View style={styles.profileButtonRow}>
            <TouchableOpacity style={styles.btnOutlineInline} onPress={() => onOpenListingDetails?.(item)}>
              <Text style={styles.btnOutlineText}>View Details</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimaryInline} onPress={() => onOpenBooking(item)}>
              <Text style={styles.btnPrimaryText}>Book Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
