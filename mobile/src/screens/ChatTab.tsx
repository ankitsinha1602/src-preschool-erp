import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Award,
  CalendarDays,
  Image as ImageIcon,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useMobile } from '../store';
import { GalleryItem } from '../types';

export default function ChatTab() {
  const {
    user,
    batches,
    students,
    messages,
    gallery,
    certificates,
    milestones,
    events,
    sendMessage,
  } = useMobile();

  const [subTab, setSubTab] = useState<'messages' | 'gallery' | 'reports' | 'calendar'>(
    'messages'
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id || '');
  const [selectedChannelId, setSelectedChannelId] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const [calFilter, setCalFilter] = useState<'all' | 'holiday' | 'activity' | 'exam'>('all');

  const isParent = user?.role === 'parent';
  const activeStudent = students.find((s) => s.id === selectedStudentId) || students[0];
  const activeBatch = batches.find((b) => b.id === activeStudent?.batchId);

  const channels = useMemo(() => {
    const list: {
      id: string;
      type: 'class_broadcast' | 'subject_teacher' | 'office_helpdesk';
      title: string;
      subject?: string;
    }[] = [];
    if (activeBatch) {
      list.push({
        id: `class_${activeBatch.id}`,
        type: 'class_broadcast',
        title: `${activeBatch.name} Class Group`,
      });
    }
    list.push({
      id: `ct_${activeStudent?.id || 'stu'}`,
      type: 'subject_teacher',
      title: 'Class Teacher',
      subject: 'Class Teacher',
    });
    ['English & Phonics', 'Math & Numeracy', 'Art & Activities'].forEach((sub) => {
      list.push({
        id: `sub_${sub.toLowerCase().replace(/[^a-z]/g, '')}_${activeStudent?.id || 'stu'}`,
        type: 'subject_teacher',
        title: sub,
        subject: sub,
      });
    });
    list.push({
      id: `office_${activeStudent?.id || 'stu'}`,
      type: 'office_helpdesk',
      title: 'School Office',
    });
    return list;
  }, [activeBatch, activeStudent?.id]);

  const activeChannel =
    channels.find((c) => c.id === selectedChannelId) || channels[0];

  const thread = useMemo(() => {
    if (!activeStudent || !activeChannel) return [];
    return messages
      .filter((m) => {
        if (activeChannel.type === 'class_broadcast') {
          return (
            m.channelType === 'class_broadcast' && m.batchId === activeBatch?.id
          );
        }
        if (m.channelId) return m.channelId === activeChannel.id;
        return (
          activeChannel.subject === 'Class Teacher' &&
          m.studentId === activeStudent.id
        );
      })
      .slice()
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [messages, activeStudent, activeChannel, activeBatch?.id]);

  const visibleGallery = useMemo(() => {
    if (!isParent) return gallery;
    const myIds = new Set(students.map((s) => s.id));
    const myBatches = new Set(students.map((s) => s.batchId));
    return gallery.filter((g) => {
      if (g.targetType === 'student') return myIds.has(g.studentId || '');
      if (g.targetType === 'batch') return myBatches.has(g.batchId || '');
      return true;
    });
  }, [gallery, isParent, students]);

  const sortedEvents = useMemo(
    () =>
      events
        .filter((e) => calFilter === 'all' || e.type === calFilter)
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events, calFilter]
  );

  const handleSend = async () => {
    if (!activeStudent || !activeChannel || !draft.trim()) return;
    try {
      setSending(true);
      await sendMessage(activeStudent.id, activeStudent.name, draft.trim(), {
        channelType: activeChannel.type,
        channelId: activeChannel.id,
        channelTitle: activeChannel.title,
        batchId: activeBatch?.id,
        subject: activeChannel.subject,
      });
      setDraft('');
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.subTabBar}>
        {(
          [
            { k: 'messages', label: 'Chat', Icon: MessageCircle },
            { k: 'gallery', label: 'Gallery', Icon: ImageIcon },
            { k: 'reports', label: 'Reports', Icon: Award },
            { k: 'calendar', label: 'Calendar', Icon: CalendarDays },
          ] as const
        ).map(({ k, label, Icon }) => {
          const active = subTab === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => setSubTab(k)}
              style={[styles.subTab, active && styles.subTabActive]}
            >
              <Icon size={14} color={active ? '#ffffff' : '#475569'} />
              <Text style={[styles.subTabText, active && styles.subTabTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {subTab === 'messages' ? (
        <View style={{ flex: 1 }}>
          {students.length > 1 && (
            <View style={styles.studentBar}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {students.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => setSelectedStudentId(s.id)}
                    style={[styles.chip, activeStudent?.id === s.id && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, activeStudent?.id === s.id && styles.chipTextActive]}
                    >
                      {s.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Multi-Channel Selector */}
          <View style={styles.studentBar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {channels.map((ch) => (
                <TouchableOpacity
                  key={ch.id}
                  onPress={() => setSelectedChannelId(ch.id)}
                  style={[
                    styles.chip,
                    activeChannel?.id === ch.id && styles.channelChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      activeChannel?.id === ch.id && styles.chipTextActive,
                    ]}
                  >
                    {ch.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <ScrollView style={styles.thread} contentContainerStyle={styles.threadContent}>
            {thread.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  No messages yet in {activeChannel?.title}.
                </Text>
              </View>
            ) : (
              thread.map((msg) => {
                const isMine = msg.senderUid === user?.uid;
                return (
                  <View
                    key={msg.id}
                    style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleOther]}
                  >
                    <Text style={styles.senderMeta}>
                      {msg.senderName} ({msg.senderRole})
                    </Text>
                    <Text style={styles.msgBody}>{msg.body}</Text>
                    <Text style={styles.msgTime}>
                      {msg.createdAt.slice(0, 16).replace('T', ' ')}
                    </Text>
                  </View>
                );
              })
            )}
          </ScrollView>

          {activeChannel?.type === 'class_broadcast' && isParent ? (
            <View style={styles.readOnlyBar}>
              <Text style={styles.readOnlyText}>
                Class Group is for teacher announcements. Select a Teacher tab above to reply.
              </Text>
            </View>
          ) : (
            <View style={styles.composer}>
              <TextInput
                style={styles.input}
                placeholder={`Message ${activeChannel?.title || ''}...`}
                placeholderTextColor="#94a3b8"
                value={draft}
                onChangeText={setDraft}
              />
              <TouchableOpacity
                style={styles.sendBtn}
                onPress={handleSend}
                disabled={sending || !activeStudent}
              >
                <Send size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : subTab === 'gallery' ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.certContent}>
          <Text style={styles.sectionHeading}>Activity Photo Gallery</Text>
          {visibleGallery.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No activity photos shared yet.</Text>
            </View>
          ) : (
            visibleGallery.map((g) => (
              <TouchableOpacity
                key={g.id}
                onPress={() => setLightbox(g)}
                style={styles.galCard}
              >
                <Image source={{ uri: g.imageUrl }} style={styles.galImg} />
                <View style={{ padding: 12 }}>
                  <Text style={styles.certStudent}>{g.title}</Text>
                  {g.caption ? <Text style={styles.certMeta}>{g.caption}</Text> : null}
                  <Text style={styles.certMeta}>
                    {g.createdAt} • {g.targetType === 'all' ? 'Entire School' : g.batchName || g.studentName}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      ) : subTab === 'reports' ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.certContent}>
          <Text style={styles.sectionHeading}>Progress Reports (Milestones)</Text>
          {milestones.length === 0 ? (
            <View style={[styles.emptyBox, { marginBottom: 16 }]}>
              <Text style={styles.emptyText}>No progress reports published yet.</Text>
            </View>
          ) : (
            milestones.map((m) => (
              <View key={m.id} style={styles.reportCard}>
                <View style={styles.certTop}>
                  <View style={styles.reportBadge}>
                    <Sparkles size={14} color="#008f84" />
                    <Text style={styles.reportTerm}>{m.term}</Text>
                  </View>
                  <Text style={styles.certMeta}>{m.batchName}</Text>
                </View>
                <Text style={styles.certStudent}>{m.studentName}</Text>
                <View style={styles.skillGrid}>
                  <View style={styles.skillRow}>
                    <Text style={styles.skillLabel}>Motor & Physical</Text>
                    <Text style={styles.skillVal}>{m.motorSkills}</Text>
                  </View>
                  <View style={styles.skillRow}>
                    <Text style={styles.skillLabel}>Language & Phonics</Text>
                    <Text style={styles.skillVal}>{m.languageSkills}</Text>
                  </View>
                  <View style={styles.skillRow}>
                    <Text style={styles.skillLabel}>Social & Emotional</Text>
                    <Text style={styles.skillVal}>{m.socialSkills}</Text>
                  </View>
                  <View style={styles.skillRow}>
                    <Text style={styles.skillLabel}>Numeracy & Logic</Text>
                    <Text style={styles.skillVal}>{m.numeracySkills}</Text>
                  </View>
                </View>
                {m.teacherRemarks ? (
                  <View style={styles.remarksBox}>
                    <Text style={styles.remarksLabel}>Teacher Remarks:</Text>
                    <Text style={styles.remarksText}>{m.teacherRemarks}</Text>
                  </View>
                ) : null}
              </View>
            ))
          )}

          <Text style={[styles.sectionHeading, { marginTop: 8 }]}>Issued Certificates</Text>
          {certificates.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No certificates issued yet.</Text>
            </View>
          ) : (
            certificates.map((c) => (
              <View key={c.id} style={styles.certCard}>
                <View style={styles.certTop}>
                  <View style={styles.certBadge}>
                    <Award size={16} color="#d97706" />
                    <Text style={styles.certType}>{c.type.toUpperCase()} CERTIFICATE</Text>
                  </View>
                  <Text style={styles.certNo}>{c.certificateNo}</Text>
                </View>
                <Text style={styles.certStudent}>{c.studentName}</Text>
                <Text style={styles.certMeta}>
                  Adm No: {c.admissionNo} • {c.batchName}
                </Text>
                <Text style={styles.certMeta}>
                  Academic Year: {c.academicYear} • Issued: {c.issueDate}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.certContent}>
          <Text style={styles.sectionHeading}>Holiday, Activity & Exam Calendar</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {(['all', 'holiday', 'activity', 'exam'] as const).map((f) => (
              <TouchableOpacity
                key={f}
                onPress={() => setCalFilter(f)}
                style={[styles.chip, calFilter === f && styles.chipActive]}
              >
                <Text style={[styles.chipText, calFilter === f && styles.chipTextActive]}>
                  {f.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {sortedEvents.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No calendar entries found.</Text>
            </View>
          ) : (
            sortedEvents.map((ev) => (
              <View key={ev.id} style={styles.eventCard}>
                <View style={styles.certTop}>
                  <View
                    style={[
                      styles.eventBadge,
                      ev.type === 'holiday'
                        ? { backgroundColor: '#fef2f2' }
                        : ev.type === 'exam'
                        ? { backgroundColor: '#eff6ff' }
                        : ev.type === 'ptm'
                        ? { backgroundColor: '#fff3dc' }
                        : { backgroundColor: '#e0f7f5' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.eventBadgeText,
                        ev.type === 'holiday'
                          ? { color: '#e11d48' }
                          : ev.type === 'exam'
                          ? { color: '#1d4ed8' }
                          : ev.type === 'ptm'
                          ? { color: '#d97706' }
                          : { color: '#008f84' },
                      ]}
                    >
                      {ev.type.toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.eventDate}>
                    {ev.date}
                    {ev.endDate ? ` → ${ev.endDate}` : ''}
                  </Text>
                </View>
                <Text style={styles.certStudent}>{ev.title}</Text>
                {ev.subject ? (
                  <Text style={styles.examText}>
                    Subject: {ev.subject}
                    {ev.syllabus ? ` • Syllabus: ${ev.syllabus}` : ''}
                  </Text>
                ) : null}
                {ev.venueOrDressCode ? (
                  <Text style={styles.venueText}>{ev.venueOrDressCode}</Text>
                ) : null}
                {ev.description ? <Text style={styles.eventDesc}>{ev.description}</Text> : null}
              </View>
            ))
          )}
        </ScrollView>
      )}

      <Modal
        visible={!!lightbox}
        transparent
        animationType="fade"
        onRequestClose={() => setLightbox(null)}
      >
        <View style={styles.lightboxBg}>
          <TouchableOpacity onPress={() => setLightbox(null)} style={styles.lightboxClose}>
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
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f6ff' },
  subTabBar: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
  },
  subTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  subTabActive: { backgroundColor: '#ff9b24', borderColor: '#ff9b24' },
  subTabText: { fontSize: 11, fontWeight: '800', color: '#475569' },
  subTabTextActive: { color: '#ffffff' },
  studentBar: { paddingHorizontal: 16, paddingVertical: 5 },
  chip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#00bbae', borderColor: '#00bbae' },
  channelChipActive: { backgroundColor: '#ff9b24', borderColor: '#ff9b24' },
  chipText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  chipTextActive: { color: '#ffffff' },
  thread: { flex: 1 },
  threadContent: { padding: 16, paddingBottom: 20 },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: { fontSize: 13, color: '#94a3b8', fontWeight: '600', textAlign: 'center' },
  bubble: {
    maxWidth: '84%',
    borderRadius: 18,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: '#fff3dc',
    borderColor: '#fde6bd',
  },
  bubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
  },
  senderMeta: { fontSize: 11, fontWeight: '800', color: '#d97706', marginBottom: 4 },
  msgBody: { fontSize: 14, color: '#0f172a', lineHeight: 20 },
  msgTime: { fontSize: 10, color: '#94a3b8', marginTop: 4, textAlign: 'right' },
  readOnlyBar: {
    backgroundColor: '#ffffff',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  readOnlyText: { fontSize: 11, color: '#64748b', textAlign: 'center', fontWeight: '600' },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  input: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ff9b24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  certContent: { padding: 16, paddingBottom: 32 },
  sectionHeading: { fontSize: 15, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  galCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  galImg: { width: '100%', height: 190, backgroundColor: '#f1f5f9' },
  reportCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#cde0fa',
  },
  reportBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#e0f7f5',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  reportTerm: { fontSize: 11, fontWeight: '800', color: '#008f84' },
  skillGrid: { marginTop: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 8 },
  skillRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  skillLabel: { fontSize: 13, color: '#475569', fontWeight: '600' },
  skillVal: { fontSize: 13, color: '#0f172a', fontWeight: '800' },
  remarksBox: {
    marginTop: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 10,
  },
  remarksLabel: { fontSize: 11, fontWeight: '800', color: '#64748b' },
  remarksText: { fontSize: 13, color: '#0f172a', marginTop: 2 },
  certCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#fde6bd',
  },
  certTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  certBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff3dc',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  certType: { fontSize: 11, fontWeight: '800', color: '#d97706' },
  certNo: { fontSize: 12, fontWeight: '800', color: '#008f84' },
  certStudent: { fontSize: 17, fontWeight: '800', color: '#0f172a' },
  certMeta: { fontSize: 12, color: '#64748b', marginTop: 4, fontWeight: '600' },
  eventCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  eventBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  eventBadgeText: { fontSize: 11, fontWeight: '800' },
  eventDate: { fontSize: 12, fontWeight: '800', color: '#475569' },
  examText: { fontSize: 12, fontWeight: '700', color: '#1d4ed8', marginTop: 4 },
  venueText: { fontSize: 12, fontWeight: '700', color: '#d97706', marginTop: 4 },
  eventDesc: { fontSize: 13, color: '#475569', marginTop: 6, lineHeight: 18 },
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
});
