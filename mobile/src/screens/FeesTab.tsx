import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CheckCircle2, Receipt, Wallet, X } from 'lucide-react-native';
import {
  ComputedLedgerRow,
  computeMobileLedger,
  formatINR,
  useMobile,
} from '../store';

export default function FeesTab() {
  const { students, studentLedger, invoices, user, school } = useMobile();
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '');
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [receiptRow, setReceiptRow] = useState<ComputedLedgerRow | null>(null);

  const activeStuId = selectedStudentId || students[0]?.id || '';

  const computedLedger = useMemo(() => {
    const rows = studentLedger.filter((l) => !activeStuId || l.studentId === activeStuId);
    return computeMobileLedger(rows);
  }, [studentLedger, activeStuId]);

  const totals = useMemo(() => {
    if (computedLedger.length > 0) {
      const last = computedLedger[computedLedger.length - 1];
      const totalPaid = computedLedger.reduce((s, r) => s + Number(r.paidAmount || 0), 0);
      const totalBilled = totalPaid + last.remainingBalance;
      return { billed: totalBilled, paid: totalPaid, remaining: last.remainingBalance };
    }
    return invoices.reduce(
      (acc, inv) => {
        const billed = inv.amount || 0;
        const paid = inv.paidAmount ?? (inv.status === 'paid' ? billed : 0);
        acc.billed += billed;
        acc.paid += paid;
        acc.remaining += Math.max(0, billed - paid);
        return acc;
      },
      { billed: 0, paid: 0, remaining: 0 }
    );
  }, [computedLedger, invoices]);

  const filteredLedger = useMemo(() => {
    if (filter === 'paid') return computedLedger.filter((r) => r.remainingBalance === 0);
    if (filter === 'pending') return computedLedger.filter((r) => r.remainingBalance > 0);
    return computedLedger;
  }, [computedLedger, filter]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.headerRow}>
          <Wallet size={22} color="#ff9b24" />
          <Text style={styles.headerTitle}>
            {user?.role === 'parent' ? '12-Month Fee Ledger' : 'School Fee Ledger'}
          </Text>
        </View>
        <Text style={styles.headerSub}>Tap any month to view Official Fee Receipt</Text>
      </View>

      {students.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          {students.map((s) => (
            <TouchableOpacity
              key={s.id}
              onPress={() => setSelectedStudentId(s.id)}
              style={[styles.filterChip, activeStuId === s.id && styles.stuChipActive]}
            >
              <Text style={[styles.filterText, activeStuId === s.id && styles.filterTextActive]}>
                {s.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: '#ffffff' }]}>
          <Text style={styles.kpiLabel}>Total Billed</Text>
          <Text style={styles.kpiValue}>{formatINR(totals.billed)}</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' }]}>
          <Text style={[styles.kpiLabel, { color: '#047857' }]}>Total Paid</Text>
          <Text style={[styles.kpiValue, { color: '#059669' }]}>{formatINR(totals.paid)}</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: '#fff3dc', borderColor: '#fde6bd' }]}>
          <Text style={[styles.kpiLabel, { color: '#b45309' }]}>Balance Due</Text>
          <Text style={[styles.kpiValue, { color: '#d97706' }]}>
            {formatINR(totals.remaining)}
          </Text>
        </View>
      </View>

      <View style={styles.filterRow}>
        {(
          [
            { key: 'all', label: `All (${computedLedger.length || invoices.length})` },
            { key: 'pending', label: 'Due' },
            { key: 'paid', label: 'Paid' },
          ] as const
        ).map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setFilter(tab.key)}
            style={[styles.filterChip, filter === tab.key && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === tab.key && styles.filterTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filteredLedger.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No 12-month fee ledger records found for this filter.
          </Text>
        </View>
      ) : (
        filteredLedger.map((row) => {
          const isPaid = row.remainingBalance === 0;
          return (
            <TouchableOpacity
              key={row.id}
              style={styles.invoiceCard}
              onPress={() => setReceiptRow(row)}
            >
              <View style={styles.invoiceTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.studentName}>{row.monthLabel}</Text>
                  <Text style={styles.planTitle}>
                    Due {row.dueDate} • {row.studentName}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    isPaid ? styles.badgePaid : styles.badgePending,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      isPaid ? styles.textPaid : styles.textPending,
                    ]}
                  >
                    {isPaid ? 'PAID' : 'DUE'}
                  </Text>
                </View>
              </View>

              <View style={styles.amountsRow}>
                <View>
                  <Text style={styles.amtLabel}>Prev. Dues</Text>
                  <Text style={styles.amtVal}>{formatINR(row.prevDues)}</Text>
                </View>
                <View>
                  <Text style={styles.amtLabel}>Payable</Text>
                  <Text style={styles.amtVal}>{formatINR(row.totalPayable)}</Text>
                </View>
                <View>
                  <Text style={styles.amtLabel}>Paid</Text>
                  <Text style={[styles.amtVal, { color: '#059669' }]}>
                    {formatINR(row.paidAmount)}
                  </Text>
                </View>
                <View>
                  <Text style={styles.amtLabel}>Balance</Text>
                  <Text
                    style={[
                      styles.amtVal,
                      { color: row.remainingBalance > 0 ? '#e11d48' : '#64748b' },
                    ]}
                  >
                    {formatINR(row.remainingBalance)}
                  </Text>
                </View>
              </View>

              <View style={styles.breakdownBox}>
                {row.monthlyFee > 0 && (
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Monthly Tuition</Text>
                    <Text style={styles.breakdownVal}>{formatINR(row.monthlyFee)}</Text>
                  </View>
                )}
                {row.admissionFee > 0 && (
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Admission / One-Time</Text>
                    <Text style={styles.breakdownVal}>{formatINR(row.admissionFee)}</Text>
                  </View>
                )}
                {row.transportFee > 0 && (
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Transport Fee</Text>
                    <Text style={styles.breakdownVal}>{formatINR(row.transportFee)}</Text>
                  </View>
                )}
                {row.daycareFee > 0 && (
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Daycare / Meals</Text>
                    <Text style={styles.breakdownVal}>{formatINR(row.daycareFee)}</Text>
                  </View>
                )}
                {row.otherFee > 0 && (
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Other Charges</Text>
                    <Text style={styles.breakdownVal}>{formatINR(row.otherFee)}</Text>
                  </View>
                )}
                {(row.extraItems || []).map((ex) => (
                  <View key={ex.id} style={styles.breakdownRow}>
                    <Text style={[styles.breakdownLabel, { color: '#4338ca' }]}>
                      • {ex.label}
                    </Text>
                    <Text style={[styles.breakdownVal, { color: '#4338ca' }]}>
                      {formatINR(ex.amount)}
                    </Text>
                  </View>
                ))}
                {row.lateFee > 0 && (
                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownLabel, { color: '#e11d48' }]}>
                      Late Fee
                    </Text>
                    <Text style={[styles.breakdownVal, { color: '#e11d48' }]}>
                      +{formatINR(row.lateFee)}
                    </Text>
                  </View>
                )}
                {row.discount > 0 && (
                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownLabel, { color: '#059669' }]}>
                      Discount
                    </Text>
                    <Text style={[styles.breakdownVal, { color: '#059669' }]}>
                      -{formatINR(row.discount)}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.invoiceFooter}>
                <Text style={styles.dueText}>
                  {row.paymentMode ? `Paid via ${row.paymentMode}` : 'Tap to view receipt'}
                </Text>
                <View style={styles.receiptPill}>
                  <Receipt size={12} color="#008f84" />
                  <Text style={styles.receiptText}>
                    {row.receiptNo || 'Receipt'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })
      )}

      {/* Official Fee Receipt Modal */}
      <Modal
        visible={!!receiptRow}
        animationType="slide"
        transparent
        onRequestClose={() => setReceiptRow(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.receiptHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.schoolTitle, { color: '#0f3b6e' }]}>
                  {school?.receiptConfig?.schoolName || school?.name || 'Shri Ram Centennial Pre School'}
                </Text>
                <Text style={styles.schoolMeta}>
                  {school?.receiptConfig?.tagline || school?.tagline || 'Play • Learn • Grow'}
                </Text>
                <Text style={styles.schoolMeta}>
                  {school?.receiptConfig?.address || school?.address || 'Official Fee Receipt'}
                </Text>
                {(school?.receiptConfig?.phone || school?.phone) ? (
                  <Text style={styles.schoolMeta}>
                    Tel: {school?.receiptConfig?.phone || school?.phone}
                  </Text>
                ) : null}
              </View>
              <TouchableOpacity onPress={() => setReceiptRow(null)} style={styles.closeBtn}>
                <X size={18} color="#475569" />
              </TouchableOpacity>
            </View>
            {receiptRow && (() => {
              const grouped = receiptRow.receiptNo
                ? computedLedger.filter((r) => r.receiptNo === receiptRow.receiptNo)
                : [receiptRow];
              const isConsolidated = grouped.length > 1;
              const consolidatedPaid = isConsolidated
                ? grouped.reduce((s, r) => s + Number(r.paidAmount || 0), 0)
                : receiptRow.paidAmount;
              const coveredLabel = isConsolidated
                ? `${grouped[0].monthLabel} – ${
                    grouped[grouped.length - 1].monthLabel
                  } (${grouped.length} months)`
                : receiptRow.monthLabel;

              return (
                <ScrollView style={{ maxHeight: 420 }}>
                  <View style={styles.receiptBadgeRow}>
                    <CheckCircle2 size={16} color="#059669" />
                    <Text style={styles.receiptBadgeText}>
                      {receiptRow.receiptNo || `Statement • ${receiptRow.monthLabel}`}
                    </Text>
                  </View>
                  <View style={styles.kvRow}>
                    <Text style={styles.kvLabel}>Student</Text>
                    <Text style={styles.kvVal}>
                      {receiptRow.studentName} ({receiptRow.batchName})
                    </Text>
                  </View>
                  <View style={styles.kvRow}>
                    <Text style={styles.kvLabel}>
                      {isConsolidated ? 'Months Covered' : 'Month'}
                    </Text>
                    <Text style={styles.kvVal}>{coveredLabel}</Text>
                  </View>
                  {isConsolidated ? (
                    grouped.map((gr) => {
                      const items: { key: string; label: string; value: string; color?: string }[] = [
                        ...(gr.admissionFee > 0 ? [{ key: 'adm', label: 'Admission / One-Time', value: formatINR(gr.admissionFee) }] : []),
                        ...(gr.monthlyFee > 0 ? [{ key: 'mon', label: 'Monthly Tuition', value: formatINR(gr.monthlyFee) }] : []),
                        ...(gr.transportFee > 0 ? [{ key: 'trn', label: 'Transport', value: formatINR(gr.transportFee) }] : []),
                        ...(gr.daycareFee > 0 ? [{ key: 'day', label: 'Daycare / Meals', value: formatINR(gr.daycareFee) }] : []),
                        ...(gr.otherFee > 0 ? [{ key: 'oth', label: 'Other Charges', value: formatINR(gr.otherFee) }] : []),
                        ...(gr.extraItems || []).map((ex) => ({ key: ex.id, label: `• ${ex.label}`, value: formatINR(ex.amount), color: '#4338ca' })),
                        ...(gr.lateFee > 0 ? [{ key: 'late', label: 'Late Fee', value: `+${formatINR(gr.lateFee)}`, color: '#e11d48' }] : []),
                        ...(gr.discount > 0 ? [{ key: 'disc', label: 'Discount', value: `-${formatINR(gr.discount)}`, color: '#059669' }] : []),
                      ];
                      return (
                        <View key={gr.id} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={[styles.kvLabel, { color: '#0f172a', fontWeight: '800' }]}>
                              {gr.monthLabel}
                            </Text>
                            <Text style={styles.kvVal}>{formatINR(gr.paidAmount)}</Text>
                          </View>
                          {items.map((it) => (
                            <View key={it.key} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 10, marginTop: 2 }}>
                              <Text style={{ fontSize: 11, color: it.color || '#64748b' }}>{it.label}</Text>
                              <Text style={{ fontSize: 11, fontWeight: '700', color: it.color || '#475569' }}>{it.value}</Text>
                            </View>
                          ))}
                        </View>
                      );
                    })
                  ) : (
                    <>
                      {receiptRow.prevDues > 0 && (
                        <View style={styles.kvRow}>
                          <Text style={styles.kvLabel}>Previous Dues</Text>
                          <Text style={styles.kvVal}>{formatINR(receiptRow.prevDues)}</Text>
                        </View>
                      )}
                      {receiptRow.admissionFee > 0 && (
                        <View style={styles.kvRow}>
                          <Text style={styles.kvLabel}>Admission / One-Time</Text>
                          <Text style={styles.kvVal}>{formatINR(receiptRow.admissionFee)}</Text>
                        </View>
                      )}
                      <View style={styles.kvRow}>
                        <Text style={styles.kvLabel}>Monthly Tuition</Text>
                        <Text style={styles.kvVal}>{formatINR(receiptRow.monthlyFee)}</Text>
                      </View>
                      {receiptRow.transportFee > 0 && (
                        <View style={styles.kvRow}>
                          <Text style={styles.kvLabel}>Transport</Text>
                          <Text style={styles.kvVal}>{formatINR(receiptRow.transportFee)}</Text>
                        </View>
                      )}
                      {receiptRow.daycareFee > 0 && (
                        <View style={styles.kvRow}>
                          <Text style={styles.kvLabel}>Daycare / Meals</Text>
                          <Text style={styles.kvVal}>{formatINR(receiptRow.daycareFee)}</Text>
                        </View>
                      )}
                      {receiptRow.otherFee > 0 && (
                        <View style={styles.kvRow}>
                          <Text style={styles.kvLabel}>Other Charges</Text>
                          <Text style={styles.kvVal}>{formatINR(receiptRow.otherFee)}</Text>
                        </View>
                      )}
                      {(receiptRow.extraItems || []).map((ex) => (
                        <View key={ex.id} style={styles.kvRow}>
                          <Text style={[styles.kvLabel, { color: '#4338ca' }]}>• {ex.label}</Text>
                          <Text style={[styles.kvVal, { color: '#4338ca' }]}>{formatINR(ex.amount)}</Text>
                        </View>
                      ))}
                      {receiptRow.lateFee > 0 && (
                        <View style={styles.kvRow}>
                          <Text style={[styles.kvLabel, { color: '#e11d48' }]}>Late Fee</Text>
                          <Text style={[styles.kvVal, { color: '#e11d48' }]}>+{formatINR(receiptRow.lateFee)}</Text>
                        </View>
                      )}
                      {receiptRow.discount > 0 && (
                        <View style={styles.kvRow}>
                          <Text style={[styles.kvLabel, { color: '#059669' }]}>Discount</Text>
                          <Text style={[styles.kvVal, { color: '#059669' }]}>-{formatINR(receiptRow.discount)}</Text>
                        </View>
                      )}
                    </>
                  )}
                  <View style={styles.totalSummary}>
                    {!isConsolidated && (
                      <View style={styles.kvRow}>
                        <Text style={styles.kvLabel}>Total Payable</Text>
                        <Text style={styles.kvVal}>{formatINR(receiptRow.totalPayable)}</Text>
                      </View>
                    )}
                    <View style={styles.kvRow}>
                      <Text style={styles.kvLabel}>
                        Total Paid ({receiptRow.paymentMode || 'N/A'})
                      </Text>
                      <Text style={[styles.kvVal, { color: '#059669' }]}>
                        {formatINR(consolidatedPaid)}
                      </Text>
                    </View>
                    {!isConsolidated && (
                      <View style={styles.kvRow}>
                        <Text style={styles.kvLabel}>Remaining</Text>
                        <Text style={[styles.kvVal, { color: '#e11d48' }]}>
                          {formatINR(receiptRow.remainingBalance)}
                        </Text>
                      </View>
                    )}
                  </View>
                </ScrollView>
              );
            })()}
          </View>
        </View>
      </Modal>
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
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  headerSub: { fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: '600' },
  kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  kpiCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  kpiLabel: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  kpiValue: { fontSize: 15, fontWeight: '900', color: '#0f172a', marginTop: 4 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filterChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 6,
  },
  filterChipActive: { backgroundColor: '#00bbae', borderColor: '#00bbae' },
  stuChipActive: { backgroundColor: '#ff9b24', borderColor: '#ff9b24' },
  filterText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  filterTextActive: { color: '#ffffff' },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: { fontSize: 13, color: '#94a3b8', fontWeight: '600', textAlign: 'center' },
  invoiceCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  invoiceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  studentName: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  planTitle: { fontSize: 12, color: '#64748b', marginTop: 2, fontWeight: '600' },
  statusBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgePaid: { backgroundColor: '#ecfdf5' },
  badgePending: { backgroundColor: '#fffbeb' },
  statusText: { fontSize: 10, fontWeight: '800' },
  textPaid: { color: '#059669' },
  textPending: { color: '#d97706' },
  amountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  amtLabel: { fontSize: 10, color: '#64748b', fontWeight: '600' },
  amtVal: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginTop: 2 },
  breakdownBox: {
    marginTop: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownLabel: { fontSize: 11, color: '#475569', fontWeight: '600', flex: 1 },
  breakdownVal: { fontSize: 11, color: '#0f172a', fontWeight: '700' },
  invoiceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  dueText: { fontSize: 11, color: '#64748b', fontWeight: '600', flex: 1 },
  receiptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0f7f5',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  receiptText: { fontSize: 11, fontWeight: '800', color: '#008f84' },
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
  receiptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    marginBottom: 12,
  },
  schoolTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  schoolMeta: { fontSize: 12, color: '#64748b', marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 10,
  },
  receiptBadgeText: { fontSize: 13, fontWeight: '800', color: '#059669' },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  kvLabel: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  kvVal: { fontSize: 13, color: '#0f172a', fontWeight: '800', maxWidth: '60%', textAlign: 'right' },
  totalSummary: {
    backgroundColor: '#fff3dc',
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
  },
});
