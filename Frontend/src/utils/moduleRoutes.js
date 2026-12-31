export const MODULE_METADATA = {
  STUDENT_RECORDS: {
    label: 'Student Records',
    category: 'Academics',
    description: 'Student directory, institutional IDs, and academic standing.',
  },
  CURRICULUM: {
    label: 'Courses & Subjects',
    category: 'Academics',
    description: 'Course catalog, syllabus structure, and subject assignments.',
  },
  TIMETABLE: {
    label: 'Time Tables',
    category: 'Academics',
    description: 'Class schedules, rooms, and examination timetables.',
  },
  ATTENDANCE: {
    label: 'Attendance',
    category: 'Academics',
    description: 'Attendance percentages, registers, and condonation workflows.',
  },
  EXAMINATION: {
    label: 'Marks & Results',
    category: 'Academics',
    description: 'Examination marks, CSV grade uploads, results, and hall tickets.',
  },
  LMS: {
    label: 'LMS & Materials',
    category: 'Academics',
    description: 'Lecture notes, course materials, and student assignments.',
  },
  ANALYTICS: {
    label: 'Dashboard',
    category: 'Core',
    description: 'Role-aware campus dashboard, academic metrics, and operational telemetry.',
  },
  HOSTEL: {
    label: 'Hostel & Gate Passes',
    category: 'Hostel & Campus',
    description: 'Residence hall allocation, student out-passes, and warden approvals.',
  },
  INFRASTRUCTURE: {
    label: 'Maintenance Tickets',
    category: 'Hostel & Campus',
    description: 'Campus and residence hall infrastructure maintenance requests.',
  },
  FEES: {
    label: 'Fees & Payments',
    category: 'Hostel & Campus',
    description: 'Fee demand ledgers, balances, and payment receipts.',
  },
  LIBRARY: {
    label: 'Library',
    category: 'Hostel & Campus',
    description: 'Central library catalog, borrowed books, and fine status.',
  },
  TRANSPORT: {
    label: 'Transport',
    category: 'Hostel & Campus',
    description: 'Campus bus routes, shuttle schedules, and pass allocations.',
  },
  STUDENT_SERVICES: {
    label: 'Student Services',
    category: 'Hostel & Campus',
    description: 'No-due clearance, support tickets, counselling, and campus services.',
  },
  USER_CONFIG: {
    label: 'User Management',
    category: 'Administration',
    description: 'User CRUD, access packages, permission overrides, and governance.',
  },
  ADMISSION: {
    label: 'Admissions Desk',
    category: 'Admissions',
    description: 'Student registration, ₹15,000 Razorpay fee, sequential University IDs & onboarding verification codes.',
  },
};

export function resolveModuleDestination(moduleKey, { role, permissions } = {}) {
  const modPerms = permissions?.[moduleKey] || {};
  const actions = modPerms.actions || [];
  const scope = modPerms.scope || 'SELF';
  const canMutate = ['CREATE', 'EDIT', 'UPLOAD', 'DELETE', 'APPROVE'].some((a) => actions.includes(a));

  switch (moduleKey) {
    case 'ANALYTICS':
      return { path: '/portal/dashboard', label: 'Dashboard', mode: 'Overview' };
    case 'USER_CONFIG':
      return { path: '/portal/admin/users', label: 'User Management', mode: 'Full Control' };
    case 'ADMISSION':
      return { path: '/portal/admissions', label: 'Admissions Desk', mode: canMutate ? 'Register & Issue IDs' : 'View Only' };
    case 'STUDENT_RECORDS':
      if(role==='ADMISSION') return {path:'/portal/admissions?tab=enrollment',label:'Admission Enrollment',mode:'View Only'};
      if (role === 'STUDENT' && scope === 'SELF') {
        return { path: '/portal/lms/courses', label: 'Courses & Subjects', mode: 'View Only' };
      }
      return { path: '/portal/student-records', label: role === 'FACULTY' ? 'Student Information' : 'Student Records', mode: canMutate ? 'Edit' : 'View Only' };
    case 'CURRICULUM':
      return canMutate && role==='ADMIN'
        ? { path: '/portal/admin/courses', label: 'Manage Courses', mode: 'Edit & Manage' }
        : { path: '/portal/lms/courses', label: 'Courses & Subjects', mode: 'View Only' };
    case 'TIMETABLE':
      return { path: '/portal/klerp/timetable', label: canMutate ? 'Manage Time Tables' : 'Time Tables', mode: canMutate ? 'Edit' : 'View Only' };
    case 'ATTENDANCE':
      if (canMutate) return { path: '/portal/faculty/attendance', label: 'Manage Attendance', mode: 'Edit' };
      if (role === 'STUDENT') return { path: '/portal/student/attendance', label: 'My Attendance', mode: 'View Only' };
      return { path: '/portal/faculty/attendance-roster', label: 'Attendance Roster', mode: 'View Only' };
    case 'EXAMINATION':
      if (canMutate) return { path: '/portal/faculty/marks', label: 'Marks & CSV Upload', mode: 'Edit & Upload' };
      if (role === 'STUDENT') return { path: '/portal/student/results', label: 'Marks & Results', mode: 'View Only' };
      return { path: '/portal/faculty/marks-view', label: 'Marks Ledger', mode: 'View Only' };
    case 'LMS':
      if (canMutate) return { path: '/portal/lms/instructor/courses', label: 'LMS Uploads & Assignments', mode: 'Edit & Upload' };
      if (role === 'STUDENT') return { path: '/portal/lms/student/courses', label: 'Courses & Materials', mode: 'View Only' };
      return { path: '/portal/lms/materials', label: 'LMS Materials', mode: 'View Only' };
    case 'HOSTEL': {
      const isHostelManager = actions.includes('APPROVE') || actions.includes('DELETE') || role === 'WARDEN' || role === 'ADMIN';
      return isHostelManager
        ? { path: '/portal/services/hostel', label: 'Hostel & Gate Passes', mode: 'Approve & Manage' }
        : { path: '/portal/student/hostel', label: 'My Hostel', mode: actions.includes('CREATE') ? 'Request Out-Pass' : 'View Only' };
    }
    case 'INFRASTRUCTURE':
      return { path: '/portal/klerp/ticketing', label: 'Maintenance Tickets', mode: canMutate ? 'Manage' : 'View Only' };
    case 'FEES':
      if(role==='ADMISSION') return {path:'/portal/admissions?tab=payments',label:'Admission Finance',mode:'Admission Receipts'};
      return { path: '/portal/finance/fees', label: 'Fees & Payments', mode: canMutate ? 'Manage' : 'View Only' };
    case 'LIBRARY':
      return { path: '/portal/services/library', label: 'Library', mode: canMutate ? 'Manage' : 'View Only' };
    case 'TRANSPORT':
      return { path: '/portal/klerp/transport', label: 'Transport', mode: canMutate ? 'Manage' : 'View Only' };
    case 'STUDENT_SERVICES':
      return { path: role==='STUDENT'?'/portal/klerp/nodue':'/portal/klerp/nodue?tab=Clearance+Queue', label: role==='STUDENT'?'Student Services & No-Due':'No-Due Clearance Queue', mode: canMutate ? 'Manage' : 'View Only' };
    default:
      return { path: '/portal/overview', label: moduleKey, mode: 'View' };
  }
}
