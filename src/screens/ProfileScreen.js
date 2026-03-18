import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { RemoteImage } from '../components/RemoteImage';
import { appStyles as styles } from '../styles/appStyles';

export default function ProfileScreen({ listings, transactions = [], authUser, onOpenAuth, onLogout, onPayRegistration, onRefreshTransactions }) {
  const [paymentFeedback, setPaymentFeedback] = useState(null);
  const [paying, setPaying] = useState(false);
  const [refreshingTransactions, setRefreshingTransactions] = useState(false);
  const [refreshFeedback, setRefreshFeedback] = useState(null);

  const profileName = useMemo(() => {
    if (authUser?.fullName) return authUser.fullName;
    return 'Guest Farmer';
  }, [authUser]);

  const profileSubtitle = useMemo(() => {
    if (authUser?.county) return `${authUser.county} · Signed in`;
    return 'Sign in to access your full account';
  }, [authUser]);

  const recentTransactions = useMemo(() => {
    return transactions
      .slice()
      .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0))
      .slice(0, 4);
  }, [transactions]);

  const handlePayRegistration = async () => {
    if (!onPayRegistration) return;
    setPaying(true);
    const result = await onPayRegistration();
    setPaymentFeedback(result);
    setPaying(false);
  };

  const handleRefreshTransactions = async () => {
    if (!onRefreshTransactions) return;
    setRefreshingTransactions(true);
    const result = await onRefreshTransactions();
    setRefreshFeedback(result);
    setRefreshingTransactions(false);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <View style={styles.header}>
        <View style={styles.rowGap12}>
          <View style={styles.avatarLarge}><Text style={styles.avatarLargeText}>👩🏾‍🌾</Text></View>
          <View>
            <Text style={styles.headerTitle}>{profileName}</Text>
            <Text style={styles.headerSubtitle}>{profileSubtitle}</Text>
            {authUser?.role === 'admin' ? (
              <View style={styles.adminBadgeProfile}>
                <Text style={styles.adminBadgeProfileText}>🛡 Admin Account</Text>
              </View>
            ) : null}
            <Text style={styles.subText}>
              {authUser ? `★★★★★ ${authUser?.rating ?? 4.8} · ${authUser?.reviews ?? 41} reviews` : 'Log in or create an account to get started'}
            </Text>
          </View>
        </View>
      </View>

      {/* Auth action card */}
      <View style={styles.card}>
        <Text style={styles.valueText}>Account Access</Text>
        {authUser ? (
          <>
            <Text style={styles.subText}>Signed in as <Text style={styles.authSuccess}>{authUser.username}</Text></Text>
            <View style={{ height: 12 }} />
            <TouchableOpacity style={styles.btnOutline} onPress={onLogout}>
              <Text style={styles.btnOutlineText}>Log Out</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.subText}>You are browsing as a guest. Log in or create an account to book, contribute and more.</Text>
            <View style={{ height: 12 }} />
            <TouchableOpacity style={styles.btnPrimary} onPress={onOpenAuth}>
              <Text style={styles.btnPrimaryText}>Log In / Create Account</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Account status */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.flex1}>
            <Text style={styles.valueText}>Account Status</Text>
            <Text style={styles.warnText}>
              {authUser ? (authUser?.registrationPaid ? '✅ Registration paid' : '⚠ Registration fee pending') : '⚠ Not signed in'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.payPill, paying || authUser?.registrationPaid ? { opacity: 0.6 } : null]}
            onPress={handlePayRegistration}
            disabled={paying || !!authUser?.registrationPaid}
          >
            <Text style={styles.btnPrimaryText}>
              {authUser?.registrationPaid ? 'Paid' : paying ? 'Processing...' : 'Pay KES 100'}
            </Text>
          </TouchableOpacity>
        </View>
        {paymentFeedback ? (
          <Text style={[styles.authFeedback, paymentFeedback.ok ? styles.authSuccess : styles.authError]}>
            {paymentFeedback.message}
          </Text>
        ) : null}
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: '93%' }]} /></View>
        <Text style={styles.subText}>After 30 days, a one-time KES 100 registration fee applies</Text>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        {[
          { label: 'Listings', val: '3' },
          { label: 'Transactions', val: '12' },
          { label: 'Loans Repaid', val: '2' },
        ].map((item) => (
          <View key={item.label} style={styles.statBox}>
            <Text style={styles.statValue}>{item.val}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Payment History</Text>
        <TouchableOpacity onPress={handleRefreshTransactions} disabled={refreshingTransactions}>
          <Text style={styles.sectionLink}>{refreshingTransactions ? 'Refreshing...' : 'Refresh ↻'}</Text>
        </TouchableOpacity>
      </View>
      {refreshFeedback ? (
        <Text style={[styles.authFeedback, refreshFeedback.ok ? styles.authSuccess : styles.authError, { marginHorizontal: 16, marginBottom: 8 }]}>
          {refreshFeedback.message}
        </Text>
      ) : null}
      {recentTransactions.length ? recentTransactions.map((transaction) => (
        <View key={transaction.id || transaction.reference} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flex1}>
              <Text style={styles.cardTitle}>{transaction.type?.replace('_', ' ') || 'transaction'}</Text>
              <Text style={styles.subText}>{transaction.reference || 'N/A'} · {transaction.method || 'mpesa'}</Text>
            </View>
            <View>
              <Text style={styles.valueText}>KES {transaction.amount ?? 0}</Text>
              <Text style={[styles.tag, transaction.status === 'completed' ? styles.tagAvail : styles.tagUnavail]}>
                {transaction.status || 'pending'}
              </Text>
            </View>
          </View>
        </View>
      )) : (
        <View style={styles.card}>
          <Text style={styles.subText}>No transactions yet. Payments will appear here.</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>My Listings</Text>
      {listings.slice(0, 2).map((item) => (
        <View key={item.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowGap12}>
              <RemoteImage uri={item.image} style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: '#e5e7eb' }} resizeMode='cover' />
              <View>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.valueText}>KES {item.price}/{item.unit}</Text>
              </View>
            </View>
            <Text style={[styles.tag, item.available ? styles.tagAvail : styles.tagUnavail]}>
              {item.available ? 'Live' : 'Off'}
            </Text>
          </View>
        </View>
      ))}

      <View style={styles.pad16}>
        <TouchableOpacity
          style={authUser ? styles.btnPrimary : styles.btnOutline}
          onPress={() => { if (!authUser) onOpenAuth(); }}
        >
          <Text style={authUser ? styles.btnPrimaryText : styles.btnOutlineText}>
            {authUser ? '+ Add New Listing' : '🔒 Log in to add a listing'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
