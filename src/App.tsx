import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Plant from './components/Plant';
import { BarChart, CategoryBars, LineChart } from './components/Charts';
import {
  AppData, Bill, Budget, Goal, PlantKind, SavingEntry, Transaction, Wallet,
  addDays, emptyData, estimateFinish, formatDate, formatIDR, goalProgress, goalSaved,
  growthStage, neededPerPeriod, sampleData, stageLabel, today, uid, validateImport,
} from './domain';

const STORAGE_KEY = 'tumbuh-app-v1';
type Tab = 'taman' | 'target' | 'keuangan' | 'grafik' | 'data';
const plantOptions: Array<{ value: PlantKind; label: string }> = [
  { value: 'pohon', label: 'Pohon' }, { value: 'bunga', label: 'Bunga' },
  { value: 'buah', label: 'Tanaman buah' }, { value: 'herba', label: 'Herba' },
];
const categories = ['Gaji', 'Freelance', 'Makan', 'Transport', 'Tempat tinggal', 'Tagihan', 'Hiburan', 'Kesehatan', 'Lainnya'];
const moneyInput = (value: string) => Number(value.replace(/[^\d]/g, '')) || 0;

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sampleData();
    const parsed = JSON.parse(raw) as unknown;
    const checked = validateImport(parsed);
    return checked.ok ? checked.data : sampleData();
  } catch { return sampleData(); }
}

export default function App() {
  const [data, setData] = useState<AppData>(loadData);
  const [tab, setTab] = useState<Tab>('taman');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [goalForm, setGoalForm] = useState<Goal | null>(null);
  const [entryGoalId, setEntryGoalId] = useState<string | null>(null);
  const [txForm, setTxForm] = useState<Transaction | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }, [data]);
  useEffect(() => { if (notice) { const t = setTimeout(() => setNotice(''), 3600); return () => clearTimeout(t); } }, [notice]);

  const activeGoals = data.goals.filter((g) => !g.archived);
  const totalSaved = activeGoals.reduce((sum, g) => sum + goalSaved(g, data.entries), 0);
  const totalTarget = activeGoals.reduce((sum, g) => sum + g.target, 0);
  const overall = totalTarget ? (totalSaved / totalTarget) * 100 : 0;
  const nearest = [...activeGoals].sort((a, b) => goalProgress(b, data.entries) - goalProgress(a, data.entries))[0];
  const lastEntry = [...data.entries].sort((a, b) => b.date.localeCompare(a.date))[0];
  const selectedGoal = data.goals.find((g) => g.id === selectedGoalId) ?? nearest;

  const growthPoints = useMemo(() => {
    const dates = [...new Set(data.entries.map((e) => e.date))].sort();
    const initial = data.goals.reduce((sum, g) => sum + g.initial, 0);
    let running = initial;
    const points = [{ label: 'Awal', value: initial }];
    for (const date of dates) {
      running += data.entries.filter((e) => e.date === date).reduce((s, e) => s + (e.type === 'deposit' ? e.amount : -e.amount), 0);
      points.push({ label: formatDate(date).replace(/ \d{4}$/, ''), value: Math.max(0, running) });
    }
    return points;
  }, [data]);

  const monthlyBars = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5 - i));
      return { key: d.toISOString().slice(0, 7), label: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(d) };
    });
    return months.map((m) => ({
      label: m.label,
      a: data.transactions.filter((t) => t.type === 'income' && t.date.startsWith(m.key)).reduce((s, t) => s + t.amount, 0),
      b: data.transactions.filter((t) => t.type === 'expense' && t.date.startsWith(m.key)).reduce((s, t) => s + t.amount, 0),
    }));
  }, [data.transactions]);

  const depositBars = useMemo(() => Array.from({ length: 8 }, (_, i) => {
    const start = addDays(today(), -(7 - i) * 7 - 6);
    const end = addDays(start, 6);
    return {
      label: formatDate(end).split(' ').slice(0, 2).join(' '),
      a: data.entries.filter((e) => e.type === 'deposit' && e.date >= start && e.date <= end).reduce((s, e) => s + e.amount, 0),
    };
  }), [data.entries]);

  const categoryItems = useMemo(() => {
    const map = new Map<string, number>();
    data.transactions.filter((t) => t.type === 'expense').forEach((t) => map.set(t.category, (map.get(t.category) ?? 0) + t.amount));
    return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }, [data.transactions]);

  const saveGoal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!goalForm) return;
    setData((prev) => ({ ...prev, goals: prev.goals.some((g) => g.id === goalForm.id) ? prev.goals.map((g) => g.id === goalForm.id ? goalForm : g) : [...prev.goals, goalForm] }));
    setSelectedGoalId(goalForm.id); setGoalForm(null); setNotice('Target tabungan tersimpan.');
  };
  const newGoal = (): Goal => ({ id: uid(), name: '', target: 1000000, initial: 0, deadline: addDays(today(), 180), plant: 'pohon', routine: 100000, routinePeriod: 'weekly', createdAt: today() });

  const submitEntry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const entry: SavingEntry = {
      id: uid(), goalId: entryGoalId ?? '', type: form.get('type') as SavingEntry['type'],
      amount: moneyInput(String(form.get('amount'))), date: String(form.get('date')), note: String(form.get('note') || ''),
    };
    if (!entry.goalId || entry.amount <= 0) return;
    setData((prev) => ({ ...prev, entries: [...prev.entries, entry] }));
    setEntryGoalId(null); setNotice(entry.type === 'deposit' ? 'Tanamanmu baru saja disiram.' : 'Penarikan tabungan tercatat.');
  };

  const saveTx = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!txForm) return;
    setData((prev) => ({ ...prev, transactions: prev.transactions.some((t) => t.id === txForm.id) ? prev.transactions.map((t) => t.id === txForm.id ? txForm : t) : [...prev.transactions, txForm] }));
    setTxForm(null); setNotice('Transaksi tersimpan.');
  };
  const newTx = (): Transaction => ({ id: uid(), type: 'expense', amount: 0, category: 'Makan', walletId: data.wallets[0]?.id ?? '', date: today(), note: '' });

  const download = (name: string, content: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
  };
  const importFile = async (file: File) => {
    try {
      const checked = validateImport(JSON.parse(await file.text()) as unknown);
      if (!checked.ok) { setNotice(checked.error); return; }
      setData(checked.data); setNotice('Backup berhasil diimpor.');
    } catch { setNotice('File backup tidak bisa dibaca.'); }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setTab('taman'); }} aria-label="Tumbuh beranda">
          <span className="brand-mark" aria-hidden="true"><i /><b /></span>
          <span><strong>Tumbuh</strong><small>Tabungan yang terlihat tumbuh</small></span>
        </a>
        <nav aria-label="Navigasi utama">
          {([['taman', 'Taman'], ['target', 'Target'], ['keuangan', 'Keuangan'], ['grafik', 'Grafik'], ['data', 'Data']] as Array<[Tab, string]>).map(([key, label]) => (
            <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
          ))}
        </nav>
      </header>

      {notice && <div className="notice" role="status">{notice}</div>}

      <main>
        {tab === 'taman' && (
          <>
            <section className="hero">
              <div>
                <p className="eyebrow">Taman tabunganmu</p>
                <h1>Lihat tabunganmu tumbuh,<br />satu setoran setiap kali.</h1>
                <p className="hero-copy">Setiap target adalah tanaman. Siram dengan setoran, rawat ritmenya, lalu panen saat target tercapai.</p>
                <div className="hero-actions">
                  <button className="primary" onClick={() => nearest && setEntryGoalId(nearest.id)}>Siram tabungan</button>
                  <button className="secondary" onClick={() => setGoalForm(newGoal())}>Tanam target baru</button>
                </div>
              </div>
              <div className="hero-summary" aria-label="Ringkasan tabungan">
                <span>Total terkumpul</span><strong>{formatIDR(totalSaved)}</strong>
                <span>dari {formatIDR(totalTarget)}</span>
                <div className="progress"><i style={{ width: `${overall}%` }} /></div>
                <small>{overall.toFixed(1)}% dari semua target aktif</small>
              </div>
            </section>

            <section className="stats-grid">
              <article><span>Target aktif</span><strong>{activeGoals.length}</strong><small>tanaman sedang dirawat</small></article>
              <article><span>Paling dekat panen</span><strong>{nearest?.name ?? 'Belum ada'}</strong><small>{nearest ? `${goalProgress(nearest, data.entries).toFixed(0)}% tumbuh` : 'Tanam target pertamamu'}</small></article>
              <article><span>Setoran terakhir</span><strong>{lastEntry ? formatIDR(lastEntry.amount) : 'Belum ada'}</strong><small>{lastEntry ? `${formatDate(lastEntry.date)} · ${lastEntry.note || 'Setoran tabungan'}` : 'Mulai dengan setoran kecil'}</small></article>
            </section>

            <section className="section-head"><div><p className="eyebrow">Semua tanaman</p><h2>Tamanmu hari ini</h2></div><button className="text-button" onClick={() => setTab('target')}>Kelola target</button></section>
            {activeGoals.length ? <div className="garden-grid">
              {activeGoals.map((goal) => {
                const progress = goalProgress(goal, data.entries);
                return (
                  <article className="plant-card" key={goal.id}>
                    <div className="plant-sky"><Plant progress={progress} kind={goal.plant} label={goal.name} /></div>
                    <div className="plant-body">
                      <div className="row-between"><span className="stage">{stageLabel[growthStage(progress)]}</span><strong>{progress.toFixed(0)}%</strong></div>
                      <h3>{goal.name}</h3>
                      <p><strong>{formatIDR(goalSaved(goal, data.entries))}</strong> dari {formatIDR(goal.target)}</p>
                      <div className="progress"><i style={{ width: `${progress}%` }} /></div>
                      <small>Estimasi panen {formatDate(estimateFinish(goal, data.entries))}</small>
                      <div className="card-actions">
                        <button className="primary small" onClick={() => setEntryGoalId(goal.id)}>Siram</button>
                        <button className="secondary small" onClick={() => { setSelectedGoalId(goal.id); setTab('target'); }}>Detail</button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div> : <EmptyState title="Tamanmu masih kosong" copy="Tanam target pertama, lalu siram sedikit demi sedikit." action="Tanam target" onAction={() => setGoalForm(newGoal())} />}
          </>
        )}

        {tab === 'target' && (
          <section className="page">
            <div className="section-head"><div><p className="eyebrow">Target tabungan</p><h2>Rawat setiap tanaman</h2></div><button className="primary" onClick={() => setGoalForm(newGoal())}>Target baru</button></div>
            <div className="target-layout">
              <div className="list-panel">
                {data.goals.map((goal) => (
                  <button key={goal.id} className={selectedGoal?.id === goal.id ? 'list-item active' : 'list-item'} onClick={() => setSelectedGoalId(goal.id)}>
                    <span><strong>{goal.name}</strong><small>{goal.archived ? 'Sudah dipanen' : stageLabel[growthStage(goalProgress(goal, data.entries))]}</small></span>
                    <b>{goalProgress(goal, data.entries).toFixed(0)}%</b>
                  </button>
                ))}
                {!data.goals.length && <p className="empty-note">Belum ada target.</p>}
              </div>
              {selectedGoal ? <GoalDetail goal={selectedGoal} data={data} onWater={() => setEntryGoalId(selectedGoal.id)} onEdit={() => setGoalForm(selectedGoal)}
                onArchive={() => setData((p) => ({ ...p, goals: p.goals.map((g) => g.id === selectedGoal.id ? { ...g, archived: !g.archived } : g) }))}
                onDelete={() => { if (confirm(`Hapus target ${selectedGoal.name}?`)) setData((p) => ({ ...p, goals: p.goals.filter((g) => g.id !== selectedGoal.id), entries: p.entries.filter((e) => e.goalId !== selectedGoal.id) })); }}
                onDeleteEntry={(id) => setData((p) => ({ ...p, entries: p.entries.filter((e) => e.id !== id) }))} /> : <EmptyState title="Pilih target" copy="Detail tanaman akan muncul di sini." />}
            </div>
          </section>
        )}

        {tab === 'keuangan' && (
          <Finance data={data} setData={setData} onNewTx={() => setTxForm(newTx())} onEditTx={setTxForm} notify={setNotice} />
        )}

        {tab === 'grafik' && (
          <section className="page">
            <div className="section-head"><div><p className="eyebrow">Grafik</p><h2>Pertumbuhan yang bisa dibaca</h2></div></div>
            <div className="chart-grid">
              <LineChart title="Pertumbuhan total tabungan" points={growthPoints} />
              <BarChart title="Setoran 8 minggu terakhir" bars={depositBars} legendA="Setoran" />
              <BarChart title="Pemasukan vs pengeluaran" bars={monthlyBars} legendA="Masuk" legendB="Keluar" />
              <CategoryBars title="Pengeluaran per kategori" items={categoryItems} />
            </div>
            <Heatmap entries={data.entries} />
            {selectedGoal && <section className="projection">
              <div><p className="eyebrow">Proyeksi panen</p><h3>{selectedGoal.name}</h3><p>Dengan ritme {formatIDR(selectedGoal.routine)} per {selectedGoal.routinePeriod === 'daily' ? 'hari' : selectedGoal.routinePeriod === 'weekly' ? 'minggu' : 'bulan'}, target diperkirakan selesai <strong>{formatDate(estimateFinish(selectedGoal, data.entries))}</strong>.</p></div>
              <Plant progress={goalProgress(selectedGoal, data.entries)} kind={selectedGoal.plant} label={selectedGoal.name} />
            </section>}
          </section>
        )}

        {tab === 'data' && (
          <section className="page narrow">
            <div className="section-head"><div><p className="eyebrow">Data dan privasi</p><h2>Datamu tetap di perangkat ini</h2></div></div>
            <div className="data-panel">
              <p>Tumbuh tidak memakai akun dan tidak mengirim data keuangan ke server. Data disimpan lokal di browser. Buat backup JSON secara berkala sebelum mengganti perangkat atau membersihkan browser.</p>
              <div className="button-stack">
                <button className="primary" onClick={() => download('tumbuh-backup.json', JSON.stringify(data, null, 2), 'application/json')}>Ekspor backup JSON</button>
                <button className="secondary" onClick={() => importRef.current?.click()}>Impor backup JSON</button>
                <input ref={importRef} hidden type="file" accept="application/json" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ''; }} />
                <button className="secondary" onClick={() => download('tumbuh-transaksi.csv', toCsv(data), 'text/csv')}>Ekspor transaksi CSV</button>
                <button className="secondary" onClick={() => { if (confirm('Ganti data saat ini dengan data contoh?')) setData(sampleData()); }}>Muat data contoh</button>
                <button className="danger" onClick={() => { if (confirm('Mulai kosong? Semua data lokal akan dihapus.')) setData(emptyData()); }}>Mulai kosong</button>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer><strong>Tumbuh</strong><span>Open source · Local-first · Tanpa akun</span></footer>

      {goalForm && (
        <Modal title={data.goals.some((g) => g.id === goalForm.id) ? 'Edit target' : 'Tanam target baru'} onClose={() => setGoalForm(null)}>
          <form className="form" onSubmit={saveGoal}>
            <label>Nama target<input required value={goalForm.name} onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })} placeholder="Dana darurat" /></label>
            <div className="form-grid">
              <label>Nominal target<input required inputMode="numeric" value={goalForm.target || ''} onChange={(e) => setGoalForm({ ...goalForm, target: moneyInput(e.target.value) })} /></label>
              <label>Sudah terkumpul<input inputMode="numeric" value={goalForm.initial || ''} onChange={(e) => setGoalForm({ ...goalForm, initial: moneyInput(e.target.value) })} /></label>
              <label>Deadline<input required type="date" value={goalForm.deadline} onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })} /></label>
              <label>Jenis tanaman<select value={goalForm.plant} onChange={(e) => setGoalForm({ ...goalForm, plant: e.target.value as PlantKind })}>{plantOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
              <label>Setoran rutin<input inputMode="numeric" value={goalForm.routine || ''} onChange={(e) => setGoalForm({ ...goalForm, routine: moneyInput(e.target.value) })} /></label>
              <label>Periode<select value={goalForm.routinePeriod} onChange={(e) => setGoalForm({ ...goalForm, routinePeriod: e.target.value as Goal['routinePeriod'] })}><option value="daily">Harian</option><option value="weekly">Mingguan</option><option value="monthly">Bulanan</option></select></label>
            </div>
            <button className="primary" type="submit">Simpan target</button>
          </form>
        </Modal>
      )}

      {entryGoalId && (
        <Modal title="Siram atau tarik tabungan" onClose={() => setEntryGoalId(null)}>
          <form className="form" onSubmit={submitEntry}>
            <label>Target<select value={entryGoalId} onChange={(e) => setEntryGoalId(e.target.value)}>{activeGoals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
            <div className="form-grid">
              <label>Jenis<select name="type" defaultValue="deposit"><option value="deposit">Siram / setor</option><option value="withdraw">Tarik</option></select></label>
              <label>Nominal<input name="amount" required inputMode="numeric" placeholder="100000" /></label>
              <label>Tanggal<input name="date" required type="date" defaultValue={today()} /></label>
              <label>Catatan<input name="note" placeholder="Sisa uang makan" /></label>
            </div>
            <button className="primary" type="submit">Simpan</button>
          </form>
        </Modal>
      )}

      {txForm && (
        <Modal title={data.transactions.some((t) => t.id === txForm.id) ? 'Edit transaksi' : 'Transaksi baru'} onClose={() => setTxForm(null)}>
          <form className="form" onSubmit={saveTx}>
            <div className="form-grid">
              <label>Jenis<select value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value as Transaction['type'] })}><option value="expense">Pengeluaran</option><option value="income">Pemasukan</option></select></label>
              <label>Nominal<input required inputMode="numeric" value={txForm.amount || ''} onChange={(e) => setTxForm({ ...txForm, amount: moneyInput(e.target.value) })} /></label>
              <label>Kategori<select value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label>Dompet<select value={txForm.walletId} onChange={(e) => setTxForm({ ...txForm, walletId: e.target.value })}>{data.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
              <label>Tanggal<input required type="date" value={txForm.date} onChange={(e) => setTxForm({ ...txForm, date: e.target.value })} /></label>
              <label>Catatan<input value={txForm.note} onChange={(e) => setTxForm({ ...txForm, note: e.target.value })} /></label>
            </div>
            <button className="primary" type="submit">Simpan transaksi</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function EmptyState({ title, copy, action, onAction }: { title: string; copy: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><h3>{title}</h3><p>{copy}</p>{action && <button className="primary" onClick={onAction}>{action}</button>}</div>;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop" role="presentation" onClick={onClose}><section className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
    <div className="row-between"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Tutup">×</button></div>{children}
  </section></div>;
}

function GoalDetail({ goal, data, onWater, onEdit, onArchive, onDelete, onDeleteEntry }: {
  goal: Goal; data: AppData; onWater: () => void; onEdit: () => void; onArchive: () => void; onDelete: () => void; onDeleteEntry: (id: string) => void;
}) {
  const progress = goalProgress(goal, data.entries);
  const need = neededPerPeriod(goal, data.entries);
  const entries = data.entries.filter((e) => e.goalId === goal.id).sort((a, b) => b.date.localeCompare(a.date));
  let running = goal.initial;
  const points = [{ label: 'Awal', value: running }, ...[...entries].reverse().map((e) => {
    running += e.type === 'deposit' ? e.amount : -e.amount;
    return { label: formatDate(e.date).replace(/ \d{4}$/, ''), value: Math.max(0, running) };
  })];
  return (
    <article className="detail-panel">
      <div className="detail-hero"><Plant progress={progress} kind={goal.plant} label={goal.name} /><div>
        <span className="stage">{stageLabel[growthStage(progress)]}</span><h3>{goal.name}</h3>
        <strong className="big-money">{formatIDR(goalSaved(goal, data.entries))}</strong><p>dari {formatIDR(goal.target)} · sisa {formatIDR(need.remaining)}</p>
        <div className="progress"><i style={{ width: `${progress}%` }} /></div>
      </div></div>
      <div className="detail-stats">
        <span>Deadline<strong>{formatDate(goal.deadline)}</strong></span>
        <span>Estimasi panen<strong>{formatDate(estimateFinish(goal, data.entries))}</strong></span>
        <span>Perlu per hari<strong>{formatIDR(need.perDay)}</strong></span>
        <span>Perlu per minggu<strong>{formatIDR(need.perWeek)}</strong></span>
      </div>
      <div className="card-actions wrap">
        <button className="primary" onClick={onWater}>Siram / tarik</button><button className="secondary" onClick={onEdit}>Edit</button>
        <button className="secondary" onClick={onArchive}>{goal.archived ? 'Kembalikan ke taman' : 'Arsipkan / panen'}</button>
        <button className="danger" onClick={onDelete}>Hapus</button>
      </div>
      <LineChart title={`Pertumbuhan ${goal.name}`} points={points} />
      <h4>Riwayat siram dan tarik</h4>
      <div className="history-list">
        {entries.map((e) => <div key={e.id}><span><strong>{e.type === 'deposit' ? 'Setor' : 'Tarik'} {formatIDR(e.amount)}</strong><small>{formatDate(e.date)} · {e.note || 'Tanpa catatan'}</small></span><button className="text-button" onClick={() => onDeleteEntry(e.id)}>Hapus</button></div>)}
        {!entries.length && <p className="empty-note">Belum ada riwayat setoran.</p>}
      </div>
    </article>
  );
}

function Finance({ data, setData, onNewTx, onEditTx, notify }: {
  data: AppData; setData: React.Dispatch<React.SetStateAction<AppData>>; onNewTx: () => void; onEditTx: (tx: Transaction) => void; notify: (msg: string) => void;
}) {
  const [walletName, setWalletName] = useState('');
  const [walletBalance, setWalletBalance] = useState('');
  const [budgetCategory, setBudgetCategory] = useState('Makan');
  const [budgetLimit, setBudgetLimit] = useState('');
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDate, setBillDate] = useState(addDays(today(), 7));
  const walletBalanceOf = (wallet: Wallet) => wallet.balance + data.transactions.filter((t) => t.walletId === wallet.id).reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
  const month = today().slice(0, 7);
  return (
    <section className="page">
      <div className="section-head"><div><p className="eyebrow">Keuangan pendukung</p><h2>Air untuk tamanmu</h2></div><button className="primary" onClick={onNewTx}>Transaksi baru</button></div>
      <div className="finance-grid">
        <section className="panel"><h3>Dompet</h3>
          {data.wallets.map((w) => <div className="row-between line" key={w.id}><span>{w.name}</span><strong>{formatIDR(walletBalanceOf(w))}</strong></div>)}
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); if (!walletName.trim()) return; setData((p) => ({ ...p, wallets: [...p.wallets, { id: uid(), name: walletName.trim(), balance: moneyInput(walletBalance) }] })); setWalletName(''); setWalletBalance(''); notify('Dompet ditambahkan.'); }}>
            <input aria-label="Nama dompet" placeholder="Nama dompet" value={walletName} onChange={(e) => setWalletName(e.target.value)} />
            <input aria-label="Saldo awal" placeholder="Saldo awal" inputMode="numeric" value={walletBalance} onChange={(e) => setWalletBalance(e.target.value)} />
            <button className="secondary">Tambah</button>
          </form>
        </section>
        <section className="panel"><h3>Anggaran bulan ini</h3>
          {data.budgets.map((budget: Budget) => {
            const used = data.transactions.filter((t) => t.type === 'expense' && t.category === budget.category && t.date.startsWith(month)).reduce((s, t) => s + t.amount, 0);
            const pct = budget.limit ? Math.min(100, (used / budget.limit) * 100) : 0;
            return <div className="budget" key={budget.id}><div className="row-between"><span>{budget.category}</span><strong>{formatIDR(used)} / {formatIDR(budget.limit)}</strong></div><div className="progress"><i style={{ width: `${pct}%` }} /></div></div>;
          })}
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); const limit = moneyInput(budgetLimit); if (!limit) return; setData((p) => ({ ...p, budgets: [...p.budgets.filter((b) => b.category !== budgetCategory), { id: uid(), category: budgetCategory, limit }] })); setBudgetLimit(''); notify('Anggaran tersimpan.'); }}>
            <select aria-label="Kategori anggaran" value={budgetCategory} onChange={(e) => setBudgetCategory(e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
            <input aria-label="Batas anggaran" placeholder="Batas" inputMode="numeric" value={budgetLimit} onChange={(e) => setBudgetLimit(e.target.value)} />
            <button className="secondary">Simpan</button>
          </form>
        </section>
        <section className="panel"><h3>Tagihan terjadwal</h3>
          {[...data.bills].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map((bill: Bill) => (
            <div className="row-between line" key={bill.id}><span><strong>{bill.name}</strong><small>{formatDate(bill.dueDate)}{bill.recurring ? ' · bulanan' : ''}</small></span>
              <span className="bill-actions"><strong>{formatIDR(bill.amount)}</strong><button className="text-button" onClick={() => setData((p) => ({ ...p, bills: p.bills.map((b) => b.id === bill.id ? { ...b, paid: !b.paid } : b) }))}>{bill.paid ? 'Lunas' : 'Tandai lunas'}</button></span></div>
          ))}
          {!data.bills.length && <p className="empty-note">Belum ada tagihan.</p>}
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); const amount = moneyInput(billAmount); if (!billName.trim() || !amount) return; setData((p) => ({ ...p, bills: [...p.bills, { id: uid(), name: billName.trim(), amount, dueDate: billDate, recurring: true, paid: false }] })); setBillName(''); setBillAmount(''); notify('Tagihan ditambahkan.'); }}>
            <input aria-label="Nama tagihan" placeholder="Nama tagihan" value={billName} onChange={(e) => setBillName(e.target.value)} />
            <input aria-label="Nominal tagihan" placeholder="Nominal" inputMode="numeric" value={billAmount} onChange={(e) => setBillAmount(e.target.value)} />
            <input aria-label="Tanggal tagihan" type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} />
            <button className="secondary">Tambah</button>
          </form>
        </section>
        <section className="panel wide"><h3>Transaksi terakhir</h3>
          <div className="history-list">
            {[...data.transactions].sort((a, b) => b.date.localeCompare(a.date)).map((tx) => (
              <div key={tx.id}><span><strong className={tx.type === 'income' ? 'income' : 'expense'}>{tx.type === 'income' ? '+' : '−'} {formatIDR(tx.amount)}</strong><small>{tx.category} · {formatDate(tx.date)} · {tx.note || 'Tanpa catatan'}</small></span>
                <span><button className="text-button" onClick={() => onEditTx(tx)}>Edit</button><button className="text-button" onClick={() => setData((p) => ({ ...p, transactions: p.transactions.filter((t) => t.id !== tx.id) }))}>Hapus</button></span></div>
            ))}
            {!data.transactions.length && <p className="empty-note">Belum ada transaksi.</p>}
          </div>
        </section>
      </div>
    </section>
  );
}

function Heatmap({ entries }: { entries: SavingEntry[] }) {
  const days = Array.from({ length: 84 }, (_, i) => addDays(today(), i - 83));
  const totals = new Map<string, number>();
  entries.filter((e) => e.type === 'deposit').forEach((e) => totals.set(e.date, (totals.get(e.date) ?? 0) + e.amount));
  const max = Math.max(1, ...totals.values());
  return (
    <section className="chart-card heatmap-card">
      <div className="chart-head"><strong>Kalender siram 12 minggu</strong><span>{entries.filter((e) => e.type === 'deposit').length} setoran</span></div>
      <div className="heatmap" aria-label="Heatmap setoran 84 hari terakhir">
        {days.map((day) => {
          const value = totals.get(day) ?? 0;
          const level = value === 0 ? 0 : Math.max(1, Math.ceil((value / max) * 4));
          return <i key={day} className={`level-${level}`} title={`${formatDate(day)}: ${formatIDR(value)}`} />;
        })}
      </div>
      <div className="heatmap-legend"><span>Sedikit</span>{[0, 1, 2, 3, 4].map((l) => <i key={l} className={`level-${l}`} />)}<span>Banyak</span></div>
    </section>
  );
}

function toCsv(data: AppData): string {
  const walletName = (id: string) => data.wallets.find((w) => w.id === id)?.name ?? id;
  const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
  return ['tanggal,jenis,kategori,dompet,nominal,catatan', ...data.transactions.map((t) => [t.date, t.type, t.category, walletName(t.walletId), t.amount, t.note].map(esc).join(','))].join('\n');
}
