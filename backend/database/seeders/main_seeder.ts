import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import User from '#models/user'
import Group from '#models/group'
import Question from '#models/question'
import Exam from '#models/exam'
import ExamSession from '#models/exam_session'

/**
 * Dữ liệu mẫu để demo:
 *   admin@example.com / Admin@123
 *   teacher@example.com / Teacher@123
 *   student1@example.com ... student5@example.com / Student@123
 */
export default class MainSeeder extends BaseSeeder {
  async run() {
    if (await User.findBy('email', 'admin@example.com')) return

    await User.create({
      fullName: 'Quản trị viên',
      email: 'admin@example.com',
      password: 'Admin@123',
      role: 'admin',
    })
    const teacher = await User.create({
      fullName: 'Nguyễn Văn Giảng',
      email: 'teacher@example.com',
      password: 'Teacher@123',
      role: 'teacher',
    })
    const students = await User.createMany(
      Array.from({ length: 5 }, (_, i) => ({
        fullName: `Học viên ${i + 1}`,
        email: `student${i + 1}@example.com`,
        password: 'Student@123',
        role: 'student' as const,
      }))
    )

    const group = await Group.create({
      name: 'Lớp An toàn thông tin K01',
      description: 'Lớp demo',
      createdBy: teacher.id,
    })
    await group.related('members').attach({
      [teacher.id]: { member_role: 'teacher' },
      ...Object.fromEntries(students.map((s) => [s.id, { member_role: 'student' }])),
    })

    const questions = await Question.createMany([
      {
        ownerId: teacher.id,
        type: 'single',
        content: 'Giao thức nào mã hóa dữ liệu truyền giữa trình duyệt và máy chủ web?',
        options: [
          { id: 'A', text: 'HTTP' },
          { id: 'B', text: 'HTTPS' },
          { id: 'C', text: 'FTP' },
          { id: 'D', text: 'SMTP' },
        ],
        correctAnswers: ['B'],
        explanation: 'HTTPS dùng TLS để mã hóa kết nối.',
        difficulty: 'easy',
        tags: ['chuong-1'],
        defaultPoints: 1,
        status: 'ready',
      },
      {
        ownerId: teacher.id,
        type: 'multiple',
        content: 'Những yếu tố nào thuộc mô hình CIA?',
        options: [
          { id: 'A', text: 'Confidentiality' },
          { id: 'B', text: 'Integrity' },
          { id: 'C', text: 'Availability' },
          { id: 'D', text: 'Authorization' },
        ],
        correctAnswers: ['A', 'B', 'C'],
        explanation: 'CIA = Bí mật, Toàn vẹn, Sẵn sàng.',
        difficulty: 'medium',
        tags: ['chuong-1'],
        defaultPoints: 2,
        status: 'ready',
      },
      {
        ownerId: teacher.id,
        type: 'true_false',
        content: 'Mật khẩu nên được lưu dưới dạng băm (hash) có salt.',
        options: [
          { id: 'A', text: 'Đúng' },
          { id: 'B', text: 'Sai' },
        ],
        correctAnswers: ['A'],
        difficulty: 'easy',
        tags: ['chuong-2'],
        defaultPoints: 1,
        status: 'ready',
      },
      {
        ownerId: teacher.id,
        type: 'short',
        content: 'Cổng mặc định của HTTPS là bao nhiêu?',
        options: [],
        correctAnswers: ['443'],
        difficulty: 'easy',
        tags: ['chuong-2'],
        defaultPoints: 1,
        status: 'ready',
      },
      {
        ownerId: teacher.id,
        type: 'essay',
        content:
          'Trình bày sự khác nhau giữa xác thực (authentication) và phân quyền (authorization).',
        options: [],
        correctAnswers: [],
        difficulty: 'hard',
        tags: ['chuong-2'],
        defaultPoints: 3,
        status: 'ready',
      },
    ])

    const exam = await Exam.create({
      ownerId: teacher.id,
      title: 'Kiểm tra giữa kỳ — An toàn thông tin',
      mode: 'exam',
      durationMinutes: 30,
      maxAttempts: 1,
      showResult: 'immediately',
      showAnswers: true,
      passScore: 5,
      status: 'published',
    })
    await exam
      .related('questions')
      .attach(
        Object.fromEntries(
          questions.map((q, i) => [q.id, { position: i, points: q.defaultPoints }])
        )
      )

    await ExamSession.create({
      examId: exam.id,
      groupId: group.id,
      title: 'Giữa kỳ lớp K01',
      startsAt: DateTime.now().minus({ hours: 1 }),
      endsAt: DateTime.now().plus({ days: 7 }),
      createdBy: teacher.id,
    })
  }
}
