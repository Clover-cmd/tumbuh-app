export type PlantKind = 'pohon' | 'bunga' | 'buah' | 'herba';
export type EntryType = 'deposit' | 'withdraw';
export type TxType = 'income' | 'expense';

export interface Goal {
  id: string;
  name: string;
  target: number;
  initial: number;
  deadline: string;
  plant: PlantKind;
  routine: number;
  routinePeriod: 'daily' | 'weekly' | 'monthly';
  createdAt: string;
  archived?: boolean;
}

export interface SavingEntry {
  id: string;
  goalId: string;
  type: EntryType;
  amount: number;
  date: string;
  note: string;
}

export interface Wallet { id: string; name: string; balance: number; }
export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  walletId: string;
  date: string;
  note: string;
}
export interface Budget { id: string; category: string; limit: number; }
export interface Bill { id: string; name: string; amount: number; dueDate: string; recurring: boolean; paid: boolean; }

export interface AppData {
  version: 1;
  goals: Goal[];
  entries: SavingEntry[];
  wallets: Wallet[];
  transactions: Transaction[];
  budgets: Budget[];
  bills: Bill[];
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
export const today = () => new Date().toISOString().slice(0, 10);
export const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
export const formatIDR = (value: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Math.round(value));
export const formatDate = (date: string) =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date}T12:00:00`));

export function goalSaved(goal: Goal, entries: SavingEntry[]): number {
  return Math.max(0, goal.initial + entries.filter((e) => e.goalId === goal.id)
    .reduce((sum, e) => sum + (e.type === 'deposit' ? e.amount : -e.amount), 0));
}
export function goalProgress(goal: Goal, entries: SavingEntry[]): number {
  if (goal.target <= 0) return 0;
  return Math.min(100, Math.max(0, (goalSaved(goal, entries) / goal.target) * 100));
}
export type GrowthStage = 'benih' | 'tunas' | 'muda' | 'lebat' | 'kuncup' | 'panen';
export function growthStage(progress: number): GrowthStage {
  if (progress <= 0) return 'benih';
  if (progress < 25) return 'tunas';
  if (progress < 50) return 'muda';
  if (progress < 75) return 'lebat';
  if (progress < 100) return 'kuncup';
  return 'panen';
}
export const stageLabel: Record<GrowthStage, string> = {
  benih: 'Benih', tunas: 'Tunas', muda: 'Tanaman muda', lebat: 'Mulai lebat', kuncup: 'Kuncup', panen: 'Siap panen',
};

export function neededPerPeriod(goal: Goal, entries: SavingEntry[], now = today()) {
  const remaining = Math.max(0, goal.target - goalSaved(goal, entries));
  const days = Math.max(1, Math.ceil((new Date(goal.deadline).getTime() - new Date(now).getTime()) / 86400000));
  return { remaining, days, perDay: remaining / days, perWeek: remaining / Math.max(1, days / 7) };
}
export function estimateFinish(goal: Goal, entries: SavingEntry[], now = today()): string {
  const remaining = Math.max(0, goal.target - goalSaved(goal, entries));
  if (remaining === 0) return now;
  const perDay = goal.routinePeriod === 'daily' ? goal.routine : goal.routinePeriod === 'weekly' ? goal.routine / 7 : goal.routine / 30;
  if (perDay <= 0) return goal.deadline;
  return addDays(now, Math.ceil(remaining / perDay));
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1_000_000_000_000;
const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isStr = (v: unknown, max = 160) => typeof v === 'string' && v.length <= max;

export function validateImport(value: unknown): { ok: true; data: AppData } | { ok: false; error: string } {
  if (!isRecord(value) || value.version !== 1) return { ok: false, error: 'Format backup tidak dikenali.' };
  const keys = ['goals', 'entries', 'wallets', 'transactions', 'budgets', 'bills'] as const;
  for (const key of keys) if (!Array.isArray(value[key])) return { ok: false, error: `Bagian ${key} tidak valid.` };
  const data = value as unknown as AppData;
  const ids = new Set<string>();
  const checkId = (id: unknown) => typeof id === 'string' && id.length > 0 && id.length <= 80 && !ids.has(id) && (ids.add(id), true);
  for (const g of data.goals) {
    if (!isRecord(g) || !checkId(g.id) || !isStr(g.name) || !g.name.trim() || !isNum(g.target) || g.target <= 0 || !isNum(g.initial) || !isDate(g.deadline) || !['pohon','bunga','buah','herba'].includes(g.plant as string) || !isNum(g.routine) || !['daily','weekly','monthly'].includes(g.routinePeriod as string) || !isDate(g.createdAt)) return { ok: false, error: 'Data target tabungan tidak valid.' };
  }
  const goalIds = new Set(data.goals.map((g) => g.id));
  for (const e of data.entries) {
    if (!isRecord(e) || !checkId(e.id) || !goalIds.has(e.goalId as string) || !['deposit','withdraw'].includes(e.type as string) || !isNum(e.amount) || e.amount <= 0 || !isDate(e.date) || !isStr(e.note, 300)) return { ok: false, error: 'Riwayat tabungan tidak valid.' };
  }
  for (const w of data.wallets) if (!isRecord(w) || !checkId(w.id) || !isStr(w.name) || !isNum(w.balance)) return { ok: false, error: 'Data dompet tidak valid.' };
  const walletIds = new Set(data.wallets.map((w) => w.id));
  for (const t of data.transactions) {
    if (!isRecord(t) || !checkId(t.id) || !['income','expense'].includes(t.type as string) || !isNum(t.amount) || t.amount <= 0 || !isStr(t.category) || !walletIds.has(t.walletId as string) || !isDate(t.date) || !isStr(t.note, 300)) return { ok: false, error: 'Data transaksi tidak valid.' };
  }
  for (const b of data.budgets) if (!isRecord(b) || !checkId(b.id) || !isStr(b.category) || !isNum(b.limit)) return { ok: false, error: 'Data anggaran tidak valid.' };
  for (const b of data.bills) if (!isRecord(b) || !checkId(b.id) || !isStr(b.name) || !isNum(b.amount) || !isDate(b.dueDate) || typeof b.recurring !== 'boolean' || typeof b.paid !== 'boolean') return { ok: false, error: 'Data tagihan tidak valid.' };
  return { ok: true, data };
}

export function sampleData(): AppData {
  const now = today();
  const goals: Goal[] = [
    { id: 'goal-darurat', name: 'Dana darurat', target: 12000000, initial: 1800000, deadline: addDays(now, 210), plant: 'pohon', routine: 350000, routinePeriod: 'weekly', createdAt: addDays(now, -90) },
    { id: 'goal-laptop', name: 'Laptop untuk kerja', target: 8500000, initial: 900000, deadline: addDays(now, 150), plant: 'buah', routine: 500000, routinePeriod: 'monthly', createdAt: addDays(now, -70) },
    { id: 'goal-liburan', name: 'Liburan ke Yogyakarta', target: 4000000, initial: 450000, deadline: addDays(now, 120), plant: 'bunga', routine: 50000, routinePeriod: 'weekly', createdAt: addDays(now, -45) },
  ];
  const entries: SavingEntry[] = [];
  const deposits: Array<[string, number, number, string]> = [
    ['goal-darurat', 82, 500000, 'Setoran awal bulan'], ['goal-darurat', 61, 500000, 'Sisa uang makan'],
    ['goal-darurat', 40, 750000, 'Bonus proyek'], ['goal-darurat', 19, 500000, 'Setoran rutin'],
    ['goal-darurat', 5, 650000, 'Sisa anggaran transport'], ['goal-laptop', 55, 700000, 'Hasil freelance'],
    ['goal-laptop', 33, 800000, 'Setoran bulanan'], ['goal-laptop', 12, 900000, 'Jual barang lama'],
    ['goal-liburan', 38, 300000, 'Sisa jajan'], ['goal-liburan', 21, 350000, 'Setoran mingguan'],
    ['goal-liburan', 3, 420000, 'Uang kembali dari teman'],
  ];
  deposits.forEach(([goalId, daysAgo, amount, note], i) => entries.push({ id: `entry-${i + 1}`, goalId, type: 'deposit', amount, date: addDays(now, -daysAgo), note }));
  const wallets: Wallet[] = [
    { id: 'wallet-bank', name: 'Bank', balance: 2100000 }, { id: 'wallet-cash', name: 'Tunai', balance: 600000 },
    { id: 'wallet-ewallet', name: 'E-wallet', balance: 1200000 },
  ];
  const transactions: Transaction[] = [
    { id: 'tx-1', type: 'income', amount: 6500000, category: 'Gaji', walletId: 'wallet-bank', date: addDays(now, -12), note: 'Gaji bulanan' },
    { id: 'tx-2', type: 'expense', amount: 1250000, category: 'Tempat tinggal', walletId: 'wallet-bank', date: addDays(now, -11), note: 'Kos dan listrik' },
    { id: 'tx-3', type: 'expense', amount: 680000, category: 'Makan', walletId: 'wallet-ewallet', date: addDays(now, -6), note: 'Belanja mingguan' },
    { id: 'tx-4', type: 'expense', amount: 240000, category: 'Transport', walletId: 'wallet-cash', date: addDays(now, -4), note: 'Bensin dan parkir' },
    { id: 'tx-5', type: 'income', amount: 900000, category: 'Freelance', walletId: 'wallet-bank', date: addDays(now, -2), note: 'Proyek kecil' },
    { id: 'tx-6', type: 'expense', amount: 175000, category: 'Hiburan', walletId: 'wallet-ewallet', date: addDays(now, -1), note: 'Buku dan kopi' },
  ];
  return {
    version: 1, goals, entries, wallets, transactions,
    budgets: [
      { id: 'budget-makan', category: 'Makan', limit: 1800000 }, { id: 'budget-transport', category: 'Transport', limit: 700000 },
      { id: 'budget-hiburan', category: 'Hiburan', limit: 500000 }, { id: 'budget-tempat', category: 'Tempat tinggal', limit: 1600000 },
    ],
    bills: [
      { id: 'bill-internet', name: 'Internet', amount: 320000, dueDate: addDays(now, 4), recurring: true, paid: false },
      { id: 'bill-listrik', name: 'Listrik', amount: 280000, dueDate: addDays(now, 9), recurring: true, paid: false },
    ],
  };
}
export const emptyData = (): AppData => ({ version: 1, goals: [], entries: [], wallets: [{ id: 'wallet-utama', name: 'Dompet utama', balance: 0 }], transactions: [], budgets: [], bills: [] });
