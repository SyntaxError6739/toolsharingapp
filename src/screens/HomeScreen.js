import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { RemoteImage, RemoteImageBackground } from '../components/RemoteImage';
import { appStyles as styles } from '../styles/appStyles';
import { stars } from '../utils/format';

const kenyaProvinces = {
  'Central Province': ['Kiambu', 'Murang\'a', 'Nyandarua', 'Nyeri', 'Kirinyaga'],
  'Coast Province': ['Mombasa', 'Kwale', 'Kilifi', 'Tana River', 'Lamu', 'Taita Taveta'],
  'Eastern Province': ['Embu', 'Meru', 'Tharaka Nithi', 'Machakos', 'Makueni', 'Kitui', 'Isiolo'],
  'Nairobi Province': ['Nairobi'],
  'North Eastern Province': ['Garissa', 'Wajir', 'Mandera'],
  'Nyanza Province': ['Kisumu', 'Siaya', 'Homa Bay', 'Migori', 'Kisii', 'Nyamira'],
  'Rift Valley Province': ['Nakuru', 'Uasin Gishu', 'Bomet', 'Kericho', 'Narok', 'Kajiado', 'Baringo', 'Laikipia', 'Samburu', 'West Pokot', 'Nandi', 'Elgeyo Marakwet', 'Trans Nzoia', 'Turkana'],
  'Western Province': ['Kakamega', 'Bungoma', 'Busia', 'Vihiga'],
};

// Feature highlights row
const features = [
  { icon: '✅', text: '100% Verified Listings' },
  { icon: '🤝', text: 'Direct from Farmers' },
  { icon: '📲', text: 'Book in One Click' },
];

// Categories
const categories = [
  { icon: '🧪', label: 'Fertilizers', filter: 'fertilizers', image: 'https://cdn.pixabay.com/photo/2018/05/08/08/44/fertilizer-3382587_1280.jpg' },
  { icon: '🐄', label: 'Animal Feeds', filter: 'feeds', image: 'https://images.pexels.com/photos/422218/pexels-photo-422218.jpeg?auto=compress&cs=tinysrgb&w=800' },
  { icon: '🧴', label: 'Pesticides', filter: 'pesticides', image: 'https://images.pexels.com/photos/4503273/pexels-photo-4503273.jpeg?auto=compress&cs=tinysrgb&w=800' },
  { icon: '💧', label: 'Irrigation Tools', filter: 'irrigation-tools', image: 'https://images.pexels.com/photos/1459495/pexels-photo-1459495.jpeg?auto=compress&cs=tinysrgb&w=800' },
  { icon: '👷', label: 'Qualified Personnel', filter: 'personnel', image: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=900&q=80' },
];

export default function HomeScreen({
  listings,
  onOpenBooking,
  authUser,
  onBrowse,
  selectedProvince,
  selectedCounty,
  onSelectProvince,
  onSelectCounty,
}) {
  const [locationHint, setLocationHint] = useState('');
  const greeting = authUser ? authUser.fullName.split(' ')[0] : 'Guest';
  const location = selectedCounty ? `${selectedCounty} County` : 'Kenya';
  const countyOptions = useMemo(() => {
    if (!selectedProvince) return [];
    return kenyaProvinces[selectedProvince] || [];
  }, [selectedProvince]);

  const nearbyListings = useMemo(() => {
    if (!selectedCounty) return listings.slice(0, 3);
    return listings.filter((item) => item.county === selectedCounty).slice(0, 3);
  }, [listings, selectedCounty]);

  const tryBrowse = (filter = 'all') => {
    setLocationHint('');
    onBrowse(filter);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad} showsVerticalScrollIndicator={false}>
      <View style={styles.heroSection}>
        <View style={styles.heroContent}>
          <Text style={styles.heroTitle}>Welcome back, {greeting}! 👋</Text>
          <Text style={styles.heroSubtitle}>
            Share tools, seeds, and knowledge with your farming community. Together, we grow stronger.
          </Text>
          <View style={styles.heroCTARow}>
            <TouchableOpacity style={styles.heroCTAPrimary} onPress={() => tryBrowse('all')}>
              <Text style={styles.heroCTAPrimaryIcon}>⌕ </Text>
              <Text style={styles.heroCTAPrimaryText}>Browse Resources</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroCTAOutline} onPress={() => tryBrowse('all')}>
              <Text style={styles.heroCTAOutlineIcon}>☰ </Text>
              <Text style={styles.heroCTAOutlineText}>Add Listing</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.statsRow}>
        {[
          { icon: '📦', value: '248', label: 'Active Listings' },
          { icon: '💳', value: '1,240', label: 'Transactions' },
          { icon: '🤝', value: '18', label: 'Active Chamas' },
          { icon: '💰', value: 'KES 2.4M', label: 'Loans Disbursed' },
        ].map((stat) => (
          <View key={stat.label} style={styles.statBox}>
            <Text style={styles.statIcon}>{stat.icon}</Text>
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.locationCard}>
        <Text style={styles.locationTitle}>📍 Filter by Location (Optional)</Text>
        <Text style={styles.locationHint}>Step 1: Select Province</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.locationOptionsRow}>
          {Object.keys(kenyaProvinces).map((province) => (
            <TouchableOpacity
              key={province}
              style={[styles.locationChip, selectedProvince === province ? styles.locationChipActive : null]}
              onPress={() => {
                onSelectProvince(province);
                setLocationHint('');
              }}
            >
              <Text style={[styles.locationChipText, selectedProvince === province ? styles.locationChipTextActive : null]}>{province}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.locationHint}>Step 2: Select County</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.locationOptionsRow}>
          {countyOptions.length ? countyOptions.map((county) => (
            <TouchableOpacity
              key={county}
              style={[styles.locationChip, selectedCounty === county ? styles.locationChipActive : null]}
              onPress={() => {
                onSelectCounty(county);
                setLocationHint('');
              }}
            >
              <Text style={[styles.locationChipText, selectedCounty === county ? styles.locationChipTextActive : null]}>{county}</Text>
            </TouchableOpacity>
          )) : <Text style={styles.locationEmptyText}>Select a province first.</Text>}
        </ScrollView>

        <Text style={styles.locationSelectedText}>
          Selected: {selectedProvince || 'No Province'} · {selectedCounty || 'No County'}
        </Text>
        {locationHint ? <Text style={styles.locationWarnText}>{locationHint}</Text> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.featurePillsRow}>
        {features.map((f, i) => (
          <View key={i} style={styles.featurePill}>
            <Text style={styles.featurePillIcon}>{f.icon}</Text>
            <Text style={styles.featurePillText}>{f.text}</Text>
          </View>
        ))}
      </ScrollView>

      <Text style={styles.sectionTitle}>Browse by Category</Text>
      <View style={styles.categoryRow}>
        {categories.map((cat) => (
          <TouchableOpacity key={cat.filter} style={styles.categoryCard} onPress={() => tryBrowse(cat.filter)}>
            <RemoteImageBackground uri={cat.image} style={styles.categoryImage} imageStyle={styles.categoryImageInner}>
              <View style={styles.categoryOverlay}>
                <Text style={styles.categoryIcon}>{cat.icon}</Text>
                <Text style={styles.categoryLabel}>{cat.label}</Text>
              </View>
            </RemoteImageBackground>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Featured Resources</Text>
        <TouchableOpacity onPress={() => tryBrowse('all')}><Text style={styles.sectionLink}>See All →</Text></TouchableOpacity>
      </View>
      {nearbyListings.map((item) => (
        <TouchableOpacity key={item.id} style={styles.listingCard} onPress={() => onOpenBooking(item)}>
          <View style={styles.listingCardImgWrap}>
            <RemoteImage uri={item.image} style={styles.listingCardImg} resizeMode='cover' />
          </View>
          <View style={styles.listingCardBody}>
            <View style={styles.rowBetween}>
              <Text style={[styles.tag, item.category === 'tools' ? styles.tagTool : styles.tagSeed]}>{item.category}</Text>
              <Text style={[styles.tag, item.available ? styles.tagAvail : styles.tagUnavail]}>{item.available ? 'Available' : 'Borrowed'}</Text>
            </View>
            <Text style={styles.listingCardTitle}>{item.name}</Text>
            <Text style={styles.subText}>📍 {item.location} · {item.owner}</Text>
            <View style={styles.rowBetween}>
              <Text style={styles.price}>KES {item.price}<Text style={styles.unit}>/{item.unit}</Text></Text>
              <Text style={styles.subText}>{stars(item.rating)} {item.rating} ({item.reviews})</Text>
            </View>
          </View>
        </TouchableOpacity>
      ))}
      {!nearbyListings.length ? (
        <View style={styles.locationEmptyState}>
          <Text style={styles.locationEmptyTitle}>No listings shown yet</Text>
          <Text style={styles.locationEmptyText}>Try adjusting your county filter or browsing all resources.</Text>
        </View>
      ) : null}

      <View style={styles.ussdNotice}>
        <Text style={styles.noticeIcon}>📟</Text>
        <View style={styles.flex1}>
          <Text style={styles.noticeTitle}>No smartphone? No problem.</Text>
          <Text style={styles.noticeText}>Dial *123*456# to access FarmLink via USSD</Text>
        </View>
      </View>

    </ScrollView>
  );
}
