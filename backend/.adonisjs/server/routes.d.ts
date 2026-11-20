import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'auth.login': { paramsTuple?: []; params?: {} }
    'auth.me': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'users.index': { paramsTuple?: []; params?: {} }
    'users.store': { paramsTuple?: []; params?: {} }
    'users.bulk': { paramsTuple?: []; params?: {} }
    'users.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'users.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'groups.index': { paramsTuple?: []; params?: {} }
    'groups.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'groups.add_members': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'groups.remove_member': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'userId': ParamValue} }
    'groups.store': { paramsTuple?: []; params?: {} }
    'groups.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'groups.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.index': { paramsTuple?: []; params?: {} }
    'documents.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.download': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.hls': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.progress': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.store': { paramsTuple?: []; params?: {} }
    'documents.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.new_version': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.complete_upload': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'versionId': ParamValue} }
    'documents.views': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.shares': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.share': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.unshare': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'shareId': ParamValue} }
    'questions.index': { paramsTuple?: []; params?: {} }
    'questions.tags': { paramsTuple?: []; params?: {} }
    'questions.store': { paramsTuple?: []; params?: {} }
    'questions.bulk_status': { paramsTuple?: []; params?: {} }
    'questions.import': { paramsTuple?: []; params?: {} }
    'questions.import_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'questions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'questions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'questions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.index': { paramsTuple?: []; params?: {} }
    'exams.store': { paramsTuple?: []; params?: {} }
    'exams.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.set_questions': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.preview': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.publish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.index': { paramsTuple?: []; params?: {} }
    'exam_sessions.store': { paramsTuple?: []; params?: {} }
    'exam_sessions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.monitor': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.report': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.export': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'grading.pending': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'grading.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'grading.grade': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.save': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.event': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.submit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.result': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  GET: {
    'auth.me': { paramsTuple?: []; params?: {} }
    'users.index': { paramsTuple?: []; params?: {} }
    'groups.index': { paramsTuple?: []; params?: {} }
    'groups.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.index': { paramsTuple?: []; params?: {} }
    'documents.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.download': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.hls': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.views': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.shares': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'questions.index': { paramsTuple?: []; params?: {} }
    'questions.tags': { paramsTuple?: []; params?: {} }
    'questions.import_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'questions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.index': { paramsTuple?: []; params?: {} }
    'exams.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.preview': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.index': { paramsTuple?: []; params?: {} }
    'exam_sessions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.monitor': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.report': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.export': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'grading.pending': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'grading.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.result': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  HEAD: {
    'auth.me': { paramsTuple?: []; params?: {} }
    'users.index': { paramsTuple?: []; params?: {} }
    'groups.index': { paramsTuple?: []; params?: {} }
    'groups.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.index': { paramsTuple?: []; params?: {} }
    'documents.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.download': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.hls': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.views': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.shares': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'questions.index': { paramsTuple?: []; params?: {} }
    'questions.tags': { paramsTuple?: []; params?: {} }
    'questions.import_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'questions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.index': { paramsTuple?: []; params?: {} }
    'exams.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.preview': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.index': { paramsTuple?: []; params?: {} }
    'exam_sessions.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.monitor': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.report': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.export': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'grading.pending': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'grading.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.result': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  POST: {
    'auth.login': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'users.store': { paramsTuple?: []; params?: {} }
    'users.bulk': { paramsTuple?: []; params?: {} }
    'groups.add_members': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'groups.store': { paramsTuple?: []; params?: {} }
    'documents.progress': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.store': { paramsTuple?: []; params?: {} }
    'documents.new_version': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.complete_upload': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'versionId': ParamValue} }
    'documents.share': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'questions.store': { paramsTuple?: []; params?: {} }
    'questions.bulk_status': { paramsTuple?: []; params?: {} }
    'questions.import': { paramsTuple?: []; params?: {} }
    'exams.store': { paramsTuple?: []; params?: {} }
    'exams.publish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.store': { paramsTuple?: []; params?: {} }
    'grading.grade': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.start': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.event': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.submit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PATCH: {
    'users.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'users.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'groups.remove_member': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'userId': ParamValue} }
    'groups.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'documents.unshare': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'shareId': ParamValue} }
    'questions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PUT: {
    'groups.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'questions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exams.set_questions': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'exam_sessions.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'attempts.save': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}