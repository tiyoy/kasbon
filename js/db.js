/**
 * KasbonTracker - Database & Business Logic (db.js)
 * Manages localStorage persistence, ledger calculations, weekly summaries,
 * and WhatsApp message generation.
 */

const STORAGE_KEY = 'kasbontracker_data_v1';

const INDO_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const INDO_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

/**
 * Calculates ISO 8601 week number and year
 */
function getWeekInfo(dateInput) {
  let d;
  if (typeof dateInput === 'string') {
    const parts = dateInput.split('-');
    d = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
  } else {
    d = new Date(Date.UTC(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate()));
  }

  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNumber = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);

  return { weekNumber, year: d.getUTCFullYear() };
}

/**
 * Gets start and end date of an ISO week
 */
function getDateRangeOfWeek(weekNumber = null, year = null) {
  if (!weekNumber || !year) {
    const cur = getWeekInfo(new Date());
    weekNumber = weekNumber || cur.weekNumber;
    year = year || cur.year;
  }
  const simple = new Date(Date.UTC(year, 0, 1 + (weekNumber - 1) * 7));
  const dow = simple.getUTCDay();
  const start = new Date(simple);
  if (dow <= 4) {
    start.setUTCDate(simple.getUTCDate() - (simple.getUTCDay() || 7) + 1);
  } else {
    start.setUTCDate(simple.getUTCDate() + 8 - (simple.getUTCDay() || 7));
  }
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);

  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
    formattedRange: `${start.getUTCDate()} ${INDO_MONTHS[start.getUTCMonth()]} - ${end.getUTCDate()} ${INDO_MONTHS[end.getUTCMonth()]} ${year}`
  };
}

/**
 * Gets Indonesian day name from YYYY-MM-DD
 */
function getIndoDayName(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  return INDO_DAYS[d.getDay()] || '';
}

/**
 * Format date string YYYY-MM-DD to Indonesian human format (e.g. Senin, 2 Nov 2026)
 */
function formatIndoDate(dateStr, includeDay = true) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  const dayName = INDO_DAYS[d.getDay()];
  const monthName = INDO_MONTHS[d.getMonth()];
  if (includeDay) {
    return `${dayName}, ${d.getDate()} ${monthName} ${d.getFullYear()}`;
  }
  return `${d.getDate()} ${monthName} ${d.getFullYear()}`;
}

/**
 * Generates unique ID
 */
function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

class KasbonDB {
  constructor() {
    this.data = {
      persons: [],
      transactions: [],
      settings: {
        theme: 'light',
        autoThousands: false
      }
    };
    this.listeners = [];
    this.load();
  }

  // Subscribe to changes
  subscribe(fn) {
    if (typeof fn === 'function') {
      this.listeners.push(fn);
    }
  }

  notify() {
    for (const fn of this.listeners) {
      try {
        fn(this.data);
      } catch (e) {
        console.error('Listener error:', e);
      }
    }
  }

  // Load from localStorage
  load() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && Array.isArray(parsed.persons) && Array.isArray(parsed.transactions)) {
            this.data = {
              persons: parsed.persons,
              transactions: parsed.transactions,
              settings: Object.assign({ 
                theme: 'light',
                shopName: 'KasbonTracker',
                shopContact: ''
              }, parsed.settings || {})
            };
            return;
          }
        }
      }
    } catch (e) {
      console.error('Failed to load from localStorage:', e);
    }

    // Default seed if completely empty
    this.seedDefaultData();
  }

  // Save to localStorage
  save() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      }
      this.notify();
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  // Seed sample data matching PRD examples
  seedDefaultData() {
    const today = new Date();
    const todayWeek = getWeekInfo(today);

    this.data = {
      persons: [
        {
          id: 'p1',
          name: 'Mas Erik',
          phone: '081234567890',
          notes: 'Langganan rokok Dunhill & kopi',
          createdAt: new Date().toISOString()
        },
        {
          id: 'p2',
          name: 'Tania',
          phone: '',
          notes: 'Makan siang & snack',
          createdAt: new Date().toISOString()
        },
        {
          id: 'p3',
          name: 'Kang Awan',
          phone: '',
          notes: 'Uang titipan belanja harian',
          createdAt: new Date().toISOString()
        }
      ],
      transactions: [
        // Mas Erik: Senin: Gorengan (20k) + Dunhill (44k) + Teh Manis 5 (25k) = 89.000
        {
          id: 't1',
          personId: 'p1',
          date: '2026-11-02',
          day: 'Senin',
          description: 'Gorengan (20k) + Dunhill (44k) + Teh Manis 5 (25k)',
          amount: 89000,
          type: 'DEBT',
          weekNumber: 45,
          year: 2026,
          createdAt: '2026-11-02T08:30:00.000Z'
        },
        // Mas Erik: Selasa: Teh Tarik (15k) + Dunhill (88k) + Bubur (15k) = 118.000
        {
          id: 't2',
          personId: 'p1',
          date: '2026-11-03',
          day: 'Selasa',
          description: 'Teh Tarik (15k) + Dunhill 2 bks (88k) + Bubur (15k)',
          amount: 118000,
          type: 'DEBT',
          weekNumber: 45,
          year: 2026,
          createdAt: '2026-11-03T09:15:00.000Z'
        },
        // Mas Erik: Rabu: Kopi (15k) = 15.000 -> Total kasbon Erik = 222.000
        {
          id: 't3',
          personId: 'p1',
          date: '2026-11-04',
          day: 'Rabu',
          description: 'Kopi hitam & roti',
          amount: 15000,
          type: 'DEBT',
          weekNumber: 45,
          year: 2026,
          createdAt: '2026-11-04T07:45:00.000Z'
        },
        // Tania: 15rb + 15rb + 20rb + 22rb + 30rb + 25rb = 127.000 + 13.000 = 140.000
        {
          id: 't4',
          personId: 'p2',
          date: '2026-11-02',
          day: 'Senin',
          description: '15rb + 15rb + 20rb (Makan siang + es teh)',
          amount: 50000,
          type: 'DEBT',
          weekNumber: 45,
          year: 2026,
          createdAt: '2026-11-02T12:00:00.000Z'
        },
        {
          id: 't5',
          personId: 'p2',
          date: '2026-11-03',
          day: 'Selasa',
          description: '22rb + 30rb + 25rb + 13rb (Snack & lauk kantor)',
          amount: 90000,
          type: 'DEBT',
          weekNumber: 45,
          year: 2026,
          createdAt: '2026-11-03T13:30:00.000Z'
        },
        // Kang Awan: Kasbon awal 170rb, lalu bayar 97rb -> sisa 73.000
        {
          id: 't6',
          personId: 'p3',
          date: '2026-11-02',
          day: 'Senin',
          description: 'Kasbon belanja awal minggu',
          amount: 170000,
          type: 'DEBT',
          weekNumber: 45,
          year: 2026,
          createdAt: '2026-11-02T08:00:00.000Z'
        },
        {
          id: 't7',
          personId: 'p3',
          date: '2026-11-03',
          day: 'Selasa',
          description: 'Pembayaran harian (15rb x 5 + 22rb = 97rb)',
          amount: 97000,
          type: 'PAYMENT',
          weekNumber: 45,
          year: 2026,
          createdAt: '2026-11-03T16:00:00.000Z'
        }
      ],
      settings: {
        theme: 'light',
        shopName: 'Warung Berkah & Kasbon',
        shopContact: ''
      }
    };
    this.save();
  }

  // --- PERSON OPERATIONS ---

  getPersons() {
    return [...this.data.persons];
  }

  getPersonById(id) {
    return this.data.persons.find(p => p.id === id) || null;
  }

  addPerson(name, phone = '', notes = '') {
    const trimmedName = (name || '').trim();
    if (!trimmedName) throw new Error('Nama orang tidak boleh kosong');

    const newPerson = {
      id: generateId('p'),
      name: trimmedName,
      phone: (phone || '').trim(),
      notes: (notes || '').trim(),
      createdAt: new Date().toISOString()
    };

    this.data.persons.push(newPerson);
    this.save();
    return newPerson;
  }

  updatePerson(id, updates = {}) {
    const index = this.data.persons.findIndex(p => p.id === id);
    if (index === -1) throw new Error('Orang tidak ditemukan');

    this.data.persons[index] = {
      ...this.data.persons[index],
      ...updates,
      id // retain id
    };
    this.save();
    return this.data.persons[index];
  }

  deletePerson(id) {
    this.data.persons = this.data.persons.filter(p => p.id !== id);
    // Also delete associated transactions
    this.data.transactions = this.data.transactions.filter(t => t.personId !== id);
    this.save();
  }

  // --- TRANSACTION OPERATIONS ---

  getTransactions(filter = {}) {
    let txs = [...this.data.transactions];

    if (filter.personId) {
      txs = txs.filter(t => t.personId === filter.personId);
    }
    if (filter.weekNumber !== undefined && filter.year !== undefined) {
      txs = txs.filter(t => t.weekNumber === filter.weekNumber && t.year === filter.year);
    }
    if (filter.type) {
      txs = txs.filter(t => t.type === filter.type);
    }

    // Sort by date descending, then createdAt descending
    txs.sort((a, b) => {
      const cmpDate = b.date.localeCompare(a.date);
      if (cmpDate !== 0) return cmpDate;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

    return txs;
  }

  getTransactionById(id) {
    return this.data.transactions.find(t => t.id === id) || null;
  }

  addTransaction({ personId, date, description, amount, type = 'DEBT', rawInput = '' }) {
    if (!personId) throw new Error('Pilih nama orang');
    const person = this.getPersonById(personId);
    if (!person) throw new Error('Orang tidak terdaftar');

    const numAmount = Math.abs(parseInt(amount, 10) || 0);
    if (numAmount === 0) throw new Error('Nominal transaksi harus lebih dari 0');

    const txDate = date || new Date().toISOString().slice(0, 10);
    const dayName = getIndoDayName(txDate);
    const { weekNumber, year } = getWeekInfo(txDate);

    const validTypes = ['DEBT', 'PAYMENT', 'DEPOSIT'];
    const resolvedType = validTypes.includes(type) ? type : 'DEBT';
    let defaultDesc = 'Kasbon';
    if (resolvedType === 'PAYMENT') defaultDesc = 'Pembayaran Kasbon';
    else if (resolvedType === 'DEPOSIT') defaultDesc = 'Top Up Saldo Deposito';

    const newTx = {
      id: generateId('t'),
      personId,
      date: txDate,
      day: dayName,
      description: (description || '').trim() || defaultDesc,
      rawInput: rawInput || '',
      amount: numAmount,
      type: resolvedType,
      weekNumber,
      year,
      createdAt: new Date().toISOString()
    };

    this.data.transactions.push(newTx);
    this.save();
    return newTx;
  }

  updateTransaction(id, updates = {}) {
    const index = this.data.transactions.findIndex(t => t.id === id);
    if (index === -1) throw new Error('Transaksi tidak ditemukan');

    const current = this.data.transactions[index];
    const updated = { ...current, ...updates, id };

    if (updates.date && updates.date !== current.date) {
      updated.day = getIndoDayName(updates.date);
      const { weekNumber, year } = getWeekInfo(updates.date);
      updated.weekNumber = weekNumber;
      updated.year = year;
    }

    if (updates.amount !== undefined) {
      updated.amount = Math.abs(parseInt(updates.amount, 10) || 0);
    }

    this.data.transactions[index] = updated;
    this.save();
    return updated;
  }

  deleteTransaction(id) {
    this.data.transactions = this.data.transactions.filter(t => t.id !== id);
    this.save();
  }

  // --- LEDGER & SUMMARY CALCULATIONS ---

  getPersonBalance(personId) {
    const person = this.getPersonById(personId);
    if (!person) return null;

    const txs = this.getTransactions({ personId });
    let totalDebt = 0;
    let totalPaid = 0;
    let totalDeposit = 0;

    for (const t of txs) {
      if (t.type === 'DEBT') {
        totalDebt += t.amount;
      } else if (t.type === 'PAYMENT') {
        totalPaid += t.amount;
      } else if (t.type === 'DEPOSIT') {
        totalDeposit += t.amount;
      }
    }

    // Net balance: > 0 means debt (hutang), < 0 means deposit surplus
    const balance = totalDebt - (totalPaid + totalDeposit);
    let status = 'KOSONG'; // Empty / no transactions
    if (txs.length > 0) {
      if (balance > 0) status = 'BELUM_LUNAS';
      else if (balance < 0) status = 'DEPOSIT';
      else status = 'LUNAS';
    }

    return {
      person,
      totalDebt,
      totalPaid,
      totalDeposit,
      balance,
      debtAmount: balance > 0 ? balance : 0,
      depositSurplus: balance < 0 ? Math.abs(balance) : 0,
      status,
      transactionCount: txs.length,
      recentTransactions: txs.slice(0, 5)
    };
  }

  getAllPersonsLedger(filterStatus = 'ALL', searchQuery = '') {
    const q = (searchQuery || '').trim().toLowerCase();
    const result = [];

    for (const p of this.data.persons) {
      if (q && !p.name.toLowerCase().includes(q) && !(p.phone && p.phone.includes(q))) {
        continue;
      }

      const ledger = this.getPersonBalance(p.id);

      if (filterStatus === 'BELUM_LUNAS' && ledger.balance <= 0) continue;
      if (filterStatus === 'DEPOSIT' && ledger.balance >= 0) continue;
      if (filterStatus === 'LUNAS' && (ledger.balance !== 0 || ledger.transactionCount === 0)) continue;

      result.push(ledger);
    }

    // Sort: debtors first by highest remaining balance, then deposit holders, then alphabetical
    result.sort((a, b) => {
      if (b.balance !== a.balance) {
        return b.balance - a.balance;
      }
      return a.person.name.localeCompare(b.person.name);
    });

    return result;
  }

  getLeaderboard(sortBy = 'DEBT_DESC', searchQuery = '') {
    const q = (searchQuery || '').trim().toLowerCase();
    const list = [];

    for (const p of this.data.persons) {
      if (q && !p.name.toLowerCase().includes(q) && !(p.phone && p.phone.includes(q))) {
        continue;
      }

      const ledger = this.getPersonBalance(p.id);
      const totalInvolved = ledger.totalDebt + ledger.totalDeposit;
      const paymentRatio = totalInvolved > 0 
        ? Math.min(100, Math.round((ledger.totalPaid / totalInvolved) * 100)) 
        : (ledger.totalPaid > 0 ? 100 : 0);

      list.push({
        ...ledger,
        paymentRatio,
        totalInvolved
      });
    }

    if (sortBy === 'DEBT_DESC') {
      // Raja Kasbon: Saldo kasbon aktif tertinggi
      list.sort((a, b) => {
        if (b.debtAmount !== a.debtAmount) return b.debtAmount - a.debtAmount;
        return b.totalDebt - a.totalDebt;
      });
    } else if (sortBy === 'PAID_DESC') {
      // Top Pembayar: Total uang yang sudah dibayar terbanyak
      list.sort((a, b) => {
        if (b.totalPaid !== a.totalPaid) return b.totalPaid - a.totalPaid;
        return b.paymentRatio - a.paymentRatio;
      });
    } else if (sortBy === 'DEPOSIT_DESC') {
      // Sultan Deposito: Saldo deposito terbanyak
      list.sort((a, b) => {
        if (b.depositSurplus !== a.depositSurplus) return b.depositSurplus - a.depositSurplus;
        return b.totalDeposit - a.totalDeposit;
      });
    } else if (sortBy === 'TRANSACTIONS_DESC') {
      // Paling Sering: Frekuensi transaksi terbanyak
      list.sort((a, b) => {
        if (b.transactionCount !== a.transactionCount) return b.transactionCount - a.transactionCount;
        return b.totalDebt - a.totalDebt;
      });
    }

    return list;
  }

  getOverallSummary(weekNumber = null, year = null, month = null) {
    let grandTotalActiveDebt = 0;
    let grandTotalDeposit = 0;
    let grandTotalPaid = 0;
    let debtorCount = 0;
    let depositorCount = 0;

    for (const p of this.data.persons) {
      const bal = this.getPersonBalance(p.id);
      if (bal.balance > 0) {
        grandTotalActiveDebt += bal.balance;
        debtorCount++;
      } else if (bal.balance < 0) {
        grandTotalDeposit += Math.abs(bal.balance);
        depositorCount++;
      }
      grandTotalPaid += bal.totalPaid;
    }

    // Weekly metrics
    let weeklyNewDebt = 0;
    let weeklyPayment = 0;
    let weeklyDeposit = 0;

    if (weekNumber !== null && year !== null) {
      const weekTxs = this.getTransactions({ weekNumber, year });
      for (const t of weekTxs) {
        if (t.type === 'DEBT') weeklyNewDebt += t.amount;
        else if (t.type === 'PAYMENT') weeklyPayment += t.amount;
        else if (t.type === 'DEPOSIT') weeklyDeposit += t.amount;
      }
    }

    return {
      grandTotalActiveDebt,
      grandTotalDeposit,
      grandTotalPaid,
      debtorCount,
      depositorCount,
      weeklyNewDebt,
      weeklyPayment,
      weeklyDeposit,
      weeklyNet: weeklyNewDebt - (weeklyPayment + weeklyDeposit)
    };
  }

  getWeeklyReport(weekNumber = null, year = null) {
    if (!weekNumber || !year) {
      const cur = getWeekInfo(new Date());
      weekNumber = weekNumber || cur.weekNumber;
      year = year || cur.year;
    }
    const dateRange = getDateRangeOfWeek(weekNumber, year);
    const weekTxs = this.getTransactions({ weekNumber, year });

    let totalWeekDebt = 0;
    let totalWeekPayment = 0;
    let totalWeekDeposit = 0;

    // Group transactions by person
    const personMap = new Map();

    for (const t of weekTxs) {
      if (!personMap.has(t.personId)) {
        const person = this.getPersonById(t.personId);
        personMap.set(t.personId, {
          person: person || { id: t.personId, name: 'Tidak Diketahui' },
          transactions: [],
          totalDebt: 0,
          totalPaid: 0,
          totalDeposit: 0,
          net: 0,
          currentTotalBalance: this.getPersonBalance(t.personId)?.balance || 0
        });
      }

      const pEntry = personMap.get(t.personId);
      pEntry.transactions.push(t);
      if (t.type === 'DEBT') {
        pEntry.totalDebt += t.amount;
        totalWeekDebt += t.amount;
      } else if (t.type === 'PAYMENT') {
        pEntry.totalPaid += t.amount;
        totalWeekPayment += t.amount;
      } else if (t.type === 'DEPOSIT') {
        pEntry.totalDeposit += t.amount;
        totalWeekDeposit += t.amount;
      }
      pEntry.net = pEntry.totalDebt - (pEntry.totalPaid + pEntry.totalDeposit);
    }

    const personReports = Array.from(personMap.values());
    personReports.sort((a, b) => b.totalDebt - a.totalDebt);

    return {
      weekNumber,
      year,
      dateRange,
      totalWeekDebt,
      totalWeekPayment,
      totalWeekDeposit,
      netChange: totalWeekDebt - (totalWeekPayment + totalWeekDeposit),
      personReports
    };
  }

  getMonthlyReport(year = null, month = null) {
    if (!year || !month) {
      const now = new Date();
      year = year || now.getFullYear();
      month = month || (now.getMonth() + 1);
    }
    const mStr = String(month).padStart(2, '0');
    const prefix = `${year}-${mStr}`;
    const monthName = INDO_MONTHS[parseInt(mStr, 10) - 1] || '';

    const monthTxs = this.data.transactions.filter(t => t.date && t.date.startsWith(prefix));
    monthTxs.sort((a, b) => b.date.localeCompare(a.date));

    let totalMonthDebt = 0;
    let totalMonthPayment = 0;
    let totalMonthDeposit = 0;

    const personMap = new Map();

    for (const t of monthTxs) {
      if (!personMap.has(t.personId)) {
        const person = this.getPersonById(t.personId);
        personMap.set(t.personId, {
          person: person || { id: t.personId, name: 'Tidak Diketahui' },
          transactions: [],
          totalDebt: 0,
          totalPaid: 0,
          totalDeposit: 0,
          net: 0,
          currentTotalBalance: this.getPersonBalance(t.personId)?.balance || 0
        });
      }

      const pEntry = personMap.get(t.personId);
      pEntry.transactions.push(t);
      if (t.type === 'DEBT') {
        pEntry.totalDebt += t.amount;
        totalMonthDebt += t.amount;
      } else if (t.type === 'PAYMENT') {
        pEntry.totalPaid += t.amount;
        totalMonthPayment += t.amount;
      } else if (t.type === 'DEPOSIT') {
        pEntry.totalDeposit += t.amount;
        totalMonthDeposit += t.amount;
      }
      pEntry.net = pEntry.totalDebt - (pEntry.totalPaid + pEntry.totalDeposit);
    }

    const personReports = Array.from(personMap.values());
    personReports.sort((a, b) => b.totalDebt - a.totalDebt);

    return {
      year,
      month: parseInt(mStr, 10),
      monthName,
      monthLabel: `${monthName} ${year}`,
      totalMonthDebt,
      totalMonthPayment,
      totalMonthDeposit,
      netChange: totalMonthDebt - (totalMonthPayment + totalMonthDeposit),
      personReports
    };
  }

  // --- WHATSAPP MESSAGE GENERATOR ---

  generateWhatsAppText(personId, weekNumber = null, year = null, month = null) {
    const person = this.getPersonById(personId);
    if (!person) return '';

    const ledger = this.getPersonBalance(personId);
    let txs = [];

    let periodLabel = 'keseluruhan';
    if (month !== null && year !== null) {
      const mStr = String(month).padStart(2, '0');
      const prefix = `${year}-${mStr}`;
      const monthName = INDO_MONTHS[parseInt(mStr, 10) - 1] || '';
      periodLabel = `Bulan ${monthName} ${year}`;
      txs = this.data.transactions.filter(t => t.personId === personId && t.date && t.date.startsWith(prefix));
      txs.sort((a, b) => b.date.localeCompare(a.date));
    } else if (weekNumber !== null && year !== null) {
      const range = getDateRangeOfWeek(weekNumber, year);
      periodLabel = `Minggu ${weekNumber} (${range.formattedRange})`;
      txs = this.getTransactions({ personId, weekNumber, year });
    } else {
      txs = this.getTransactions({ personId });
    }

    const itemsSummary = txs
      .filter(t => t.type === 'DEBT')
      .map(t => `${t.day || ''}, ${t.date}: ${t.description} (+Rp ${Math.round(t.amount).toLocaleString('id-ID')})`)
      .join('\n• ');

    const paymentsSummary = txs
      .filter(t => t.type === 'PAYMENT' || t.type === 'DEPOSIT')
      .map(t => `${t.day || ''}, ${t.date} [${t.type === 'DEPOSIT' ? 'Deposito' : 'Bayar'}]: ${t.description} (-Rp ${Math.round(t.amount).toLocaleString('id-ID')})`)
      .join('\n• ');

    const formatRupiah = (val) => {
      if (typeof window !== 'undefined' && window.KasbonParser) {
        return window.KasbonParser.formatRupiah(val);
      }
      return `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;
    };

    const shopName = this.data.settings?.shopName ? ` dari *${this.data.settings.shopName}*` : '';
    let msg = `Halo ${person.name},\n`;
    msg += `Berikut rekap kasbon${shopName} untuk ${periodLabel}:\n\n`;

    if (itemsSummary) {
      msg += `📋 *Rincian Belanja Kasbon:*\n• ${itemsSummary}\n\n`;
    }

    if (paymentsSummary) {
      msg += `💳 *Rincian Pembayaran / Deposito:*\n• ${paymentsSummary}\n\n`;
    }

    if ((weekNumber !== null || month !== null) && year !== null) {
      const periodDebt = txs.filter(t => t.type === 'DEBT').reduce((sum, t) => sum + t.amount, 0);
      const periodPaid = txs.filter(t => t.type === 'PAYMENT').reduce((sum, t) => sum + t.amount, 0);
      const periodDeposit = txs.filter(t => t.type === 'DEPOSIT').reduce((sum, t) => sum + t.amount, 0);

      msg += `💵 *Total Belanja Periode Ini:* ${formatRupiah(periodDebt)}\n`;
      if (periodPaid > 0) {
        msg += `✅ *Sudah Dibayar Periode Ini:* ${formatRupiah(periodPaid)}\n`;
      }
      if (periodDeposit > 0) {
        msg += `🌟 *Top Up Deposito Periode Ini:* ${formatRupiah(periodDeposit)}\n`;
      }
      msg += '\n';
    }

    if (ledger.balance > 0) {
      msg += `💰 *SISA TOTAL TAGIHAN SAAT INI:* ${formatRupiah(ledger.balance)}\n\n`;
      msg += `Mohon konfirmasi dan pelunasannya ya. Terima kasih! 🙏`;
    } else if (ledger.balance < 0) {
      msg += `🌟 *SALDO DEPOSITO ANDA SAAT INI:* ${formatRupiah(Math.abs(ledger.balance))}\n`;
      msg += `(Saldo titipan tersedia untuk belanja kasbon berikutnya)\n\n`;
      msg += `Terima kasih banyak atas kerjasamanya! 🙏`;
    } else {
      msg += `✅ *STATUS SAAT INI:* LUNAS (Saldo Kasbon Rp 0)\n\n`;
      msg += `Terima kasih banyak! 🙏`;
    }

    return msg;
  }

  generateReceiptText(personId, weekNumber = null, year = null, month = null) {
    const person = this.getPersonById(personId);
    if (!person) return '';

    const ledger = this.getPersonBalance(personId);
    let txs = [];

    let periodLabel = 'Semua Periode';
    if (month !== null && year !== null) {
      const mStr = String(month).padStart(2, '0');
      const prefix = `${year}-${mStr}`;
      const monthName = INDO_MONTHS[parseInt(mStr, 10) - 1] || '';
      periodLabel = `Bulan ${monthName} ${year}`;
      txs = this.data.transactions.filter(t => t.personId === personId && t.date && t.date.startsWith(prefix));
      txs.sort((a, b) => b.date.localeCompare(a.date));
    } else if (weekNumber !== null && year !== null) {
      const range = getDateRangeOfWeek(weekNumber, year);
      periodLabel = `Minggu ${weekNumber} (${range.formattedRange})`;
      txs = this.getTransactions({ personId, weekNumber, year });
    } else {
      txs = this.getTransactions({ personId });
    }

    const shopName = this.data.settings?.shopName || 'KasbonTracker';
    const shopContact = this.data.settings?.shopContact || '';
    const formatRupiah = (val) => {
      if (typeof window !== 'undefined' && window.KasbonParser) {
        return window.KasbonParser.formatRupiah(val);
      }
      return `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;
    };

    const separator = '================================';
    let lines = [];
    lines.push(`*** ${shopName.toUpperCase()} ***`);
    if (shopContact) lines.push(`Kontak/WA: ${shopContact}`);
    lines.push(separator);
    lines.push(`Pelanggan : ${person.name}`);
    if (person.phone) lines.push(`No. WA    : ${person.phone}`);
    lines.push(`Periode   : ${periodLabel}`);
    lines.push(`Waktu Cetak: ${formatIndoDate(new Date().toISOString().slice(0, 10))}`);
    lines.push(separator);
    lines.push(`RINCIAN TRANSAKSI:`);

    let totalBeli = 0;
    let totalBayar = 0;
    let totalDepo = 0;

    for (const t of txs) {
      if (t.type === 'DEBT') {
        totalBeli += t.amount;
        lines.push(`${t.day || ''}, ${t.date} (+) [Kasbon]`);
      } else if (t.type === 'DEPOSIT') {
        totalDepo += t.amount;
        lines.push(`${t.day || ''}, ${t.date} (-) [Deposito]`);
      } else {
        totalBayar += t.amount;
        lines.push(`${t.day || ''}, ${t.date} (-) [Bayar]`);
      }
      lines.push(`  ${t.description}`);
      lines.push(`  = ${formatRupiah(t.amount)}`);
    }

    lines.push(separator);
    lines.push(`Total Kasbon Baru  : ${formatRupiah(totalBeli)}`);
    lines.push(`Total Pembayaran   : ${formatRupiah(totalBayar)}`);
    if (totalDepo > 0) {
      lines.push(`Total Deposito     : ${formatRupiah(totalDepo)}`);
    }
    lines.push(separator);

    if (ledger.balance > 0) {
      lines.push(`SISA TOTAL KASBON  : ${formatRupiah(ledger.balance)}`);
      lines.push(`STATUS             : BELUM LUNAS`);
    } else if (ledger.balance < 0) {
      lines.push(`SALDO DEPOSITO SISA: ${formatRupiah(Math.abs(ledger.balance))}`);
      lines.push(`STATUS             : ADA SALDO DEPOSITO`);
    } else {
      lines.push(`SISA TOTAL KASBON  : Rp 0`);
      lines.push(`STATUS             : LUNAS`);
    }

    lines.push(separator);
    lines.push(`Terima kasih banyak! 🙏`);

    return lines.join('\n');
  }

  generateWhatsAppUrl(personId, weekNumber = null, year = null, month = null) {
    const person = this.getPersonById(personId);
    if (!person) return '';

    const text = this.generateWhatsAppText(personId, weekNumber, year, month);
    const encodedText = encodeURIComponent(text);

    // If person has phone number, clean it to format 62xxx
    let phone = (person.phone || '').replace(/[^0-9]/g, '');
    if (phone.startsWith('0')) {
      phone = '62' + phone.substring(1);
    }

    if (phone) {
      return `https://wa.me/${phone}?text=${encodedText}`;
    }
    return `https://api.whatsapp.com/send?text=${encodedText}`;
  }

  // --- BACKUP & RESTORE & EXPORT ---

  exportCSV(weekNumber = null, year = null, month = null) {
    let txs = [];
    if (month !== null && year !== null) {
      const mStr = String(month).padStart(2, '0');
      const prefix = `${year}-${mStr}`;
      txs = this.data.transactions.filter(t => t.date && t.date.startsWith(prefix));
    } else if (weekNumber !== null && year !== null) {
      txs = this.getTransactions({ weekNumber, year });
    } else {
      txs = this.getTransactions();
    }

    const headers = ['ID Transaksi', 'Tanggal', 'Hari', 'Bulan', 'Minggu Ke', 'Tahun', 'Nama Kontak', 'Nomor WA', 'Tipe', 'Rincian / Item', 'Nominal (Rp)'];
    const rows = [headers];

    for (const t of txs) {
      const person = this.getPersonById(t.personId) || { name: 'Tidak Diketahui', phone: '' };
      const mNum = t.date ? t.date.slice(5, 7) : '';
      let typeLabel = 'KASBON';
      if (t.type === 'PAYMENT') typeLabel = 'PEMBAYARAN';
      else if (t.type === 'DEPOSIT') typeLabel = 'DEPOSITO';

      rows.push([
        t.id,
        t.date,
        t.day,
        mNum,
        t.weekNumber,
        t.year,
        `"${person.name.replace(/"/g, '""')}"`,
        `"${(person.phone || '').replace(/"/g, '""')}"`,
        typeLabel,
        `"${(t.description || '').replace(/"/g, '""')}"`,
        t.amount
      ]);
    }

    // Return with UTF-8 BOM so Microsoft Excel correctly parses UTF-8
    return '\uFEFF' + rows.map(r => r.join(',')).join('\r\n');
  }

  exportData() {
    return JSON.stringify(this.data, null, 2);
  }

  importData(jsonString) {
    try {
      const parsed = typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString;
      if (!parsed || !Array.isArray(parsed.persons) || !Array.isArray(parsed.transactions)) {
        throw new Error('Format data tidak sesuai. Pastikan file JSON cadangan valid.');
      }

      this.data = {
        persons: parsed.persons,
        transactions: parsed.transactions,
        settings: Object.assign({ theme: 'light' }, parsed.settings || {})
      };
      this.save();
      return true;
    } catch (e) {
      throw new Error(`Gagal impor data: ${e.message}`);
    }
  }

  resetAllData() {
    this.data = {
      persons: [],
      transactions: [],
      settings: {
        theme: 'light',
        shopName: 'Warung Berkah & Kasbon',
        shopContact: ''
      }
    };
    this.save();
  }
}

// Export for browser & node
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    KasbonDB,
    getWeekInfo,
    getDateRangeOfWeek,
    getIndoDayName,
    formatIndoDate,
    INDO_DAYS,
    INDO_MONTHS
  };
} else if (typeof window !== 'undefined') {
  window.KasbonDB = KasbonDB;
  window.KasbonDateUtils = {
    getWeekInfo,
    getDateRangeOfWeek,
    getIndoDayName,
    formatIndoDate,
    INDO_DAYS,
    INDO_MONTHS
  };
}
