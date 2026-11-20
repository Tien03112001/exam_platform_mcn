import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import mammoth from 'mammoth'
import env from '#start/env'
import type { Difficulty, QuestionOption, QuestionType } from '#types/domain'

const exec = promisify(execFile)

export interface ParsedQuestion {
  type: QuestionType
  content: string
  options: QuestionOption[]
  correctAnswers: string[]
  explanation: string | null
  difficulty: Difficulty
  tags: string[]
  defaultPoints: number
}

/**
 * Tách câu hỏi từ file Word theo mẫu:
 *
 *   Câu 1: Nội dung câu hỏi
 *   A. Phương án A
 *   *B. Phương án đúng (đánh dấu bằng *)
 *   C. Phương án C
 *   D. Phương án D
 *   Đáp án: B            (tùy chọn, thay cho dấu *)
 *   Giải thích: ...       (tùy chọn)
 *   Mức độ: dễ | trung bình | khó   (tùy chọn)
 *   Tag: chuong-1, an-toan          (tùy chọn)
 *   Điểm: 2                          (tùy chọn)
 *
 * - Nhiều đáp án đúng  => câu nhiều lựa chọn.
 * - Chỉ có Đúng/Sai    => câu đúng/sai.
 * - Không có phương án, có "Đáp án:" => câu trả lời ngắn.
 * - Không có phương án, không có đáp án => câu tự luận.
 */
class WordImportService {
  /** Lấy văn bản thuần: .docx dùng Mammoth, định dạng khác dùng Pandoc */
  async extractText(filePath: string, fileName: string) {
    if (fileName.toLowerCase().endsWith('.docx')) {
      const result = await mammoth.extractRawText({ path: filePath })
      return result.value
    }
    if (fileName.toLowerCase().endsWith('.txt')) {
      const { readFile } = await import('node:fs/promises')
      return readFile(filePath, 'utf-8')
    }
    const { stdout } = await exec(
      env.get('PANDOC_BIN') ?? 'pandoc',
      [filePath, '-t', 'plain', '--wrap=none'],
      {
        maxBuffer: 20 * 1024 * 1024,
      }
    )
    return stdout
  }

  parse(text: string) {
    const questions: ParsedQuestion[] = []
    const errors: string[] = []
    const lines = text.split(/\r?\n/).map((l) => l.trim())

    const blocks: { title: string; lines: string[] }[] = []
    for (const line of lines) {
      const head = line.match(/^(?:câu|cau|question)\s*\d+\s*[:.)]\s*(.*)$/i)
      if (head) {
        blocks.push({ title: line, lines: head[1] ? [head[1]] : [] })
      } else if (blocks.length && line) {
        blocks.at(-1)!.lines.push(line)
      }
    }

    if (!blocks.length)
      errors.push('Không tìm thấy câu hỏi nào. Mỗi câu phải bắt đầu bằng "Câu <số>:"')

    for (const block of blocks) {
      try {
        questions.push(this.parseBlock(block.lines))
      } catch (error) {
        errors.push(`${block.title.slice(0, 40)}: ${(error as Error).message}`)
      }
    }
    return { questions, errors }
  }

  private parseBlock(lines: string[]): ParsedQuestion {
    const content: string[] = []
    const options: QuestionOption[] = []
    const marked: string[] = []
    let answerLine: string | null = null
    let explanation: string | null = null
    let difficulty: Difficulty = 'medium'
    let tags: string[] = []
    let points = 1

    for (const line of lines) {
      const option = line.match(/^(\*?)\s*([A-Ha-h])\s*[.)]\s+(.+)$/)
      const meta = line.match(
        /^(đáp án|dap an|answer|giải thích|giai thich|explanation|mức độ|muc do|level|tag|tags|điểm|diem|points)\s*:\s*(.*)$/i
      )
      if (meta) {
        const key = meta[1].toLowerCase()
        const value = meta[2].trim()
        if (/đáp án|dap an|answer/.test(key)) answerLine = value
        else if (/giải thích|giai thich|explanation/.test(key)) explanation = value
        else if (/mức độ|muc do|level/.test(key)) difficulty = this.parseDifficulty(value)
        else if (/tag/.test(key))
          tags = value
            .split(',')
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean)
        else points = Number(value.replace(',', '.')) || 1
      } else if (option && (options.length || content.length)) {
        const id = option[2].toUpperCase()
        options.push({ id, text: option[3].trim() })
        if (option[1] === '*') marked.push(id)
      } else if (explanation !== null) {
        explanation += `\n${line}`
      } else {
        content.push(line)
      }
    }

    if (!content.length) throw new Error('thiếu nội dung câu hỏi')

    let correct = marked
    if (!correct.length && answerLine && options.length) {
      correct = answerLine
        .toUpperCase()
        .split(/[\s,;]+/)
        .filter((x) => options.some((o) => o.id === x))
    }

    let type: QuestionType
    if (options.length) {
      if (!correct.length) throw new Error('chưa đánh dấu đáp án đúng (dùng * hoặc dòng "Đáp án:")')
      const isTrueFalse =
        options.length === 2 && options.every((o) => /^(đúng|sai|true|false)$/i.test(o.text))
      type = isTrueFalse ? 'true_false' : correct.length > 1 ? 'multiple' : 'single'
    } else if (answerLine) {
      type = 'short'
      correct = answerLine
        .split('|')
        .map((a) => a.trim())
        .filter(Boolean)
    } else {
      type = 'essay'
      correct = []
    }

    return {
      type,
      content: content.join('\n'),
      options,
      correctAnswers: correct,
      explanation: explanation?.trim() || null,
      difficulty,
      tags,
      defaultPoints: points,
    }
  }

  private parseDifficulty(value: string): Difficulty {
    const v = value.toLowerCase()
    if (/dễ|de|easy/.test(v)) return 'easy'
    if (/khó|kho|hard/.test(v)) return 'hard'
    return 'medium'
  }
}

export default new WordImportService()
