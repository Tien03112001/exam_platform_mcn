/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  auth: {
    login: typeof routes['auth.login']
    me: typeof routes['auth.me']
    logout: typeof routes['auth.logout']
  }
  users: {
    index: typeof routes['users.index']
    store: typeof routes['users.store']
    bulk: typeof routes['users.bulk']
    update: typeof routes['users.update']
    destroy: typeof routes['users.destroy']
  }
  groups: {
    index: typeof routes['groups.index']
    show: typeof routes['groups.show']
    addMembers: typeof routes['groups.add_members']
    removeMember: typeof routes['groups.remove_member']
    store: typeof routes['groups.store']
    update: typeof routes['groups.update']
    destroy: typeof routes['groups.destroy']
  }
  documents: {
    index: typeof routes['documents.index']
    show: typeof routes['documents.show']
    download: typeof routes['documents.download']
    hls: typeof routes['documents.hls']
    progress: typeof routes['documents.progress']
    store: typeof routes['documents.store']
    update: typeof routes['documents.update']
    destroy: typeof routes['documents.destroy']
    newVersion: typeof routes['documents.new_version']
    completeUpload: typeof routes['documents.complete_upload']
    views: typeof routes['documents.views']
    shares: typeof routes['documents.shares']
    share: typeof routes['documents.share']
    unshare: typeof routes['documents.unshare']
  }
  questions: {
    index: typeof routes['questions.index']
    tags: typeof routes['questions.tags']
    store: typeof routes['questions.store']
    bulkStatus: typeof routes['questions.bulk_status']
    import: typeof routes['questions.import']
    importStatus: typeof routes['questions.import_status']
    show: typeof routes['questions.show']
    update: typeof routes['questions.update']
    destroy: typeof routes['questions.destroy']
  }
  exams: {
    index: typeof routes['exams.index']
    store: typeof routes['exams.store']
    show: typeof routes['exams.show']
    update: typeof routes['exams.update']
    destroy: typeof routes['exams.destroy']
    setQuestions: typeof routes['exams.set_questions']
    preview: typeof routes['exams.preview']
    publish: typeof routes['exams.publish']
  }
  examSessions: {
    index: typeof routes['exam_sessions.index']
    store: typeof routes['exam_sessions.store']
    show: typeof routes['exam_sessions.show']
    update: typeof routes['exam_sessions.update']
    destroy: typeof routes['exam_sessions.destroy']
    monitor: typeof routes['exam_sessions.monitor']
    report: typeof routes['exam_sessions.report']
    export: typeof routes['exam_sessions.export']
  }
  grading: {
    pending: typeof routes['grading.pending']
    show: typeof routes['grading.show']
    grade: typeof routes['grading.grade']
  }
  attempts: {
    start: typeof routes['attempts.start']
    show: typeof routes['attempts.show']
    save: typeof routes['attempts.save']
    event: typeof routes['attempts.event']
    submit: typeof routes['attempts.submit']
    result: typeof routes['attempts.result']
  }
}
