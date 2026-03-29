import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AdminLayout } from '@/layouts/AdminLayout'
import { StudentLayout } from '@/layouts/StudentLayout'
import { ROUTES } from '@/constants/routes'
import { initializeAuth } from '@/services/auth.service'

// Lazy 로딩으로 코드 분할
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'))

// 학생
const StudentHomePage = lazy(() => import('@/pages/student/StudentHomePage'))
const LearningListPage = lazy(() => import('@/pages/student/LearningListPage'))
const LearningSessionPage = lazy(() => import('@/pages/student/LearningSessionPage'))
const DiagnosticTestPage = lazy(() => import('@/pages/student/DiagnosticTestPage'))
const DiagnosticResultPage = lazy(() => import('@/pages/student/DiagnosticResultPage'))

// 교사
const TeacherDashboardPage = lazy(() => import('@/pages/teacher/TeacherDashboardPage'))
const StudentListPage = lazy(() => import('@/pages/teacher/StudentListPage'))
const StudentDetailPage = lazy(() => import('@/pages/teacher/StudentDetailPage'))

// 학교 관리자
const SchoolDashboardPage = lazy(() => import('@/pages/school-admin/SchoolDashboardPage'))
const TeacherManagementPage = lazy(() => import('@/pages/school-admin/TeacherManagementPage'))
const StudentManagementPage = lazy(() => import('@/pages/school-admin/StudentManagementPage'))

// 교육청 관리자
const EduOfficeDashboardPage = lazy(() => import('@/pages/edu-office/EduOfficeDashboardPage'))
const EduOfficeSchoolsPage = lazy(() => import('@/pages/edu-office/EduOfficeSchoolsPage'))
const EduOfficeSchoolDetailPage = lazy(() => import('@/pages/edu-office/EduOfficeSchoolDetailPage'))
const EduOfficeReportsPage = lazy(() => import('@/pages/edu-office/EduOfficeReportsPage'))

export default function App() {
  useEffect(() => {
    initializeAuth()
  }, [])

  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingSpinner fullScreen />}>
        <Routes>
          {/* 공개 경로 */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* ─── 학생 ─── */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route element={<StudentLayout />}>
              <Route path={ROUTES.student.home} element={<StudentHomePage />} />
              <Route path={ROUTES.student.learning} element={<LearningListPage />} />
              <Route path={ROUTES.student.learningSession} element={<LearningSessionPage />} />
              <Route path={ROUTES.student.diagnostic} element={<LearningListPage />} />
              <Route path={ROUTES.student.diagnosticTest} element={<DiagnosticTestPage />} />
              <Route path={ROUTES.student.diagnosticResult} element={<DiagnosticResultPage />} />
            </Route>
          </Route>

          {/* ─── 교사 ─── */}
          <Route element={<ProtectedRoute allowedRoles={['teacher']} />}>
            <Route element={<AdminLayout />}>
              <Route path={ROUTES.teacher.dashboard} element={<TeacherDashboardPage />} />
              <Route path={ROUTES.teacher.students} element={<StudentListPage />} />
              <Route path={ROUTES.teacher.studentDetail} element={<StudentDetailPage />} />
              <Route path={ROUTES.teacher.classes} element={<TeacherDashboardPage />} />
            </Route>
          </Route>

          {/* ─── 학교 관리자 ─── */}
          <Route element={<ProtectedRoute allowedRoles={['school_admin']} />}>
            <Route element={<AdminLayout />}>
              <Route path={ROUTES.schoolAdmin.dashboard} element={<SchoolDashboardPage />} />
              <Route path={ROUTES.schoolAdmin.teachers} element={<TeacherManagementPage />} />
              <Route path={ROUTES.schoolAdmin.students} element={<StudentManagementPage />} />
              <Route path={ROUTES.schoolAdmin.reports} element={<SchoolDashboardPage />} />
            </Route>
          </Route>

          {/* ─── 교육청 관리자 ─── */}
          <Route element={<ProtectedRoute allowedRoles={['education_office_admin']} />}>
            <Route element={<AdminLayout />}>
              <Route path={ROUTES.eduOffice.dashboard} element={<EduOfficeDashboardPage />} />
              <Route path={ROUTES.eduOffice.schools} element={<EduOfficeSchoolsPage />} />
              <Route path={ROUTES.eduOffice.schoolDetail} element={<EduOfficeSchoolDetailPage />} />
              <Route path={ROUTES.eduOffice.reports} element={<EduOfficeReportsPage />} />
            </Route>
          </Route>

          {/* 404 */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
