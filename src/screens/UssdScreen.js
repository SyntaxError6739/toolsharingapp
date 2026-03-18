import React from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';
import ScreenHeader from '../components/ScreenHeader';

export default function UssdScreen({ ussdFlow, ussdStep, setUssdStep, ussdInput, setUssdInput }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <ScreenHeader eyebrow='Feature Phone Access' title='USSD Simulator' subtitle='Dial *384*SEED# on any phone' />
      <View style={styles.pad16}>
        <Text style={styles.eyebrow}>USSD Session</Text>
        <View style={styles.ussdBox}><Text style={styles.ussdText}>{ussdFlow[ussdStep]}</Text></View>

        <View style={styles.rowGap8}>
          <TextInput
            style={[styles.input, styles.flex1]}
            placeholder='Enter option (1, 2, 3, 0...)'
            placeholderTextColor='#5a7a57'
            value={ussdInput}
            onChangeText={setUssdInput}
          />
          <TouchableOpacity
            style={styles.sendButton}
            onPress={() => {
              if (ussdInput === '0' && ussdStep > 0) setUssdStep(ussdStep - 1);
              else if (ussdStep < ussdFlow.length - 1) setUssdStep(ussdStep + 1);
              setUssdInput('');
            }}
          >
            <Text style={styles.btnPrimaryText}>Send</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.centerHint}>Type 0 to go back · Press Send to navigate</Text>
        <TouchableOpacity style={styles.restartBtn} onPress={() => setUssdStep(0)}><Text style={styles.restartBtnText}>↺ Restart Session</Text></TouchableOpacity>

        <View style={styles.accessCard}>
          <Text style={styles.noticeTitle}>🌍 Accessibility First</Text>
          <Text style={styles.noticeText}>USSD works on any mobile phone — no internet required. Farmers without smartphones can browse listings, confirm bookings, and receive M-Pesa prompts via SMS.</Text>
        </View>
      </View>
    </ScrollView>
  );
}
