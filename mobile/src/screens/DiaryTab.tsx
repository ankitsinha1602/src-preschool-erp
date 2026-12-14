import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMobile } from '../store';

export function DiaryTab() {
  const { user, students, dailyLogs, addDailyLog } = useMobile();
  const isParent = user?.role === 'parent';

  const [showForm, setShowForm] = useState(false);
  const [selectedStuId, setSelectedStuId] = useState(students[0]?.id || '');
  const [meals, setMeals] = useState('');
  const [napTime, setNapTime] = useState('');
  const [activities, setActivities] = useState('');
  const [notes, setNotes] = useState('');

  const handlePublish = async () => {
    const stu = students.find((s) => s.id === (selectedStuId || students[0]?.id));
    if (!stu) return;
    await addDailyLog({
      studentId: stu.id,
      studentName: stu.name,
      batchId: stu.batchId,
      date: new Date().toISOString().slice(0, 10),
      meals: meals.trim() || 'Finished lunch & snack',
      napTime: napTime.trim() || '12:30 PM – 02:00 PM',
      mood: 'happy',
      activities: activities.trim() || 'Circle time & play',
      notes: notes.trim(),
      photoUrls: [],
    });
    setMeals('');
    setNapTime('');
    setActivities('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Daily Activity Diary</Text>
        {!isParent && (
          <TouchableOpacity
            onPress={() => setShowForm((v) => !v)}
            style={styles.addBtn}
          >
            <Text style={styles.addBtnText}>
              {showForm ? 'Close' : '+ Add Entry'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {showForm && !isParent && (
        <View style={styles.card}>
          <Text style={styles.label}>Student: {students.find((s) => s.id === (selectedStuId || students[0]?.id))?.name || 'Select'}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            {students.map((s) => (
              <TouchableOpacity
                key={s.id}
                onPress={() => setSelectedStuId(s.id)}
                style={[
                  styles.chip,
                  (selectedStuId || students[0]?.id) === s.id && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    (selectedStuId || students[0]?.id) === s.id && { color: '#fff' },
                  ]}
                >
                  {s.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TextInput
            value={meals}
            onChangeText={setMeals}
            placeholder="Meals (e.g. Finished poha & banana)"
            style={styles.input}
          />
          <TextInput
            value={napTime}
            onChangeText={setNapTime}
            placeholder="Nap Time (e.g. 12:30 PM – 2:00 PM)"
            style={styles.input}
          />
          <TextInput
            value={activities}
            onChangeText={setActivities}
            placeholder="Activities (e.g. Finger painting, rhymes)"
            style={styles.input}
          />
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Teacher note..."
            style={styles.input}
          />
          <TouchableOpacity onPress={handlePublish} style={styles.submitBtn}>
            <Text style={styles.submitText}>Publish Update</Text>
          </TouchableOpacity>
        </View>
      )}

      {dailyLogs.map((log) => (
        <View key={log.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.stuName}>{log.studentName}</Text>
            <Text style={styles.mood}>{log.mood}</Text>
          </View>
          <Text style={styles.meta}>
            {log.date} • By {log.createdBy}
          </Text>
          <Text style={styles.info}>Meals: {log.meals}</Text>
          <Text style={styles.info}>Nap: {log.napTime}</Text>
          <Text style={styles.info}>Activities: {log.activities}</Text>
          {log.notes ? <Text style={styles.note}>“{log.notes}”</Text> : null}
          {log.photoUrls && log.photoUrls.length > 0 && (
            <ScrollView horizontal style={{ marginTop: 8 }}>
              {log.photoUrls.map((url, idx) => (
                <Image
                  key={idx}
                  source={{ uri: url }}
                  style={styles.photo}
                />
              ))}
            </ScrollView>
          )}
        </View>
      ))}
      {dailyLogs.length === 0 && (
        <Text style={styles.empty}>No daily diary updates yet.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f6ff' },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  addBtn: {
    backgroundColor: '#ff9b24',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#fde68a',
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stuName: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  mood: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    textTransform: 'capitalize',
  },
  meta: { fontSize: 11, color: '#94a3b8' },
  info: { fontSize: 12, color: '#334155' },
  note: { fontSize: 12, color: '#64748b', fontStyle: 'italic' },
  photo: { width: 90, height: 90, borderRadius: 12, marginRight: 8 },
  label: { fontSize: 12, fontWeight: '700', color: '#334155' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginRight: 6,
  },
  chipActive: { backgroundColor: '#ff9b24', borderColor: '#ff9b24' },
  chipText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: '#f8fafc',
  },
  submitBtn: {
    backgroundColor: '#00bbae',
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  empty: { textAlign: 'center', color: '#94a3b8', marginTop: 24, fontSize: 13 },
});
