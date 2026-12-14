import { Batch, Student } from '@/types/saas';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function todayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getAdmissionNo(student: Student, index?: number): string {
  if (student.admissionNo) return student.admissionNo;
  if (typeof index === 'number') {
    return `KN-${String(index + 1).padStart(3, '0')}`;
  }
  return `KN-${student.id.slice(-3).toUpperCase()}`;
}

export function studentLabel(
  student: Student,
  batches: Batch[],
  index?: number
): string {
  const adm = getAdmissionNo(student, index);
  const batchName =
    batches.find((b) => b.id === student.batchId)?.name || 'Unassigned';
  const parentShort = student.parentName.split('&')[0].trim();
  return `${student.name} (${adm} • ${batchName} • ${parentShort})`;
}
