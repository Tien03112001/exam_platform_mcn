import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import User from '#models/user'
import Group from '#models/group'
import Question from '#models/question'
import Exam from '#models/exam'
import ExamSession from '#models/exam_session'
import Attempt from '#models/attempt'
import ProctorEvent from '#models/proctor_event'
import Document from '#models/document'
import DocumentVersion from '#models/document_version'
import DocumentShare from '#models/document_share'
import DocumentView from '#models/document_view'
import grading from '#services/grading_service'
import paperService from '#services/paper_service'
import storage from '#services/storage_service'
import search from '#services/search_service'
import type { AttemptAnswers, Difficulty, QuestionOption, QuestionType } from '#types/domain'

/**
 * Dữ liệu test số lượng lớn. Chỉ chạy khi bật cờ SEED_BULK=1, cần chạy sau main_seeder.
 *
 *   docker compose run --rm -e SEED_BULK=1 migrate node ace db:seed --files database/seeders/bulk_demo_seeder.ts
 *
 * Tài khoản thêm (mật khẩu giống main_seeder):
 *   teacher2..teacher4@example.com / Teacher@123
 *   hv001..hv080@example.com       / Student@123
 */

// ---------- tiện ích ngẫu nhiên có seed để dữ liệu ổn định giữa các lần chạy ----------
let seed = 20261129
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}
const pick = <T>(items: readonly T[]) => items[Math.floor(rand() * items.length)]
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1))
const sample = <T>(items: readonly T[], n: number) => {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

// ---------- dữ liệu nguồn ----------
const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý']
const DEM = ['Văn', 'Thị', 'Minh', 'Đức', 'Thu', 'Hoài', 'Quốc', 'Thanh', 'Ngọc', 'Gia', 'Hữu', 'Bảo', 'Khánh', 'Anh']
const TEN = ['An', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hà', 'Hải', 'Hiếu', 'Hùng', 'Huy', 'Khoa', 'Lan', 'Linh', 'Long', 'Mai', 'Nam', 'Ngân', 'Phong', 'Phúc', 'Quân', 'Quỳnh', 'Sơn', 'Tâm', 'Thảo', 'Trang', 'Trung', 'Tú', 'Tuấn', 'Vy', 'Yến']
const fullName = () => `${pick(HO)} ${pick(DEM)} ${pick(TEN)}`

const PORTS: [string, string, string[]][] = [
  ['HTTP', '80', ['8080', '443', '21']],
  ['HTTPS', '443', ['80', '8443', '22']],
  ['SSH', '22', ['23', '21', '25']],
  ['FTP (điều khiển)', '21', ['20', '22', '69']],
  ['SMTP', '25', ['110', '143', '587']],
  ['DNS', '53', ['67', '123', '161']],
  ['POP3', '110', ['143', '25', '995']],
  ['IMAP', '143', ['110', '993', '25']],
  ['RDP', '3389', ['5900', '22', '445']],
  ['SMB', '445', ['139', '3389', '135']],
  ['LDAP', '389', ['636', '88', '443']],
  ['MySQL', '3306', ['5432', '1433', '27017']],
  ['PostgreSQL', '5432', ['3306', '1521', '6379']],
  ['Telnet', '23', ['22', '21', '25']],
  ['SNMP', '161', ['162', '514', '53']],
]
const ACRONYMS: [string, string, string[]][] = [
  ['CIA', 'Confidentiality, Integrity, Availability', ['Control, Inspect, Audit', 'Confidentiality, Identity, Access', 'Cipher, Integrity, Authentication']],
  ['IDS', 'Intrusion Detection System', ['Internet Defense Service', 'Identity Data Store', 'Integrated Domain Security']],
  ['VPN', 'Virtual Private Network', ['Verified Public Node', 'Virtual Packet Network', 'Visual Proxy Network']],
  ['MFA', 'Multi-Factor Authentication', ['Main Firewall Access', 'Managed File Archive', 'Multi-Frame Authorization']],
  ['PKI', 'Public Key Infrastructure', ['Private Key Index', 'Protected Kernel Interface', 'Public Key Integrity']],
  ['SIEM', 'Security Information and Event Management', ['Secure Internet Email Manager', 'System Integrity Event Monitor', 'Shared Identity Enterprise Model']],
  ['XSS', 'Cross-Site Scripting', ['Extended Security Standard', 'Cross-Server Session', 'XML Signature Service']],
  ['CSRF', 'Cross-Site Request Forgery', ['Client-Side Resource Filter', 'Cross-Server Response Format', 'Certified Secure Request Flow']],
  ['DDoS', 'Distributed Denial of Service', ['Dynamic Domain of Security', 'Direct Data over Socket', 'Distributed Data Operation Service']],
  ['WAF', 'Web Application Firewall', ['Wide Area Filter', 'Wireless Access Framework', 'Web Authentication Flow']],
  ['RBAC', 'Role-Based Access Control', ['Rule-Based Audit Control', 'Remote Backup Access Center', 'Resource Binding Access Code']],
  ['TLS', 'Transport Layer Security', ['Trusted Link Service', 'Transfer Line Standard', 'Token Layer Signature']],
]
const SYMMETRIC = ['AES', 'DES', '3DES', 'ChaCha20', 'Blowfish', 'Twofish']
const ASYMMETRIC = ['RSA', 'ECC', 'DSA', 'ElGamal', 'Diffie-Hellman']
const HASHES = ['SHA-256', 'SHA-3', 'MD5', 'SHA-1', 'BLAKE2']
const ATTACKS: [string, string][] = [
  ['Kẻ tấn công gửi email giả mạo ngân hàng để lừa người dùng nhập mật khẩu', 'Phishing'],
  ['Chèn câu lệnh SQL vào ô nhập liệu để đọc dữ liệu trái phép', 'SQL Injection'],
  ['Làm ngập máy chủ bằng lưu lượng từ hàng nghìn máy bị chiếm quyền', 'DDoS'],
  ['Thử lần lượt mọi tổ hợp mật khẩu cho đến khi đúng', 'Brute force'],
  ['Chặn và sửa nội dung giao tiếp giữa hai bên mà họ không biết', 'Man-in-the-Middle'],
  ['Mã hóa dữ liệu nạn nhân và đòi tiền chuộc', 'Ransomware'],
  ['Dùng danh sách tài khoản/mật khẩu bị lộ từ trang khác để đăng nhập', 'Credential stuffing'],
  ['Chèn mã JavaScript độc hại vào trang web để chạy trên trình duyệt người xem', 'XSS'],
  ['Giả danh nhân viên IT gọi điện để xin mật khẩu', 'Social engineering'],
  ['Ghi đè vùng nhớ ngoài giới hạn bộ đệm để thực thi mã', 'Buffer overflow'],
]
const ATTACK_NAMES = ATTACKS.map((a) => a[1])
const TRUE_STATEMENTS = [
  'Mật khẩu nên được lưu dưới dạng băm có salt.',
  'HTTPS sử dụng TLS để mã hóa kết nối.',
  'Xác thực đa yếu tố làm giảm rủi ro khi mật khẩu bị lộ.',
  'Nguyên tắc đặc quyền tối thiểu giới hạn quyền ở mức cần thiết cho công việc.',
  'Bản vá bảo mật nên được cập nhật định kỳ.',
  'Sao lưu theo quy tắc 3-2-1 giúp phục hồi sau sự cố ransomware.',
  'Tường lửa có thể lọc lưu lượng theo địa chỉ IP và cổng.',
  'Chữ ký số đảm bảo tính toàn vẹn và chống chối bỏ.',
  'MD5 không còn an toàn để lưu mật khẩu.',
  'Nhật ký hệ thống giúp điều tra sau sự cố.',
]
const FALSE_STATEMENTS = [
  'Mã hóa Base64 là một cách bảo vệ dữ liệu bí mật.',
  'HTTP an toàn hơn HTTPS vì nhanh hơn.',
  'Dùng chung một mật khẩu cho mọi tài khoản là an toàn nếu mật khẩu đủ dài.',
  'Tường lửa ngăn chặn được mọi loại tấn công.',
  'Thuật toán MD5 phù hợp để ký số tài liệu quan trọng.',
  'Phần mềm diệt virus loại bỏ hoàn toàn nhu cầu cập nhật hệ điều hành.',
  'Khóa riêng (private key) có thể chia sẻ công khai.',
  'Wi-Fi dùng WEP được coi là an toàn hiện nay.',
  'Tấn công phishing chỉ diễn ra qua email.',
  'Xóa file vào thùng rác là đã xóa vĩnh viễn dữ liệu.',
]
const ESSAYS = [
  'Trình bày sự khác nhau giữa xác thực (authentication) và phân quyền (authorization). Cho ví dụ.',
  'Phân tích quy trình ứng phó sự cố an toàn thông tin gồm những bước nào?',
  'So sánh mã hóa đối xứng và bất đối xứng. Khi nào nên dùng mỗi loại?',
  'Đề xuất chính sách mật khẩu cho một doanh nghiệp 200 nhân viên.',
  'Giải thích cách hoạt động của chứng chỉ số và vai trò của CA.',
  'Nêu các biện pháp phòng chống SQL Injection trong ứng dụng web.',
  'Mô tả mô hình phòng thủ nhiều lớp (defense in depth).',
  'Phân tích rủi ro khi cho phép nhân viên dùng thiết bị cá nhân (BYOD).',
  'Trình bày các nguyên tắc thiết kế hệ thống sao lưu và khôi phục dữ liệu.',
  'Giải thích tấn công Man-in-the-Middle và cách phòng chống.',
]
const LINK_DOCS = [
  ['OWASP Top 10', 'https://owasp.org/www-project-top-ten/', ['web', 'chuong-3']],
  ['NIST Cybersecurity Framework', 'https://www.nist.gov/cyberframework', ['quan-ly', 'chuong-5']],
  ['Mã hóa khóa công khai — Wikipedia', 'https://en.wikipedia.org/wiki/Public-key_cryptography', ['mat-ma', 'chuong-2']],
  ['Hàm băm mật mã — Wikipedia', 'https://en.wikipedia.org/wiki/Cryptographic_hash_function', ['mat-ma', 'chuong-2']],
  ['TLS 1.3 (RFC 8446)', 'https://datatracker.ietf.org/doc/html/rfc8446', ['mang', 'chuong-4']],
  ['CIS Critical Security Controls', 'https://www.cisecurity.org/controls', ['quan-ly', 'chuong-5']],
  ['MITRE ATT&CK', 'https://attack.mitre.org/', ['tan-cong', 'chuong-3']],
  ['Hướng dẫn mật khẩu NIST SP 800-63B', 'https://pages.nist.gov/800-63-3/sp800-63b.html', ['xac-thuc', 'chuong-1']],
] as const
const PDF_DOCS = [
  ['Bài giảng Chương 1 — Tổng quan ATTT', 'Chuong 1: Tong quan an toan thong tin', ['chuong-1']],
  ['Bài giảng Chương 2 — Mật mã học cơ bản', 'Chuong 2: Mat ma hoc co ban', ['chuong-2', 'mat-ma']],
  ['Bài giảng Chương 3 — Tấn công và phòng thủ', 'Chuong 3: Tan cong va phong thu', ['chuong-3']],
  ['Bài giảng Chương 4 — An ninh mạng', 'Chuong 4: An ninh mang', ['chuong-4', 'mang']],
  ['Bài giảng Chương 5 — Quản lý ATTT', 'Chuong 5: Quan ly an toan thong tin', ['chuong-5']],
  ['Đề cương ôn tập cuối kỳ', 'De cuong on tap cuoi ky', ['on-tap']],
  ['Quy chế thi trực tuyến', 'Quy che thi truc tuyen', ['quy-che']],
] as const

/** Tạo file PDF tối giản (chữ ASCII, font Helvetica) để xem trước được */
function makePdf(title: string, lines: string[]) {
  const esc = (s: string) => s.replace(/[\\()]/g, (c) => `\\${c}`)
  const text = [`BT /F1 20 Tf 60 780 Td (${esc(title)}) Tj ET`]
    .concat(lines.map((l, i) => `BT /F1 12 Tf 60 ${740 - i * 20} Td (${esc(l)}) Tj ET`))
    .join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out))
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = Buffer.byteLength(out)
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  out += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out)
}

type Draft = {
  type: QuestionType
  content: string
  options: QuestionOption[]
  correctAnswers: string[]
  explanation?: string
  difficulty: Difficulty
  tags: string[]
  defaultPoints: number
}

function choice(content: string, correct: string, wrong: string[], extra: Omit<Draft, 'type' | 'content' | 'options' | 'correctAnswers'>): Draft {
  const texts = sample([correct, ...wrong], wrong.length + 1)
  const options = texts.map((text, i) => ({ id: LETTERS[i], text }))
  return { type: 'single', content, options, correctAnswers: [LETTERS[texts.indexOf(correct)]], ...extra }
}

function buildQuestionBank(): Draft[] {
  const bank: Draft[] = []
  for (const [proto, port, wrong] of PORTS) {
    bank.push(choice(`Cổng mặc định của ${proto} là bao nhiêu?`, port, wrong, { difficulty: 'easy', tags: ['chuong-4', 'mang'], defaultPoints: 1, explanation: `${proto} dùng cổng ${port}.` }))
    bank.push({ type: 'short', content: `Nhập số cổng mặc định của ${proto}.`, options: [], correctAnswers: [port], difficulty: 'medium', tags: ['chuong-4', 'mang'], defaultPoints: 1 })
  }
  for (const [abbr, full, wrong] of ACRONYMS) {
    bank.push(choice(`${abbr} là viết tắt của cụm từ nào?`, full, wrong, { difficulty: 'easy', tags: ['chuong-1', 'thuat-ngu'], defaultPoints: 1 }))
  }
  for (const algo of [...SYMMETRIC, ...ASYMMETRIC]) {
    const isSym = SYMMETRIC.includes(algo)
    bank.push(choice(`${algo} thuộc loại thuật toán nào?`, isSym ? 'Mã hóa đối xứng' : 'Mã hóa bất đối xứng', [isSym ? 'Mã hóa bất đối xứng' : 'Mã hóa đối xứng', 'Hàm băm', 'Mã hóa cổ điển'], { difficulty: 'medium', tags: ['chuong-2', 'mat-ma'], defaultPoints: 1 }))
  }
  for (let i = 0; i < 8; i++) {
    const syms = sample(SYMMETRIC, 2)
    const others = sample([...ASYMMETRIC, ...HASHES], 3)
    const texts = sample([...syms, ...others], 5)
    bank.push({
      type: 'multiple',
      content: 'Chọn tất cả các thuật toán mã hóa đối xứng:',
      options: texts.map((text, j) => ({ id: LETTERS[j], text })),
      correctAnswers: texts.flatMap((t, j) => (syms.includes(t) ? [LETTERS[j]] : [])),
      difficulty: 'hard',
      tags: ['chuong-2', 'mat-ma'],
      defaultPoints: 2,
    })
  }
  for (const [scenario, name] of ATTACKS) {
    bank.push(choice(`Tình huống: "${scenario}". Đây là hình thức tấn công nào?`, name, sample(ATTACK_NAMES.filter((n) => n !== name), 3), { difficulty: pick(['easy', 'medium'] as const), tags: ['chuong-3', 'tan-cong'], defaultPoints: 1, explanation: `Đây là ${name}.` }))
  }
  const tf = (s: string, ok: boolean, tags: string[]): Draft => ({
    type: 'true_false',
    content: s,
    options: [{ id: 'A', text: 'Đúng' }, { id: 'B', text: 'Sai' }],
    correctAnswers: [ok ? 'A' : 'B'],
    difficulty: 'easy',
    tags,
    defaultPoints: 1,
  })
  TRUE_STATEMENTS.forEach((s, i) => bank.push(tf(s, true, [`chuong-${(i % 5) + 1}`])))
  FALSE_STATEMENTS.forEach((s, i) => bank.push(tf(s, false, [`chuong-${(i % 5) + 1}`])))
  bank.push(
    { type: 'multiple', content: 'Những yếu tố nào thuộc mô hình CIA?', options: [{ id: 'A', text: 'Confidentiality' }, { id: 'B', text: 'Integrity' }, { id: 'C', text: 'Availability' }, { id: 'D', text: 'Authorization' }], correctAnswers: ['A', 'B', 'C'], difficulty: 'medium', tags: ['chuong-1'], defaultPoints: 2 },
    { type: 'multiple', content: 'Biện pháp nào giúp chống tấn công brute force mật khẩu?', options: [{ id: 'A', text: 'Khóa tài khoản sau nhiều lần sai' }, { id: 'B', text: 'CAPTCHA' }, { id: 'C', text: 'Xác thực đa yếu tố' }, { id: 'D', text: 'Tắt HTTPS' }], correctAnswers: ['A', 'B', 'C'], difficulty: 'medium', tags: ['chuong-3', 'xac-thuc'], defaultPoints: 2 },
    { type: 'multiple', content: 'Thành phần nào thường có trong một chứng chỉ X.509?', options: [{ id: 'A', text: 'Khóa công khai' }, { id: 'B', text: 'Khóa riêng' }, { id: 'C', text: 'Thời hạn hiệu lực' }, { id: 'D', text: 'Chữ ký của CA' }], correctAnswers: ['A', 'C', 'D'], difficulty: 'hard', tags: ['chuong-2', 'mat-ma'], defaultPoints: 2 },
    { type: 'short', content: 'Viết tắt tiếng Anh của "Xác thực đa yếu tố" là gì?', options: [], correctAnswers: ['MFA', '2FA'], difficulty: 'easy', tags: ['chuong-1', 'xac-thuc'], defaultPoints: 1 },
    { type: 'short', content: 'Độ dài đầu ra (bit) của SHA-256 là bao nhiêu?', options: [], correctAnswers: ['256'], difficulty: 'medium', tags: ['chuong-2', 'mat-ma'], defaultPoints: 1 }
  )
  ESSAYS.forEach((content, i) => bank.push({ type: 'essay', content, options: [], correctAnswers: [], difficulty: pick(['medium', 'hard'] as const), tags: [`chuong-${(i % 5) + 1}`, 'tu-luan'], defaultPoints: pick([2, 3, 4]) }))
  return bank
}

/** Trả lời mô phỏng: học viên giỏi (skill cao) trả lời đúng nhiều hơn */
function simulateAnswer(q: Question, skill: number): string[] {
  const correct = rand() < skill
  switch (q.type) {
    case 'single':
    case 'true_false':
      return correct ? q.correctAnswers : [pick(q.options.filter((o) => !q.correctAnswers.includes(o.id))).id]
    case 'multiple':
      return correct ? q.correctAnswers : sample(q.options.map((o) => o.id), int(1, q.options.length - 1))
    case 'short':
      return [correct ? q.correctAnswers[0] : pick(['không biết', '8080', 'abc', ''])]
    default:
      return [rand() < 0.9 ? 'Bài làm tự luận của học viên: trình bày khái niệm, phân tích ví dụ và nêu kết luận.' : '']
  }
}

export default class BulkDemoSeeder extends BaseSeeder {
  async run() {
    if (process.env.SEED_BULK !== '1') {
      console.log('[bulk_demo_seeder] Bỏ qua (đặt SEED_BULK=1 để chạy)')
      return
    }
    const teacher = await User.findBy('email', 'teacher@example.com')
    if (!teacher) {
      console.log('[bulk_demo_seeder] Cần chạy main_seeder trước')
      return
    }
    if (await User.findBy('email', 'hv001@example.com')) {
      console.log('[bulk_demo_seeder] Dữ liệu đã có, bỏ qua')
      return
    }
    const now = DateTime.now()

    // ---------- người dùng ----------
    const teachers = [
      teacher,
      ...(await User.createMany(
        [2, 3, 4].map((n) => ({ fullName: `${pick(HO)} ${pick(DEM)} ${pick(TEN)}`, email: `teacher${n}@example.com`, password: 'Teacher@123', role: 'teacher' as const }))
      )),
    ]
    const oldStudents = await User.query().where('role', 'student')
    const newStudents = await User.createMany(
      Array.from({ length: 80 }, (_, i) => ({
        fullName: fullName(),
        email: `hv${String(i + 1).padStart(3, '0')}@example.com`,
        password: 'Student@123',
        role: 'student' as const,
        isActive: rand() > 0.05,
      }))
    )
    const students = [...oldStudents, ...newStudents]
    const skill = new Map(students.map((s) => [s.id, 0.35 + rand() * 0.6]))

    // ---------- nhóm ----------
    const GROUP_NAMES = ['Lớp ATTT K02', 'Lớp ATTT K03', 'Lớp Mạng máy tính M01', 'Lớp Mật mã ứng dụng C01', 'Nhóm ôn thi chứng chỉ Security+', 'Lớp Quản trị hệ thống S01', 'Khóa đào tạo nhân viên mới 2026', 'Đội phản ứng sự cố (CSIRT)']
    const groups: Group[] = []
    for (const [i, name] of GROUP_NAMES.entries()) {
      const owner = teachers[i % teachers.length]
      const group = await Group.create({ name, description: `Nhóm test số ${i + 1}`, createdBy: owner.id })
      const members = sample(newStudents, int(12, 25))
      await group.related('members').attach({
        [owner.id]: { member_role: 'teacher' },
        ...Object.fromEntries(members.map((s) => [s.id, { member_role: 'student' }])),
      })
      groups.push(group)
    }
    const k01 = await Group.findBy('name', 'Lớp An toàn thông tin K01')
    if (k01) {
      await k01.related('members').sync(Object.fromEntries(sample(newStudents, 15).map((s) => [s.id, { member_role: 'student' }])), false)
      groups.unshift(k01)
    }
    const groupMembers = new Map<number, number[]>()
    for (const g of groups) {
      const rows = await g.related('members').query().wherePivot('member_role', 'student')
      groupMembers.set(g.id, rows.map((u) => u.id))
    }

    // ---------- học liệu ----------
    const documents: Document[] = []
    for (const [title, url, tags] of LINK_DOCS) {
      const owner = pick(teachers)
      documents.push(await Document.create({ title, description: 'Tài liệu tham khảo bên ngoài', ownerId: owner.id, kind: 'link', externalUrl: url, tags: [...tags], allowDownload: false, watermark: false }))
    }
    for (const [title, pdfTitle, tags] of PDF_DOCS) {
      const owner = pick(teachers)
      const doc = await Document.create({ title, description: 'Bài giảng dạng PDF (dữ liệu test)', ownerId: owner.id, kind: 'file', tags: [...tags], allowDownload: rand() > 0.3, watermark: rand() > 0.5 })
      const lines = ['Tai lieu test tu dong sinh boi bulk_demo_seeder.', `Ma tai lieu: ${doc.id}`, 'Noi dung: muc tieu, khai niem, vi du, bai tap.']
      const key = `documents/${doc.id}/v1/${doc.id}.pdf`
      const buf = makePdf(pdfTitle, lines)
      let status: 'ready' | 'failed' = 'ready'
      try {
        await storage.put(key, buf, 'application/pdf')
      } catch {
        status = 'failed'
      }
      const version = await DocumentVersion.create({
        documentId: doc.id,
        versionNo: 1,
        fileKey: key,
        fileName: `${pdfTitle}.pdf`,
        mimeType: 'application/pdf',
        size: buf.length,
        previewKey: status === 'ready' ? key : null,
        extractedText: `${pdfTitle}\n${lines.join('\n')}`,
        status,
        error: status === 'failed' ? 'Không tải được file lên storage khi seed' : null,
        createdBy: owner.id,
      })
      doc.currentVersionId = version.id
      await doc.save()
      documents.push(doc)
    }
    for (const doc of documents) {
      for (const g of sample(groups, int(1, 4))) {
        await DocumentShare.create({ documentId: doc.id, groupId: g.id, canDownload: rand() > 0.5, expiresAt: rand() > 0.8 ? now.plus({ days: int(5, 60) }) : null })
      }
    }
    const docShares = await DocumentShare.query().whereIn('document_id', documents.map((d) => d.id))
    for (const share of docShares) {
      for (const userId of sample(groupMembers.get(share.groupId!) ?? [], int(3, 12))) {
        const exists = await DocumentView.query().where({ document_id: share.documentId, user_id: userId }).first()
        if (exists) continue
        await DocumentView.create({ documentId: share.documentId, userId, secondsSpent: int(30, 3600), completed: rand() > 0.4, downloaded: rand() > 0.7 })
      }
    }

    // ---------- ngân hàng câu hỏi ----------
    const drafts = buildQuestionBank()
    const pdfDocs = documents.filter((d) => d.kind === 'file')
    const questions = await Question.createMany(
      drafts.map((d, i) => {
        const chapter = d.tags.find((t) => t.startsWith('chuong-'))
        const src = chapter ? pdfDocs.find((p) => p.tags.includes(chapter)) : undefined
        return {
          ...d,
          // teacher@example.com sở hữu phần lớn để đề theo ma trận đủ câu
          ownerId: i % 6 === 5 ? teachers[1 + (i % 3)].id : teacher.id,
          status: rand() < 0.88 ? ('ready' as const) : pick(['draft', 'archived'] as const),
          sourceDocumentId: src && rand() > 0.4 ? src.id : null,
          sourceRef: src ? `Mục ${int(1, 6)}.${int(1, 5)}` : null,
        }
      })
    )

    // ---------- đề thi ----------
    const ready = questions.filter((q) => q.status === 'ready' && q.ownerId === teacher.id)
    const objective = ready.filter((q) => q.type !== 'essay')
    const essays = ready.filter((q) => q.type === 'essay')
    const exams: Exam[] = []
    const fixed = async (title: string, mode: 'exam' | 'practice', pool: Question[], extra: Partial<Exam> = {}) => {
      const exam = await Exam.create({
        ownerId: teacher.id,
        title,
        description: `Đề test: ${pool.length} câu`,
        mode,
        durationMinutes: mode === 'practice' ? 20 : int(30, 60),
        maxAttempts: mode === 'practice' ? 3 : 1,
        shuffleQuestions: true,
        shuffleOptions: true,
        showResult: 'immediately',
        showAnswers: mode === 'practice',
        passScore: null,
        status: 'published',
        ...extra,
      })
      await exam.related('questions').attach(Object.fromEntries(pool.map((q, i) => [q.id, { position: i, points: q.defaultPoints }])))
      const max = pool.reduce((s, q) => s + Number(q.defaultPoints), 0)
      if (extra.passScore === undefined) {
        exam.passScore = Math.round(max * 0.5)
        await exam.save()
      }
      exams.push(exam)
      return exam
    }
    await fixed('Luyện tập Chương 1 — Thuật ngữ', 'practice', sample(objective.filter((q) => q.tags.includes('chuong-1')), 10))
    await fixed('Luyện tập Chương 2 — Mật mã', 'practice', sample(objective.filter((q) => q.tags.includes('chuong-2')), 12))
    await fixed('Luyện tập Chương 4 — Cổng dịch vụ', 'practice', sample(objective.filter((q) => q.tags.includes('chuong-4')), 15))
    await fixed('Kiểm tra 15 phút — Nhận diện tấn công', 'exam', sample(objective.filter((q) => q.tags.includes('chuong-3')), 8), { durationMinutes: 15 })
    await fixed('Kiểm tra giữa kỳ K02 (có tự luận)', 'exam', [...sample(objective, 20), ...sample(essays, 2)], { durationMinutes: 60, showResult: 'after_close' })
    await fixed('Bài thi cuối kỳ (có tự luận)', 'exam', [...sample(objective, 30), ...sample(essays, 3)], { durationMinutes: 90, showResult: 'after_close', showAnswers: false })
    await fixed('Đề nháp — chưa phát hành', 'exam', sample(objective, 10), { status: 'draft' })
    await fixed('Khảo sát đầu vào (không công bố điểm)', 'exam', sample(objective, 12), { showResult: 'never' })
    const blueprintExam = await Exam.create({
      ownerId: teacher.id,
      title: 'Đề ma trận — Tổng hợp 5 chương',
      description: 'Bốc ngẫu nhiên theo tag và mức độ',
      mode: 'exam',
      durationMinutes: 45,
      maxAttempts: 2,
      shuffleQuestions: true,
      shuffleOptions: true,
      showResult: 'immediately',
      showAnswers: true,
      passScore: 10,
      status: 'published',
      blueprint: [
        { tags: ['chuong-1'], difficulty: 'easy', count: 4, points: 1 },
        { tags: ['chuong-2'], count: 4, points: 1 },
        { tags: ['chuong-3'], count: 4, points: 1 },
        { tags: ['chuong-4'], difficulty: 'easy', count: 4, points: 1 },
        { type: 'multiple', count: 2, points: 2 },
      ],
    })
    exams.push(blueprintExam)
    await Exam.create({
      ownerId: teacher.id,
      title: 'Đề ma trận — Nháp',
      mode: 'practice',
      durationMinutes: 20,
      maxAttempts: 5,
      showResult: 'immediately',
      showAnswers: true,
      status: 'draft',
      blueprint: [{ tags: ['chuong-2', 'mat-ma'], count: 6, points: 1 }],
    })

    // ---------- kỳ thi + bài làm ----------
    const published = exams.filter((e) => e.status === 'published')
    const windows = [
      { label: 'đã đóng', starts: now.minus({ days: 20 }), ends: now.minus({ days: 13 }) },
      { label: 'đã đóng', starts: now.minus({ days: 9 }), ends: now.minus({ days: 2 }) },
      { label: 'đang mở', starts: now.minus({ days: 1 }), ends: now.plus({ days: 6 }) },
      { label: 'đang mở', starts: now.minus({ hours: 3 }), ends: now.plus({ days: 2 }) },
      { label: 'sắp mở', starts: now.plus({ days: 3 }), ends: now.plus({ days: 10 }) },
    ]
    let sessionCount = 0
    let attemptCount = 0
    for (const [i, exam] of published.entries()) {
      for (const g of sample(groups, 2)) {
        const w = windows[(i + sessionCount) % windows.length]
        const session = await ExamSession.create({
          examId: exam.id,
          groupId: g.id,
          title: `${exam.title} — ${g.name}`,
          startsAt: w.starts,
          endsAt: w.ends,
          requiredDocumentId: rand() > 0.8 ? pick(pdfDocs).id : null,
          accessCode: rand() > 0.85 ? String(int(100000, 999999)) : null,
          createdBy: teacher.id,
        })
        sessionCount++
        if (w.label === 'sắp mở') continue

        const takers = sample(groupMembers.get(g.id) ?? [], Math.ceil((groupMembers.get(g.id)?.length ?? 0) * (0.5 + rand() * 0.45)))
        for (const userId of takers) {
          const paper = await paperService.build(exam)
          const qs = await Question.query().whereIn('id', paper.map((p) => p.questionId))
          const byId = new Map(qs.map((q) => [q.id, q]))
          const s = skill.get(userId) ?? 0.6
          const startedAt = w.label === 'đã đóng' ? w.starts.plus({ hours: int(1, 100) }) : now.minus({ minutes: int(5, 600) })
          const inProgress = w.label === 'đang mở' && rand() < 0.2
          const answers: AttemptAnswers = {}
          for (const item of paper) {
            if (inProgress && rand() < 0.5) continue
            answers[String(item.questionId)] = simulateAnswer(byId.get(item.questionId)!, s)
          }
          const tabSwitches = rand() < 0.25 ? int(1, 8) : 0
          const attempt = await Attempt.create({
            examSessionId: session.id,
            userId,
            attemptNo: 1,
            status: inProgress ? 'in_progress' : 'submitted',
            startedAt: inProgress ? now.minus({ minutes: int(1, 10) }) : startedAt,
            deadlineAt: inProgress ? now.plus({ minutes: exam.durationMinutes }) : startedAt.plus({ minutes: exam.durationMinutes }),
            submittedAt: inProgress ? null : startedAt.plus({ minutes: int(5, exam.durationMinutes) }),
            paper,
            answers,
            grading: {},
            tabSwitches,
          })
          if (!inProgress) {
            await grading.autoGrade(attempt.id)
            // Chấm tay một phần bài tự luận để có cả bài "Đã chấm" và "Chờ chấm"
            if (w.label === 'đã đóng' || rand() < 0.4) {
              await attempt.refresh()
              for (const item of paper) {
                const q = byId.get(item.questionId)!
                if (q.type !== 'essay') continue
                const score = Math.round(item.points * (0.3 + s * 0.6) * 4) / 4
                await grading.manualGrade(attempt, q.id, score, pick(['Trình bày rõ ràng.', 'Thiếu ví dụ minh họa.', 'Cần phân tích sâu hơn.', 'Tốt.']), teacher.id)
              }
            }
          }
          if (tabSwitches) {
            await ProctorEvent.createMany(
              Array.from({ length: tabSwitches }, () => ({
                attemptId: attempt.id,
                type: pick(['tab_hidden', 'fullscreen_exit', 'copy', 'paste', 'reconnect'] as const),
                payload: { at: now.toISO() },
              }))
            )
          }
          attemptCount++
        }
      }
    }

    // ---------- chỉ mục tìm kiếm ----------
    try {
      for (const q of questions) await search.indexQuestion(q)
      for (const d of documents) {
        const version = d.currentVersionId ? await DocumentVersion.find(d.currentVersionId) : null
        await search.indexDocument(d, version?.extractedText ?? null)
      }
    } catch (e) {
      console.log('[bulk_demo_seeder] Không đánh chỉ mục OpenSearch được:', (e as Error).message)
    }

    console.log(
      `[bulk_demo_seeder] Đã tạo: ${teachers.length - 1} giáo viên, ${newStudents.length} học viên, ${groups.length} nhóm (gồm K01), ` +
        `${documents.length} học liệu, ${questions.length} câu hỏi, ${exams.length + 1} đề, ${sessionCount} kỳ thi, ${attemptCount} bài làm`
    )
  }
}
