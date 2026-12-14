import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Bell,
  Calendar,
  ChevronRight,
  Image as ImageIcon,
  KeyRound,
  Pill,
  Smile,
  Wallet,
  X,
} from 'lucide-react-native';
import { computeMobileLedger, formatINR, useMobile } from '../store';
import { GalleryItem, Student } from '../types';

export function HomeTab({
  onNavigate,
}: {
  onNavigate?: (tab: 'home' | 'diary' | 'attendance' | 'fees' | 'chat') => void;
}) {
  const {
    user,
    batches,
    students,
    attendance,
    dailyLogs,
    studentLedger,
    notices,
    gallery,
    pickupPasses,
    events,
  } = useMobile();

  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '');
  const [profileModal, setProfileModal] = useState<Student | null>(null);
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  const isParent = user?.role === 'parent';
  const activeStudent =
    students.find((s) => s.id === selectedStudentId) || students[0];
  const getBatchName = (bid: string) =>
    batches.find((b) => b.id === bid)?.name || bid;

  const today = new Date().toISOString().slice(0, 10);
  const todayRec = useMemo(() => {
    if (!activeStudent) return undefined;
    for (const docItem of attendance) {
      if (docItem.date === today && docItem.records?.[activeStudent.id]) {
        return docItem.records[activeStudent.id];
      }
    }
    return undefined;
  }, [attendance, activeStudent, today]);

  const activePin = pickupPasses.find(
    (p) => !p.used && (!activeStudent || p.studentId === activeStudent.id)
  );

  const latestDiary = useMemo(() => {
    if (!activeStudent) return dailyLogs[0];
    return (
      dailyLogs
        .filter((l) => l.studentId === activeStudent.id)
        .sort((a, b) => b.date.localeCompare(a.date))[0] || dailyLogs[0]
    );
  }, [dailyLogs, activeStudent]);

  const totalDue = useMemo(() => {
    if (!activeStudent) return 0;
    const rows = computeMobileLedger(
      studentLedger.filter((l) => l.studentId === activeStudent.id)
    );
    return rows.length ? rows[rows.length - 1].remainingBalance : 0;
  }, [studentLedger, activeStudent]);

  const visibleGallery = useMemo(() => {
    if (!isParent) return gallery.slice(0, 6);
    const myIds = new Set(students.map((s) => s.id));
    const myBatches = new Set(students.map((s) => s.batchId));
    return gallery
      .filter((g) => {
        if (g.targetType === 'student') return myIds.has(g.studentId || '');
        if (g.targetType === 'batch') return myBatches.has(g.batchId || '');
        return true;
      })
      .slice(0, 6);
  }, [gallery, isParent, students]);

  const nextEvent = useMemo(
    () => events.slice().sort((a, b) => a.date.localeCompare(b.date))[0],
    [events]
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Child Switcher (if > 1) */}
      {students.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {students.map((s) => (
            <TouchableOpacity
              key={s.id}
              onPress={() => setSelectedStudentId(s.id)}
              style={[
                styles.childChip,
                activeStudent?.id === s.id && styles.childChipActive,
              ]}
            >
              <Text
                style={[
                  styles.childChipText,
                  activeStudent?.id === s.id && styles.childChipTextActive,
                ]}
              >
                {s.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Native App Child Hero Banner */}
      {activeStudent ? (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setProfileModal(activeStudent)}
          style={styles.heroCard}
        >
          <View style={styles.heroRow}>
            {activeStudent.photoUrl ? (
              <Image source={{ uri: activeStudent.photoUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarText}>
                  {activeStudent.name.slice(0, 2).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.childName}>{activeStudent.name}</Text>
              <Text style={styles.childMeta}>
                {getBatchName(activeStudent.batchId)} •{' '}
                {activeStudent.admissionNo || 'Student'}
              </Text>
              <View style={styles.livePill}>
                <View
                  style={[
                    styles.liveDot,
                    {
                      backgroundColor:
                        todayRec?.status === 'present'
                          ? '#059669'
                          : todayRec?.status === 'absent'
                          ? '#e11d48'
                          : '#f59e0b',
                    },
                  ]}
                />
                <Text style={styles.liveText}>
                  {todayRec
                    ? `${todayRec.status.toUpperCase()}${
                        todayRec.checkInTime ? ` • In ${todayRec.checkInTime}` : ''
                      }`
                    : 'Awaiting Check-In Today'}
                </Text>
              </View>
            </View>
            <ChevronRight size={20} color="#d97706" />
          </View>
        </TouchableOpacity>
      ) : (
        <View style={styles.heroCard}>
          <Text style={styles.childName}>Welcome, {user?.name}</Text>
          <Text style={styles.childMeta}>
            {user?.role?.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
      )}

      {/* 4 Native App Quick-Action Shortcuts */}
      <View style={styles.quickGrid}>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => onNavigate?.('attendance')}
        >
          <View style={[styles.quickIcon, { backgroundColor: '#e0f7f5' }]}>
            <KeyRound size={20} color="#008f84" />
          </View>
          <Text style={styles.quickLabel}>Pickup PIN</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => onNavigate?.('fees')}
        >
          <View style={[styles.quickIcon, { backgroundColor: '#fff3dc' }]}>
            <Wallet size={20} color="#d97706" />
          </View>
          <Text style={styles.quickLabel}>
            {totalDue > 0 ? formatINR(totalDue) : 'Fees'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => onNavigate?.('attendance')}
        >
          <View style={[styles.quickIcon, { backgroundColor: '#fef2f2' }]}>
            <Pill size={20} color="#e11d48" />
          </View>
          <Text style={styles.quickLabel}>Leave Note</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => onNavigate?.('chat')}
        >
          <View style={[styles.quickIcon, { backgroundColor: '#eef2ff' }]}>
            <ImageIcon size={20} color="#4f46e5" />
          </View>
          <Text style={styles.quickLabel}>Gallery</Text>
        </TouchableOpacity>
      </View>

      {/* Active Gate Pickup PIN Banner */}
      {activePin && (
        <View style={styles.pinBanner}>
          <View>
            <Text style={styles.pinBannerTitle}>Active Gate Pickup PIN</Text>
            <Text style={styles.pinBannerSub}>
              For {activePin.authorizedPerson} • {activePin.validDate}
            </Text>
          </View>
          <Text style={styles.pinCode}>{activePin.pin}</Text>
        </View>
      )}

      {/* Today's Moment / Diary Highlight */}
      {latestDiary && (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => onNavigate?.('diary')}
          style={styles.card}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Smile size={18} color="#ff9b24" />
              <Text style={styles.cardTitle}>Today&apos;s Moment</Text>
            </View>
            <Text style={styles.moodBadge}>{latestDiary.mood.toUpperCase()}</Text>
          </View>
          <Text style={styles.momentText}>{latestDiary.activities}</Text>
          <Text style={styles.momentMeta}>
            Meals: {latestDiary.meals} • Nap: {latestDiary.napTime}
          </Text>
        </TouchableOpacity>
      )}

      {/* Activity Photo Carousel */}
      {visibleGallery.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <ImageIcon size={18} color="#00bbae" />
              <Text style={styles.cardTitle}>Activity Gallery</Text>
            </View>
            <TouchableOpacity onPress={() => onNavigate?.('chat')}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {visibleGallery.map((g) => (
              <TouchableOpacity
                key={g.id}
                onPress={() => setLightbox(g)}
                style={styles.photoCard}
              >
                <Image source={{ uri: g.imageUrl }} style={styles.photoImg} />
                <Text numberOfLines={1} style={styles.photoTitle}>
                  {g.title}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Next Upcoming Event */}
      {nextEvent && (
        <TouchableOpacity
          onPress={() => onNavigate?.('chat')}
          style={styles.card}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Calendar size={18} color="#4f46e5" />
              <Text style={styles.cardTitle}>Upcoming Event / Holiday</Text>
            </View>
            <Text style={styles.eventDate}>{nextEvent.date}</Text>
          </View>
          <Text style={styles.noticeTitle}>{nextEvent.title}</Text>
          {nextEvent.venueOrDressCode ? (
            <Text style={styles.momentMeta}>{nextEvent.venueOrDressCode}</Text>
          ) : null}
        </TouchableOpacity>
      )}

      {/* Latest Notice */}
      {notices[0] && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Bell size={18} color="#ff9b24" />
              <Text style={styles.cardTitle}>Latest School Notice</Text>
            </View>
          </View>
          <Text style={styles.noticeTitle}>{notices[0].title}</Text>
          <Text style={styles.momentMeta}>{notices[0].body}</Text>
        </View>
      )}

      {/* Student 360 Modal */}
      <Modal
        visible={!!profileModal}
        animationType="slide"
        transparent
        onRequestClose={() => setProfileModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{profileModal?.name}</Text>
                <Text style={styles.modalSub}>
                  {profileModal?.admissionNo || 'Student'} •{' '}
                  {profileModal ? getBatchName(profileModal.batchId) : ''}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setProfileModal(null)}
                style={styles.closeBtn}
              >
                <X size={18} color="#475569" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 420 }}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>DOB / Blood Group</Text>
                <Text style={styles.detailVal}>
                  {profileModal?.dob || 'N/A'} • {profileModal?.bloodGroup || 'N/A'}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Father / Mother</Text>
                <Text style={styles.detailVal}>
                  {profileModal?.fatherName || profileModal?.parentName} (
                  {profileModal?.fatherMobile || profileModal?.parentPhone})
                  {profileModal?.motherName
                    ? `\nMother: ${profileModal.motherName}`
                    : ''}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Allergies &amp; Vaccination</Text>
                <Text style={styles.detailVal}>
                  {profileModal?.allergies || 'None'} •{' '}
                  {profileModal?.vaccinationStatus || 'Up to date'}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Medical Notes</Text>
                <Text style={styles.detailVal}>
                  {profileModal?.medicalNotes || 'No alerts'}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Address &amp; Emergency</Text>
                <Text style={styles.detailVal}>
                  {profileModal?.address || 'Not recorded'} •{' '}
                  {profileModal?.emergencyContact || profileModal?.parentPhone}
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Photo Lightbox */}
      <Modal
        visible={!!lightbox}
        transparent
        animationType="fade"
        onRequestClose={() => setLightbox(null)}
      >
        <View style={styles.lightboxBg}>
          <TouchableOpacity
            onPress={() => setLightbox(null)}
            style={styles.lightboxClose}
          >
            <X size={22} color="#ffffff" />
          </TouchableOpacity>
          {lightbox && (
            <>
              <Image
                source={{ uri: lightbox.imageUrl }}
                style={styles.lightboxImg}
                resizeMode="contain"
              />
              <Text style={styles.lightboxTitle}>{lightbox.title}</Text>
              {lightbox.caption ? (
                <Text style={styles.lightboxCaption}>{lightbox.caption}</Text>
              ) : null}
            </>
          )}
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f6ff' },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  childChip: {
    backgroundColor: '#ffffff',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  childChipActive: { backgroundColor: '#ff9b24', borderColor: '#ff9b24' },
  childChipText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  childChipTextActive: { color: '#ffffff' },
  heroCard: {
    backgroundColor: '#fff3dc',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#fde6bd',
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 58, height: 58, borderRadius: 20 },
  avatarFallback: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: '#ff9b24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
  childName: { fontSize: 19, fontWeight: '900', color: '#0f172a' },
  childMeta: { fontSize: 12, color: '#64748b', fontWeight: '600', marginTop: 2 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 6,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveText: { fontSize: 11, fontWeight: '800', color: '#0f172a' },
  quickGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  quickBtn: { flex: 1, alignItems: 'center', gap: 6 },
  quickIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontSize: 11, fontWeight: '800', color: '#334155' },
  pinBanner: {
    backgroundColor: '#00bbae',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pinBannerTitle: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  pinBannerSub: { color: '#e0f7f5', fontSize: 11, marginTop: 2 },
  pinCode: {
    backgroundColor: '#ffffff',
    color: '#008f84',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 3,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    overflow: 'hidden',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  moodBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#008f84',
    backgroundColor: '#e0f7f5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  momentText: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  momentMeta: { fontSize: 12, color: '#64748b', marginTop: 4, lineHeight: 18 },
  seeAll: { fontSize: 12, fontWeight: '800', color: '#ff9b24' },
  photoCard: { width: 130, marginRight: 10 },
  photoImg: { width: 130, height: 96, borderRadius: 14, backgroundColor: '#f1f5f9' },
  photoTitle: { fontSize: 11, fontWeight: '700', color: '#334155', marginTop: 5 },
  eventDate: { fontSize: 12, fontWeight: '800', color: '#4f46e5' },
  noticeTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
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
  modalTitle: { fontSize: 19, fontWeight: '900', color: '#0f172a' },
  modalSub: { fontSize: 13, fontWeight: '700', color: '#008f84', marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailRow: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  detailLabel: { fontSize: 11, fontWeight: '800', color: '#64748b', textTransform: 'uppercase' },
  detailVal: { fontSize: 14, fontWeight: '600', color: '#0f172a', marginTop: 3 },
  lightboxBg: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  lightboxClose: { position: 'absolute', top: 50, right: 20, padding: 8 },
  lightboxImg: { width: '100%', height: 340, borderRadius: 16 },
  lightboxTitle: { color: '#ffffff', fontSize: 17, fontWeight: '800', marginTop: 14 },
  lightboxCaption: { color: '#cbd5e1', fontSize: 13, marginTop: 6, textAlign: 'center' },
});
