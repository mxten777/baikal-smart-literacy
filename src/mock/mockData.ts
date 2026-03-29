import type {
  EducationOffice,
  School,
  Teacher,
  Student,
  Class,
  ClassStudent,
  TeacherClass,
  DiagnosticTest,
  DiagnosticQuestion,
  DiagnosticAttempt,
  LearningContent,
  LearningSession,
  RiskScore,
  Notification,
} from '@/types/database.types'
import type { Profile } from '@/types/auth.types'

// ============================================================
// 교육청
// ============================================================
export const mockEducationOffices: EducationOffice[] = [
  {
    id: 'eo-001',
    name: '○○시교육청',
    region: '○○시',
    contact_email: 'edu@oocity.go.kr',
    contact_phone: '02-1234-5678',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
]

// ============================================================
// 학교
// ============================================================
export const mockSchools: School[] = [
  {
    id: 'sch-001',
    education_office_id: 'eo-001',
    name: '행복초등학교',
    address: '○○시 행복동 1번지',
    principal_name: '김교장',
    contact_phone: '02-1111-1111',
    school_code: 'SCH001',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'sch-002',
    education_office_id: 'eo-001',
    name: '희망초등학교',
    address: '○○시 희망동 2번지',
    principal_name: '이교장',
    contact_phone: '02-2222-2222',
    school_code: 'SCH002',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'sch-003',
    education_office_id: 'eo-001',
    name: '미래초등학교',
    address: '○○시 미래동 3번지',
    principal_name: '박교장',
    contact_phone: '02-3333-3333',
    school_code: 'SCH003',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
]

// ============================================================
// 프로필 (auth.users 연계)
// ============================================================
export const mockProfiles: Profile[] = [
  // 교육청 관리자
  {
    id: 'prof-edu-001',
    role: 'education_office_admin',
    full_name: '김교육관',
    email: 'edu_admin01@demo.co.kr',
    school_id: null,
    education_office_id: 'eo-001',
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  // 학교 관리자
  {
    id: 'prof-sadm-001',
    role: 'school_admin',
    full_name: '김관리자',
    email: 'school_admin01@demo.co.kr',
    school_id: 'sch-001',
    education_office_id: null,
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  // 교사 3명
  {
    id: 'prof-tch-001',
    role: 'teacher',
    full_name: '이선생',
    email: 'teacher01@demo.co.kr',
    school_id: 'sch-001',
    education_office_id: null,
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'prof-tch-002',
    role: 'teacher',
    full_name: '박선생',
    email: 'teacher02@demo.co.kr',
    school_id: 'sch-001',
    education_office_id: null,
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  // 학생 프로필
  ...Array.from({ length: 15 }, (_, i) => ({
    id: `prof-stu-${String(i + 1).padStart(3, '0')}`,
    role: 'student' as const,
    full_name: ['김민준','이서연','박수호','최지우','정하은','강민서','윤채원','임지훈','한소율','오예준','신지아','황도현','류서준','배하린','남주원'][i],
    email: `student${String(i + 1).padStart(2, '0')}@demo.co.kr`,
    school_id: 'sch-001',
    education_office_id: null,
    avatar_url: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  })),
]

// ============================================================
// 교사
// ============================================================
export const mockTeachers: Teacher[] = [
  {
    id: 'tch-001',
    profile_id: 'prof-tch-001',
    school_id: 'sch-001',
    employee_number: 'T001',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    profile: { full_name: '이선생', email: 'teacher01@demo.co.kr' },
  },
  {
    id: 'tch-002',
    profile_id: 'prof-tch-002',
    school_id: 'sch-001',
    employee_number: 'T002',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    profile: { full_name: '박선생', email: 'teacher02@demo.co.kr' },
  },
  {
    id: 'tch-003',
    profile_id: 'prof-tch-003',
    school_id: 'sch-001',
    employee_number: 'T003',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    profile: { full_name: '최선생', email: 'teacher03@demo.co.kr' },
  },
]

// ============================================================
// 학생
// ============================================================
const studentNames = ['김민준','이서연','박수호','최지우','정하은','강민서','윤채원','임지훈','한소율','오예준','신지아','황도현','류서준','배하린','남주원']
const gradeData = [1,1,1,1,1,2,2,2,2,2,3,3,3,3,3]

export const mockStudents: Student[] = studentNames.map((name, i) => ({
  id: `stu-${String(i + 1).padStart(3, '0')}`,
  profile_id: `prof-stu-${String(i + 1).padStart(3, '0')}`,
  school_id: 'sch-001',
  student_number: `2026${String(i + 1).padStart(4, '0')}`,
  grade: gradeData[i],
  birth_date: null,
  gender: i % 2 === 0 ? 'M' : 'F',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  profile: {
    full_name: name,
    email: `student${String(i + 1).padStart(2, '0')}@demo.co.kr`,
  },
}))

// ============================================================
// 학급
// ============================================================
export const mockClasses: Class[] = [
  { id: 'cls-001', school_id: 'sch-001', name: '1학년 1반', grade: 1, class_number: 1, year: 2026, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'cls-002', school_id: 'sch-001', name: '2학년 1반', grade: 2, class_number: 1, year: 2026, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'cls-003', school_id: 'sch-001', name: '3학년 1반', grade: 3, class_number: 1, year: 2026, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
]

// 학급-학생 연결
export const mockClassStudents: ClassStudent[] = [
  // 1학년: stu-001~005 → cls-001
  ...Array.from({ length: 5 }, (_, i) => ({
    id: `cs-${i + 1}`,
    class_id: 'cls-001',
    student_id: `stu-${String(i + 1).padStart(3, '0')}`,
    enrolled_at: '2026-03-01T00:00:00Z',
  })),
  // 2학년: stu-006~010 → cls-002
  ...Array.from({ length: 5 }, (_, i) => ({
    id: `cs-${i + 6}`,
    class_id: 'cls-002',
    student_id: `stu-${String(i + 6).padStart(3, '0')}`,
    enrolled_at: '2026-03-01T00:00:00Z',
  })),
  // 3학년: stu-011~015 → cls-003
  ...Array.from({ length: 5 }, (_, i) => ({
    id: `cs-${i + 11}`,
    class_id: 'cls-003',
    student_id: `stu-${String(i + 11).padStart(3, '0')}`,
    enrolled_at: '2026-03-01T00:00:00Z',
  })),
]

// 교사-학급 연결 (이선생 → 1학년 담임, 박선생 → 2학년, 최선생 → 3학년)
export const mockTeacherClasses: TeacherClass[] = [
  { id: 'tc-001', teacher_id: 'tch-001', class_id: 'cls-001', is_homeroom: true, assigned_at: '2026-03-01T00:00:00Z' },
  { id: 'tc-002', teacher_id: 'tch-002', class_id: 'cls-002', is_homeroom: true, assigned_at: '2026-03-01T00:00:00Z' },
  { id: 'tc-003', teacher_id: 'tch-003', class_id: 'cls-003', is_homeroom: true, assigned_at: '2026-03-01T00:00:00Z' },
]

// ============================================================
// 진단 테스트
// ============================================================
export const mockDiagnosticTests: DiagnosticTest[] = [
  { id: 'test-001', title: '1학년 기본 읽기 진단', description: '1학년 수준의 기본 읽기 능력을 평가합니다.', grade_level: 1, difficulty: 1, time_limit_seconds: null, is_active: true, created_at: '2026-01-01T00:00:00Z' },
  { id: 'test-002', title: '2학년 기본 읽기 진단', description: '2학년 수준의 읽기 이해력을 평가합니다.', grade_level: 2, difficulty: 2, time_limit_seconds: null, is_active: true, created_at: '2026-01-01T00:00:00Z' },
  { id: 'test-003', title: '3학년 기본 읽기 진단', description: '3학년 수준의 읽기 및 독해력을 평가합니다.', grade_level: 3, difficulty: 3, time_limit_seconds: null, is_active: true, created_at: '2026-01-01T00:00:00Z' },
]

// ============================================================
// 진단 문항 (test-001 기준 10문항)
// ============================================================
export const mockDiagnosticQuestions: DiagnosticQuestion[] = [
  // 읽기 문항 6개
  { id: 'q-001', test_id: 'test-001', question_text: '다음 빈칸에 알맞은 낱말을 고르세요.\n"강아지가 _____ 위에 앉았습니다."', question_type: 'fill_blank', correct_answer: '의자', choices: { options: ['의자','나무','물컵','공책'], correct: '의자' }, order_index: 1, points: 10, error_category: 'vocabulary', created_at: '2026-01-01T00:00:00Z' },
  { id: 'q-002', test_id: 'test-001', question_text: '다음 낱말의 받침으로 알맞은 것을 고르세요.\n"공___"', question_type: 'fill_blank', correct_answer: 'ㅇ', choices: { options: ['ㅇ','ㄱ','ㄴ','ㄹ'], correct: 'ㅇ' }, order_index: 2, points: 10, error_category: 'batchim', created_at: '2026-01-01T00:00:00Z' },
  { id: 'q-003', test_id: 'test-001', question_text: '"사과"와 "나무"를 이어주는 말을 고르세요.\n"사과___ 빨갛습니다."', question_type: 'fill_blank', correct_answer: '는', choices: { options: ['는','을','이','가'], correct: '는' }, order_index: 3, points: 10, error_category: 'sentence_structure', created_at: '2026-01-01T00:00:00Z' },
  { id: 'q-004', test_id: 'test-001', question_text: '다음 낱말의 올바른 표기를 고르세요.\n"꼬치 → ___"', question_type: 'fill_blank', correct_answer: '꽃이', choices: { options: ['꽃이','꼬치','꽃치','꼬지'], correct: '꽃이' }, order_index: 4, points: 10, error_category: 'phonics', created_at: '2026-01-01T00:00:00Z' },
  { id: 'q-005', test_id: 'test-001', question_text: '"닭"의 받침 소리는 무엇인가요?', question_type: 'fill_blank', correct_answer: 'ㄱ', choices: { options: ['ㄱ','ㄹ','ㅎ','ㄷ'], correct: 'ㄱ' }, order_index: 5, points: 10, error_category: 'batchim', created_at: '2026-01-01T00:00:00Z' },
  { id: 'q-006', test_id: 'test-001', question_text: '다음 중 올바른 문장을 고르세요.', question_type: 'fill_blank', correct_answer: '고양이가 앉았습니다', choices: { options: ['고양이가 앉았습니다','고양이이 앉아습니다','고양이가 앉읍니다','고양이 앉았습니다'], correct: '고양이가 앉았습니다' }, order_index: 6, points: 10, error_category: 'sentence_structure', created_at: '2026-01-01T00:00:00Z' },
  // 이해도 문항 4개
  { id: 'q-007', test_id: 'test-001', question_text: '[지문]\n토끼와 거북이가 달리기 경주를 했습니다. 토끼는 낮잠을 자다가 늦었고, 거북이가 먼저 결승선에 도착했습니다.\n\n경주에서 이긴 동물은 누구인가요?', question_type: 'comprehension_mc', correct_answer: '거북이', choices: { options: ['토끼','거북이','강아지','고양이'], correct: '거북이' }, order_index: 7, points: 10, error_category: 'vocabulary', created_at: '2026-01-01T00:00:00Z' },
  { id: 'q-008', test_id: 'test-001', question_text: '[지문]\n토끼와 거북이가 달리기 경주를 했습니다. 토끼는 낮잠을 자다가 늦었고, 거북이가 먼저 결승선에 도착했습니다.\n\n토끼는 왜 졌나요?', question_type: 'comprehension_mc', correct_answer: '낮잠을 잤기 때문', choices: { options: ['낮잠을 잤기 때문','너무 빨리 달렸기 때문','길을 잃었기 때문','다쳤기 때문'], correct: '낮잠을 잤기 때문' }, order_index: 8, points: 10, error_category: 'sentence_structure', created_at: '2026-01-01T00:00:00Z' },
  { id: 'q-009', test_id: 'test-001', question_text: '[지문]\n엄마가 시장에서 사과 세 개와 바나나 두 개를 샀습니다.\n\n엄마가 산 과일은 모두 몇 개인가요?', question_type: 'comprehension_mc', correct_answer: '5개', choices: { options: ['3개','4개','5개','6개'], correct: '5개' }, order_index: 9, points: 10, error_category: 'vocabulary', created_at: '2026-01-01T00:00:00Z' },
  { id: 'q-010', test_id: 'test-001', question_text: '[지문]\n봄이 되면 꽃이 핍니다. 개나리는 노랗고, 진달래는 분홍색입니다.\n\n개나리 꽃의 색깔은 무엇인가요?', question_type: 'comprehension_mc', correct_answer: '노랑', choices: { options: ['분홍','노랑','파랑','하양'], correct: '노랑' }, order_index: 10, points: 10, error_category: 'vocabulary', created_at: '2026-01-01T00:00:00Z' },
]

// ============================================================
// 학습 콘텐츠
// ============================================================
export const mockLearningContents: LearningContent[] = [
  {
    id: 'lc-001',
    title: '받침 낱말 집중 훈련 Level 1',
    content_type: 'exercise',
    grade_level: 1,
    difficulty_level: 1,
    skill_focus: ['batchim'],
    description: '받침이 있는 낱말을 읽고 쓰는 기초 훈련입니다.',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    content_body: {
      items: [
        { index: 1, question: '"공"의 받침은?', type: 'multiple_choice', choices: ['ㅇ','ㄱ','ㄴ','ㄹ'], answer: 'ㅇ', hint: '공은 둥근 모양이에요.', error_category: 'batchim' },
        { index: 2, question: '"산"의 받침은?', type: 'multiple_choice', choices: ['ㄴ','ㅇ','ㄱ','ㄷ'], answer: 'ㄴ', hint: '산은 높이 솟아있어요.', error_category: 'batchim' },
        { index: 3, question: '"달"에서 받침 글자를 고르세요.', type: 'multiple_choice', choices: ['ㄹ','ㅇ','ㄱ','ㄴ'], answer: 'ㄹ', hint: '달은 밤에 뜹니다.', error_category: 'batchim' },
        { index: 4, question: '"밥"의 받침은?', type: 'multiple_choice', choices: ['ㅂ','ㅇ','ㄴ','ㄹ'], answer: 'ㅂ', hint: '밥은 먹는 음식이에요.', error_category: 'batchim' },
        { index: 5, question: '"책"의 받침은?', type: 'multiple_choice', choices: ['ㄱ','ㄴ','ㄹ','ㅇ'], answer: 'ㄱ', hint: '책은 읽는 물건이에요.', error_category: 'batchim' },
        { index: 6, question: '"꽃"을 소리 나는 대로 쓰면?', type: 'multiple_choice', choices: ['꼳','꼿','꽃','꽂'], answer: '꼳', hint: '꽃은 봄에 피어요.', error_category: 'phonics' },
        { index: 7, question: '"닭"을 소리 나는 대로 쓰면?', type: 'multiple_choice', choices: ['닥','달','닯','닭'], answer: '닥', hint: '닭은 꼬끼오 하고 울어요.', error_category: 'phonics' },
        { index: 8, question: '다음 중 받침이 없는 낱말은?', type: 'multiple_choice', choices: ['나비','공','산','달'], answer: '나비', hint: '나비는 날개가 있어요.', error_category: 'batchim' },
      ],
    },
  },
  {
    id: 'lc-002',
    title: '짧은 문장 이해력 훈련 Level 1',
    content_type: 'quiz',
    grade_level: 1,
    difficulty_level: 1,
    skill_focus: ['vocabulary', 'sentence_structure'],
    description: '짧은 문장을 읽고 내용을 이해하는 훈련입니다.',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    content_body: {
      items: [
        { index: 1, question: '"고양이가 밥을 먹습니다." → 누가 밥을 먹나요?', type: 'multiple_choice', choices: ['강아지','고양이','토끼','새'], answer: '고양이', error_category: 'vocabulary' },
        { index: 2, question: '"하늘이 파랗습니다." → 하늘의 색깔은?', type: 'multiple_choice', choices: ['빨강','파랑','노랑','초록'], answer: '파랑', error_category: 'vocabulary' },
        { index: 3, question: '"엄마가 시장에 갔습니다." → 어디에 갔나요?', type: 'multiple_choice', choices: ['학교','공원','시장','병원'], answer: '시장', error_category: 'sentence_structure' },
        { index: 4, question: '"사과는 빨갛고 바나나는 노랗습니다." → 노란 과일은?', type: 'multiple_choice', choices: ['사과','바나나','포도','수박'], answer: '바나나', error_category: 'vocabulary' },
        { index: 5, question: '"비가 와서 우산을 썼습니다." → 왜 우산을 썼나요?', type: 'multiple_choice', choices: ['햇빛 때문에','바람 때문에','비 때문에','눈 때문에'], answer: '비 때문에', error_category: 'sentence_structure' },
        { index: 6, question: '"강아지가 공을 가지고 놉니다." → 강아지가 가지고 노는 것은?', type: 'multiple_choice', choices: ['공','뼈다귀','공책','사과'], answer: '공', error_category: 'vocabulary' },
      ],
    },
  },
]

// ============================================================
// 위험도 점수 이력 (학생별 mock 데이터)
// ============================================================
const riskScoreData: Array<{ studentId: string; scores: Array<{ date: string; ras: number; cs: number; lcr: number; res: number }> }> = [
  { studentId: 'stu-001', scores: [{ date: '2026-01-15', ras: 48, cs: 42, lcr: 30, res: 55 }, { date: '2026-02-10', ras: 52, cs: 48, lcr: 35, res: 50 }, { date: '2026-03-15', ras: 52, cs: 48, lcr: 30, res: 55 }] }, // 위험
  { studentId: 'stu-002', scores: [{ date: '2026-01-15', ras: 72, cs: 68, lcr: 60, res: 20 }, { date: '2026-02-10', ras: 75, cs: 70, lcr: 65, res: 18 }, { date: '2026-03-15', ras: 72, cs: 68, lcr: 60, res: 20 }] }, // 관심
  { studentId: 'stu-003', scores: [{ date: '2026-01-15', ras: 90, cs: 88, lcr: 85, res: 5 }, { date: '2026-02-10', ras: 92, cs: 90, lcr: 88, res: 3 }, { date: '2026-03-15', ras: 90, cs: 88, lcr: 85, res: 5 }] }, // 정상
  { studentId: 'stu-004', scores: [{ date: '2026-01-15', ras: 65, cs: 60, lcr: 55, res: 25 }, { date: '2026-03-15', ras: 65, cs: 60, lcr: 55, res: 25 }] }, // 관심
  { studentId: 'stu-005', scores: [{ date: '2026-03-15', ras: 88, cs: 85, lcr: 80, res: 8 }] }, // 정상
  { studentId: 'stu-006', scores: [{ date: '2026-03-15', ras: 45, cs: 40, lcr: 25, res: 60 }] }, // 위험
  { studentId: 'stu-007', scores: [{ date: '2026-03-15', ras: 78, cs: 75, lcr: 70, res: 15 }] }, // 관심
  { studentId: 'stu-008', scores: [{ date: '2026-03-15', ras: 92, cs: 90, lcr: 88, res: 4 }] }, // 정상
  { studentId: 'stu-009', scores: [{ date: '2026-03-15', ras: 55, cs: 50, lcr: 40, res: 45 }] }, // 위험
  { studentId: 'stu-010', scores: [{ date: '2026-03-15', ras: 82, cs: 80, lcr: 75, res: 10 }] }, // 정상
  { studentId: 'stu-011', scores: [{ date: '2026-03-15', ras: 70, cs: 65, lcr: 60, res: 22 }] }, // 관심
  { studentId: 'stu-012', scores: [{ date: '2026-03-15', ras: 95, cs: 92, lcr: 90, res: 2 }] }, // 정상
  { studentId: 'stu-013', scores: [{ date: '2026-03-15', ras: 58, cs: 53, lcr: 45, res: 40 }] }, // 위험
  { studentId: 'stu-014', scores: [{ date: '2026-03-15', ras: 86, cs: 84, lcr: 80, res: 7 }] }, // 정상
  { studentId: 'stu-015', scores: [{ date: '2026-03-15', ras: 68, cs: 63, lcr: 55, res: 30 }] }, // 관심
]

// TRS 계산 함수
function calcTRS(ras: number, cs: number, lcr: number, res: number) {
  return Math.max(0, Math.min(100, Math.round(ras * 0.4 + cs * 0.35 + lcr * 0.15 - res * 0.1)))
}
function toLevel(trs: number): 'normal' | 'attention' | 'danger' {
  if (trs >= 85) return 'normal'
  if (trs >= 60) return 'attention'
  return 'danger'
}

export const mockRiskScores: RiskScore[] = riskScoreData.flatMap(({ studentId, scores }, si) =>
  scores.map((s, idx) => {
    const trs = calcTRS(s.ras, s.cs, s.lcr, s.res)
    return {
      id: `rs-${si + 1}-${idx + 1}`,
      student_id: studentId,
      attempt_id: null,
      calculated_at: `${s.date}T09:00:00Z`,
      reading_accuracy_score: s.ras,
      comprehension_score: s.cs,
      learning_completion_rate: s.lcr,
      repeated_error_score: s.res,
      total_risk_score: trs,
      risk_level: toLevel(trs),
      notes: null,
      created_at: `${s.date}T09:00:00Z`,
    }
  })
)

// 학생별 최신 risk_score 헬퍼
export function getLatestRiskScore(studentId: string): RiskScore | undefined {
  return mockRiskScores
    .filter((rs) => rs.student_id === studentId)
    .sort((a, b) => b.calculated_at.localeCompare(a.calculated_at))[0]
}

// ============================================================
// 학습 세션 (더미)
// ============================================================
export const mockLearningSessions: LearningSession[] = [
  { id: 'ls-001', student_id: 'stu-001', content_id: 'lc-001', started_at: '2026-03-20T10:00:00Z', completed_at: '2026-03-20T10:15:00Z', status: 'completed', score: 62.5, created_at: '2026-03-20T10:00:00Z', content: { title: '받침 낱말 집중 훈련 Level 1', skill_focus: ['batchim'] } },
  { id: 'ls-002', student_id: 'stu-001', content_id: 'lc-002', started_at: '2026-03-22T10:00:00Z', completed_at: null, status: 'in_progress', score: null, created_at: '2026-03-22T10:00:00Z', content: { title: '짧은 문장 이해력 훈련 Level 1', skill_focus: ['vocabulary'] } },
  { id: 'ls-003', student_id: 'stu-002', content_id: 'lc-001', started_at: '2026-03-21T10:00:00Z', completed_at: '2026-03-21T10:12:00Z', status: 'completed', score: 75, created_at: '2026-03-21T10:00:00Z', content: { title: '받침 낱말 집중 훈련 Level 1', skill_focus: ['batchim'] } },
  { id: 'ls-004', student_id: 'stu-003', content_id: 'lc-002', started_at: '2026-03-23T10:00:00Z', completed_at: '2026-03-23T10:18:00Z', status: 'completed', score: 90, created_at: '2026-03-23T10:00:00Z', content: { title: '짧은 문장 이해력 훈련 Level 1', skill_focus: ['vocabulary'] } },
]

// ============================================================
// 진단 시도 더미
// ============================================================
export const mockDiagnosticAttempts: DiagnosticAttempt[] = [
  { id: 'da-001', student_id: 'stu-001', test_id: 'test-001', started_at: '2026-03-15T09:00:00Z', completed_at: '2026-03-15T09:20:00Z', status: 'completed', total_score: 50, created_at: '2026-03-15T09:00:00Z' },
  { id: 'da-002', student_id: 'stu-002', test_id: 'test-001', started_at: '2026-03-15T09:30:00Z', completed_at: '2026-03-15T09:48:00Z', status: 'completed', total_score: 70, created_at: '2026-03-15T09:30:00Z' },
  { id: 'da-003', student_id: 'stu-003', test_id: 'test-001', started_at: '2026-03-15T10:00:00Z', completed_at: '2026-03-15T10:15:00Z', status: 'completed', total_score: 90, created_at: '2026-03-15T10:00:00Z' },
]

// ============================================================
// 알림
// ============================================================
export const mockNotifications: Notification[] = [
  { id: 'notif-001', recipient_id: 'prof-tch-001', sender_id: null, title: '위험 학생 알림', message: '김민준 학생의 진단 결과가 위험(🔴) 등급으로 산정되었습니다.', type: 'risk_alert', related_student_id: 'stu-001', is_read: false, created_at: '2026-03-15T09:20:00Z' },
  { id: 'notif-002', recipient_id: 'prof-tch-001', sender_id: null, title: '위험 학생 알림', message: '오예준 학생이 위험(🔴) 등급입니다. 확인해주세요.', type: 'risk_alert', related_student_id: 'stu-010', is_read: false, created_at: '2026-03-15T09:25:00Z' },
  { id: 'notif-003', recipient_id: 'prof-tch-001', sender_id: null, title: '리포트 생성 완료', message: '이서연 학생의 월간 리포트가 생성되었습니다.', type: 'report_ready', related_student_id: 'stu-002', is_read: true, created_at: '2026-03-14T11:00:00Z' },
]

// ============================================================
// 데모 로그인 계정 목록
// ============================================================
export const DEMO_ACCOUNTS = [
  { email: 'student01@demo.co.kr', password: 'Student1234', role: 'student' as const, name: '김민준 (학생)', profileId: 'prof-stu-001' },
  { email: 'teacher01@demo.co.kr', password: 'Teacher1234', role: 'teacher' as const, name: '이선생 (교사)', profileId: 'prof-tch-001' },
  { email: 'school_admin01@demo.co.kr', password: 'Admin1234!', role: 'school_admin' as const, name: '김관리자 (학교관리자)', profileId: 'prof-sadm-001' },
  { email: 'edu_admin01@demo.co.kr', password: 'Admin1234!', role: 'education_office_admin' as const, name: '김교육관 (교육청)', profileId: 'prof-edu-001' },
]

// ============================================================
// 교육청 통계용 학교별 요약 데이터
// ============================================================
export const mockSchoolStats = [
  { school_id: 'sch-001', school_name: '행복초등학교', total_students: 156, danger_count: 18, attention_count: 43, normal_count: 95, avg_score: 73, last_activity: '2026-03-29' },
  { school_id: 'sch-002', school_name: '희망초등학교', total_students: 142, danger_count: 12, attention_count: 38, normal_count: 92, avg_score: 76, last_activity: '2026-03-28' },
  { school_id: 'sch-003', school_name: '미래초등학교', total_students: 128, danger_count: 22, attention_count: 41, normal_count: 65, avg_score: 63, last_activity: '2026-03-27' },
]

// 월별 추이 (교육청 대시보드용)
export const mockMonthlyTrend = [
  { month: '1월', avg_score: 68, danger_count: 58 },
  { month: '2월', avg_score: 70, danger_count: 54 },
  { month: '3월', avg_score: 71, danger_count: 52 },
]
