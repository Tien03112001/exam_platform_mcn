/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

export type { Route, Path } from './schema.d.ts'

const placeholder: any = {}

const routes = {
  'auth.login': {
    methods: ["POST"],
    pattern: '/api/v1/auth/login',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"login"]],
    types: placeholder as Registry['auth.login']['types'],
  },
  'auth.me': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/auth/me',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"me"]],
    types: placeholder as Registry['auth.me']['types'],
  },
  'auth.logout': {
    methods: ["POST"],
    pattern: '/api/v1/auth/logout',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"logout"]],
    types: placeholder as Registry['auth.logout']['types'],
  },
  'users.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/users',
    tokens: [[0,"api"],[0,"v1"],[0,"users"]],
    types: placeholder as Registry['users.index']['types'],
  },
  'users.store': {
    methods: ["POST"],
    pattern: '/api/v1/users',
    tokens: [[0,"api"],[0,"v1"],[0,"users"]],
    types: placeholder as Registry['users.store']['types'],
  },
  'users.bulk': {
    methods: ["POST"],
    pattern: '/api/v1/users/bulk',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[0,"bulk"]],
    types: placeholder as Registry['users.bulk']['types'],
  },
  'users.update': {
    methods: ["PATCH"],
    pattern: '/api/v1/users/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[1,"id"]],
    types: placeholder as Registry['users.update']['types'],
  },
  'users.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/users/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[1,"id"]],
    types: placeholder as Registry['users.destroy']['types'],
  },
  'groups.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/groups',
    tokens: [[0,"api"],[0,"v1"],[0,"groups"]],
    types: placeholder as Registry['groups.index']['types'],
  },
  'groups.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/groups/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"groups"],[1,"id"]],
    types: placeholder as Registry['groups.show']['types'],
  },
  'groups.add_members': {
    methods: ["POST"],
    pattern: '/api/v1/groups/:id/members',
    tokens: [[0,"api"],[0,"v1"],[0,"groups"],[1,"id"],[0,"members"]],
    types: placeholder as Registry['groups.add_members']['types'],
  },
  'groups.remove_member': {
    methods: ["DELETE"],
    pattern: '/api/v1/groups/:id/members/:userId',
    tokens: [[0,"api"],[0,"v1"],[0,"groups"],[1,"id"],[0,"members"],[1,"userId"]],
    types: placeholder as Registry['groups.remove_member']['types'],
  },
  'groups.store': {
    methods: ["POST"],
    pattern: '/api/v1/groups',
    tokens: [[0,"api"],[0,"v1"],[0,"groups"]],
    types: placeholder as Registry['groups.store']['types'],
  },
  'groups.update': {
    methods: ["PUT"],
    pattern: '/api/v1/groups/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"groups"],[1,"id"]],
    types: placeholder as Registry['groups.update']['types'],
  },
  'groups.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/groups/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"groups"],[1,"id"]],
    types: placeholder as Registry['groups.destroy']['types'],
  },
  'documents.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/documents',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"]],
    types: placeholder as Registry['documents.index']['types'],
  },
  'documents.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/documents/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"]],
    types: placeholder as Registry['documents.show']['types'],
  },
  'documents.download': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/documents/:id/download',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"],[0,"download"]],
    types: placeholder as Registry['documents.download']['types'],
  },
  'documents.hls': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/documents/:id/hls',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"],[0,"hls"]],
    types: placeholder as Registry['documents.hls']['types'],
  },
  'documents.progress': {
    methods: ["POST"],
    pattern: '/api/v1/documents/:id/progress',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"],[0,"progress"]],
    types: placeholder as Registry['documents.progress']['types'],
  },
  'documents.store': {
    methods: ["POST"],
    pattern: '/api/v1/documents',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"]],
    types: placeholder as Registry['documents.store']['types'],
  },
  'documents.update': {
    methods: ["PATCH"],
    pattern: '/api/v1/documents/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"]],
    types: placeholder as Registry['documents.update']['types'],
  },
  'documents.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/documents/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"]],
    types: placeholder as Registry['documents.destroy']['types'],
  },
  'documents.new_version': {
    methods: ["POST"],
    pattern: '/api/v1/documents/:id/versions',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"],[0,"versions"]],
    types: placeholder as Registry['documents.new_version']['types'],
  },
  'documents.complete_upload': {
    methods: ["POST"],
    pattern: '/api/v1/documents/:id/versions/:versionId/complete',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"],[0,"versions"],[1,"versionId"],[0,"complete"]],
    types: placeholder as Registry['documents.complete_upload']['types'],
  },
  'documents.views': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/documents/:id/views',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"],[0,"views"]],
    types: placeholder as Registry['documents.views']['types'],
  },
  'documents.shares': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/documents/:id/shares',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"],[0,"shares"]],
    types: placeholder as Registry['documents.shares']['types'],
  },
  'documents.share': {
    methods: ["POST"],
    pattern: '/api/v1/documents/:id/shares',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"],[0,"shares"]],
    types: placeholder as Registry['documents.share']['types'],
  },
  'documents.unshare': {
    methods: ["DELETE"],
    pattern: '/api/v1/documents/:id/shares/:shareId',
    tokens: [[0,"api"],[0,"v1"],[0,"documents"],[1,"id"],[0,"shares"],[1,"shareId"]],
    types: placeholder as Registry['documents.unshare']['types'],
  },
  'questions.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/questions',
    tokens: [[0,"api"],[0,"v1"],[0,"questions"]],
    types: placeholder as Registry['questions.index']['types'],
  },
  'questions.tags': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/questions/tags',
    tokens: [[0,"api"],[0,"v1"],[0,"questions"],[0,"tags"]],
    types: placeholder as Registry['questions.tags']['types'],
  },
  'questions.store': {
    methods: ["POST"],
    pattern: '/api/v1/questions',
    tokens: [[0,"api"],[0,"v1"],[0,"questions"]],
    types: placeholder as Registry['questions.store']['types'],
  },
  'questions.bulk_status': {
    methods: ["POST"],
    pattern: '/api/v1/questions/status',
    tokens: [[0,"api"],[0,"v1"],[0,"questions"],[0,"status"]],
    types: placeholder as Registry['questions.bulk_status']['types'],
  },
  'questions.import': {
    methods: ["POST"],
    pattern: '/api/v1/questions/import',
    tokens: [[0,"api"],[0,"v1"],[0,"questions"],[0,"import"]],
    types: placeholder as Registry['questions.import']['types'],
  },
  'questions.import_status': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/questions/imports/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"questions"],[0,"imports"],[1,"id"]],
    types: placeholder as Registry['questions.import_status']['types'],
  },
  'questions.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/questions/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"questions"],[1,"id"]],
    types: placeholder as Registry['questions.show']['types'],
  },
  'questions.update': {
    methods: ["PUT"],
    pattern: '/api/v1/questions/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"questions"],[1,"id"]],
    types: placeholder as Registry['questions.update']['types'],
  },
  'questions.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/questions/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"questions"],[1,"id"]],
    types: placeholder as Registry['questions.destroy']['types'],
  },
  'exams.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/exams',
    tokens: [[0,"api"],[0,"v1"],[0,"exams"]],
    types: placeholder as Registry['exams.index']['types'],
  },
  'exams.store': {
    methods: ["POST"],
    pattern: '/api/v1/exams',
    tokens: [[0,"api"],[0,"v1"],[0,"exams"]],
    types: placeholder as Registry['exams.store']['types'],
  },
  'exams.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/exams/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"exams"],[1,"id"]],
    types: placeholder as Registry['exams.show']['types'],
  },
  'exams.update': {
    methods: ["PUT"],
    pattern: '/api/v1/exams/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"exams"],[1,"id"]],
    types: placeholder as Registry['exams.update']['types'],
  },
  'exams.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/exams/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"exams"],[1,"id"]],
    types: placeholder as Registry['exams.destroy']['types'],
  },
  'exams.set_questions': {
    methods: ["PUT"],
    pattern: '/api/v1/exams/:id/questions',
    tokens: [[0,"api"],[0,"v1"],[0,"exams"],[1,"id"],[0,"questions"]],
    types: placeholder as Registry['exams.set_questions']['types'],
  },
  'exams.preview': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/exams/:id/preview',
    tokens: [[0,"api"],[0,"v1"],[0,"exams"],[1,"id"],[0,"preview"]],
    types: placeholder as Registry['exams.preview']['types'],
  },
  'exams.publish': {
    methods: ["POST"],
    pattern: '/api/v1/exams/:id/publish',
    tokens: [[0,"api"],[0,"v1"],[0,"exams"],[1,"id"],[0,"publish"]],
    types: placeholder as Registry['exams.publish']['types'],
  },
  'exam_sessions.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/sessions',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"]],
    types: placeholder as Registry['exam_sessions.index']['types'],
  },
  'exam_sessions.store': {
    methods: ["POST"],
    pattern: '/api/v1/sessions',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"]],
    types: placeholder as Registry['exam_sessions.store']['types'],
  },
  'exam_sessions.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/sessions/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"],[1,"id"]],
    types: placeholder as Registry['exam_sessions.show']['types'],
  },
  'exam_sessions.update': {
    methods: ["PUT"],
    pattern: '/api/v1/sessions/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"],[1,"id"]],
    types: placeholder as Registry['exam_sessions.update']['types'],
  },
  'exam_sessions.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/sessions/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"],[1,"id"]],
    types: placeholder as Registry['exam_sessions.destroy']['types'],
  },
  'exam_sessions.monitor': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/sessions/:id/monitor',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"],[1,"id"],[0,"monitor"]],
    types: placeholder as Registry['exam_sessions.monitor']['types'],
  },
  'exam_sessions.report': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/sessions/:id/report',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"],[1,"id"],[0,"report"]],
    types: placeholder as Registry['exam_sessions.report']['types'],
  },
  'exam_sessions.export': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/sessions/:id/export',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"],[1,"id"],[0,"export"]],
    types: placeholder as Registry['exam_sessions.export']['types'],
  },
  'grading.pending': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/sessions/:id/grading',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"],[1,"id"],[0,"grading"]],
    types: placeholder as Registry['grading.pending']['types'],
  },
  'grading.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/grading/attempts/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"grading"],[0,"attempts"],[1,"id"]],
    types: placeholder as Registry['grading.show']['types'],
  },
  'grading.grade': {
    methods: ["POST"],
    pattern: '/api/v1/grading/attempts/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"grading"],[0,"attempts"],[1,"id"]],
    types: placeholder as Registry['grading.grade']['types'],
  },
  'attempts.start': {
    methods: ["POST"],
    pattern: '/api/v1/sessions/:id/attempts',
    tokens: [[0,"api"],[0,"v1"],[0,"sessions"],[1,"id"],[0,"attempts"]],
    types: placeholder as Registry['attempts.start']['types'],
  },
  'attempts.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/attempts/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"attempts"],[1,"id"]],
    types: placeholder as Registry['attempts.show']['types'],
  },
  'attempts.save': {
    methods: ["PUT"],
    pattern: '/api/v1/attempts/:id/answers',
    tokens: [[0,"api"],[0,"v1"],[0,"attempts"],[1,"id"],[0,"answers"]],
    types: placeholder as Registry['attempts.save']['types'],
  },
  'attempts.event': {
    methods: ["POST"],
    pattern: '/api/v1/attempts/:id/events',
    tokens: [[0,"api"],[0,"v1"],[0,"attempts"],[1,"id"],[0,"events"]],
    types: placeholder as Registry['attempts.event']['types'],
  },
  'attempts.submit': {
    methods: ["POST"],
    pattern: '/api/v1/attempts/:id/submit',
    tokens: [[0,"api"],[0,"v1"],[0,"attempts"],[1,"id"],[0,"submit"]],
    types: placeholder as Registry['attempts.submit']['types'],
  },
  'attempts.result': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/attempts/:id/result',
    tokens: [[0,"api"],[0,"v1"],[0,"attempts"],[1,"id"],[0,"result"]],
    types: placeholder as Registry['attempts.result']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
