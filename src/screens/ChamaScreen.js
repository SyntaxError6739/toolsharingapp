import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';
import ScreenHeader from '../components/ScreenHeader';

export default function ChamaScreen({ chamaGroups, authUser, onAuthRequired }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <ScreenHeader eyebrow='Community' title='Chama Groups 🤝' />

      <View style={styles.loanMeter}>
        <View style={styles.rowBetween}><Text style={styles.valueText}>Loan Eligibility Score</Text><Text style={styles.totalValue}>78/100</Text></View>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: '78%' }]} /></View>
        <Text style={styles.subText}>Based on rental history, ratings & repayments</Text>
        <View style={styles.loanStatsRow}>
          <View style={styles.centerItem}><Text style={styles.loanValue}>KES 5,000</Text><Text style={styles.loanLabel}>Max Loan</Text></View>
          <View style={styles.centerItem}><Text style={styles.loanValue}>8%</Text><Text style={styles.loanLabel}>Interest p.a.</Text></View>
          <View style={styles.centerItem}><Text style={styles.loanValue}>30 days</Text><Text style={styles.loanLabel}>Max Term</Text></View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>My Chamas</Text>
      {chamaGroups.map((group) => (
        <View key={group.id} style={styles.card}>
          <View style={styles.rowGap12}>
            <View style={styles.chamaIcon}><Text style={styles.chamaIconText}>🌾</Text></View>
            <View>
              <Text style={styles.cardTitle}>{group.name}</Text>
              <Text style={styles.subText}>{group.members} members · {group.loans} active loans</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}><Text style={styles.statValue}>KES {group.savings.toLocaleString()}</Text><Text style={styles.statLabel}>Total Savings</Text></View>
            <View style={styles.statBox}><Text style={styles.statValue}>KES {group.myBalance.toLocaleString()}</Text><Text style={styles.statLabel}>My Balance</Text></View>
          </View>

          <View style={styles.rowGap8}>
            <TouchableOpacity
              style={[styles.btnPrimary, styles.flex1]}
              onPress={() => { if (!authUser) onAuthRequired(); }}
            >
              <Text style={styles.btnPrimaryText}>{authUser ? 'Request Loan' : '🔒 Request Loan'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnOutline, styles.flex1]}
              onPress={() => { if (!authUser) onAuthRequired(); }}
            >
              <Text style={styles.btnOutlineText}>{authUser ? 'Contribute' : '🔒 Contribute'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <View style={styles.pad16}>
        <TouchableOpacity
          style={styles.btnOutline}
          onPress={() => { if (!authUser) onAuthRequired(); }}
        >
          <Text style={styles.btnOutlineText}>{authUser ? '+ Create New Chama' : '🔒 Log in to create a Chama'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
