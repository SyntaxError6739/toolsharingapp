import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { RemoteImage } from '../components/RemoteImage';
import { appStyles as styles } from '../styles/appStyles';
import { stars } from '../utils/format';

const API_BASE_URL = 'http://localhost:4000';

export default function BookingScreen({
  selectedListing,
  bookingStep,
  setBookingStep,
  days,
  setDays,
  onBackToListings,
  onBackHome,
  authUser,
  authHeaders,
  onAuthRequired,
}) {
  const [phone, setPhone] = useState('');
  const [collectionDate, setCollectionDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [listingReviews, setListingReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState('');
  const [availability, setAvailability] = useState(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  if (!selectedListing) {
    return (
      <View style={styles.pad16}><Text style={styles.subText}>Select a listing first.</Text></View>
    );
  }

  const total = selectedListing.price * days;
  const commission = Math.round(total * 0.05);
  const grandTotal = total + commission;
  const securityDepositEstimate = Math.max(100, Math.round(grandTotal * 0.2));
  const transactionMode = selectedListing.mode || (selectedListing.category === 'personnel' || selectedListing.category === 'irrigation-tools' || selectedListing.category === 'tools' ? 'hire' : 'buy');
  const actionLabel = transactionMode === 'hire' ? 'Hire' : 'Buy';
  const quantityLabel = transactionMode === 'hire' ? 'Duration (days)' : `Quantity (${selectedListing.unit})`;
  const dateLabel = transactionMode === 'hire' ? 'Collection Date' : 'Delivery Date';

  const confirmationRows = useMemo(() => {
    const responseAmount = confirmedBooking?.total;
    return [
      ['Reference', confirmedBooking?.reference || 'SS-20250312-4821'],
      [transactionMode === 'hire' ? 'Service' : 'Item', confirmedBooking?.listingName || selectedListing.name],
      ['Provider', confirmedBooking?.owner || selectedListing.owner],
      ['Amount', `KES ${responseAmount || grandTotal}`],
      ['Security Deposit', `KES ${confirmedBooking?.securityDeposit ?? securityDepositEstimate}`],
      ['Status', confirmedBooking?.status || 'Awaiting Payment'],
    ];
  }, [confirmedBooking, grandTotal, securityDepositEstimate, selectedListing.name, selectedListing.owner, transactionMode]);

  useEffect(() => {
    let isMounted = true;

    const loadReviews = async () => {
      if (!selectedListing?.id) return;
      setReviewsLoading(true);
      setReviewsError('');

      try {
        const response = await fetch(`${API_BASE_URL}/api/listings/${selectedListing.id}/reviews`);
        const payload = await response.json();
        if (!response.ok) {
          if (isMounted) setReviewsError(payload?.message || 'Could not load reviews.');
          return;
        }

        if (isMounted) {
          setListingReviews(Array.isArray(payload?.data) ? payload.data : []);
        }
      } catch {
        if (isMounted) setReviewsError('Could not load reviews right now.');
      } finally {
        if (isMounted) setReviewsLoading(false);
      }
    };

    loadReviews();
    return () => {
      isMounted = false;
    };
  }, [selectedListing?.id]);

  const checkAvailability = async () => {
    if (!startDate || !endDate) {
      setSubmitError('Please enter both start and end dates.');
      return;
    }

    setCheckingAvailability(true);
    setSubmitError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/listings/${selectedListing.id}/availability?startDate=${startDate}&endDate=${endDate}`
      );
      const payload = await response.json();
      if (!response.ok) {
        setSubmitError(payload?.message || 'Could not check availability.');
        setAvailability(null);
        return;
      }

      setAvailability(payload?.data || null);
      if (payload?.data?.available) {
        setCollectionDate(startDate);
      } else {
        setSubmitError('This item is not available for the selected dates. Please choose different dates.');
      }
    } catch (err) {
      setSubmitError('Backend unreachable. Ensure server is running on port 4000.');
      setAvailability(null);
    } finally {
      setCheckingAvailability(false);
    }
  };

  const submitBooking = async () => {
    if (!authUser) {
      onAuthRequired();
      return;
    }

    const normalizedPhone = phone.replace(/\s+/g, '');
    if (!normalizedPhone) {
      setSubmitError('Please enter your M-Pesa phone number.');
      return;
    }

    if (!startDate || !endDate) {
      setSubmitError('Please select start and end dates.');
      return;
    }

    if (!availability?.available) {
      setSubmitError('Please check availability first. Dates may have conflicts.');
      return;
    }

    if (!agreementAccepted) {
      setSubmitError('You must accept the borrowing agreement before continuing.');
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(authHeaders || {}) },
        body: JSON.stringify({
          listingId: selectedListing.id,
          days,
          phone: normalizedPhone,
          collectionDate: startDate,
          startDate,
          endDate,
          userId: authUser?.id,
          agreementAccepted: true,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setSubmitError(payload?.message || 'Could not create booking. Please try again.');
        return;
      }

      setConfirmedBooking(payload?.data || null);
      setBookingStep(3);
    } catch {
      setSubmitError('Backend is unreachable. Ensure server is running on port 4000.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBackToListings}><Text style={styles.backLink}>← Back</Text></TouchableOpacity>
        <Text style={styles.eyebrow}>{actionLabel} Now</Text>
        <Text style={styles.headerTitle}>{selectedListing.name}</Text>
      </View>

      <View style={styles.stepRow}>
        {[1, 2, 3].map((step) => (
          <View key={step} style={[styles.stepBar, bookingStep >= step ? styles.stepBarActive : null]} />
        ))}
      </View>

      {bookingStep === 1 ? (
        <View style={styles.pad16}>
          <View style={styles.cardNoMargin}>
            <View style={styles.rowGap12}>
              <RemoteImage uri={selectedListing.image} style={styles.itemIconWrap} resizeMode='cover' />
              <View>
                <Text style={styles.priceBig}>KES {selectedListing.price}</Text>
                <Text style={styles.subText}>per {selectedListing.unit}</Text>
                <Text style={styles.subText}>Owner: {selectedListing.owner} · {selectedListing.location}</Text>
                <Text style={styles.subText}>{stars(selectedListing.rating)} {selectedListing.rating} · {selectedListing.reviews} reviews</Text>
              </View>
            </View>
          </View>

          <View style={styles.cardNoMargin}>
            <Text style={styles.valueText}>Recent Reviews</Text>
            {reviewsLoading ? <Text style={styles.subText}>Loading reviews...</Text> : null}
            {reviewsError ? <Text style={styles.warnText}>{reviewsError}</Text> : null}
            {!reviewsLoading && !reviewsError && !listingReviews.length ? (
              <Text style={styles.subText}>No reviews yet for this listing.</Text>
            ) : null}
            {!reviewsLoading && !reviewsError
              ? listingReviews.slice(0, 3).map((review) => (
                <View key={review.id} style={styles.reviewRow}>
                  <Text style={styles.subText}>⭐ {Number(review.rating || 0).toFixed(1)} · {new Date(review.createdAt).toLocaleDateString()}</Text>
                  <Text style={styles.subText}>{review.comment || 'No comment provided.'}</Text>
                </View>
              ))
              : null}
          </View>

          <Text style={styles.inputLabel}>{quantityLabel}</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity style={styles.counterButton} onPress={() => setDays(Math.max(1, days - 1))}><Text style={styles.counterButtonText}>−</Text></TouchableOpacity>
            <Text style={styles.counterValue}>{days}</Text>
            <TouchableOpacity style={styles.counterButton} onPress={() => setDays(days + 1)}><Text style={styles.counterButtonText}>+</Text></TouchableOpacity>
            <View style={styles.totalBlock}>
              <Text style={styles.subText}>Total</Text>
              <Text style={styles.priceBig}>KES {total}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.btnPrimary} onPress={() => {
            if (!authUser) { onAuthRequired(); return; }
            setBookingStep(2);
          }}><Text style={styles.btnPrimaryText}>{actionLabel} Details →</Text></TouchableOpacity>
        </View>
      ) : null}

      {bookingStep === 2 ? (
        <View style={styles.pad16}>
          <Text style={styles.inputLabel}>Your M-Pesa Number</Text>
          <TextInput
            style={styles.input}
            placeholder='e.g. 0722 000 000'
            placeholderTextColor='#5a7a57'
            value={phone}
            onChangeText={setPhone}
            keyboardType='phone-pad'
          />

          <Text style={styles.inputLabel}>Start Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            placeholder='e.g. 2025-03-20'
            placeholderTextColor='#5a7a57'
            value={startDate}
            onChangeText={setStartDate}
          />

          <Text style={styles.inputLabel}>End Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            placeholder='e.g. 2025-03-25'
            placeholderTextColor='#5a7a57'
            value={endDate}
            onChangeText={setEndDate}
          />

          <TouchableOpacity
            style={[styles.btnSecondary, checkingAvailability && styles.btnDisabled]}
            onPress={checkAvailability}
            disabled={checkingAvailability}
          >
            <Text style={styles.btnSecondaryText}>{checkingAvailability ? 'Checking...' : 'Check Availability'}</Text>
          </TouchableOpacity>

          {availability?.available ? (
            <View style={[styles.cardNoMargin, { backgroundColor: '#d4f4dd', borderColor: '#2d5a3d' }]}>
              <Text style={[styles.valueText, { color: '#2d5a3d' }]}>✓ Available</Text>
              <Text style={[styles.subText, { color: '#2d5a3d' }]}>This item is available for your selected dates.</Text>
            </View>
          ) : null}

          {availability && !availability.available ? (
            <View style={[styles.cardNoMargin, { backgroundColor: '#fde8e8', borderColor: '#8b3a3a' }]}>
              <Text style={[styles.valueText, { color: '#8b3a3a' }]}>✗ Not Available</Text>
              <Text style={[styles.subText, { color: '#8b3a3a' }]}>Conflicts: {availability.conflicts?.length || 0} bookings</Text>
            </View>
          ) : null}

          <View style={styles.cardNoMargin}>
            <View style={styles.rowBetween}><Text style={styles.subText}>{transactionMode === 'hire' ? 'Hiring' : 'Purchase'}</Text><Text style={styles.valueText}>KES {total}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>VBE Commission (5%)</Text><Text style={styles.valueText}>KES {commission}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>Security Deposit (20%)</Text><Text style={styles.valueText}>KES {securityDepositEstimate}</Text></View>
            <View style={styles.divider} />
            <View style={styles.rowBetween}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValue}>KES {grandTotal}</Text></View>
          </View>

          <View style={styles.cardNoMargin}>
            <Text style={styles.valueText}>Borrowing Agreement</Text>
            <Text style={styles.subText}>By accepting, you agree to return the item in the received condition and allow deposit deductions for verified damage or non-return.</Text>
            <TouchableOpacity
              style={[styles.btnOutlineInline, { marginTop: 10 }, agreementAccepted ? { backgroundColor: '#dcfce7', borderColor: '#16a34a' } : null]}
              onPress={() => setAgreementAccepted((previous) => !previous)}
            >
              <Text style={styles.btnOutlineText}>{agreementAccepted ? '☑ Agreement Accepted' : '☐ Accept Borrowing Agreement'}</Text>
            </TouchableOpacity>
          </View>

          {submitError ? <Text style={styles.warnText}>{submitError}</Text> : null}
          <Text style={styles.mpesaBadge}>🟢 M-Pesa Daraja API · Secure Payment</Text>
          <TouchableOpacity
            style={[styles.btnPrimary, isSubmitting ? { opacity: 0.6 } : null]}
            onPress={submitBooking}
            disabled={isSubmitting}
          >
            <Text style={styles.btnPrimaryText}>{isSubmitting ? 'Processing...' : `Pay & Confirm ${actionLabel} →`}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnOutline} onPress={() => setBookingStep(1)}><Text style={styles.btnOutlineText}>← Back</Text></TouchableOpacity>
        </View>
      ) : null}

      {bookingStep === 3 ? (
        <View style={styles.confirmWrap}>
          <Text style={styles.successIcon}>✅</Text>
          <Text style={styles.successTitle}>{transactionMode === 'hire' ? 'Hiring Confirmed!' : 'Purchase Confirmed!'}</Text>
          <Text style={styles.subTextCenter}>{confirmedBooking ? 'Booking created. M-Pesa prompt initiated.' : 'M-Pesa prompt sent to your phone'}</Text>
          <View style={styles.cardNoMargin}>
            {confirmationRows.map(([key, value]) => (
              <View key={key} style={styles.rowBetweenLine}>
                <Text style={styles.subText}>{key}</Text>
                <Text style={styles.valueText}>{value}</Text>
              </View>
            ))}
          </View>
          <TouchableOpacity style={styles.btnPrimary} onPress={onBackHome}>
            <Text style={styles.btnPrimaryText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </ScrollView>
  );
}
