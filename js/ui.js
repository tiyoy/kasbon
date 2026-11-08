/**
 * KasbonTracker - UI Controller & Component Renderer (ui.js)
 * Manages DOM updates, modals, tab switching, and interactive events.
 */

class KasbonUI {
  constructor(db, parser) {
    this.db = db;
    this.parser = parser;

    // UI state
    this.currentTab = 'tab-kasbon';
    this.statusFilter = 'ALL';
    this.searchQuery = '';
    this.detailTxFilter = 'ALL';
    this.rekapMode = 'WEEKLY'; // 'WEEKLY' | 'MONTHLY'

    // Selected period defaults to current date
    const now = new Date();
    const currentWeekInfo = window.KasbonDateUtils.getWeekInfo(now);
    this.selectedWeek = currentWeekInfo.weekNumber;
    this.selectedYear = currentWeekInfo.year;
    this.selectedMonth = now.getMonth() + 1; // 1-12

    // Active person in detail modal
    this.currentDetailPersonId = null;

    // Active confirm callback
    this.onConfirmCallback = null;

    // Ranking Tab State
    this.currentRankingSort = 'DEBT_DESC';
    this.rankingSearchQuery = '';

    this.initElements();
    this.bindEvents();
    this.applyTheme(this.db.data.settings?.theme || 'light');
    this.render();
  }

  initElements() {
    // Tabs & Navigation
    this.tabButtons = document.querySelectorAll('.nav-tab-btn');
    this.tabContents = document.querySelectorAll('.tab-content');

    // Center Action Button & Quick Action Sheet
    this.btnNavCenterAction = document.getElementById('btn-nav-center-action');
    this.modalNavActionSheet = document.getElementById('modal-nav-action-sheet');
    this.btnSheetAddKasbon = document.getElementById('btn-sheet-add-kasbon');
    this.btnSheetAddPayment = document.getElementById('btn-sheet-add-payment');
    this.btnSheetAddDeposit = document.getElementById('btn-sheet-add-deposit');
    this.btnSheetAddPerson = document.getElementById('btn-sheet-add-person');

    // Header elements
    this.headerPeriod = document.getElementById('header-period-indicator');
    this.headerDateText = document.getElementById('header-date-text');
    this.headerWeekBadge = document.getElementById('header-week-badge');
    this.headerShopTitle = document.getElementById('header-shop-title');
    this.badgeOfflineStatus = document.getElementById('badge-offline-status');
    this.btnThemeToggle = document.getElementById('btn-theme-toggle');
    this.themeIcon = document.getElementById('theme-toggle-icon');
    this.btnHelpParser = document.getElementById('btn-help-parser');
    this.btnInstallPWA = document.getElementById('btn-install-pWA') || document.getElementById('btn-install-pwa');

    // Home / Kasbon tab elements
    this.statTotalActive = document.getElementById('stat-total-active');
    this.statDepositInfo = document.getElementById('stat-deposit-info');
    this.statTotalPaid = document.getElementById('stat-total-paid');
    this.statDebtorCount = document.getElementById('stat-debtor-count');
    this.searchInput = document.getElementById('search-person-input');
    this.btnClearSearch = document.getElementById('btn-clear-search');
    this.filterButtons = document.querySelectorAll('.filter-btn');
    this.countAll = document.getElementById('count-all');
    this.countUnpaid = document.getElementById('count-unpaid');
    this.countDeposit = document.getElementById('count-deposit');
    this.countPaid = document.getElementById('count-paid');
    this.personsContainer = document.getElementById('persons-list-container');
    this.btnOpenAddKasbon = document.getElementById('btn-open-add-kasbon');
    this.btnOpenAddPerson = document.getElementById('btn-open-add-person');

    // Ranking Tab elements
    this.rankingSortButtons = document.querySelectorAll('.rank-sort-btn');
    this.searchRankingInput = document.getElementById('search-ranking-input');
    this.rankingPodiumContainer = document.getElementById('ranking-podium-container');
    this.rankingListContainer = document.getElementById('ranking-list-container');
    this.rankingListTitle = document.getElementById('ranking-list-title');
    this.rankingPeopleCount = document.getElementById('ranking-people-count');
    this.rankStatTopDebtor = document.getElementById('rank-stat-top-debtor');
    this.rankStatTopDebtVal = document.getElementById('rank-stat-top-debt-val');
    this.rankStatTopPayer = document.getElementById('rank-stat-top-payer');
    this.rankStatTopPaidVal = document.getElementById('rank-stat-top-paid-val');
    this.rankStatRecoveryRate = document.getElementById('rank-stat-recovery-rate');

    // Rekap tab elements (Weekly & Monthly)
    this.btnRekapModeWeekly = document.getElementById('rekap-mode-weekly');
    this.btnRekapModeMonthly = document.getElementById('rekap-mode-monthly');
    this.rekapWeekTitle = document.getElementById('rekap-week-title');
    this.rekapWeekRange = document.getElementById('rekap-week-range');
    this.rekapListContainer = document.getElementById('rekap-list-container');
    this.rekapPeopleCount = document.getElementById('rekap-people-count');
    this.statWeekDebt = document.getElementById('stat-week-debt');
    this.statWeekPayment = document.getElementById('stat-week-payment');
    this.statWeekNet = document.getElementById('stat-week-net');
    this.btnPrevWeek = document.getElementById('btn-prev-week');
    this.btnNextWeek = document.getElementById('btn-next-week');
    this.btnCurrentWeek = document.getElementById('btn-current-week');
    this.btnCurrentLabel = document.getElementById('btn-current-label');
    this.btnPrintRekap = document.getElementById('btn-print-rekap');
    this.btnCsvRekap = document.getElementById('btn-csv-rekap');
    this.weeklyDailyChart = document.getElementById('weekly-daily-chart');

    // Settings tab elements
    this.settingShopName = document.getElementById('setting-shop-name');
    this.settingShopContact = document.getElementById('setting-shop-contact');
    this.btnSaveShopSettings = document.getElementById('btn-save-shop-settings');
    this.btnExportJson = document.getElementById('btn-export-json');
    this.fileImportJson = document.getElementById('file-import-json');
    this.btnExportAllCsv = document.getElementById('btn-export-all-csv');
    this.btnSeedDemo = document.getElementById('btn-seed-demo');
    this.btnResetAll = document.getElementById('btn-reset-all');

    // Modal: Transaction (Kasbon, Bayar, Deposito)
    this.modalTransaction = document.getElementById('modal-transaction');
    this.formTransaction = document.getElementById('form-transaction');
    this.modalTxTitle = document.getElementById('modal-tx-title');
    this.txEditId = document.getElementById('tx-edit-id');
    this.txTypeDebt = document.getElementById('tx-type-debt');
    this.txTypePayment = document.getElementById('tx-type-payment');
    this.txTypeDeposit = document.getElementById('tx-type-deposit');
    this.txPersonSelect = document.getElementById('tx-person-select');
    this.btnQuickNewPerson = document.getElementById('btn-quick-new-person');
    this.txDateInput = document.getElementById('tx-date-input');
    this.txAmountInput = document.getElementById('tx-amount-input');
    this.txDescInput = document.getElementById('tx-desc-input');
    this.txParsedTotal = document.getElementById('tx-parsed-total');
    this.txParsedBadge = document.getElementById('tx-parsed-badge');
    this.btnMultiplyThousand = document.getElementById('btn-multiply-thousand');
    this.btnSampleParserPrompt = document.getElementById('btn-sample-parser-prompt');

    // Modal: Pelunasan
    this.modalPelunasan = document.getElementById('modal-pelunasan');
    this.formPelunasan = document.getElementById('form-pelunasan');
    this.pelunasanPersonId = document.getElementById('pelunasan-person-id');
    this.pelunasanPersonName = document.getElementById('pelunasan-person-name');
    this.pelunasanCurrentBalance = document.getElementById('pelunasan-current-balance');
    this.btnPayFull = document.getElementById('btn-pay-full');
    this.btnPayHalf = document.getElementById('btn-pay-half');
    this.pelunasanAmountInput = document.getElementById('pelunasan-amount-input');
    this.pelunasanAmountPreview = document.getElementById('pelunasan-amount-preview');
    this.pelunasanDateInput = document.getElementById('pelunasan-date-input');
    this.pelunasanNoteInput = document.getElementById('pelunasan-note-input');

    // Modal: Top Up Deposito Cepat
    this.modalDeposit = document.getElementById('modal-deposit');
    this.formDeposit = document.getElementById('form-deposit');
    this.depositPersonId = document.getElementById('deposit-person-id');
    this.depositPersonName = document.getElementById('deposit-person-name');
    this.depositCurrentBalance = document.getElementById('deposit-current-balance');
    this.depositAmountInput = document.getElementById('deposit-amount-input');
    this.depositAmountPreview = document.getElementById('deposit-amount-preview');
    this.depositDateInput = document.getElementById('deposit-date-input');
    this.depositNoteInput = document.getElementById('deposit-note-input');

    // Modal: Person
    this.modalPerson = document.getElementById('modal-person');
    this.formPerson = document.getElementById('form-person');
    this.modalPersonTitle = document.getElementById('modal-person-title');
    this.personEditId = document.getElementById('person-edit-id');
    this.personNameInput = document.getElementById('person-name-input');
    this.personPhoneInput = document.getElementById('person-phone-input');
    this.personNotesInput = document.getElementById('person-notes-input');

    // Modal: Person Detail
    this.modalPersonDetail = document.getElementById('modal-person-detail');
    this.detailAvatar = document.getElementById('detail-avatar');
    this.detailPersonName = document.getElementById('detail-person-name');
    this.detailPersonPhone = document.getElementById('detail-person-phone');
    this.detailBalanceValue = document.getElementById('detail-balance-value');
    this.detailDepositValue = document.getElementById('detail-deposit-value');
    this.detailPaidValue = document.getElementById('detail-paid-value');
    this.detailBtnEditPerson = document.getElementById('detail-btn-edit-person');
    this.detailBtnDeletePerson = document.getElementById('detail-btn-delete-person');
    this.detailBtnAddKasbon = document.getElementById('detail-btn-add-kasbon');
    this.detailBtnAddDeposit = document.getElementById('detail-btn-add-deposit');
    this.detailBtnPay = document.getElementById('detail-btn-pay');
    this.detailBtnReceipt = document.getElementById('detail-btn-receipt');
    this.detailBtnWa = document.getElementById('detail-btn-wa');
    this.detailFilterButtons = document.querySelectorAll('.detail-filter-btn');
    this.detailTxList = document.getElementById('detail-tx-list');

    // Modal: WA Share
    this.modalWaShare = document.getElementById('modal-wa-share');
    this.waPreviewText = document.getElementById('wa-preview-text');
    this.btnCopyWaText = document.getElementById('btn-copy-wa-text');
    this.btnOpenWaLink = document.getElementById('btn-open-wa-link');

    // Modal: Receipt
    this.modalReceipt = document.getElementById('modal-receipt');
    this.receiptTextPreview = document.getElementById('receipt-text-preview');
    this.btnCopyReceipt = document.getElementById('btn-copy-receipt');
    this.btnDownloadReceiptImg = document.getElementById('btn-download-receipt-img');
    this.btnPrintReceipt = document.getElementById('btn-print-receipt');

    // Modal: Confirm
    this.modalConfirm = document.getElementById('modal-confirm');
    this.confirmTitle = document.getElementById('confirm-title');
    this.confirmMessage = document.getElementById('confirm-message');
    this.btnConfirmYes = document.getElementById('btn-confirm-yes');

    // Active transaction type in form ('DEBT' | 'PAYMENT' | 'DEPOSIT')
    this.currentTxType = 'DEBT';
  }

  bindEvents() {
    // Database change listener
    this.db.subscribe(() => {
      this.render();
      if (this.currentDetailPersonId) {
        this.renderDetailModalContent(this.currentDetailPersonId);
      }
    });

    // Navigation Tabs
    this.tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.getAttribute('data-tab');
        this.switchTab(targetTab);
      });
    });

    // Close Modals
    document.querySelectorAll('.btn-close-modal').forEach(btn => {
      btn.addEventListener('click', () => this.closeAllModals());
    });

    // Close modal on backdrop click
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeAllModals();
      });
    });

    // Search bar
    this.searchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.btnClearSearch.classList.toggle('hidden', !this.searchQuery);
      this.renderHomeList();
    });

    this.btnClearSearch.addEventListener('click', () => {
      this.searchInput.value = '';
      this.searchQuery = '';
      this.btnClearSearch.classList.add('hidden');
      this.renderHomeList();
    });

    // Filter pills on Home tab
    this.filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.filterButtons.forEach(b => {
          b.classList.remove('active', 'bg-white', 'dark:bg-slate-700', 'shadow-xs', 'text-slate-700', 'dark:text-slate-300');
          b.classList.add('text-slate-600', 'dark:text-slate-400');
        });
        btn.classList.add('active', 'bg-white', 'dark:bg-slate-700', 'shadow-xs', 'text-slate-700', 'dark:text-slate-300');
        btn.classList.remove('text-slate-600', 'dark:text-slate-400');

        this.statusFilter = btn.getAttribute('data-filter');
        this.renderHomeList();
      });
    });

    // Center Action Button & Bottom Sheet Actions
    if (this.btnNavCenterAction) {
      this.btnNavCenterAction.addEventListener('click', (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        this.openActionSheet();
      });
    }

    if (this.btnSheetAddKasbon) {
      this.btnSheetAddKasbon.addEventListener('click', (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        this.closeAllModals();
        this.openTransactionModal('DEBT');
      });
    }

    if (this.btnSheetAddPayment) {
      this.btnSheetAddPayment.addEventListener('click', (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        this.closeAllModals();
        this.openTransactionModal('PAYMENT');
      });
    }

    if (this.btnSheetAddDeposit) {
      this.btnSheetAddDeposit.addEventListener('click', (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        this.closeAllModals();
        this.openTransactionModal('DEPOSIT');
      });
    }

    if (this.btnSheetAddPerson) {
      this.btnSheetAddPerson.addEventListener('click', (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        this.closeAllModals();
        this.openPersonModal();
      });
    }

    // Open Add Kasbon / Transaction (if present)
    if (this.btnOpenAddKasbon) {
      this.btnOpenAddKasbon.addEventListener('click', () => {
        this.openTransactionModal();
      });
    }

    // Open Add Person (if present)
    if (this.btnOpenAddPerson) {
      this.btnOpenAddPerson.addEventListener('click', () => {
        this.openPersonModal();
      });
    }

    // Ranking Sort Buttons
    this.rankingSortButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const sortType = btn.getAttribute('data-sort');
        this.currentRankingSort = sortType;
        this.rankingSortButtons.forEach(b => {
          const match = b === btn;
          b.classList.toggle('active', match);
          if (match) {
            b.classList.add('bg-blue-600', 'text-white');
            b.classList.remove('text-slate-600', 'dark:text-slate-300', 'hover:bg-slate-100', 'dark:hover:bg-slate-700');
          } else {
            b.classList.remove('bg-blue-600', 'text-white');
            b.classList.add('text-slate-600', 'dark:text-slate-300', 'hover:bg-slate-100', 'dark:hover:bg-slate-700');
          }
        });
        this.renderRankingTab();
      });
    });

    // Ranking Search Input
    if (this.searchRankingInput) {
      this.searchRankingInput.addEventListener('input', (e) => {
        this.rankingSearchQuery = e.target.value;
        this.renderRankingTab();
      });
    }

    // Quick Add Person from transaction modal
    this.btnQuickNewPerson.addEventListener('click', () => {
      this.openPersonModal();
    });

    // Transaction Type toggle in modal (Kasbon, Bayar, Deposito)
    this.txTypeDebt.addEventListener('click', () => this.setTxType('DEBT'));
    this.txTypePayment.addEventListener('click', () => this.setTxType('PAYMENT'));
    if (this.txTypeDeposit) {
      this.txTypeDeposit.addEventListener('click', () => this.setTxType('DEPOSIT'));
    }

    // Real-Time Smart Parser in Transaction Input
    this.txAmountInput.addEventListener('input', () => {
      this.handleSmartAmountInput();
    });

    // Preset nominal buttons (+5k, +10k, +20k, +50k, +100k)
    document.querySelectorAll('.preset-chip[data-preset]').forEach(chip => {
      chip.addEventListener('click', () => {
        const val = parseInt(chip.getAttribute('data-preset'), 10);
        this.appendPresetAmount(val);
      });
    });

    // Multiply by 1000 button
    this.btnMultiplyThousand.addEventListener('click', () => {
      this.multiplyAmountByThousand();
    });

    // Help / Parser Prompt Guide
    this.btnHelpParser.addEventListener('click', () => {
      this.switchTab('tab-pengaturan');
    });

    this.btnSampleParserPrompt.addEventListener('click', () => {
      const examples = [
        '15rb + 15rb + 20rb + 22rb + 30rb + 25rb',
        '15k + 162k + 22k + 17k + 8k - 100k',
        '170rb - (15rb x 5) - 22rb',
        'Gorengan 20rb + Dunhill 44rb',
        '1.5jt - 500k'
      ];
      const randomEx = examples[Math.floor(Math.random() * examples.length)];
      this.txAmountInput.value = randomEx;
      this.handleSmartAmountInput();
    });

    // Submit Transaction
    this.formTransaction.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmitTransaction();
    });

    // Pelunasan Amount Input Real-time
    this.pelunasanAmountInput.addEventListener('input', () => {
      const val = this.pelunasanAmountInput.value;
      const parsed = this.parser.parseKasbonExpression(val);
      this.pelunasanAmountPreview.textContent = this.parser.formatRupiah(parsed);
    });

    // Pelunasan 1-Click Pay Full
    this.btnPayFull.addEventListener('click', () => {
      const personId = this.pelunasanPersonId.value;
      const ledger = this.db.getPersonBalance(personId);
      if (ledger && ledger.balance > 0) {
        this.pelunasanAmountInput.value = ledger.balance.toString();
        this.pelunasanAmountPreview.textContent = this.parser.formatRupiah(ledger.balance);
      }
    });

    // Pelunasan Pay 50%
    if (this.btnPayHalf) {
      this.btnPayHalf.addEventListener('click', () => {
        const personId = this.pelunasanPersonId.value;
        const ledger = this.db.getPersonBalance(personId);
        if (ledger && ledger.balance > 0) {
          const half = Math.round(ledger.balance / 2);
          this.pelunasanAmountInput.value = half.toString();
          this.pelunasanAmountPreview.textContent = this.parser.formatRupiah(half);
        }
      });
    }

    // Pelunasan quick nominal chips
    document.querySelectorAll('.pay-preset-chip[data-pay-preset]').forEach(chip => {
      chip.addEventListener('click', () => {
        const presetVal = parseInt(chip.getAttribute('data-pay-preset'), 10);
        const currentVal = this.parser.parseKasbonExpression(this.pelunasanAmountInput.value) || 0;
        const newVal = currentVal + presetVal;
        this.pelunasanAmountInput.value = newVal.toString();
        this.pelunasanAmountPreview.textContent = this.parser.formatRupiah(newVal);
      });
    });

    // Submit Pelunasan
    this.formPelunasan.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmitPelunasan();
    });

    // Deposito Amount Input Real-time
    if (this.depositAmountInput) {
      this.depositAmountInput.addEventListener('input', () => {
        const val = this.depositAmountInput.value;
        const parsed = this.parser.parseKasbonExpression(val);
        this.depositAmountPreview.textContent = this.parser.formatRupiah(parsed);
      });
    }

    // Deposito quick chips
    document.querySelectorAll('.depo-preset-chip[data-depo-preset]').forEach(chip => {
      chip.addEventListener('click', () => {
        const presetVal = parseInt(chip.getAttribute('data-depo-preset'), 10);
        const currentVal = this.parser.parseKasbonExpression(this.depositAmountInput.value) || 0;
        const newVal = currentVal + presetVal;
        this.depositAmountInput.value = newVal.toString();
        this.depositAmountPreview.textContent = this.parser.formatRupiah(newVal);
      });
    });

    // Submit Deposito
    if (this.formDeposit) {
      this.formDeposit.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSubmitDeposit();
      });
    }

    // Submit Person
    this.formPerson.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmitPerson();
    });

    // Detail Modal Actions
    this.detailBtnEditPerson.addEventListener('click', () => {
      if (this.currentDetailPersonId) {
        const p = this.db.getPersonById(this.currentDetailPersonId);
        this.closeAllModals();
        this.openPersonModal(p);
      }
    });

    if (this.detailBtnDeletePerson) {
      this.detailBtnDeletePerson.addEventListener('click', () => {
        if (!this.currentDetailPersonId) return;
        const p = this.db.getPersonById(this.currentDetailPersonId);
        if (!p) return;

        this.openConfirmModal(
          `Hapus Kontak ${p.name}?`,
          `Apakah Anda yakin ingin menghapus kontak "${p.name}" beserta seluruh riwayat kasbonnya? Tindakan ini tidak dapat dibatalkan.`,
          () => {
            this.db.deletePerson(p.id);
            this.currentDetailPersonId = null;
            this.closeAllModals();
            this.showToast(`Kontak ${p.name} berhasil dihapus`, 'info');
          }
        );
      });
    }

    this.detailBtnAddKasbon.addEventListener('click', () => {
      if (this.currentDetailPersonId) {
        const pId = this.currentDetailPersonId;
        this.closeAllModals();
        this.openTransactionModal({ personId: pId, type: 'DEBT' });
      }
    });

    if (this.detailBtnAddDeposit) {
      this.detailBtnAddDeposit.addEventListener('click', () => {
        if (this.currentDetailPersonId) {
          const pId = this.currentDetailPersonId;
          this.closeAllModals();
          this.openDepositModal(pId);
        }
      });
    }

    this.detailBtnPay.addEventListener('click', () => {
      if (this.currentDetailPersonId) {
        const pId = this.currentDetailPersonId;
        this.closeAllModals();
        this.openPelunasanModal(pId);
      }
    });

    if (this.detailBtnReceipt) {
      this.detailBtnReceipt.addEventListener('click', () => {
        if (this.currentDetailPersonId) {
          const period = this.rekapMode === 'MONTHLY' 
            ? { month: this.selectedMonth, year: this.selectedYear } 
            : { weekNumber: this.selectedWeek, year: this.selectedYear };
          this.openReceiptModal(this.currentDetailPersonId, period);
        }
      });
    }

    this.detailBtnWa.addEventListener('click', () => {
      if (this.currentDetailPersonId) {
        const period = this.rekapMode === 'MONTHLY' 
          ? { month: this.selectedMonth, year: this.selectedYear } 
          : { weekNumber: this.selectedWeek, year: this.selectedYear };
        this.openWaShareModal(this.currentDetailPersonId, period);
      }
    });

    // Detail modal transaction filters (Semua, Kasbon, Bayar, Deposito)
    this.detailFilterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.detailFilterButtons.forEach(b => {
          b.classList.remove('active', 'bg-white', 'dark:bg-slate-700', 'shadow-xs', 'text-slate-700', 'dark:text-slate-200');
          b.classList.add('text-slate-500');
        });
        btn.classList.add('active', 'bg-white', 'dark:bg-slate-700', 'shadow-xs', 'text-slate-700', 'dark:text-slate-200');
        btn.classList.remove('text-slate-500');

        this.detailTxFilter = btn.getAttribute('data-detail-filter') || 'ALL';
        if (this.currentDetailPersonId) {
          this.renderDetailModalContent(this.currentDetailPersonId);
        }
      });
    });

    // Rekap Mode Switcher (Mingguan vs Bulanan)
    if (this.btnRekapModeWeekly) {
      this.btnRekapModeWeekly.addEventListener('click', () => {
        this.rekapMode = 'WEEKLY';
        this.btnRekapModeWeekly.classList.add('active', 'bg-white', 'dark:bg-slate-700', 'text-blue-600', 'dark:text-blue-400', 'shadow-xs');
        this.btnRekapModeWeekly.classList.remove('text-slate-500');
        this.btnRekapModeMonthly.classList.remove('active', 'bg-white', 'dark:bg-slate-700', 'text-blue-600', 'dark:text-blue-400', 'shadow-xs');
        this.btnRekapModeMonthly.classList.add('text-slate-500');
        if (this.btnCurrentLabel) this.btnCurrentLabel.textContent = 'Minggu Ini';
        this.renderRekapTab();
      });
    }

    if (this.btnRekapModeMonthly) {
      this.btnRekapModeMonthly.addEventListener('click', () => {
        this.rekapMode = 'MONTHLY';
        this.btnRekapModeMonthly.classList.add('active', 'bg-white', 'dark:bg-slate-700', 'text-blue-600', 'dark:text-blue-400', 'shadow-xs');
        this.btnRekapModeMonthly.classList.remove('text-slate-500');
        this.btnRekapModeWeekly.classList.remove('active', 'bg-white', 'dark:bg-slate-700', 'text-blue-600', 'dark:text-blue-400', 'shadow-xs');
        this.btnRekapModeWeekly.classList.add('text-slate-500');
        if (this.btnCurrentLabel) this.btnCurrentLabel.textContent = 'Bulan Ini';
        this.renderRekapTab();
      });
    }

    // Weekly/Monthly Stepper
    this.btnPrevWeek.addEventListener('click', () => {
      if (this.rekapMode === 'MONTHLY') this.changeMonth(-1);
      else this.changeWeek(-1);
    });

    this.btnNextWeek.addEventListener('click', () => {
      if (this.rekapMode === 'MONTHLY') this.changeMonth(1);
      else this.changeWeek(1);
    });

    this.btnCurrentWeek.addEventListener('click', () => {
      const now = new Date();
      const nowInfo = window.KasbonDateUtils.getWeekInfo(now);
      this.selectedWeek = nowInfo.weekNumber;
      this.selectedYear = nowInfo.year;
      this.selectedMonth = now.getMonth() + 1;
      this.renderRekapTab();
    });

    this.btnPrintRekap.addEventListener('click', () => {
      window.print();
    });

    // CSV Rekap Export
    if (this.btnCsvRekap) {
      this.btnCsvRekap.addEventListener('click', () => {
        if (this.rekapMode === 'MONTHLY') {
          this.handleExportCSV(null, this.selectedYear, this.selectedMonth);
        } else {
          this.handleExportCSV(this.selectedWeek, this.selectedYear, null);
        }
      });
    }

    // CSV All Export
    if (this.btnExportAllCsv) {
      this.btnExportAllCsv.addEventListener('click', () => {
        this.handleExportCSV(null, null, null);
      });
    }

    // WA Share Modal Copy & Open
    this.btnCopyWaText.addEventListener('click', () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(this.waPreviewText.value)
          .then(() => this.showToast('Teks rekap berhasil disalin!', 'success'))
          .catch(() => this.showToast('Gagal menyalin teks', 'danger'));
      }
    });

    // Receipt Modal Copy, Download Image, & Print
    if (this.btnCopyReceipt) {
      this.btnCopyReceipt.addEventListener('click', () => {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(this.receiptTextPreview.textContent)
            .then(() => this.showToast('Teks nota berhasil disalin ke clipboard!', 'success'));
        }
      });
    }

    if (this.btnDownloadReceiptImg) {
      this.btnDownloadReceiptImg.addEventListener('click', () => {
        if (this.currentDetailPersonId) {
          this.downloadReceiptImage(this.currentDetailPersonId);
        }
      });
    }

    if (this.btnPrintReceipt) {
      this.btnPrintReceipt.addEventListener('click', () => {
        window.print();
      });
    }

    // Save Shop Profile Settings
    if (this.btnSaveShopSettings) {
      this.btnSaveShopSettings.addEventListener('click', () => {
        const name = (this.settingShopName.value || '').trim() || 'KasbonTracker';
        const contact = (this.settingShopContact.value || '').trim();
        this.db.data.settings.shopName = name;
        this.db.data.settings.shopContact = contact;
        this.db.save();
        this.renderHeader();
        this.showToast('Profil usaha berhasil disimpan!', 'success');
      });
    }

    // Theme Toggle
    this.btnThemeToggle.addEventListener('click', () => {
      const isDark = document.documentElement.classList.contains('dark');
      const newTheme = isDark ? 'light' : 'dark';
      this.applyTheme(newTheme);
      this.db.data.settings.theme = newTheme;
      this.db.save();
    });

    // Backup & Restore
    this.btnExportJson.addEventListener('click', () => {
      this.handleExportBackup();
    });

    this.fileImportJson.addEventListener('change', (e) => {
      this.handleImportBackup(e);
    });

    this.btnSeedDemo.addEventListener('click', () => {
      this.openConfirmModal(
        'Muat Data Contoh?',
        'Data contoh dari PRD (Mas Erik, Tania, Kang Awan) akan dimuat ke sistem.',
        () => {
          this.db.seedDefaultData();
          this.showToast('Data contoh berhasil dimuat!', 'success');
        }
      );
    });

    this.btnResetAll.addEventListener('click', () => {
      this.openConfirmModal(
        'Hapus Semua Data?',
        'Semua daftar kontak dan riwayat kasbon akan dihapus permanen dari browser.',
        () => {
          this.db.resetAllData();
          this.showToast('Semua data berhasil dibersihkan', 'info');
        }
      );
    });

    // Confirm Modal Yes
    this.btnConfirmYes.addEventListener('click', () => {
      if (typeof this.onConfirmCallback === 'function') {
        this.onConfirmCallback();
      }
      this.closeAllModals();
    });
  }

  // --- THEME ---

  applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      this.themeIcon.className = 'fa-solid fa-sun text-amber-400 text-lg';
    } else {
      document.documentElement.classList.remove('dark');
      this.themeIcon.className = 'fa-solid fa-moon text-slate-600 dark:text-slate-300 text-lg';
    }
  }

  // --- TAB NAVIGATION ---

  switchTab(tabId) {
    this.currentTab = tabId;

    this.tabContents.forEach(tab => {
      tab.classList.toggle('active', tab.id === tabId);
    });

    this.tabButtons.forEach(btn => {
      const match = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', match);
      if (match) {
        btn.classList.add('text-blue-600', 'dark:text-blue-400');
        btn.classList.remove('text-slate-400', 'dark:text-slate-500');
      } else {
        btn.classList.remove('text-blue-600', 'dark:text-blue-400');
        btn.classList.add('text-slate-400', 'dark:text-slate-500');
      }
    });

    if (tabId === 'tab-rekap') {
      this.renderRekapTab();
    } else if (tabId === 'tab-ranking') {
      this.renderRankingTab();
    } else if (tabId === 'tab-pengaturan') {
      this.renderSettings();
    }
  }

  changeWeek(delta) {
    this.selectedWeek += delta;
    if (this.selectedWeek < 1) {
      this.selectedYear -= 1;
      this.selectedWeek = 52;
    } else if (this.selectedWeek > 52) {
      this.selectedYear += 1;
      this.selectedWeek = 1;
    }
    this.renderRekapTab();
  }

  changeMonth(delta) {
    this.selectedMonth += delta;
    if (this.selectedMonth < 1) {
      this.selectedYear -= 1;
      this.selectedMonth = 12;
    } else if (this.selectedMonth > 12) {
      this.selectedYear += 1;
      this.selectedMonth = 1;
    }
    this.renderRekapTab();
  }

  // --- RENDERING ---

  render() {
    this.renderHeader();
    this.renderHomeStats();
    this.renderHomeList();
    if (this.currentTab === 'tab-rekap') {
      this.renderRekapTab();
    } else if (this.currentTab === 'tab-ranking') {
      this.renderRankingTab();
    } else if (this.currentTab === 'tab-pengaturan') {
      this.renderSettings();
    }
    this.updatePersonSelectOptions();
  }

  renderHeader() {
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const dayName = window.KasbonDateUtils.getIndoDayName(todayStr);
    const formattedDate = window.KasbonDateUtils.formatIndoDate(todayStr, false);
    const todayWeek = window.KasbonDateUtils.getWeekInfo(today);

    // Dynamic current Indonesian date
    if (this.headerDateText) {
      this.headerDateText.textContent = `${dayName}, ${formattedDate}`;
    }
    if (this.headerWeekBadge) {
      this.headerWeekBadge.textContent = `Minggu ${todayWeek.weekNumber}`;
    }
    if (this.headerShopTitle) {
      this.headerShopTitle.textContent = this.db.data.settings?.shopName || 'KasbonTracker';
    }
  }

  renderSettings() {
    if (this.settingShopName) {
      this.settingShopName.value = this.db.data.settings?.shopName || 'Warung Berkah & Kasbon';
    }
    if (this.settingShopContact) {
      this.settingShopContact.value = this.db.data.settings?.shopContact || '';
    }
  }

  renderHomeStats() {
    const summary = this.db.getOverallSummary();
    this.statTotalActive.textContent = this.parser.formatRupiah(summary.grandTotalActiveDebt);
    this.statTotalPaid.textContent = this.parser.formatRupiah(summary.grandTotalPaid);
    this.statDebtorCount.textContent = `${summary.debtorCount} orang`;

    if (this.statDepositInfo) {
      this.statDepositInfo.textContent = `Depo: ${this.parser.formatRupiah(summary.grandTotalDeposit)}`;
    }

    // Counts for tabs
    const allPersons = this.db.getPersons();
    let unpaid = 0;
    let depositCount = 0;
    let paid = 0;

    for (const p of allPersons) {
      const bal = this.db.getPersonBalance(p.id);
      if (bal.balance > 0) unpaid++;
      else if (bal.balance < 0) depositCount++;
      else if (bal.balance === 0 && bal.transactionCount > 0) paid++;
    }

    this.countAll.textContent = allPersons.length;
    this.countUnpaid.textContent = unpaid;
    if (this.countDeposit) this.countDeposit.textContent = depositCount;
    this.countPaid.textContent = paid;
  }

  renderHomeList() {
    const ledgers = this.db.getAllPersonsLedger(this.statusFilter, this.searchQuery);
    this.personsContainer.innerHTML = '';

    if (ledgers.length === 0) {
      this.personsContainer.innerHTML = `
        <div class="py-12 px-4 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
          <div class="w-14 h-14 mx-auto rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center text-2xl mb-3">
            <i class="fa-solid fa-users-viewfinder"></i>
          </div>
          <h4 class="font-bold text-slate-800 dark:text-slate-200 text-sm">Belum Ada Kontak / Kasbon</h4>
          <p class="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs mx-auto">
            ${this.searchQuery ? 'Tidak ada kontak yang cocok dengan filter atau pencarian Anda.' : 'Mulai catat kasbon pertama Anda atau muat data contoh.'}
          </p>
          <div class="mt-4 flex items-center justify-center gap-2">
            <button onclick="window.kasbonApp.ui.openPersonModal()" class="text-xs font-semibold px-3 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition">
              + Tambah Kontak
            </button>
            <button onclick="window.kasbonApp.ui.db.seedDefaultData()" class="text-xs font-semibold px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition">
              Muat Data Contoh
            </button>
          </div>
        </div>
      `;
      return;
    }

    for (const item of ledgers) {
      const card = this.createPersonCard(item);
      this.personsContainer.appendChild(card);
    }
  }

  createPersonCard(item) {
    const { person, balance, status, recentTransactions } = item;
    const card = document.createElement('div');
    card.className = 'kasbon-card bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 rounded-2xl p-4 shadow-xs space-y-3';

    // Status Badge & Amount
    const isUnpaid = balance > 0;
    const isDeposit = balance < 0;

    let badgeColor = '';
    let statusLabel = '';
    let amountColor = '';
    let amountDisplay = '';

    if (isUnpaid) {
      badgeColor = 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60';
      statusLabel = 'Belum Lunas';
      amountColor = 'text-rose-600 dark:text-rose-400';
      amountDisplay = this.parser.formatRupiah(balance);
    } else if (isDeposit) {
      badgeColor = 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800';
      statusLabel = 'Ada Deposito';
      amountColor = 'text-teal-600 dark:text-teal-400';
      amountDisplay = `+${this.parser.formatRupiah(Math.abs(balance))}`;
    } else {
      badgeColor = item.transactionCount > 0 
        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60' 
        : 'bg-slate-100 dark:bg-slate-750 text-slate-500 border-slate-200 dark:border-slate-700';
      statusLabel = item.transactionCount > 0 ? 'Lunas' : 'Belum Ada Transaksi';
      amountColor = 'text-emerald-600 dark:text-emerald-400';
      amountDisplay = 'Rp 0';
    }

    // Recent items lines preview
    let previewLines = '';
    if (recentTransactions.length > 0) {
      previewLines = recentTransactions.slice(0, 2).map(tx => {
        let typeIcon = '';
        if (tx.type === 'DEBT') typeIcon = '<span class="text-rose-500 font-bold">•</span>';
        else if (tx.type === 'DEPOSIT') typeIcon = '<span class="text-teal-500 font-bold">★</span>';
        else typeIcon = '<span class="text-emerald-500 font-bold">✓</span>';

        return `
          <div class="text-xs text-slate-600 dark:text-slate-300 truncate">
            ${typeIcon} <span class="font-medium text-slate-700 dark:text-slate-200">${tx.day || 'Hari'}:</span> ${tx.description}
          </div>
        `;
      }).join('');
    } else {
      previewLines = `<div class="text-xs text-slate-400 italic">Belum ada riwayat transaksi tercatat</div>`;
    }

    const initial = person.name.charAt(0).toUpperCase();

    card.innerHTML = `
      <div class="flex items-start justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-tr ${isDeposit ? 'from-teal-500 to-emerald-600' : 'from-blue-500 to-indigo-600'} text-white font-bold text-sm flex items-center justify-center shadow-xs">
            ${initial}
          </div>
          <div>
            <h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
              ${person.name}
              ${person.phone ? `<span class="text-[11px] font-normal text-slate-400 dark:text-slate-500"><i class="fa-brands fa-whatsapp text-emerald-500"></i> ${person.phone}</span>` : ''}
            </h3>
            <span class="inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badgeColor}">
              ${statusLabel}
            </span>
          </div>
        </div>

        <div class="text-right">
          <div class="text-base font-black ${amountColor}">
            ${amountDisplay}
          </div>
          <span class="text-[10px] text-slate-400">${item.transactionCount} transaksi</span>
        </div>
      </div>

      <!-- Preview Daily Activities -->
      <div class="bg-slate-50 dark:bg-slate-750/70 rounded-xl p-2.5 space-y-1 border border-slate-100 dark:border-slate-700/50">
        ${previewLines}
      </div>

      <!-- Actions Toolbar -->
      <div class="pt-1 flex items-center gap-1.5 border-t border-slate-100 dark:border-slate-750">
        <button class="btn-card-kasbon flex-1 py-1.5 px-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 hover:bg-blue-100 text-xs font-semibold flex items-center justify-center gap-1 transition">
          <i class="fa-solid fa-plus text-[10px]"></i>
          <span>Kasbon</span>
        </button>

        <button class="btn-card-depo flex-1 py-1.5 px-2 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-xs font-semibold flex items-center justify-center gap-1 transition" title="Isi Saldo Deposito">
          <i class="fa-solid fa-piggy-bank text-[10px]"></i>
          <span>Depo</span>
        </button>

        <button class="btn-card-pay flex-1 py-1.5 px-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-semibold flex items-center justify-center gap-1 transition">
          <i class="fa-solid fa-hand-holding-dollar text-[10px]"></i>
          <span>Bayar</span>
        </button>

        <button class="btn-card-detail w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 flex items-center justify-center text-xs transition" title="Lihat Riwayat Lengkap">
          <i class="fa-solid fa-list-ul"></i>
        </button>

        <button class="btn-card-wa w-8 h-8 rounded-lg bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200 flex items-center justify-center text-xs transition" title="Kirim Tagihan WhatsApp">
          <i class="fa-brands fa-whatsapp"></i>
        </button>
      </div>
    `;

    // Attach card action listeners
    card.querySelector('.btn-card-kasbon').addEventListener('click', () => {
      this.openTransactionModal({ personId: person.id, type: 'DEBT' });
    });

    card.querySelector('.btn-card-depo').addEventListener('click', () => {
      this.openDepositModal(person.id);
    });

    card.querySelector('.btn-card-pay').addEventListener('click', () => {
      this.openPelunasanModal(person.id);
    });

    card.querySelector('.btn-card-detail').addEventListener('click', () => {
      this.openPersonDetailModal(person.id);
    });

    card.querySelector('.btn-card-wa').addEventListener('click', () => {
      const period = this.rekapMode === 'MONTHLY' 
        ? { month: this.selectedMonth, year: this.selectedYear } 
        : { weekNumber: this.selectedWeek, year: this.selectedYear };
      this.openWaShareModal(person.id, period);
    });

    return card;
  }

  // --- REKAP TAB (WEEKLY & MONTHLY) ---

  renderRekapTab() {
    if (this.rekapMode === 'MONTHLY') {
      this.renderMonthlyRekap();
    } else {
      this.renderWeeklyRekap();
    }
  }

  renderWeeklyRekap() {
    const report = this.db.getWeeklyReport(this.selectedWeek, this.selectedYear);

    this.rekapWeekTitle.textContent = `Minggu ${report.weekNumber} (${report.year})`;
    this.rekapWeekRange.textContent = report.dateRange.formattedRange;

    this.statWeekDebt.textContent = this.parser.formatRupiah(report.totalWeekDebt);
    this.statWeekPayment.textContent = this.parser.formatRupiah(report.totalWeekPayment);
    this.statWeekNet.textContent = this.parser.formatRupiah(report.netChange);

    this.rekapPeopleCount.textContent = `${report.personReports.length} orang`;
    this.rekapListContainer.innerHTML = '';

    // Render Weekly 7-Day Chart
    this.renderWeeklyChart(report);

    if (report.personReports.length === 0) {
      this.rekapListContainer.innerHTML = `
        <div class="py-10 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
          <div class="w-12 h-12 mx-auto rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 flex items-center justify-center text-xl mb-2">
            <i class="fa-solid fa-calendar-xmark"></i>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400">Tidak ada transaksi kasbon atau pelunasan di minggu ini.</p>
        </div>
      `;
      return;
    }

    for (const pRep of report.personReports) {
      const card = this.createRekapCard(pRep, 'WEEKLY');
      this.rekapListContainer.appendChild(card);
    }
  }

  renderMonthlyRekap() {
    const report = this.db.getMonthlyReport(this.selectedYear, this.selectedMonth);

    this.rekapWeekTitle.textContent = `Rekap Bulan ${report.monthLabel}`;
    this.rekapWeekRange.textContent = `1 - ${new Date(report.year, report.month, 0).getDate()} ${report.monthName} ${report.year}`;

    this.statWeekDebt.textContent = this.parser.formatRupiah(report.totalMonthDebt);
    this.statWeekPayment.textContent = this.parser.formatRupiah(report.totalMonthPayment);
    this.statWeekNet.textContent = this.parser.formatRupiah(report.netChange);

    this.rekapPeopleCount.textContent = `${report.personReports.length} orang`;
    this.rekapListContainer.innerHTML = '';

    // Render Monthly Day Chart
    this.renderMonthlyChart(report);

    if (report.personReports.length === 0) {
      this.rekapListContainer.innerHTML = `
        <div class="py-10 text-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
          <div class="w-12 h-12 mx-auto rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 flex items-center justify-center text-xl mb-2">
            <i class="fa-solid fa-calendar-xmark"></i>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400">Tidak ada transaksi kasbon pada bulan ${report.monthLabel}.</p>
        </div>
      `;
      return;
    }

    for (const pRep of report.personReports) {
      const card = this.createRekapCard(pRep, 'MONTHLY');
      this.rekapListContainer.appendChild(card);
    }
  }

  createRekapCard(pRep, mode) {
    const card = document.createElement('div');
    card.className = 'kasbon-card bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs space-y-3';

    // Daily transactions details
    const txLines = pRep.transactions.map(t => {
      let isDebt = t.type === 'DEBT';
      let isDepo = t.type === 'DEPOSIT';
      let colorClass = isDebt ? 'text-rose-600 dark:text-rose-400' : (isDepo ? 'text-teal-600 dark:text-teal-400' : 'text-emerald-600 dark:text-emerald-400');
      let sign = isDebt ? '+' : '-';
      let typeTag = isDepo ? ' [Depo]' : '';

      return `
        <div class="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-750/70 last:border-0">
          <div>
            <span class="font-semibold text-slate-700 dark:text-slate-300">${t.day || ''}, ${t.date}${typeTag}:</span>
            <span class="text-slate-600 dark:text-slate-400">${t.description}</span>
          </div>
          <span class="font-bold ${colorClass}">
            ${sign}${this.parser.formatRupiah(t.amount)}
          </span>
        </div>
      `;
    }).join('');

    const isDepoSurplus = pRep.currentTotalBalance < 0;
    const balanceColor = pRep.currentTotalBalance > 0 
      ? 'text-rose-600 dark:text-rose-400' 
      : (isDepoSurplus ? 'text-teal-600 dark:text-teal-400' : 'text-emerald-600 dark:text-emerald-400');

    const balanceText = isDepoSurplus 
      ? `Depo: +${this.parser.formatRupiah(Math.abs(pRep.currentTotalBalance))}` 
      : this.parser.formatRupiah(pRep.currentTotalBalance);

    card.innerHTML = `
      <div class="flex items-center justify-between">
        <div>
          <h4 class="font-bold text-slate-900 dark:text-white text-sm">${pRep.person.name}</h4>
          <span class="text-xs text-slate-400">Total Belanja: ${this.parser.formatRupiah(pRep.totalDebt)}</span>
        </div>
        <div class="text-right">
          <span class="text-[10px] text-slate-400 uppercase font-bold block">Status Saldo Saat Ini</span>
          <span class="text-base font-black ${balanceColor}">
            ${balanceText}
          </span>
        </div>
      </div>

      <div class="bg-slate-50 dark:bg-slate-750/80 rounded-xl p-3">
        ${txLines}
      </div>

      <div class="pt-1 flex gap-2">
        <button class="btn-rekap-wa flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95">
          <i class="fa-brands fa-whatsapp text-sm"></i>
          <span>Bagikan ke WhatsApp</span>
        </button>
        <button class="btn-rekap-receipt py-2 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 font-semibold text-xs flex items-center justify-center gap-1.5 transition active:scale-95" title="Lihat Nota Struk">
          <i class="fa-solid fa-receipt"></i>
        </button>
        <button class="btn-rekap-copy py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition active:scale-95" title="Salin Teks">
          <i class="fa-solid fa-copy"></i>
        </button>
      </div>
    `;

    const periodOptions = mode === 'MONTHLY' 
      ? { month: this.selectedMonth, year: this.selectedYear } 
      : { weekNumber: this.selectedWeek, year: this.selectedYear };

    card.querySelector('.btn-rekap-wa').addEventListener('click', () => {
      this.openWaShareModal(pRep.person.id, periodOptions);
    });

    card.querySelector('.btn-rekap-receipt').addEventListener('click', () => {
      this.openReceiptModal(pRep.person.id, periodOptions);
    });

    card.querySelector('.btn-rekap-copy').addEventListener('click', () => {
      let text = '';
      if (mode === 'MONTHLY') {
        text = this.db.generateWhatsAppText(pRep.person.id, null, this.selectedYear, this.selectedMonth);
      } else {
        text = this.db.generateWhatsAppText(pRep.person.id, this.selectedWeek, this.selectedYear, null);
      }
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          this.showToast(`Rekap ${pRep.person.name} disalin ke clipboard!`, 'success');
        });
      }
    });

    return card;
  }

  // --- VISUAL CHARTS ---

  renderWeeklyChart(report) {
    if (!this.weeklyDailyChart) return;
    this.weeklyDailyChart.innerHTML = '';

    const days = [
      { name: 'Senin', short: 'Sen' },
      { name: 'Selasa', short: 'Sel' },
      { name: 'Rabu', short: 'Rab' },
      { name: 'Kamis', short: 'Kam' },
      { name: 'Jumat', short: 'Jum' },
      { name: 'Sabtu', short: 'Sab' },
      { name: 'Minggu', short: 'Min' }
    ];

    const weekTxs = this.db.getTransactions({ weekNumber: this.selectedWeek, year: this.selectedYear });
    const dayTotals = days.map(d => {
      const sum = weekTxs
        .filter(t => t.day === d.name && t.type === 'DEBT')
        .reduce((s, t) => s + t.amount, 0);
      return { ...d, total: sum };
    });

    const maxVal = Math.max(1, ...dayTotals.map(d => d.total));

    for (const d of dayTotals) {
      const pct = Math.max(8, Math.round((d.total / maxVal) * 100));
      const col = document.createElement('div');
      col.className = 'flex flex-col items-center justify-end h-full';

      col.innerHTML = `
        <span class="text-[9px] font-bold text-slate-500 dark:text-slate-400 mb-1 leading-none truncate w-full text-center">
          ${d.total > 0 ? this.parser.formatShortRupiah(d.total) : '0'}
        </span>
        <div class="w-full bg-blue-100 dark:bg-slate-750 rounded-t-md overflow-hidden flex items-end" style="height: 60px;">
          <div class="w-full bg-blue-600 dark:bg-blue-500 rounded-t-md transition-all duration-300" style="height: ${pct}%;"></div>
        </div>
        <span class="text-[10px] font-semibold text-slate-600 dark:text-slate-400 mt-1">${d.short}</span>
      `;
      this.weeklyDailyChart.appendChild(col);
    }
  }

  renderMonthlyChart(report) {
    if (!this.weeklyDailyChart) return;
    this.weeklyDailyChart.innerHTML = '';

    // Show 4 weeks in the month
    const weeks = [1, 2, 3, 4];
    const mStr = String(this.selectedMonth).padStart(2, '0');
    const prefix = `${this.selectedYear}-${mStr}`;
    const monthTxs = this.db.data.transactions.filter(t => t.date && t.date.startsWith(prefix) && t.type === 'DEBT');

    // Group by quarter of month
    const weekTotals = [0, 0, 0, 0];
    for (const t of monthTxs) {
      const dayNum = parseInt(t.date.slice(8, 10), 10) || 1;
      const idx = Math.min(3, Math.floor((dayNum - 1) / 7));
      weekTotals[idx] += t.amount;
    }

    const maxVal = Math.max(1, ...weekTotals);

    this.weeklyDailyChart.className = 'grid grid-cols-4 gap-3 pt-4 items-end h-32';
    for (let i = 0; i < 4; i++) {
      const tot = weekTotals[i];
      const pct = Math.max(8, Math.round((tot / maxVal) * 100));
      const col = document.createElement('div');
      col.className = 'flex flex-col items-center justify-end h-full';

      col.innerHTML = `
        <span class="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 leading-none">
          ${tot > 0 ? this.parser.formatShortRupiah(tot) : '0'}
        </span>
        <div class="w-full bg-teal-100 dark:bg-slate-750 rounded-t-md overflow-hidden flex items-end" style="height: 60px;">
          <div class="w-full bg-teal-600 dark:bg-teal-500 rounded-t-md transition-all duration-300" style="height: ${pct}%;"></div>
        </div>
        <span class="text-[10px] font-semibold text-slate-600 dark:text-slate-400 mt-1">Minggu ${i + 1}</span>
      `;
      this.weeklyDailyChart.appendChild(col);
    }
  }

  // --- RANKING TAB (LEADERBOARD & STATISTIK) ---

  renderRankingTab() {
    const sort = this.currentRankingSort || 'DEBT_DESC';
    const query = this.rankingSearchQuery || '';
    const leaderboard = this.db.getLeaderboard(sort, query);

    // Update Category Title & Count
    const sortTitles = {
      'DEBT_DESC': 'Peringkat Debitur Terbesar (Raja Kasbon)',
      'PAID_DESC': 'Peringkat Pelanggan Paling Tertib (Top Pembayar)',
      'DEPOSIT_DESC': 'Peringkat Sultan Deposito (Saldo Uang Muka)',
      'TRANSACTIONS_DESC': 'Peringkat Pelanggan Paling Aktif Belanja'
    };
    if (this.rankingListTitle) {
      this.rankingListTitle.textContent = sortTitles[sort] || 'Semua Peringkat';
    }
    if (this.rankingPeopleCount) {
      this.rankingPeopleCount.textContent = `${leaderboard.length} orang`;
    }

    // Overall highlight stats
    const allLedger = this.db.getAllPersonsLedger();
    let maxDebtor = null;
    let maxPayer = null;
    let grandDebt = 0;
    let grandPaid = 0;

    for (const item of allLedger) {
      if (item.debtAmount > 0) {
        grandDebt += item.debtAmount;
        if (!maxDebtor || item.debtAmount > maxDebtor.debtAmount) {
          maxDebtor = item;
        }
      }
      if (item.totalPaid > 0) {
        grandPaid += item.totalPaid;
        if (!maxPayer || item.totalPaid > maxPayer.totalPaid) {
          maxPayer = item;
        }
      }
    }

    if (this.rankStatTopDebtor) {
      this.rankStatTopDebtor.textContent = maxDebtor ? maxDebtor.person.name : '-';
    }
    if (this.rankStatTopDebtVal) {
      this.rankStatTopDebtVal.textContent = maxDebtor ? this.parser.formatRupiah(maxDebtor.debtAmount) : 'Rp 0';
    }
    if (this.rankStatTopPayer) {
      this.rankStatTopPayer.textContent = maxPayer ? maxPayer.person.name : '-';
    }
    if (this.rankStatTopPaidVal) {
      this.rankStatTopPaidVal.textContent = maxPayer ? this.parser.formatRupiah(maxPayer.totalPaid) : 'Rp 0';
    }
    if (this.rankStatRecoveryRate) {
      const rate = grandDebt + grandPaid > 0 ? Math.round((grandPaid / (grandDebt + grandPaid)) * 100) : 100;
      this.rankStatRecoveryRate.textContent = `${rate}%`;
    }

    // Render Visual Podium (Top 3)
    this.renderRankingPodium(leaderboard);

    // Render Full Leaderboard List
    this.renderRankingList(leaderboard);
  }

  renderRankingPodium(leaderboard) {
    if (!this.rankingPodiumContainer) return;

    if (!leaderboard || leaderboard.length === 0) {
      this.rankingPodiumContainer.innerHTML = `
        <div class="py-6 text-center text-slate-400 text-xs">
          Belum ada data peringkat yang sesuai dengan kriteria.
        </div>
      `;
      return;
    }

    const first = leaderboard[0] || null;
    const second = leaderboard[1] || null;
    const third = leaderboard[2] || null;

    const renderPodiumCol = (item, rankNum, pillarClass, badgeBg, medalIcon, heightClass) => {
      if (!item) {
        return `
          <div class="flex-1 flex flex-col items-center justify-end opacity-30">
            <div class="w-10 h-10 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 mb-1.5 flex items-center justify-center text-xs text-slate-400">
              #${rankNum}
            </div>
            <div class="text-[11px] font-medium text-slate-400">-</div>
            <div class="w-full ${heightClass} bg-slate-100 dark:bg-slate-750 rounded-t-xl mt-1.5 flex items-center justify-center text-slate-300 text-sm font-bold">
              ${rankNum}
            </div>
          </div>
        `;
      }

      const p = item.person;
      const initials = p.name ? p.name.slice(0, 2).toUpperCase() : '??';
      let statText = '';
      if (this.currentRankingSort === 'DEBT_DESC') {
        statText = item.debtAmount > 0 ? this.parser.formatRupiah(item.debtAmount) : 'Lunas';
      } else if (this.currentRankingSort === 'PAID_DESC') {
        statText = this.parser.formatRupiah(item.totalPaid);
      } else if (this.currentRankingSort === 'DEPOSIT_DESC') {
        statText = this.parser.formatRupiah(item.depositSurplus);
      } else {
        statText = `${item.transactionCount}x Transaksi`;
      }

      return `
        <div class="flex-1 flex flex-col items-center justify-end cursor-pointer group" onclick="window.kasbonApp.ui.openPersonDetailModal('${p.id}')">
          <div class="relative mb-1">
            ${rankNum === 1 ? '<div class="absolute -top-3.5 left-1/2 -translate-x-1/2 text-amber-500 text-base animate-bounce">👑</div>' : ''}
            <div class="w-11 h-11 rounded-full ${rankNum === 1 ? 'ring-3 ring-amber-400 dark:ring-amber-300 shadow-md' : rankNum === 2 ? 'ring-2 ring-slate-300 dark:ring-slate-500' : 'ring-2 ring-orange-400'} bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center group-hover:scale-105 transition-transform">
              ${initials}
            </div>
            <div class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full ${badgeBg} text-white text-[10px] flex items-center justify-center shadow-xs">
              ${medalIcon}
            </div>
          </div>
          <div class="font-bold text-slate-900 dark:text-white text-xs truncate max-w-[80px] sm:max-w-[100px] text-center mt-1 group-hover:text-blue-600 transition">
            ${p.name}
          </div>
          <div class="text-[10px] font-black text-slate-700 dark:text-slate-300 truncate max-w-[85px] text-center">
            ${statText}
          </div>
          <div class="w-full ${heightClass} ${pillarClass} rounded-t-xl mt-2 flex flex-col items-center justify-center text-white font-black text-base shadow-inner">
            <span>#${rankNum}</span>
            <span class="text-[9px] font-semibold opacity-80 uppercase tracking-wider">${rankNum === 1 ? 'Juara 1' : rankNum === 2 ? 'Juara 2' : 'Juara 3'}</span>
          </div>
        </div>
      `;
    };

    this.rankingPodiumContainer.innerHTML = `
      <div class="flex items-end justify-center gap-2 sm:gap-4 pt-4">
        <!-- Juara 2 (Perak - Kiri) -->
        ${renderPodiumCol(second, 2, 'bg-gradient-to-t from-slate-400 to-slate-300 dark:from-slate-700 dark:to-slate-600', 'bg-slate-500', '🥈', 'podium-second')}
        
        <!-- Juara 1 (Emas - Tengah) -->
        ${renderPodiumCol(first, 1, 'bg-gradient-to-t from-amber-500 to-amber-400 dark:from-amber-600 dark:to-amber-500', 'bg-amber-500', '🥇', 'podium-first')}
        
        <!-- Juara 3 (Perunggu - Kanan) -->
        ${renderPodiumCol(third, 3, 'bg-gradient-to-t from-orange-500 to-orange-400 dark:from-orange-700 dark:to-orange-600', 'bg-orange-600', '🥉', 'podium-third')}
      </div>
    `;
  }

  renderRankingList(leaderboard) {
    if (!this.rankingListContainer) return;
    this.rankingListContainer.innerHTML = '';

    if (!leaderboard || leaderboard.length === 0) {
      this.rankingListContainer.innerHTML = `
        <div class="p-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-center text-slate-400 text-xs">
          Tidak ditemukan data peringkat kasbon.
        </div>
      `;
      return;
    }

    const sort = this.currentRankingSort;

    leaderboard.forEach((item, index) => {
      const p = item.person;
      const rankNum = index + 1;
      const initials = p.name ? p.name.slice(0, 2).toUpperCase() : '??';

      let rankBadgeHtml = '';
      if (rankNum === 1) {
        rankBadgeHtml = `<div class="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 font-black text-sm flex items-center justify-center shrink-0 border border-amber-300">🥇</div>`;
      } else if (rankNum === 2) {
        rankBadgeHtml = `<div class="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-750 text-slate-600 dark:text-slate-300 font-black text-sm flex items-center justify-center shrink-0 border border-slate-300">🥈</div>`;
      } else if (rankNum === 3) {
        rankBadgeHtml = `<div class="w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 font-black text-sm flex items-center justify-center shrink-0 border border-orange-300">🥉</div>`;
      } else {
        rankBadgeHtml = `<div class="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold text-xs flex items-center justify-center shrink-0">#${rankNum}</div>`;
      }

      // Status pill
      let statusPill = '';
      if (item.status === 'BELUM_LUNAS') {
        statusPill = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40">Kasbon Aktif</span>`;
      } else if (item.status === 'DEPOSIT') {
        statusPill = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400 border border-purple-200 dark:border-purple-900/40">Ada Deposito</span>`;
      } else {
        statusPill = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40">Lunas</span>`;
      }

      // Value formatting
      let primaryValue = '';
      let secondaryValue = '';
      if (sort === 'DEBT_DESC') {
        primaryValue = `<span class="font-black text-rose-600 dark:text-rose-400">${this.parser.formatRupiah(item.debtAmount)}</span>`;
        secondaryValue = `Total belanja: ${this.parser.formatShortRupiah(item.totalDebt)} | Dibayar: ${this.parser.formatShortRupiah(item.totalPaid)}`;
      } else if (sort === 'PAID_DESC') {
        primaryValue = `<span class="font-black text-emerald-600 dark:text-emerald-400">${this.parser.formatRupiah(item.totalPaid)}</span>`;
        secondaryValue = `Rasio: ${item.paymentRatio}% | Sisa kasbon: ${this.parser.formatShortRupiah(item.debtAmount)}`;
      } else if (sort === 'DEPOSIT_DESC') {
        primaryValue = `<span class="font-black text-purple-600 dark:text-purple-400">${this.parser.formatRupiah(item.depositSurplus)}</span>`;
        secondaryValue = `Total deposit: ${this.parser.formatShortRupiah(item.totalDeposit)} | Kasbon: ${this.parser.formatShortRupiah(item.debtAmount)}`;
      } else {
        primaryValue = `<span class="font-black text-blue-600 dark:text-blue-400">${item.transactionCount}x Transaksi</span>`;
        secondaryValue = `Total kasbon: ${this.parser.formatShortRupiah(item.totalDebt)} | Sisa: ${this.parser.formatShortRupiah(item.debtAmount)}`;
      }

      const card = document.createElement('div');
      card.className = 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 shadow-xs hover:border-blue-400 dark:hover:border-blue-500 transition space-y-2.5';
      card.innerHTML = `
        <div class="flex items-center gap-3">
          ${rankBadgeHtml}
          
          <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
            ${initials}
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-bold text-slate-900 dark:text-white text-sm truncate">${p.name}</span>
              ${statusPill}
            </div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              ${secondaryValue}
            </div>
          </div>

          <div class="text-right shrink-0">
            <div class="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Nominal</div>
            <div class="text-xs sm:text-sm">${primaryValue}</div>
          </div>
        </div>

        <!-- Progress bar rasio pembayaran -->
        <div class="pt-2 border-t border-slate-100 dark:border-slate-750 flex items-center justify-between gap-3 text-xs">
          <div class="flex-1">
            <div class="flex items-center justify-between text-[10px] font-semibold text-slate-400 mb-1">
              <span>Kelancaran Bayar</span>
              <span>${item.paymentRatio}%</span>
            </div>
            <div class="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
              <div class="h-full ${item.paymentRatio >= 80 ? 'bg-emerald-500' : item.paymentRatio >= 50 ? 'bg-blue-500' : 'bg-amber-500'} rounded-full transition-all duration-300" style="width: ${item.paymentRatio}%;"></div>
            </div>
          </div>

          <!-- Quick Action Buttons -->
          <div class="flex items-center gap-1.5 shrink-0">
            <button class="btn-rank-wa py-1.5 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-semibold text-xs flex items-center gap-1 transition active:scale-95 shadow-2xs" title="Tagih via WhatsApp">
              <i class="fa-brands fa-whatsapp text-sm"></i>
              <span>Tagih</span>
            </button>
            <button class="btn-rank-detail py-1.5 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-650 text-slate-700 dark:text-slate-300 font-semibold text-xs flex items-center gap-1 transition active:scale-95 shadow-2xs" title="Lihat Rincian Transaksi">
              <i class="fa-solid fa-eye text-xs"></i>
              <span>Detail</span>
            </button>
          </div>
        </div>
      `;

      card.querySelector('.btn-rank-wa').addEventListener('click', (e) => {
        e.stopPropagation();
        this.openWaShareModal(p.id);
      });

      card.querySelector('.btn-rank-detail').addEventListener('click', (e) => {
        e.stopPropagation();
        this.openPersonDetailModal(p.id);
      });

      this.rankingListContainer.appendChild(card);
    });
  }

  // --- MODAL: TRANSACTION (ADD/EDIT) ---

  openTransactionModal(options = {}) {
    if (typeof options === 'string') {
      options = { type: options };
    }
    this.closeAllModals();
    this.formTransaction.reset();
    this.txEditId.value = options.id || '';

    // Set transaction type
    this.setTxType(options.type || 'DEBT');

    // Populate person select
    this.updatePersonSelectOptions(options.personId || '');

    // Date default to today or option
    const today = new Date().toISOString().slice(0, 10);
    this.txDateInput.value = options.date || today;

    if (options.id) {
      this.modalTxTitle.innerHTML = '<i class="fa-solid fa-pen-to-square text-blue-600"></i><span>Edit Catatan Transaksi</span>';
      this.txAmountInput.value = options.rawInput || options.amount || '';
      this.txDescInput.value = options.description || '';
    } else {
      this.modalTxTitle.innerHTML = '<i class="fa-solid fa-cart-plus text-blue-600"></i><span>Catat Kasbon / Transaksi</span>';
      this.txAmountInput.value = '';
      this.txDescInput.value = '';
    }

    this.handleSmartAmountInput();
    this.modalTransaction.classList.add('active');
  }

  setTxType(type) {
    this.currentTxType = type;
    const btns = [this.txTypeDebt, this.txTypePayment, this.txTypeDeposit];
    btns.forEach(b => {
      if (!b) return;
      b.classList.remove('active', 'bg-white', 'dark:bg-slate-700', 'shadow-xs', 'text-blue-600', 'dark:text-blue-400', 'text-emerald-600', 'dark:text-emerald-400', 'text-teal-600', 'dark:text-teal-400');
      b.classList.add('text-slate-500');
    });

    if (type === 'DEBT') {
      this.txTypeDebt.classList.add('active', 'bg-white', 'dark:bg-slate-700', 'text-blue-600', 'dark:text-blue-400', 'shadow-xs');
      this.txTypeDebt.classList.remove('text-slate-500');
    } else if (type === 'PAYMENT') {
      this.txTypePayment.classList.add('active', 'bg-white', 'dark:bg-slate-700', 'text-emerald-600', 'dark:text-emerald-400', 'shadow-xs');
      this.txTypePayment.classList.remove('text-slate-500');
    } else if (type === 'DEPOSIT' && this.txTypeDeposit) {
      this.txTypeDeposit.classList.add('active', 'bg-white', 'dark:bg-slate-700', 'text-teal-600', 'dark:text-teal-400', 'shadow-xs');
      this.txTypeDeposit.classList.remove('text-slate-500');
    }
  }

  handleSmartAmountInput() {
    const raw = this.txAmountInput.value;
    const parsed = this.parser.parseKasbonDetails(raw);

    this.txParsedTotal.textContent = this.parser.formatRupiah(parsed.total);

    if (parsed.hasTextItems) {
      this.txParsedBadge.innerHTML = `<span class="inline-block px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold">${parsed.items.length} item terdeteksi</span>`;
      if (!this.txDescInput.value || this.txDescInput.dataset.autofilled === 'true') {
        this.txDescInput.value = parsed.cleanedDescription;
        this.txDescInput.dataset.autofilled = 'true';
      }
    } else {
      this.txParsedBadge.innerHTML = `<span class="inline-block px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-medium">Real-time</span>`;
    }
  }

  appendPresetAmount(amount) {
    const raw = this.txAmountInput.value.trim();
    if (!raw) {
      this.txAmountInput.value = (amount / 1000) + 'k';
    } else {
      this.txAmountInput.value = `${raw} + ${(amount / 1000)}k`;
    }
    this.handleSmartAmountInput();
  }

  multiplyAmountByThousand() {
    const raw = this.txAmountInput.value.trim();
    if (!raw) return;
    const total = this.parser.parseKasbonExpression(raw);
    if (total > 0 && total < 1000) {
      this.txAmountInput.value = (total * 1000).toString();
    } else {
      this.txAmountInput.value = `${raw} * 1000`;
    }
    this.handleSmartAmountInput();
  }

  handleSubmitTransaction() {
    try {
      const personId = this.txPersonSelect.value;
      if (!personId) throw new Error('Silakan pilih nama orang terlebih dahulu.');

      const rawAmountStr = this.txAmountInput.value.trim();
      const parsedDetails = this.parser.parseKasbonDetails(rawAmountStr);
      const totalAmount = parsedDetails.total;

      if (!totalAmount || totalAmount <= 0) {
        throw new Error('Nominal tidak valid atau sama dengan 0. Periksa kembali input Anda.');
      }

      let defaultDesc = 'Kasbon Harian';
      if (this.currentTxType === 'PAYMENT') defaultDesc = 'Pembayaran Kasbon';
      else if (this.currentTxType === 'DEPOSIT') defaultDesc = 'Top Up Deposito';

      let description = this.txDescInput.value.trim();
      if (!description) {
        description = parsedDetails.cleanedDescription || defaultDesc;
      }

      const txDate = this.txDateInput.value;
      const editId = this.txEditId.value;

      if (editId) {
        this.db.updateTransaction(editId, {
          personId,
          date: txDate,
          description,
          amount: totalAmount,
          rawInput: rawAmountStr,
          type: this.currentTxType
        });
        this.showToast('Transaksi berhasil diperbarui', 'success');
      } else {
        this.db.addTransaction({
          personId,
          date: txDate,
          description,
          amount: totalAmount,
          rawInput: rawAmountStr,
          type: this.currentTxType
        });
        this.showToast('Catatan transaksi berhasil disimpan!', 'success');
      }

      this.closeAllModals();
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // --- MODAL: PELUNASAN ---

  openPelunasanModal(personId) {
    const person = this.db.getPersonById(personId);
    if (!person) return;

    this.closeAllModals();
    this.formPelunasan.reset();

    const ledger = this.db.getPersonBalance(personId);
    this.pelunasanPersonId.value = personId;
    this.pelunasanPersonName.textContent = person.name;
    this.pelunasanCurrentBalance.textContent = this.parser.formatRupiah(ledger.balance);

    const today = new Date().toISOString().slice(0, 10);
    this.pelunasanDateInput.value = today;

    // Default amount to full balance if owing
    if (ledger.balance > 0) {
      this.pelunasanAmountInput.value = ledger.balance.toString();
      this.pelunasanAmountPreview.textContent = this.parser.formatRupiah(ledger.balance);
    } else {
      this.pelunasanAmountInput.value = '';
      this.pelunasanAmountPreview.textContent = 'Rp 0';
    }

    this.modalPelunasan.classList.add('active');
  }

  handleSubmitPelunasan() {
    try {
      const personId = this.pelunasanPersonId.value;
      const amountRaw = this.pelunasanAmountInput.value.trim();
      const amount = this.parser.parseKasbonExpression(amountRaw);

      if (!amount || amount <= 0) {
        throw new Error('Masukkan nominal pembayaran yang valid.');
      }

      const date = this.pelunasanDateInput.value;
      const note = this.pelunasanNoteInput.value.trim() || 'Pembayaran Kasbon';

      this.db.addTransaction({
        personId,
        date,
        description: note,
        amount,
        type: 'PAYMENT'
      });

      // Check if new balance is 0 or less -> CELEBRATE!
      const updatedLedger = this.db.getPersonBalance(personId);
      if (updatedLedger.balance <= 0 && typeof confetti === 'function') {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
        this.showToast(`Kasbon ${updatedLedger.person.name} sudah LUNAS! 🎉`, 'success');
      } else {
        this.showToast('Pembayaran berhasil dicatat!', 'success');
      }

      this.closeAllModals();
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // --- MODAL: DEPOSITO ---

  openDepositModal(personId) {
    const person = this.db.getPersonById(personId);
    if (!person) return;

    this.closeAllModals();
    if (this.formDeposit) this.formDeposit.reset();

    const ledger = this.db.getPersonBalance(personId);
    this.depositPersonId.value = personId;
    this.depositPersonName.textContent = person.name;

    const currentDepo = ledger.balance < 0 ? Math.abs(ledger.balance) : 0;
    this.depositCurrentBalance.textContent = this.parser.formatRupiah(currentDepo);

    const today = new Date().toISOString().slice(0, 10);
    this.depositDateInput.value = today;
    this.depositAmountInput.value = '';
    this.depositAmountPreview.textContent = 'Rp 0';

    this.modalDeposit.classList.add('active');
  }

  handleSubmitDeposit() {
    try {
      const personId = this.depositPersonId.value;
      const amountRaw = this.depositAmountInput.value.trim();
      const amount = this.parser.parseKasbonExpression(amountRaw);

      if (!amount || amount <= 0) {
        throw new Error('Masukkan nominal deposito yang valid.');
      }

      const date = this.depositDateInput.value;
      const note = this.depositNoteInput.value.trim() || 'Top Up Saldo Deposito';

      this.db.addTransaction({
        personId,
        date,
        description: note,
        amount,
        type: 'DEPOSIT'
      });

      this.showToast(`Saldo deposito berhasil ditambahkan! 🌟`, 'success');
      this.closeAllModals();
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // --- MODAL: PERSON (ADD/EDIT) ---

  openPersonModal(person = null) {
    this.closeAllModals();
    this.formPerson.reset();

    if (person && person.id) {
      this.modalPersonTitle.innerHTML = '<i class="fa-solid fa-user-pen text-blue-600"></i><span>Edit Kontak</span>';
      this.personEditId.value = person.id;
      this.personNameInput.value = person.name || '';
      this.personPhoneInput.value = person.phone || '';
      this.personNotesInput.value = person.notes || '';
    } else {
      this.modalPersonTitle.innerHTML = '<i class="fa-solid fa-user-plus text-blue-600"></i><span>Tambah Orang Baru</span>';
      this.personEditId.value = '';
    }

    this.modalPerson.classList.add('active');
  }

  handleSubmitPerson() {
    try {
      const name = this.personNameInput.value.trim();
      if (!name) throw new Error('Nama orang tidak boleh kosong.');

      const phone = this.personPhoneInput.value.trim();
      const notes = this.personNotesInput.value.trim();
      const editId = this.personEditId.value;

      if (editId) {
        this.db.updatePerson(editId, { name, phone, notes });
        this.showToast(`Kontak ${name} diperbarui`, 'success');
      } else {
        const created = this.db.addPerson(name, phone, notes);
        this.showToast(`Kontak ${name} ditambahkan!`, 'success');
        // Pre-select if we came from tx modal
        this.updatePersonSelectOptions(created.id);
      }

      this.closeAllModals();
    } catch (err) {
      this.showToast(err.message, 'danger');
    }
  }

  // --- MODAL: PERSON DETAIL ---

  openPersonDetailModal(personId) {
    this.currentDetailPersonId = personId;
    this.detailTxFilter = 'ALL';
    this.renderDetailModalContent(personId);
    this.modalPersonDetail.classList.add('active');
  }

  renderDetailModalContent(personId) {
    const person = this.db.getPersonById(personId);
    if (!person) return;

    const ledger = this.db.getPersonBalance(personId);
    let txs = this.db.getTransactions({ personId });

    // Apply filter inside modal
    if (this.detailTxFilter === 'DEBT') {
      txs = txs.filter(t => t.type === 'DEBT');
    } else if (this.detailTxFilter === 'PAYMENT') {
      txs = txs.filter(t => t.type === 'PAYMENT');
    } else if (this.detailTxFilter === 'DEPOSIT') {
      txs = txs.filter(t => t.type === 'DEPOSIT');
    }

    this.detailAvatar.textContent = person.name.charAt(0).toUpperCase();
    this.detailPersonName.textContent = person.name;
    this.detailPersonPhone.textContent = person.phone ? `WhatsApp: ${person.phone}` : (person.notes || 'Tidak ada catatan');

    // Balance display
    const isDebt = ledger.balance > 0;
    const isDepo = ledger.balance < 0;

    this.detailBalanceValue.textContent = isDebt ? this.parser.formatRupiah(ledger.balance) : 'Rp 0';
    if (this.detailDepositValue) {
      this.detailDepositValue.textContent = isDepo ? this.parser.formatRupiah(Math.abs(ledger.balance)) : 'Rp 0';
    }
    this.detailPaidValue.textContent = this.parser.formatRupiah(ledger.totalPaid);

    this.detailTxList.innerHTML = '';

    if (txs.length === 0) {
      this.detailTxList.innerHTML = `
        <div class="py-6 text-center text-xs text-slate-400">
          Belum ada transaksi (${this.detailTxFilter}) untuk ${person.name}.
        </div>
      `;
      return;
    }

    for (const t of txs) {
      const isTxDebt = t.type === 'DEBT';
      const isTxDepo = t.type === 'DEPOSIT';

      let tagClass = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
      let tagLabel = 'Bayar';
      let amountColor = 'text-emerald-600 dark:text-emerald-400';
      let sign = '-';

      if (isTxDebt) {
        tagClass = 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
        tagLabel = 'Kasbon';
        amountColor = 'text-rose-600 dark:text-rose-400';
        sign = '+';
      } else if (isTxDepo) {
        tagClass = 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300';
        tagLabel = 'Deposito';
        amountColor = 'text-teal-600 dark:text-teal-400';
        sign = '★';
      }

      const row = document.createElement('div');
      row.className = 'p-3 rounded-xl bg-slate-50 dark:bg-slate-750 border border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2';

      row.innerHTML = `
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5 text-xs">
            <span class="font-bold text-slate-800 dark:text-slate-200">${t.day || ''}, ${t.date}</span>
            <span class="text-[10px] px-1.5 py-0.2 rounded font-semibold ${tagClass}">
              ${tagLabel}
            </span>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">${t.description}</p>
        </div>

        <div class="text-right">
          <div class="text-sm font-bold ${amountColor}">
            ${sign}${this.parser.formatRupiah(t.amount)}
          </div>
          <div class="flex items-center justify-end gap-2 mt-1">
            <button class="btn-edit-tx text-[11px] text-blue-600 dark:text-blue-400 hover:underline">Edit</button>
            <button class="btn-del-tx text-[11px] text-rose-500 hover:underline">Hapus</button>
          </div>
        </div>
      `;

      row.querySelector('.btn-edit-tx').addEventListener('click', () => {
        this.closeAllModals();
        this.openTransactionModal(t);
      });

      row.querySelector('.btn-del-tx').addEventListener('click', () => {
        this.openConfirmModal(
          'Hapus Transaksi?',
          `Hapus transaksi "${t.description}" (${this.parser.formatRupiah(t.amount)})?`,
          () => {
            this.db.deleteTransaction(t.id);
            this.showToast('Transaksi dihapus', 'info');
          }
        );
      });

      this.detailTxList.appendChild(row);
    }
  }

  // --- MODAL: WA SHARE ---

  openWaShareModal(personId, period = null) {
    let weekNo = null;
    let year = null;
    let month = null;

    if (period) {
      if (period.month) {
        month = period.month;
        year = period.year;
      } else if (period.weekNumber) {
        weekNo = period.weekNumber;
        year = period.year;
      }
    } else {
      if (this.rekapMode === 'MONTHLY') {
        month = this.selectedMonth;
        year = this.selectedYear;
      } else {
        weekNo = this.selectedWeek;
        year = this.selectedYear;
      }
    }

    const text = this.db.generateWhatsAppText(personId, weekNo, year, month);
    const url = this.db.generateWhatsAppUrl(personId, weekNo, year, month);

    this.waPreviewText.value = text;
    this.btnOpenWaLink.href = url;

    this.modalWaShare.classList.add('active');
  }

  // --- MODAL: RECEIPT (NOTA STRUK) ---

  openReceiptModal(personId, period = null) {
    let weekNo = null;
    let year = null;
    let month = null;

    if (period) {
      if (period.month) {
        month = period.month;
        year = period.year;
      } else if (period.weekNumber) {
        weekNo = period.weekNumber;
        year = period.year;
      }
    } else {
      if (this.rekapMode === 'MONTHLY') {
        month = this.selectedMonth;
        year = this.selectedYear;
      } else {
        weekNo = this.selectedWeek;
        year = this.selectedYear;
      }
    }

    const text = this.db.generateReceiptText(personId, weekNo, year, month);
    this.receiptTextPreview.textContent = text;
    this.modalReceipt.classList.add('active');
  }

  downloadReceiptImage(personId) {
    const person = this.db.getPersonById(personId);
    if (!person) return;

    let weekNo = this.rekapMode === 'WEEKLY' ? this.selectedWeek : null;
    let month = this.rekapMode === 'MONTHLY' ? this.selectedMonth : null;

    const receiptLines = this.db.generateReceiptText(personId, weekNo, this.selectedYear, month).split('\n');

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const width = 500;
    const padding = 32;
    const lineHeight = 24;
    const height = Math.max(450, padding * 2 + receiptLines.length * lineHeight + 40);

    canvas.width = width;
    canvas.height = height;

    // Draw receipt paper background
    ctx.fillStyle = '#faf8f5';
    ctx.fillRect(0, 0, width, height);

    // Border
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, width - 16, height - 16);

    // Top Strip
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(8, 8, width - 16, 12);

    // Draw text lines
    ctx.font = '14px monospace, "Courier New", Courier';
    ctx.fillStyle = '#1e293b';

    let y = padding + 16;
    for (const line of receiptLines) {
      if (line.includes('***') || line.includes('BUKTI') || line.includes('KASBON')) {
        ctx.font = 'bold 16px monospace';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(line, padding, y);
        ctx.font = '14px monospace';
        ctx.fillStyle = '#1e293b';
      } else if (line.includes('====') || line.includes('----')) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(line, padding, y);
        ctx.fillStyle = '#1e293b';
      } else if (line.includes('SISA TOTAL') || line.includes('STATUS') || line.includes('SALDO DEPOSITO')) {
        ctx.font = 'bold 15px monospace';
        ctx.fillStyle = line.includes('DEPOSITO') ? '#0d9488' : (line.includes('LUNAS') && !line.includes('BELUM') ? '#16a34a' : '#dc2626');
        ctx.fillText(line, padding, y);
        ctx.font = '14px monospace';
        ctx.fillStyle = '#1e293b';
      } else {
        ctx.fillText(line, padding, y);
      }
      y += lineHeight;
    }

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    const dateStr = new Date().toISOString().slice(0, 10);
    const safeName = person.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    a.download = `nota-kasbon-${safeName}-${dateStr}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    this.showToast('Gambar struk nota berhasil diunduh!', 'success');
  }

  // --- MODAL: CONFIRM ---

  openConfirmModal(title, message, onConfirm) {
    this.confirmTitle.textContent = title;
    this.confirmMessage.textContent = message;
    this.onConfirmCallback = onConfirm;
    this.modalConfirm.classList.add('active');
  }

  openActionSheet() {
    this.closeAllModals();
    if (this.modalNavActionSheet) {
      this.modalNavActionSheet.classList.add('active');
    }
  }

  openModal(modalElement) {
    this.closeAllModals();
    if (modalElement) {
      modalElement.classList.add('active');
    }
  }

  closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('active'));
    this.onConfirmCallback = null;
  }

  // --- HELPER: PERSON SELECT ---

  updatePersonSelectOptions(selectedId = '') {
    const persons = this.db.getPersons();
    this.txPersonSelect.innerHTML = '<option value="">-- Pilih Nama --</option>';

    for (const p of persons) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name + (p.phone ? ` (${p.phone})` : '');
      if (p.id === selectedId) opt.selected = true;
      this.txPersonSelect.appendChild(opt);
    }
  }

  // --- EXPORT & BACKUP ACTIONS ---

  handleExportCSV(weekNumber = null, year = null, month = null) {
    const csvContent = this.db.exportCSV(weekNumber, year, month);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    let label = 'semua-transaksi';
    if (month && year) label = `bulan-${year}-${String(month).padStart(2, '0')}`;
    else if (weekNumber && year) label = `minggu-${weekNumber}-${year}`;

    a.download = `kasbontracker-${label}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.showToast('File Excel/CSV berhasil diunduh!', 'success');
  }

  handleExportBackup() {
    const dataStr = this.db.exportData();
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().slice(0, 10);

    const a = document.createElement('a');
    a.href = url;
    a.download = `kasbontracker-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.showToast('Cadangan data JSON berhasil diunduh!', 'success');
  }

  handleImportBackup(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const content = evt.target.result;
        this.db.importData(content);
        this.showToast('Data cadangan berhasil dipulihkan!', 'success');
      } catch (err) {
        this.showToast(err.message, 'danger');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  // --- TOAST NOTIFICATIONS ---

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const bgMap = {
      success: 'bg-emerald-600 text-white',
      danger: 'bg-rose-600 text-white',
      info: 'bg-slate-800 text-white dark:bg-slate-700'
    };
    const iconMap = {
      success: 'fa-solid fa-circle-check',
      danger: 'fa-solid fa-circle-exclamation',
      info: 'fa-solid fa-circle-info'
    };

    toast.className = `toast px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2.5 text-xs font-semibold ${bgMap[type] || bgMap.info}`;
    toast.innerHTML = `
      <i class="${iconMap[type] || iconMap.info} text-sm"></i>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-hide');
      setTimeout(() => {
        if (toast.parentElement) toast.remove();
      }, 300);
    }, 3000);
  }
}

// Export for browser
if (typeof window !== 'undefined') {
  window.KasbonUI = KasbonUI;
}
