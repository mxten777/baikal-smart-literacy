export const ROUTES = {
  auth: {
    login: '/login',
  },

  // 학생
  student: {
    home: '/student/home',
    diagnostic: '/student/diagnostic',
    diagnosticTest: '/student/diagnostic/:testId',
    diagnosticResult: '/student/diagnostic/:testId/result',
    learning: '/student/learning',
    learningSession: '/student/learning/:contentId',
  },

  // 교사
  teacher: {
    dashboard: '/teacher/dashboard',
    students: '/teacher/students',
    studentDetail: '/teacher/students/:studentId',
    classes: '/teacher/classes',
  },

  // 학교 관리자
  schoolAdmin: {
    dashboard: '/school-admin/dashboard',
    teachers: '/school-admin/teachers',
    students: '/school-admin/students',
    reports: '/school-admin/reports',
  },

  // 교육청 관리자
  eduOffice: {
    dashboard: '/edu-office/dashboard',
    schools: '/edu-office/schools',
    schoolDetail: '/edu-office/schools/:schoolId',
    reports: '/edu-office/reports',
  },
} as const
