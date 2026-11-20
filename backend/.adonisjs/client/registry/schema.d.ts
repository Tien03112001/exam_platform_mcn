/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractRawResponse, ExtractResponse, Method, PathWithRegistry, PatternsByMethod, RouteWithRegistry } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'
import type { routes } from './index.ts'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'auth.login': {
    methods: ["POST"]
    pattern: '/api/v1/auth/login'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').loginValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').loginValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['login']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['login']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['login']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.me': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/me'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['me']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['me']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['me']>>>
    }
  }
  'auth.logout': {
    methods: ["POST"]
    pattern: '/api/v1/auth/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
    }
  }
  'users.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/users'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['index']>>>
    }
  }
  'users.store': {
    methods: ["POST"]
    pattern: '/api/v1/users'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').createUserValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').createUserValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'users.bulk': {
    methods: ["POST"]
    pattern: '/api/v1/users/bulk'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').bulkUsersValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').bulkUsersValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['bulk']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['bulk']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['bulk']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'users.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/users/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').updateUserValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/user').updateUserValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'users.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/users/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/users_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/users_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/users_controller').default['destroy']>>>
    }
  }
  'groups.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/groups'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['index']>>>
    }
  }
  'groups.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/groups/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['show']>>>
    }
  }
  'groups.add_members': {
    methods: ["POST"]
    pattern: '/api/v1/groups/:id/members'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/group').membersValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/group').membersValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['addMembers']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['addMembers']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['addMembers']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'groups.remove_member': {
    methods: ["DELETE"]
    pattern: '/api/v1/groups/:id/members/:userId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; userId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['removeMember']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['removeMember']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['removeMember']>>>
    }
  }
  'groups.store': {
    methods: ["POST"]
    pattern: '/api/v1/groups'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/group').groupValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/group').groupValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'groups.update': {
    methods: ["PUT"]
    pattern: '/api/v1/groups/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/group').groupValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/group').groupValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'groups.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/groups/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/groups_controller').default['destroy']>>>
    }
  }
  'documents.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/documents'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['index']>>>
    }
  }
  'documents.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/documents/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['show']>>>
    }
  }
  'documents.download': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/documents/:id/download'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['download']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['download']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['download']>>>
    }
  }
  'documents.hls': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/documents/:id/hls'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['hls']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['hls']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['hls']>>>
    }
  }
  'documents.progress': {
    methods: ["POST"]
    pattern: '/api/v1/documents/:id/progress'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/document').progressValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/document').progressValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['progress']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['progress']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['progress']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'documents.store': {
    methods: ["POST"]
    pattern: '/api/v1/documents'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/document').createDocumentValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/document').createDocumentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'documents.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/documents/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/document').updateDocumentValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/document').updateDocumentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'documents.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/documents/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['destroy']>>>
    }
  }
  'documents.new_version': {
    methods: ["POST"]
    pattern: '/api/v1/documents/:id/versions'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/document').newVersionValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/document').newVersionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['newVersion']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['newVersion']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['newVersion']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'documents.complete_upload': {
    methods: ["POST"]
    pattern: '/api/v1/documents/:id/versions/:versionId/complete'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; versionId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['completeUpload']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['completeUpload']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['completeUpload']>>>
    }
  }
  'documents.views': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/documents/:id/views'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['views']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['views']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['views']>>>
    }
  }
  'documents.shares': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/documents/:id/shares'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['shares']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['shares']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['shares']>>>
    }
  }
  'documents.share': {
    methods: ["POST"]
    pattern: '/api/v1/documents/:id/shares'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/document').shareValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/document').shareValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['share']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['share']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['share']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'documents.unshare': {
    methods: ["DELETE"]
    pattern: '/api/v1/documents/:id/shares/:shareId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; shareId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['unshare']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['unshare']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/documents_controller').default['unshare']>>>
    }
  }
  'questions.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/questions'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['index']>>>
    }
  }
  'questions.tags': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/questions/tags'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['tags']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['tags']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['tags']>>>
    }
  }
  'questions.store': {
    methods: ["POST"]
    pattern: '/api/v1/questions'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/question').questionValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/question').questionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'questions.bulk_status': {
    methods: ["POST"]
    pattern: '/api/v1/questions/status'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/question').bulkStatusValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/question').bulkStatusValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['bulkStatus']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['bulkStatus']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['bulkStatus']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'questions.import': {
    methods: ["POST"]
    pattern: '/api/v1/questions/import'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['import']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['import']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['import']>>>
    }
  }
  'questions.import_status': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/questions/imports/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['importStatus']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['importStatus']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['importStatus']>>>
    }
  }
  'questions.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/questions/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['show']>>>
    }
  }
  'questions.update': {
    methods: ["PUT"]
    pattern: '/api/v1/questions/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/question').updateQuestionValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/question').updateQuestionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'questions.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/questions/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/questions_controller').default['destroy']>>>
    }
  }
  'exams.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/exams'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['index']>>>
    }
  }
  'exams.store': {
    methods: ["POST"]
    pattern: '/api/v1/exams'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/exam').examValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/exam').examValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'exams.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/exams/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['show']>>>
    }
  }
  'exams.update': {
    methods: ["PUT"]
    pattern: '/api/v1/exams/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/exam').updateExamValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/exam').updateExamValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'exams.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/exams/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['destroy']>>>
    }
  }
  'exams.set_questions': {
    methods: ["PUT"]
    pattern: '/api/v1/exams/:id/questions'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/exam').examQuestionsValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/exam').examQuestionsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['setQuestions']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['setQuestions']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['setQuestions']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'exams.preview': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/exams/:id/preview'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['preview']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['preview']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['preview']>>>
    }
  }
  'exams.publish': {
    methods: ["POST"]
    pattern: '/api/v1/exams/:id/publish'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['publish']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['publish']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exams_controller').default['publish']>>>
    }
  }
  'exam_sessions.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/sessions'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['index']>>>
    }
  }
  'exam_sessions.store': {
    methods: ["POST"]
    pattern: '/api/v1/sessions'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/exam').sessionValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/exam').sessionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'exam_sessions.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/sessions/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['show']>>>
    }
  }
  'exam_sessions.update': {
    methods: ["PUT"]
    pattern: '/api/v1/sessions/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/exam').updateSessionValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/exam').updateSessionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'exam_sessions.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/sessions/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['destroy']>>>
    }
  }
  'exam_sessions.monitor': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/sessions/:id/monitor'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['monitor']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['monitor']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['monitor']>>>
    }
  }
  'exam_sessions.report': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/sessions/:id/report'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['report']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['report']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['report']>>>
    }
  }
  'exam_sessions.export': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/sessions/:id/export'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['export']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['export']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/exam_sessions_controller').default['export']>>>
    }
  }
  'grading.pending': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/sessions/:id/grading'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/grading_controller').default['pending']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/grading_controller').default['pending']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/grading_controller').default['pending']>>>
    }
  }
  'grading.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/grading/attempts/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/grading_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/grading_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/grading_controller').default['show']>>>
    }
  }
  'grading.grade': {
    methods: ["POST"]
    pattern: '/api/v1/grading/attempts/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/exam').gradeValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/exam').gradeValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/grading_controller').default['grade']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/grading_controller').default['grade']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/grading_controller').default['grade']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attempts.start': {
    methods: ["POST"]
    pattern: '/api/v1/sessions/:id/attempts'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/exam').startAttemptValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/exam').startAttemptValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['start']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['start']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['start']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attempts.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/attempts/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['show']>>>
    }
  }
  'attempts.save': {
    methods: ["PUT"]
    pattern: '/api/v1/attempts/:id/answers'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/exam').saveAnswersValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/exam').saveAnswersValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['save']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['save']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['save']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attempts.event': {
    methods: ["POST"]
    pattern: '/api/v1/attempts/:id/events'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/exam').proctorEventValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/exam').proctorEventValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['event']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['event']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['event']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'attempts.submit': {
    methods: ["POST"]
    pattern: '/api/v1/attempts/:id/submit'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['submit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['submit']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['submit']>>>
    }
  }
  'attempts.result': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/attempts/:id/result'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['result']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['result']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/attempts_controller').default['result']>>>
    }
  }
}

export namespace Route {
  export type Request<Name extends keyof typeof routes> = RouteWithRegistry.Request<typeof routes, Name>
  export type Response<Name extends keyof typeof routes> = RouteWithRegistry.Response<typeof routes, Name>
  export type Params<Name extends keyof typeof routes> = RouteWithRegistry.Params<typeof routes, Name>
  export type Body<Name extends keyof typeof routes> = RouteWithRegistry.Body<typeof routes, Name>
  export type Query<Name extends keyof typeof routes> = RouteWithRegistry.Query<typeof routes, Name>
  export type Error<Name extends keyof typeof routes> = RouteWithRegistry.Error<typeof routes, Name>
}

export namespace Path {
  export type Request<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Request<typeof routes, M, P>
  export type Response<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Response<typeof routes, M, P>
  export type Params<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Params<typeof routes, M, P>
  export type Body<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Body<typeof routes, M, P>
  export type Query<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Query<typeof routes, M, P>
  export type Error<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Error<typeof routes, M, P>
}
