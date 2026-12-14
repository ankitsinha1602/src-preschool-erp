import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  Home,
  KeyRound,
  LogOut,
  MessageCircle,
  Wallet,
  X,
} from 'lucide-react-native';
import { MobileProvider, useMobile } from './src/store';
import { LoginScreen } from './src/screens/LoginScreen';
import { HomeTab } from './src/screens/HomeTab';
import { DiaryTab } from './src/screens/DiaryTab';
import AttendanceTab from './src/screens/AttendanceTab';
import FeesTab from './src/screens/FeesTab';
import ChatTab from './src/screens/ChatTab';

type TabKey = 'home' | 'diary' | 'attendance' | 'fees' | 'chat';

function MainShell() {
  const {
    loading,
    user,
    school,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    changePassword,
    signOut,
  } = useMobile();

  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [notifOpen, setNotifOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [newPw, setNewPw] = useState('');

  if (loading) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator size="large" color="#ff9b24" />
        <Text style={styles.loaderText}>Connecting to KidzNest...</Text>
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  // Gatekeeper gets focused Gate Desk
  const isGatekeeper = user.role === 'gatekeeper';
  const unreadCount = notifications.filter(
    (n) => !(n.readBy || []).includes(user.uid)
  ).length;

  const tabs: { key: TabKey; label: string; Icon: typeof Home }[] = [
    { key: 'home', label: 'Home', Icon: Home },
    { key: 'diary', label: 'Diary', Icon: BookOpen },
    { key: 'attendance', label: 'Attendance', Icon: CalendarCheck },
    { key: 'fees', label: 'Fees', Icon: Wallet },
    { key: 'chat', label: 'More', Icon: MessageCircle },
  ];

  const handleSavePw = async () => {
    if (newPw.length < 6) {
      Alert.alert('Invalid', 'Password must be at least 6 characters.');
      return;
    }
    try {
      await changePassword(newPw);
      setPwOpen(false);
      setNewPw('');
      Alert.alert('Updated', 'Your password has been changed.');
    } catch (e: unknown) {
      Alert.alert(
        'Error',
        e instanceof Error ? e.message : 'Please sign out and sign in again to change password.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandTitle} numberOfLines={1}>
            {school?.name || 'KidzNest'}
          </Text>
          <Text style={styles.brandSub}>
            {user.name} • {user.role.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
        <View style={styles.topActions}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setNotifOpen(true)}>
            <Bell size={18} color="#475569" />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setPwOpen(true)}>
            <KeyRound size={17} color="#475569" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutBtn} onPress={() => signOut()}>
            <LogOut size={16} color="#e11d48" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.body}>
        {isGatekeeper ? (
          <AttendanceTab />
        ) : (
          <>
            {activeTab === 'home' && <HomeTab onNavigate={setActiveTab} />}
            {activeTab === 'diary' && <DiaryTab />}
            {activeTab === 'attendance' && <AttendanceTab />}
            {activeTab === 'fees' && <FeesTab />}
            {activeTab === 'chat' && <ChatTab />}
          </>
        )}
      </View>

      {!isGatekeeper && (
        <View style={styles.bottomNav}>
          {tabs.map(({ key, label, Icon }) => {
            const active = activeTab === key;
            return (
              <TouchableOpacity
                key={key}
                style={styles.navItem}
                onPress={() => setActiveTab(key)}
              >
                <Icon size={20} color={active ? '#ff9b24' : '#64748b'} />
                <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Notifications Inbox Modal */}
      <Modal
        visible={notifOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setNotifOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notifications ({unreadCount})</Text>
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                <TouchableOpacity onPress={() => markAllNotificationsRead()}>
                  <Text style={styles.markAll}>Mark all read</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setNotifOpen(false)}>
                  <X size={20} color="#475569" />
                </TouchableOpacity>
              </View>
            </View>
            <ScrollView style={{ maxHeight: 420 }}>
              {notifications.length === 0 ? (
                <Text style={styles.emptyNotif}>No notifications yet.</Text>
              ) : (
                notifications.slice(0, 20).map((n) => {
                  const isRead = (n.readBy || []).includes(user.uid);
                  return (
                    <TouchableOpacity
                      key={n.id}
                      onPress={() => markNotificationRead(n.id)}
                      style={[styles.notifItem, !isRead && styles.notifUnread]}
                    >
                      <Text style={styles.notifTitle}>{n.title}</Text>
                      <Text style={styles.notifBody}>{n.body}</Text>
                      <Text style={styles.notifTime}>
                        {n.createdAt.slice(0, 16).replace('T', ' ')}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={pwOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setPwOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setPwOpen(false)}>
                <X size={20} color="#475569" />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.pwInput}
              secureTextEntry
              placeholder="New password (min 6 characters)"
              placeholderTextColor="#94a3b8"
              value={newPw}
              onChangeText={setNewPw}
            />
            <TouchableOpacity style={styles.pwBtn} onPress={handleSavePw}>
              <Text style={styles.pwBtnText}>Update Password</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <MobileProvider>
      <StatusBar style="dark" />
      <MainShell />
    </MobileProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff' },
  loaderWrap: {
    flex: 1,
    backgroundColor: '#f3f6ff',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loaderText: { fontSize: 14, fontWeight: '700', color: '#475569' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) + 10 : 12,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  brandTitle: { fontSize: 17, fontWeight: '900', color: '#0f172a' },
  brandSub: { fontSize: 11, fontWeight: '700', color: '#008f84', marginTop: 2 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    position: 'relative',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#e11d48',
    borderRadius: 999,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#ffffff', fontSize: 9, fontWeight: '900' },
  logoutBtn: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 8,
  },
  body: { flex: 1, backgroundColor: '#f3f6ff' },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navLabel: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  navLabelActive: { color: '#ff9b24', fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  markAll: { fontSize: 12, fontWeight: '800', color: '#00bbae' },
  emptyNotif: { textAlign: 'center', color: '#94a3b8', paddingVertical: 24 },
  notifItem: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    borderRadius: 12,
    marginBottom: 4,
  },
  notifUnread: { backgroundColor: '#fff3dc' },
  notifTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  notifBody: { fontSize: 12, color: '#475569', marginTop: 2 },
  notifTime: { fontSize: 10, color: '#94a3b8', marginTop: 4 },
  pwInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 12,
  },
  pwBtn: {
    backgroundColor: '#00bbae',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  pwBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
});
