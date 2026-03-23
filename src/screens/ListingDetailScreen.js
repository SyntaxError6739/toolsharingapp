import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { RemoteImage } from '../components/RemoteImage';
import { appStyles as styles } from '../styles/appStyles';
import { stars } from '../utils/format';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000';

export default function ListingDetailScreen({ listing, onBackToListings, onBookNow }) {
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewsError, setReviewsError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadReviews = async () => {
      if (!listing?.id) return;
      setLoadingReviews(true);
      setReviewsError('');

      try {
        const response = await fetch(`${API_BASE_URL}/api/listings/${listing.id}/reviews`);
        const payload = await response.json();

        if (!response.ok) {
          if (isMounted) setReviewsError(payload?.message || 'Could not load reviews.');
          return;
        }

        if (isMounted) {
          setReviews(Array.isArray(payload?.data) ? payload.data : []);
        }
      } catch {
        if (isMounted) setReviewsError('Could not load reviews right now.');
      } finally {
        if (isMounted) setLoadingReviews(false);
      }
    };

    loadReviews();
    return () => {
      isMounted = false;
    };
  }, [listing?.id]);

  const averageRating = useMemo(() => {
    if (!reviews.length) return Number(listing?.rating || 0);
    const total = reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0);
    return Number(total / reviews.length);
  }, [listing?.rating, reviews]);

  if (!listing) {
    return (
      <View style={styles.pad16}>
        <Text style={styles.subText}>Listing not found.</Text>
        <TouchableOpacity style={styles.btnOutline} onPress={onBackToListings}>
          <Text style={styles.btnOutlineText}>Back to Listings</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBackToListings}><Text style={styles.backLink}>← Back to listings</Text></TouchableOpacity>
        <Text style={styles.eyebrow}>Listing Details</Text>
        <Text style={styles.headerTitle}>{listing.name}</Text>
        <Text style={styles.headerSubtitle}>📍 {listing.location} · {listing.owner}</Text>
      </View>

      <View style={styles.cardNoMargin}>
        <RemoteImage uri={listing.image} style={styles.listingDetailImage} resizeMode='cover' />
        <View style={styles.listingDetailRowTop}>
          <Text style={[styles.tag, listing.mode === 'hire' ? styles.tagTool : styles.tagSeed]}>{listing.mode === 'hire' ? 'Hire' : 'Buy'}</Text>
          <Text style={[styles.tag, listing.available ? styles.tagAvail : styles.tagUnavail]}>{listing.available ? 'Available' : 'Unavailable'}</Text>
        </View>
        <Text style={styles.price}>KES {listing.price}<Text style={styles.unit}>/{listing.unit}</Text></Text>
        <Text style={styles.subText}>{stars(averageRating)} {averageRating.toFixed(1)} · {reviews.length || listing.reviews || 0} reviews</Text>
        <Text style={styles.subText}>{listing.description || 'No description provided.'}</Text>
      </View>

      <View style={styles.cardNoMargin}>
        <Text style={styles.valueText}>Customer Reviews</Text>
        {loadingReviews ? <Text style={styles.subText}>Loading reviews...</Text> : null}
        {reviewsError ? <Text style={styles.warnText}>{reviewsError}</Text> : null}
        {!loadingReviews && !reviewsError && !reviews.length ? (
          <Text style={styles.subText}>No reviews yet for this listing.</Text>
        ) : null}
        {!loadingReviews && !reviewsError
          ? reviews.map((review) => (
            <View key={review.id} style={styles.reviewRow}>
              <Text style={styles.subText}>⭐ {Number(review.rating || 0).toFixed(1)} · {new Date(review.createdAt).toLocaleDateString()}</Text>
              <Text style={styles.subText}>{review.comment || 'No comment provided.'}</Text>
            </View>
          ))
          : null}
      </View>

      <View style={styles.pad16}>
        <TouchableOpacity style={styles.btnPrimary} onPress={() => onBookNow?.(listing)}>
          <Text style={styles.btnPrimaryText}>{listing.mode === 'hire' ? 'Hire This Listing' : 'Buy This Listing'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
