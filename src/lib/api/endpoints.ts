const V1 = '/v1';

export const ENDPOINTS = {
  auth: {
    login:          `${V1}/auth/login`,
    register:       `${V1}/auth/register`,
    verifyEmail:    `${V1}/auth/verify-email`,
    refreshToken:   `${V1}/auth/refresh-token`,
    logout:         `${V1}/auth/logout`,
    forgotPassword: `${V1}/auth/forgot-password`,
    verifyOtp:      `${V1}/auth/verify-otp`,
    resetPassword:  `${V1}/auth/reset-password`,
    googleLogin:    `${V1}/auth/google-login`,
    profile:        `${V1}/auth/profile`,
  },

  members: {
    list:           `${V1}/members`,
    me:             `${V1}/members/me`,
    byId:           (id: string) => `${V1}/members/${id}`,
    updateProfile:  (id: string) => `${V1}/members/${id}/profile`,
    uploadAvatar:   (id: string) => `${V1}/members/${id}/avatar`,
    packages:       (id: string) => `${V1}/members/${id}/packages`,
    qrCode:         (id: string) => `${V1}/members/${id}/qr-code`,
  },

  trainers: {
    list:            `${V1}/trainers`,
    byId:            (id: string) => `${V1}/trainers/${id}`,
    sessions:        (id: string) => `${V1}/trainers/${id}/sessions`,
    schedule:        (id: string) => `${V1}/trainers/${id}/schedule`,
    myOverview:      `${V1}/trainers/me/overview`,
    myClients:       `${V1}/trainers/me/clients`,
    myClientById:    (memberPackageId: string) => `${V1}/trainers/me/clients/${memberPackageId}`,
    completeSession: (memberPackageId: string) => `${V1}/trainers/me/clients/${memberPackageId}/complete-session`,
    uploadDocument:  `${V1}/trainers/upload-document`,
    myDocuments:     `${V1}/trainers/me/documents`,
    myDocumentById:  (documentId: string) => `${V1}/trainers/me/documents/${documentId}`,
    documents:       `${V1}/trainers/documents`,
    documentById:    (documentId: string) => `${V1}/trainers/documents/${documentId}`,
    reviewDocument:  (documentId: string) => `${V1}/trainers/documents/${documentId}/review`,
  },

  sessions: {
    list:           `${V1}/sessions`,
    byId:           (id: string) => `${V1}/sessions/${id}`,
    book:           `${V1}/sessions/book`,
    cancel:         (id: string) => `${V1}/sessions/${id}/cancel`,
    complete:       (id: string) => `${V1}/sessions/${id}/complete`,
    noShow:         (id: string) => `${V1}/sessions/${id}/no-show`,
  },

  packages: {
    list:           `${V1}/packages`,
    byId:           (id: string) => `${V1}/packages/${id}`,
    purchase:       `${V1}/packages/purchase`,
  },

  adminPackages: {
    list:           `${V1}/admin/packages`,
    byId:           (id: string) => `${V1}/admin/packages/${id}`,
    members:        (id: string) => `${V1}/admin/packages/${id}/members`,
    create:         `${V1}/admin/packages`,
    update:         (id: string) => `${V1}/admin/packages/${id}`,
    delete:         (id: string) => `${V1}/admin/packages/${id}`,
    discontinue:    (id: string) => `${V1}/admin/packages/${id}/discontinue`,
  },

  adminPackageCategories: {
    list:           `${V1}/admin/package-categories`,
    lookup:         `${V1}/admin/package-categories/lookup`,
    byId:           (id: string) => `${V1}/admin/package-categories/${id}`,
    create:         `${V1}/admin/package-categories`,
    update:         (id: string) => `${V1}/admin/package-categories/${id}`,
    delete:         (id: string) => `${V1}/admin/package-categories/${id}`,
  },

  adminPromotions: {
    list:           `${V1}/admin/promotions`,
    create:         `${V1}/admin/promotions`,
    delete:         (id: string) => `${V1}/admin/promotions/${id}`,
  },

  branches: {
    list:           `${V1}/branches`,
    byId:           (id: string) => `${V1}/branches/${id}`,
  },

  admin: {
    users:          `${V1}/admin/users`,
    userById:       (id: string) => `${V1}/admin/users/${id}`,
    stats:          `${V1}/admin/stats`,
    revenue:        `${V1}/admin/revenue`,
  },

  employees: {
    list:           `${V1}/admin/employees`,
    lookup:         `${V1}/employees/lookup`,
    byId:           (id: string) => `${V1}/admin/employees/${id}`,
    create:         `${V1}/admin/employees`,
    update:         (id: string) => `${V1}/admin/employees/${id}`,
    delete:         (id: string) => `${V1}/admin/employees/${id}`,
    me:             `${V1}/employees/me`,
    face:           (id: string) => `${V1}/admin/employees/${id}/face`,
    faceByCode:     (code: string) => `${V1}/admin/employees/code/${code}/face`,
    checkins:            `${V1}/admin/employees/checkins`,
    checkinById:         (attendanceId: string) => `${V1}/admin/employees/checkins/${attendanceId}`,
    employeeCheckins:    (id: string) => `${V1}/admin/employees/${id}/checkins`,
    faceCheckAttendance: `${V1}/admin/employees/attendance/face-scan`,
    manualCheckAttendance: (id: string) => `${V1}/admin/employees/${id}/attendance/manual-check`,
    manualCheckOutRecord: (attendanceId: string) => `${V1}/admin/employees/checkins/${attendanceId}/manual-checkout`,
  },

  adminPenaltyRules: {
    list:           `${V1}/admin/penalty-rules`,
    lookup:         `${V1}/admin/penalty-rules/lookup`,
    byId:           (id: string) => `${V1}/admin/penalty-rules/${id}`,
    violators:      (id: string) => `${V1}/admin/penalty-rules/${id}/violators`,
    create:         `${V1}/admin/penalty-rules`,
    update:         (id: string) => `${V1}/admin/penalty-rules/${id}`,
    delete:         (id: string) => `${V1}/admin/penalty-rules/${id}`,
    discontinue:    (id: string) => `${V1}/admin/penalty-rules/${id}/discontinue`,
  },

  adminViolations: {
    list:            `${V1}/admin/violations`,
    byId:            (id: string) => `${V1}/admin/violations/${id}`,
    create:          `${V1}/admin/violations`,
    delete:          (id: string) => `${V1}/admin/violations/${id}`,
    uploadEvidence:  `${V1}/admin/violations/upload-evidence`,
    employeesLookup: `${V1}/admin/violations/employees-lookup`,
  },

  adminPayroll: {
    attendanceSummary: `${V1}/admin/payroll/attendance-summary`,
    formulas: {
      list: `${V1}/admin/payroll/formulas`,
      lookup: `${V1}/admin/payroll/formulas/lookup`,
      byId: (id: string) => `${V1}/admin/payroll/formulas/${id}`,
      create: `${V1}/admin/payroll/formulas`,
      update: (id: string) => `${V1}/admin/payroll/formulas/${id}`,
      toggleStatus: (id: string) => `${V1}/admin/payroll/formulas/${id}/status`,
      delete: (id: string) => `${V1}/admin/payroll/formulas/${id}`,
    },
    periods: {
      list: `${V1}/admin/payroll/periods`,
      byId: (id: string) => `${V1}/admin/payroll/periods/${id}`,
      calculate: `${V1}/admin/payroll/periods/calculate`,
      lock: (id: string) => `${V1}/admin/payroll/periods/${id}/lock`,
      unlock: (id: string) => `${V1}/admin/payroll/periods/${id}/unlock`,
    },
    payslips: {
      list: `${V1}/admin/payroll/payslips`,
      byId: (id: string) => `${V1}/admin/payroll/payslips/${id}`,
      updateKpiBonus: (id: string) => `${V1}/admin/payroll/payslips/${id}/kpi-bonus`,
    },
    bonuses: {
      list: `${V1}/admin/payroll/bonuses`,
      employeesLookup: `${V1}/admin/payroll/bonuses/employees-lookup`,
      byId: (id: string) => `${V1}/admin/payroll/bonuses/${id}`,
    },
  },

  adminFinance: {
    expenses: {
      list: `${V1}/admin/expenses`,
      categories: `${V1}/admin/expenses/categories`,
      byId: (id: string) => `${V1}/admin/expenses/${id}`,
      create: `${V1}/admin/expenses`,
      cancel: (id: string) => `${V1}/admin/expenses/${id}/cancel`,
    },
    invoices: {
      list: `${V1}/admin/invoices`,
      create: `${V1}/admin/invoices`,
    },
    analytics: {
      revenue: `${V1}/admin/analytics/revenue`,
      dashboard: `${V1}/admin/analytics/dashboard`,
      export: `${V1}/admin/analytics/export`,
    },
  },

  adminKpi: {
    templates: {
      list: `${V1}/admin/kpi-templates`,
      lookup: `${V1}/admin/kpi-templates/lookup`,
      byId: (id: string) => `${V1}/admin/kpi-templates/${id}`,
      create: `${V1}/admin/kpi-templates`,
      update: (id: string) => `${V1}/admin/kpi-templates/${id}`,
      delete: (id: string) => `${V1}/admin/kpi-templates/${id}`,
    },
    employeeKpis: {
      list: `${V1}/admin/employee-kpis`,
      byId: (id: string) => `${V1}/admin/employee-kpis/${id}`,
      assign: `${V1}/admin/employee-kpis/assign`,
      update: (id: string) => `${V1}/admin/employee-kpis/${id}`,
      delete: (id: string) => `${V1}/admin/employee-kpis/${id}`,
    },
  },

  employeeKpi: {
    myKpi: `${V1}/employees/my-kpi`,
  },
  staffPayroll: {
    myPayslips: `${V1}/staff/payroll/my-payslips`,
  },

  adminMembers: {
    list:         `${V1}/admin/members`,
    byId:         (id: string) => `${V1}/admin/members/${id}`,
    create:       `${V1}/admin/members`,
    update:       (id: string) => `${V1}/admin/members/${id}`,
    delete:       (id: string) => `${V1}/admin/members/${id}`,
    packages:     (id: string) => `${V1}/admin/members/${id}/packages`,
    registerPackage: (id: string) => `${V1}/admin/members/${id}/packages/register`,
    renew:        (id: string) => `${V1}/admin/members/${id}/packages/renew`,
    freeze:       (id: string, pkgId: string) => `${V1}/admin/members/${id}/packages/${pkgId}/freeze`,
    suspend:      (id: string, pkgId: string) => `${V1}/admin/members/${id}/packages/${pkgId}/suspend`,
    reinstate:    (id: string, pkgId: string) => `${V1}/admin/members/${id}/packages/${pkgId}/reinstate`,
    activate:     (id: string, pkgId: string) => `${V1}/admin/members/${id}/packages/${pkgId}/activate`,
    cancelPackage:(id: string, pkgId: string) => `${V1}/admin/members/${id}/packages/${pkgId}/cancel`,
    transfer:     (id: string, pkgId: string) => `${V1}/admin/members/${id}/packages/${pkgId}/transfer`,
    transferPreview: (id: string, pkgId: string, targetMemberId?: string, trainerId?: string) => {
      const qs = new URLSearchParams();
      if (targetMemberId) qs.set('targetMemberId', targetMemberId);
      if (trainerId) qs.set('trainerId', trainerId);
      const query = qs.toString();
      return query
        ? `${V1}/admin/members/${id}/packages/${pkgId}/transfer-preview?${query}`
        : `${V1}/admin/members/${id}/packages/${pkgId}/transfer-preview`;
    },
    cancelPreview: (id: string, pkgId: string) => `${V1}/admin/members/${id}/packages/${pkgId}/cancel-preview`,
    cancellations: (id: string, pkgId: string) => `${V1}/admin/members/${id}/packages/${pkgId}/cancellations`,
    pay:          (id: string, pkgId: string) => `${V1}/admin/members/${id}/packages/${pkgId}/pay`,
    checkins:     (id: string) => `${V1}/admin/members/${id}/checkin-history`,
    transactions: (id: string) => `${V1}/admin/members/${id}/transactions`,
  },

  adminMemberPackages: {
    list:         `${V1}/admin/member-packages`,
    byId:         (id: string) => `${V1}/admin/member-packages/${id}`,
  },

  packageRenewals: {
    list:         `${V1}/admin/package-renewals`,
    byId:         (ticketId: string) => `${V1}/admin/package-renewals/${ticketId}`,
    cancel:       (ticketId: string) => `${V1}/admin/package-renewals/${ticketId}/cancel`,
    pay:          (ticketId: string) => `${V1}/admin/package-renewals/${ticketId}/pay`,
  },

  packageFreezes: {
    list:         `${V1}/admin/package-freezes`,
    byId:         (ticketId: string) => `${V1}/admin/package-freezes/${ticketId}`,
    cancel:       (ticketId: string) => `${V1}/admin/package-freezes/${ticketId}/cancel`,
    pay:          (ticketId: string) => `${V1}/admin/package-freezes/${ticketId}/pay`,
  },

  packageTransfers: {
    list:         `${V1}/admin/package-transfers`,
    byId:         (ticketId: string) => `${V1}/admin/package-transfers/${ticketId}`,
    cancel:       (ticketId: string) => `${V1}/admin/package-transfers/${ticketId}/cancel`,
    pay:          (ticketId: string) => `${V1}/admin/package-transfers/${ticketId}/pay`,
  },

  packageCancellations: {
    list:         `${V1}/admin/package-cancellations`,
    byId:         (ticketId: string) => `${V1}/admin/package-cancellations/${ticketId}`,
    revoke:       (ticketId: string) => `${V1}/admin/package-cancellations/${ticketId}/revoke`,
    pay:          (ticketId: string) => `${V1}/admin/package-cancellations/${ticketId}/pay`,
  },

  adminSchedules: {
    weekly:             `${V1}/admin/schedules/weekly`,
    registrations:      `${V1}/admin/schedules/registrations`,
    weeklyRegistrations:`${V1}/admin/schedules/weekly-registrations`,
    pending:            `${V1}/admin/schedules/pending`,
    approve:       (id: string) => `${V1}/admin/schedules/${id}/approve`,
    reject:        (id: string) => `${V1}/admin/schedules/${id}/reject`,
    cancel:        (id: string) => `${V1}/admin/schedules/${id}/cancel`,
    bulkApprove: `${V1}/admin/schedules/bulk-approve`,
    assign:      `${V1}/admin/schedules/assign`,
    replace:     (id: string) => `${V1}/admin/schedules/${id}/replace`,
    delete:      (id: string) => `${V1}/admin/schedules/${id}`,
  },

  pos: {
    checkout:     `${V1}/admin/pos/checkout`,
    catalog:      `${V1}/admin/pos/catalog`,
    tickets:      `${V1}/admin/pos/tickets`,
    ticketById:   (id: string) => `${V1}/admin/pos/tickets/${id}`,
    useTicket:    (id: string) => `${V1}/admin/pos/tickets/${id}/use`,
    cancelTicket: (id: string) => `${V1}/admin/pos/tickets/${id}/cancel`,
    payTicket:    (id: string) => `${V1}/admin/pos/tickets/${id}/pay`,
    deleteTicket: (id: string) => `${V1}/admin/pos/tickets/${id}`,
  },

  payments: {
    create: `${V1}/payments`,
    status: (orderCode: number | string) => `${V1}/payments/${orderCode}/status`,
    cancel: (orderCode: number | string) => `${V1}/payments/${orderCode}/cancel`,
  },

  users: {
    me:               `${V1}/users/me`,
    updateMe:         `${V1}/users/me`,
    updateMyEmployee: `${V1}/employees/me`,
    uploadAvatar:     `${V1}/users/me/avatar`,
    changePassword:   `${V1}/users/me/change-password`,
  },

  notifications: {
    list:        `${V1}/notifications`,
    unreadCount: `${V1}/notifications/unread-count`,
    testSend:    `${V1}/notifications/test-send`,
    markRead:    (id: string) => `${V1}/notifications/${id}/read`,
    markAllRead: `${V1}/notifications/read-all`,
    delete:      (id: string) => `${V1}/notifications/${id}`,
  },

  staff: {
    schedules: {
      myWeekly: `${V1}/staff/schedules/my-weekly`,
      register: `${V1}/staff/schedules/register`,
      cancel:   (id: string) => `${V1}/staff/schedules/${id}/cancel`,
    },
    attendance: {
      myCheckins:    `${V1}/staff/attendance/my-checkins`,
      myCheckinById: (id: string) => `${V1}/staff/attendance/my-checkins/${id}`,
    },
    payroll: {
      myPayslips:    `${V1}/staff/payroll/my-payslips`,
      myPayslipById: (id: string) => `${V1}/staff/payroll/my-payslips/${id}`,
    },
    kpi: {
      myKpi:      `${V1}/employees/my-kpi`,
      myKpisList: `${V1}/employees/my-kpi/list`,
      myKpiById:  (id: string) => `${V1}/employees/my-kpi/${id}`,
    },
    violations: {
      myViolations:    `${V1}/staff/violations/my-violations`,
      myViolationById: (id: string) => `${V1}/staff/violations/my-violations/${id}`,
    },
    penaltyRules: {
      list:      `${V1}/staff/penalty-rules`,
      byId:      (id: string) => `${V1}/staff/penalty-rules/${id}`,
      violators: (id: string) => `${V1}/staff/penalty-rules/${id}/violators`,
    },
  },

  memberViolations: {
    list:               `${V1}/member-violations`,
    byId:               (id: string) => `${V1}/member-violations/${id}`,
    penaltyRulesLookup: `${V1}/member-violations/penalty-rules-lookup`,
    uploadEvidence:     `${V1}/member-violations/upload-evidence`,
    review:             (id: string) => `${V1}/member-violations/${id}/review`,
  },

  consultations: {
    createPublic: `${V1}/public/consultations`,
    list:         `${V1}/admin/consultations`,
    byId:         (id: string) => `${V1}/admin/consultations/${id}`,
    updateStatus: (id: string) => `${V1}/admin/consultations/${id}/status`,
  },

  aiChat: {
    send:   `${V1}/public/ai-chat`,
    stream: `${V1}/public/ai-chat/stream`,
  },

  electronicContracts: {
    publicByToken:             (token: string) => `${V1}/public/electronic-contracts/${encodeURIComponent(token)}`,
    sign:                      (token: string) => `${V1}/public/electronic-contracts/${encodeURIComponent(token)}/sign`,
    publicPdf:                 (token: string) => `${V1}/public/electronic-contracts/${encodeURIComponent(token)}/pdf`,
    verifyByCode:              (contractNumber: string) => `${V1}/public/electronic-contracts/verify/${encodeURIComponent(contractNumber)}`,
    verifyPdf:                 `${V1}/public/electronic-contracts/verify-pdf`,
    adminByPackage:            (memberPackageId: string) => `${V1}/admin/electronic-contracts/by-package/${memberPackageId}`,
    adminByReference:          (documentType: string, referenceId: string) => `${V1}/admin/electronic-contracts/by-reference/${encodeURIComponent(documentType)}/${referenceId}`,
    adminResendLink:           (memberPackageId: string) => `${V1}/admin/electronic-contracts/by-package/${memberPackageId}/resend-link`,
    adminResendLinkByReference:(documentType: string, referenceId: string, signerRole?: string) =>
      `${V1}/admin/electronic-contracts/by-reference/${encodeURIComponent(documentType)}/${referenceId}/resend-link${signerRole ? `?signerRole=${encodeURIComponent(signerRole)}` : ''}`,
    adminDownloadPdf:          (contractId: string) => `${V1}/admin/electronic-contracts/${contractId}/pdf`,
  },
} as const;
