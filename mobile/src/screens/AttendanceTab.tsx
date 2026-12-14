import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Pill,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react-native';
import { countMobileLeaveDays, useMobile } from '../store';

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function AttendanceTab() {
  const {
    user,
    batches,
    students,
    attendance,
    pickupPasses,
    visitors,
    leaveRequests,
    events,
    markAttendance,
    createPickupPass,
    verifyPickupPass,
    addVisitorPass,
    checkOutVisitor,
    addLeaveRequest,
    acknowledgeLeave,
  } = useMobile();

  const today = useMemo(() => getTodayISO(), []);
  const isParent = user?.role === 'parent';
  const isGatekeeper = user?.role === 'gatekeeper';

  const [selectedBatchId, setSelectedBatchId] = useState<string>(batches[0]?.id || '');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id || '');
  const [calMonth, setCalMonth] = useState(() => new Date());

  const [authorizedPerson, setAuthorizedPerson] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pinCheckStatus, setPinCheckStatus] = useState<{
    ok: boolean;
    msg: string;
    passId?: string;
  } | null>(null);

  const [visPhone, setVisPhone] = useState('');
  const [visName, setVisName] = useState('');
  const [visPurpose, setVisPurpose] = useState('');

  const [leaveType, setLeaveType] = useState<'leave' | 'medicine'>('leave');
  const [leaveFromDate, setLeaveFromDate] = useState(today);
  const [leaveToDate, setLeaveToDate] = useState(today);
  const [leaveNotes, setLeaveNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const leaveSummary = useMemo(
    () => countMobileLeaveDays(leaveFromDate, leaveToDate, events),
    [leaveFromDate, leaveToDate, events]
  );

  const addDaysToFrom = (days: number) => {
    const d = new Date(`${leaveFromDate}T00:00:00`);
    if (isNaN(d.getTime())) return;
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setLeaveToDate(`${y}-${m}-${day}`);
  };

  const activeBatchId = selectedBatchId || batches[0]?.id || '';
  const activeStudent = students.find((s) => s.id === selectedStudentId) || students[0];

  const batchStudents = useMemo(
    () => students.filter((s) => !activeBatchId || s.batchId === activeBatchId),
    [students, activeBatchId]
  );

  const todayAttendanceMap = useMemo(() => {
    const map: Record<string, { status: 'present' | 'absent' | 'late'; checkInTime?: string }> = {};
    attendance
      .filter((a) => a.date === today)
      .forEach((docItem) => {
        Object.entries(docItem.records || {}).forEach(([sid, rec]) => {
          map[sid] = { status: rec.status, checkInTime: rec.checkInTime };
        });
      });
    return map;
  }, [attendance, today]);

  // Monthly attendance history for activeStudent
  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

  const monthlyStats = useMemo(() => {
    const stuId = activeStudent?.id;
    const byDay: Record<string, 'present' | 'absent' | 'late'> = {};
    if (!stuId) return { byDay, present: 0, total: 0, pct: 0 };
    attendance
      .filter((a) => a.date.startsWith(monthPrefix))
      .forEach((docItem) => {
        const rec = docItem.records?.[stuId];
        if (rec) byDay[docItem.date] = rec.status;
      });
    const vals = Object.values(byDay);
    const present = vals.filter((v) => v === 'present' || v === 'late').length;
    const total = vals.length;
    const pct = total > 0 ? Math.round((present / total) * 100) : 0;
    return { byDay, present, total, pct };
  }, [attendance, activeStudent?.id, monthPrefix]);

  const handleMark = async (
    studentId: string,
    studentName: string,
    batchId: string,
    status: 'present' | 'absent' | 'late'
  ) => {
    try {
      setBusy(true);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      await markAttendance(
        today,
        batchId,
        studentId,
        {
          studentId,
          status,
          checkInTime: status === 'absent' ? undefined : timeStr,
        },
        studentName
      );
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to mark attendance');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAllPresent = async () => {
    if (batchStudents.length === 0) return;
    try {
      setBusy(true);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      await Promise.all(
        batchStudents.map((s) =>
          markAttendance(
            today,
            s.batchId,
            s.id,
            { studentId: s.id, status: 'present', checkInTime: timeStr },
            s.name
          )
        )
      );
      Alert.alert('Done', `Marked all ${batchStudents.length} students Present.`);
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePass = async () => {
    if (!activeStudent) return;
    if (!authorizedPerson.trim()) {
      Alert.alert('Required', 'Please enter the authorized pickup person name.');
      return;
    }
    try {
      setBusy(true);
      const created = await createPickupPass(
        activeStudent.id,
        activeStudent.name,
        authorizedPerson.trim(),
        today
      );
      setAuthorizedPerson('');
      Alert.alert('Pickup PIN Ready', `4-Digit PIN: ${created.pin}\nValid for ${today}`);
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not create pickup pass');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckPin = () => {
    const clean = pinInput.trim();
    if (clean.length !== 4) {
      setPinCheckStatus({ ok: false, msg: 'INCORRECT PIN — Enter 4 digits.' });
      return;
    }
    const match = pickupPasses.find((p) => p.pin === clean && !p.used);
    if (!match) {
      setPinCheckStatus({
        ok: false,
        msg: `INCORRECT OR EXPIRED PIN (${clean}) — Do NOT release child.`,
      });
      return;
    }
    setPinCheckStatus({
      ok: true,
      msg: `CORRECT PIN ✓ — ${match.studentName} • Release to ${match.authorizedPerson}`,
      passId: match.id,
    });
  };

  const handleAddVisitor = async () => {
    if (!visPhone.trim() || !visName.trim() || !visPurpose.trim()) {
      Alert.alert('Required', 'Enter phone, visitor name, and purpose.');
      return;
    }
    try {
      setBusy(true);
      await addVisitorPass({
        phone: visPhone.trim(),
        visitorName: visName.trim(),
        visitorType: 'Parent / Guest',
        meetTargetName: 'School Office',
        purpose: visPurpose.trim(),
        gateName: 'Main Gate',
      });
      setVisPhone('');
      setVisName('');
      setVisPurpose('');
      Alert.alert('Checked In', 'Visitor gate pass logged.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddLeave = async () => {
    if (!activeStudent || !leaveNotes.trim()) {
      Alert.alert('Required', 'Please add details for the leave or medicine note.');
      return;
    }
    try {
      setBusy(true);
      await addLeaveRequest(
        activeStudent.id,
        activeStudent.name,
        leaveFromDate,
        leaveType,
        leaveNotes.trim(),
        leaveFromDate,
        leaveToDate >= leaveFromDate ? leaveToDate : leaveFromDate,
        leaveSummary.schoolDays
      );
      setLeaveNotes('');
      Alert.alert(
        'Submitted',
        `Sent ${leaveSummary.schoolDays} school day(s) request to the teacher.`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.headerRow}>
          <CalendarCheck size={22} color="#ff9b24" />
          <Text style={styles.headerTitle}>
            {isGatekeeper
              ? 'Gatekeeper Desk & Visitor Pass'
              : isParent
              ? 'Attendance Calendar, Pickup & Leave'
              : 'Attendance Module & Gate Pickup'}
          </Text>
        </View>
        <Text style={styles.headerSub}>Today: {today}</Text>
      </View>

      {busy && <ActivityIndicator color="#ff9b24" style={{ marginBottom: 10 }} />}

      {/* GATEKEEPER FOCUSED DESK */}
      {isGatekeeper ? (
        <>
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <ShieldCheck size={18} color="#00bbae" />
              <Text style={styles.sectionTitle}>Verify 4-Digit Pickup PIN</Text>
            </View>
            <View style={styles.verifyRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0, letterSpacing: 4, fontWeight: '800' }]}
                placeholder="4-digit PIN"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                maxLength={4}
                value={pinInput}
                onChangeText={setPinInput}
              />
              <TouchableOpacity style={styles.verifyBtn} onPress={handleCheckPin}>
                <Text style={styles.primaryBtnText}>Check PIN</Text>
              </TouchableOpacity>
            </View>

            {pinCheckStatus && (
              <View
                style={[
                  styles.pinBanner,
                  pinCheckStatus.ok ? styles.pinOk : styles.pinBad,
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  {pinCheckStatus.ok ? (
                    <CheckCircle2 size={20} color="#059669" />
                  ) : (
                    <XCircle size={20} color="#e11d48" />
                  )}
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '800',
                      color: pinCheckStatus.ok ? '#065f46' : '#9f1239',
                      flex: 1,
                    }}
                  >
                    {pinCheckStatus.msg}
                  </Text>
                </View>
                {pinCheckStatus.ok && pinCheckStatus.passId && (
                  <TouchableOpacity
                    style={styles.releaseBtn}
                    onPress={async () => {
                      await verifyPickupPass(pinCheckStatus.passId!);
                      setPinInput('');
                      setPinCheckStatus(null);
                      Alert.alert('Released', 'Child safely released!');
                    }}
                  >
                    <Text style={styles.releaseBtnText}>Release</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <UserCheck size={18} color="#ff9b24" />
              <Text style={styles.sectionTitle}>Quick Visitor Check-In</Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Visitor Mobile Number"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
              value={visPhone}
              onChangeText={setVisPhone}
            />
            <TextInput
              style={styles.input}
              placeholder="Visitor Full Name"
              placeholderTextColor="#94a3b8"
              value={visName}
              onChangeText={setVisName}
            />
            <TextInput
              style={styles.input}
              placeholder="Purpose (e.g. Fee Payment, Delivery)"
              placeholderTextColor="#94a3b8"
              value={visPurpose}
              onChangeText={setVisPurpose}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAddVisitor}>
              <Text style={styles.primaryBtnText}>Check In Visitor</Text>
            </TouchableOpacity>

            {visitors.slice(0, 6).map((v) => (
              <View key={v.id} style={styles.rowItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{v.visitorName}</Text>
                  <Text style={styles.itemSub}>
                    {v.phone} • {v.purpose} • In: {v.checkInTime}
                  </Text>
                </View>
                {v.status === 'inside' ? (
                  <TouchableOpacity
                    style={styles.releaseBtn}
                    onPress={() => checkOutVisitor(v.id)}
                  >
                    <Text style={styles.releaseBtnText}>Check Out</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={[styles.pill, styles.pillGray]}>
                    <Text style={[styles.pillText, styles.pillGrayText]}>OUT</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        </>
      ) : isParent ? (
        <>
          {/* Parent: Monthly Attendance Calendar */}
          <View style={styles.card}>
            <View style={styles.calHeader}>
              <Text style={styles.sectionTitle}>
                {calMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity
                  onPress={() => setCalMonth(new Date(year, month - 1, 1))}
                  style={styles.calNavBtn}
                >
                  <ChevronLeft size={16} color="#475569" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setCalMonth(new Date(year, month + 1, 1))}
                  style={styles.calNavBtn}
                >
                  <ChevronRight size={16} color="#475569" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.statsBar}>
              <Text style={styles.statsText}>
                Present: {monthlyStats.present}/{monthlyStats.total} days ({monthlyStats.pct}%)
              </Text>
            </View>

            <View style={styles.calGrid}>
              {Array.from({ length: daysInMonth }, (_, i) => {
                const d = i + 1;
                const iso = `${monthPrefix}-${String(d).padStart(2, '0')}`;
                const st = monthlyStats.byDay[iso];
                return (
                  <View
                    key={iso}
                    style={[
                      styles.calCell,
                      st === 'present'
                        ? styles.pillGreen
                        : st === 'late'
                        ? styles.pillAmber
                        : st === 'absent'
                        ? styles.pillRose
                        : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.calDayText,
                        st === 'present'
                          ? styles.pillGreenText
                          : st === 'late'
                          ? styles.pillAmberText
                          : st === 'absent'
                          ? styles.pillRoseText
                          : null,
                      ]}
                    >
                      {d}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Parent: Generate 4-digit Pickup PIN */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <KeyRound size={18} color="#00bbae" />
              <Text style={styles.sectionTitle}>Safe Alternate Pickup PIN</Text>
            </View>
            {students.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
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
            )}
            {(() => {
              const existingPass = activeStudent
                ? pickupPasses.find(
                    (p) => p.studentId === activeStudent.id && p.validDate === today
                  )
                : undefined;
              if (existingPass) {
                return (
                  <View style={[styles.passRow, { backgroundColor: '#ecfdf5', padding: 12, borderRadius: 12 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { color: '#065f46' }]}>
                        Today&apos;s PIN Already Generated
                      </Text>
                      <Text style={[styles.itemSub, { color: '#047857' }]}>
                        For {existingPass.authorizedPerson} •{' '}
                        {existingPass.used ? 'Already Used' : 'Active'}
                      </Text>
                    </View>
                    <View style={styles.pinBadge}>
                      <Text style={styles.pinText}>{existingPass.pin}</Text>
                      <Text style={styles.pinStatus}>{existingPass.used ? 'USED' : 'ACTIVE'}</Text>
                    </View>
                  </View>
                );
              }
              return (
                <>
                  <TextInput
                    style={styles.input}
                    placeholder="Authorized person name (e.g. Grandfather)"
                    placeholderTextColor="#94a3b8"
                    value={authorizedPerson}
                    onChangeText={setAuthorizedPerson}
                  />
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleCreatePass} disabled={busy}>
                    <Text style={styles.primaryBtnText}>Generate 4-Digit Pickup PIN</Text>
                  </TouchableOpacity>
                </>
              );
            })()}

            {pickupPasses.slice(0, 4).map((p) => (
              <View key={p.id} style={styles.passRow}>
                <View>
                  <Text style={styles.itemTitle}>
                    {p.studentName} • {p.authorizedPerson}
                  </Text>
                  <Text style={styles.itemSub}>Valid: {p.validDate}</Text>
                </View>
                <View style={styles.pinBadge}>
                  <Text style={styles.pinText}>{p.pin}</Text>
                  <Text style={styles.pinStatus}>{p.used ? 'USED' : 'ACTIVE'}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Parent: Leave / Medicine Request */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Pill size={18} color="#ff9b24" />
              <Text style={styles.sectionTitle}>Leave or Medicine Note</Text>
            </View>
            <View style={styles.toggleRow}>
              <TouchableOpacity
                onPress={() => setLeaveType('leave')}
                style={[styles.toggleBtn, leaveType === 'leave' && styles.toggleBtnActive]}
              >
                <Text
                  style={[styles.toggleText, leaveType === 'leave' && styles.toggleTextActive]}
                >
                  Leave Request
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setLeaveType('medicine')}
                style={[styles.toggleBtn, leaveType === 'medicine' && styles.toggleBtnActive]}
              >
                <Text
                  style={[styles.toggleText, leaveType === 'medicine' && styles.toggleTextActive]}
                >
                  Medicine Note
                </Text>
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemSub}>From (YYYY-MM-DD)</Text>
                <TextInput
                  style={[styles.input, { marginBottom: 0, marginTop: 4 }]}
                  value={leaveFromDate}
                  onChangeText={setLeaveFromDate}
                  placeholder="YYYY-MM-DD"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemSub}>To (YYYY-MM-DD)</Text>
                <TextInput
                  style={[styles.input, { marginBottom: 0, marginTop: 4 }]}
                  value={leaveToDate}
                  onChangeText={setLeaveToDate}
                  placeholder="YYYY-MM-DD"
                />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
              {[
                { label: '1 Day', d: 0 },
                { label: '3 Days', d: 2 },
                { label: '1 Week', d: 6 },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.label}
                  onPress={() => addDaysToFrom(opt.d)}
                  style={styles.releaseBtn}
                >
                  <Text style={styles.releaseBtnText}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.statsBar}>
              <Text style={styles.statsText}>
                {leaveSummary.schoolDays} school day(s)
                {leaveSummary.sundaysExcluded > 0
                  ? ` • ${leaveSummary.sundaysExcluded} Sun excluded`
                  : ''}
                {leaveSummary.holidaysExcluded > 0
                  ? ` • ${leaveSummary.holidaysExcluded} Holiday excluded`
                  : ''}
              </Text>
            </View>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Reason or medicine dosage instructions..."
              placeholderTextColor="#94a3b8"
              value={leaveNotes}
              onChangeText={setLeaveNotes}
              multiline
            />
            <TouchableOpacity style={styles.tealBtn} onPress={handleAddLeave} disabled={busy}>
              <Text style={styles.primaryBtnText}>Submit to Teacher</Text>
            </TouchableOpacity>

            {leaveRequests.slice(0, 5).map((r) => (
              <View key={r.id} style={styles.rowItem}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.itemTitle}>
                    {r.studentName} • {r.type.toUpperCase()}
                  </Text>
                  <Text style={styles.itemSub}>
                    {r.notes} •{' '}
                    {r.fromDate && r.toDate && r.toDate !== r.fromDate
                      ? `${r.fromDate} → ${r.toDate}`
                      : r.date}
                    {r.totalDays !== undefined ? ` (${r.totalDays}d)` : ''}
                  </Text>
                </View>
                <View
                  style={[
                    styles.pill,
                    r.status === 'acknowledged' ? styles.pillGreen : styles.pillAmber,
                  ]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      r.status === 'acknowledged' ? styles.pillGreenText : styles.pillAmberText,
                    ]}
                  >
                    {r.status.toUpperCase()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </>
      ) : (
        <>
          {/* Teacher / Admin: Mark Batch Attendance */}
          <View style={styles.card}>
            <View style={styles.calHeader}>
              <Text style={styles.sectionTitle}>Batch Attendance</Text>
              <TouchableOpacity style={styles.releaseBtn} onPress={handleMarkAllPresent}>
                <Text style={styles.releaseBtnText}>Mark All Present</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {batches.map((b) => (
                <TouchableOpacity
                  key={b.id}
                  onPress={() => setSelectedBatchId(b.id)}
                  style={[styles.chip, activeBatchId === b.id && styles.chipActive]}
                >
                  <Text style={[styles.chipText, activeBatchId === b.id && styles.chipTextActive]}>
                    {b.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {batchStudents.length === 0 ? (
              <Text style={styles.emptyText}>No students in this batch.</Text>
            ) : (
              batchStudents.map((s) => {
                const current = todayAttendanceMap[s.id]?.status;
                return (
                  <View key={s.id} style={styles.studentAttendRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{s.name}</Text>
                      <Text style={styles.itemSub}>
                        {s.admissionNo || 'Student'} • {s.parentName}
                      </Text>
                    </View>
                    <View style={styles.statusBtns}>
                      {(['present', 'late', 'absent'] as const).map((st) => (
                        <TouchableOpacity
                          key={st}
                          onPress={() => handleMark(s.id, s.name, s.batchId, st)}
                          style={[
                            styles.miniBtn,
                            current === st &&
                              (st === 'present'
                                ? styles.miniGreen
                                : st === 'late'
                                ? styles.miniAmber
                                : styles.miniRose),
                          ]}
                        >
                          <Text
                            style={[styles.miniBtnText, current === st && { color: '#ffffff' }]}
                          >
                            {st[0].toUpperCase()}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* Teacher / Admin: Verify Pickup PIN */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <ShieldCheck size={18} color="#00bbae" />
              <Text style={styles.sectionTitle}>Verify Gate Pickup PIN</Text>
            </View>
            <View style={styles.verifyRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                placeholder="Enter 4-digit PIN"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                maxLength={4}
                value={pinInput}
                onChangeText={setPinInput}
              />
              <TouchableOpacity style={styles.verifyBtn} onPress={handleCheckPin}>
                <Text style={styles.primaryBtnText}>Verify</Text>
              </TouchableOpacity>
            </View>

            {pinCheckStatus && (
              <View
                style={[
                  styles.pinBanner,
                  pinCheckStatus.ok ? styles.pinOk : styles.pinBad,
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', flex: 1 }}>
                  {pinCheckStatus.msg}
                </Text>
                {pinCheckStatus.ok && pinCheckStatus.passId && (
                  <TouchableOpacity
                    style={styles.releaseBtn}
                    onPress={async () => {
                      await verifyPickupPass(pinCheckStatus.passId!);
                      setPinInput('');
                      setPinCheckStatus(null);
                    }}
                  >
                    <Text style={styles.releaseBtnText}>Release</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* Teacher / Admin: Leave / Medicine Queue */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <CheckCircle2 size={18} color="#ff9b24" />
              <Text style={styles.sectionTitle}>Leave & Medicine Requests</Text>
            </View>
            {leaveRequests.length === 0 ? (
              <Text style={styles.emptyText}>No requests right now.</Text>
            ) : (
              leaveRequests.slice(0, 8).map((r) => (
                <View key={r.id} style={styles.rowItem}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.itemTitle}>
                      {r.studentName} ({r.type})
                    </Text>
                    <Text style={styles.itemSub}>
                    {r.notes} •{' '}
                    {r.fromDate && r.toDate && r.toDate !== r.fromDate
                      ? `${r.fromDate} → ${r.toDate}`
                      : r.date}
                    {r.totalDays !== undefined ? ` (${r.totalDays}d)` : ''}
                  </Text>
                  </View>
                  {r.status === 'pending' ? (
                    <TouchableOpacity
                      style={styles.releaseBtn}
                      onPress={() => acknowledgeLeave(r.id)}
                    >
                      <Text style={styles.releaseBtnText}>Acknowledge</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.pill, styles.pillGreen]}>
                      <Text style={[styles.pillText, styles.pillGreenText]}>ACK</Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f6ff' },
  content: { padding: 16, paddingBottom: 32 },
  headerCard: {
    backgroundColor: '#fff3dc',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#fde6bd',
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a', flex: 1 },
  headerSub: { fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: '600' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  calNavBtn: {
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 6,
  },
  statsBar: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  statsText: { fontSize: 12, fontWeight: '800', color: '#008f84' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  calCell: {
    width: '12.5%',
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDayText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  emptyText: { fontSize: 13, color: '#94a3b8', fontStyle: 'italic' },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  studentAttendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  itemSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 11, fontWeight: '800' },
  pillGreen: { backgroundColor: '#ecfdf5' },
  pillGreenText: { color: '#059669' },
  pillAmber: { backgroundColor: '#fffbeb' },
  pillAmberText: { color: '#d97706' },
  pillRose: { backgroundColor: '#fef2f2' },
  pillRoseText: { color: '#e11d48' },
  pillGray: { backgroundColor: '#f1f5f9' },
  pillGrayText: { color: '#64748b' },
  chipRow: { flexDirection: 'row', marginBottom: 12 },
  chip: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#ff9b24', borderColor: '#ff9b24' },
  chipText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  chipTextActive: { color: '#ffffff' },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 10,
  },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  primaryBtn: {
    backgroundColor: '#ff9b24',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  tealBtn: {
    backgroundColor: '#00bbae',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  primaryBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  pinBadge: {
    backgroundColor: '#fff3dc',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },
  pinText: { fontSize: 16, fontWeight: '900', color: '#d97706', letterSpacing: 2 },
  pinStatus: { fontSize: 10, fontWeight: '700', color: '#64748b' },
  toggleRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  toggleBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  toggleBtnActive: { backgroundColor: '#fff3dc', borderColor: '#ff9b24' },
  toggleText: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  toggleTextActive: { color: '#d97706' },
  statusBtns: { flexDirection: 'row', gap: 6 },
  miniBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniGreen: { backgroundColor: '#059669' },
  miniAmber: { backgroundColor: '#f59e0b' },
  miniRose: { backgroundColor: '#e11d48' },
  miniBtnText: { fontSize: 13, fontWeight: '800', color: '#475569' },
  verifyRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 10 },
  verifyBtn: {
    backgroundColor: '#00bbae',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  pinBanner: {
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderWidth: 1,
  },
  pinOk: { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' },
  pinBad: { backgroundColor: '#fef2f2', borderColor: '#fecdd3' },
  releaseBtn: {
    backgroundColor: '#e0f7f5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  releaseBtnText: { color: '#008f84', fontSize: 12, fontWeight: '800' },
});
