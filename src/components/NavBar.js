import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

export default function NavBar({ navItems, activeScreen, onChange, isMobile = false }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobile) {
      setMenuOpen(false);
    }
  }, [isMobile]);

  if (isMobile) {
    return (
      <View style={styles.navMobileWrap}>
        <TouchableOpacity
          style={styles.navMenuButton}
          onPress={() => setMenuOpen((prev) => !prev)}
          activeOpacity={0.85}
        >
          <Text style={styles.navMenuIcon}>☰</Text>
        </TouchableOpacity>

        {menuOpen ? (
          <View style={styles.navMobilePanel}>
            {navItems.map((item) => {
              const isActive = activeScreen === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.navMobileItem, isActive ? styles.navMobileItemActive : null]}
                  onPress={() => {
                    onChange(item.id);
                    setMenuOpen(false);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.navMobileItemIcon}>{item.icon}</Text>
                  <Text style={[styles.navMobileItemLabel, isActive ? styles.navMobileItemLabelActive : null]}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.navScrollContent}
      style={styles.navBarScroll}
    >
      {navItems.map((item) => {
        const isActive = activeScreen === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.navItem, isActive ? styles.navItemActive : null]}
            onPress={() => onChange(item.id)}
            activeOpacity={0.8}
          >
            <Text style={[styles.navIcon, isActive ? styles.navIconActive : null]}>{item.icon}</Text>
            <Text style={[styles.navLabel, isActive ? styles.navLabelActive : null]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
