const getBackendUrl = () => {
  const envUrl = import.meta.env.VITE_BACKEND_URL || import.meta.env.VITE_API_URL;
  if (envUrl) return envUrl.replace(/\/+$/, '').replace(/\/api$/, '');
  if (['localhost', '127.0.0.1'].includes(window.location.hostname)) return 'http://localhost:8001';
  return 'https://ai-recruitment-platform-lq78.onrender.com';
};

export const API_URL = `${getBackendUrl()}/api`;

type Id = string | number;

export const ENDPOINTS = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    forgotPassword: '/auth/forgot-password',
    changePassword: '/auth/change-password',
  },
  jobs: {
    list: '/jobs',
    byId: (id: Id) => `/jobs/${id}`,
    parseJd: '/jobs/parse-jd',
  },
  candidates: {
    applications: '/candidates/applications',
    profile: '/candidates/profile',
    applicants: '/candidates/applicants',
    applicant: (id: Id) => `/candidates/applicants/${id}`,
    applicantNotes: (id: Id) => `/candidates/applicants/${id}/notes`,
    applicantStatus: (id: Id) => `/candidates/applicants/${id}/status`,
    rejectionFeedback: (id: Id) => `/candidates/applications/${id}/rejection-feedback`,
    rateSkills: '/candidates/rate-skills',
    apply: '/candidates/apply',
    updateCv: '/candidates/update-cv',
    analyzeCv: '/candidates/analyze-cv',
    upgrade: '/candidates/upgrade',
    matchResume: '/candidates/match-resume',
    optimizeResume: '/candidates/optimize-resume',
    resumeFile: (id: Id) => `/candidates/resumes/${id}/download`,
  },
  assessments: {
    start: '/assessments/start',
    saveAnswer: '/assessments/save-answer',
    submit: '/assessments/submit',
    candidateTests: '/assessments/candidate/tests',
    report: (id: Id) => `/assessments/report/${id}`,
    reportAnalysis: (id: Id) => `/assessments/report/${id}/analysis`,
    adminTests: '/assessments/admin/tests',
  },
  interviews: {
    slots: '/interviews/slots',
    scheduled: '/interviews/scheduled',
    applicantSlots: (id: Id) => `/interviews/applicant/${id}/slots`,
    dashboardMetrics: '/interviews/dashboard-metrics',
    auditLogs: '/interviews/audit-logs',
    schedule: '/interviews/schedule',
    reminders: (id: Id) => `/interviews/${id}/reminders`,
    reminder: (id: Id) => `/interviews/${id}/reminder`,
    approval: (id: Id) => `/interviews/${id}/approval`,
    alternative: (id: Id) => `/interviews/${id}/alternative`,
    acceptAlternative: (id: Id) => `/interviews/${id}/accept-alternative`,
    confirm: (id: Id) => `/interviews/${id}/confirm`,
    cancel: (id: Id) => `/interviews/${id}/cancel`,
    evaluation: (id: Id) => `/interviews/${id}/evaluation`,
    session: (id: Id) => `/interviews/session/${id}`,
    nextQuestion: '/interviews/next-question',
    submitSession: '/interviews/submit-session',
    evaluate: (id: Id) => `/interviews/evaluate/${id}`,
  },
};
