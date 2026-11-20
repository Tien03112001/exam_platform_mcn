import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import Group from '#models/group'
import access from '#services/access_service'
import { groupValidator, membersValidator } from '#validators/group'

export default class GroupsController {
  /** GET /groups — Admin thấy tất cả, người khác thấy nhóm mình tham gia */
  async index({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const query = Group.query()
      .withCount('members', (q) => q.where('member_role', 'student').as('studentCount'))
      .orderBy('name')
    if (!user.isAdmin) query.whereIn('id', await access.groupIds(user))
    const groups = await query
    const teacherGroups = user.isAdmin ? null : await access.groupIds(user, 'teacher')
    return {
      data: groups.map((g) => ({
        ...g.serialize(),
        studentCount: Number(g.$extras.studentCount ?? 0),
        canManage: user.isAdmin || teacherGroups!.includes(g.id),
      })),
    }
  }

  async store({ request, auth, response }: HttpContext) {
    const group = await Group.create({
      ...(await request.validateUsing(groupValidator)),
      createdBy: auth.user!.id,
    })
    return response.created({ data: group })
  }

  async show({ params, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const group = await Group.findOrFail(params.id)
    const myGroups = await access.groupIds(user)
    if (!user.isAdmin && !myGroups.includes(group.id)) access.forbid()
    const canManage = await access.canManageGroup(user, group.id)
    const members = await db
      .from('group_members')
      .join('users', 'users.id', 'group_members.user_id')
      .where('group_members.group_id', group.id)
      .if(!canManage, (q) => q.where('group_members.member_role', 'teacher'))
      .select(
        'users.id',
        'users.full_name as fullName',
        'users.email',
        'group_members.member_role as memberRole'
      )
      .orderBy('users.full_name')
    return { data: { ...group.serialize(), canManage, members } }
  }

  async update({ params, request }: HttpContext) {
    const group = await Group.findOrFail(params.id)
    group.merge(await request.validateUsing(groupValidator))
    await group.save()
    return { data: group }
  }

  async destroy({ params, response }: HttpContext) {
    const group = await Group.findOrFail(params.id)
    await group.delete()
    return response.noContent()
  }

  /** POST /groups/:id/members — Admin gán Người ra đề; Người ra đề phụ trách nhóm thêm học viên */
  async addMembers({ params, request, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const group = await Group.findOrFail(params.id)
    await access.assertManageGroup(user, group.id)
    const { members } = await request.validateUsing(membersValidator)
    if (!user.isAdmin && members.some((m) => m.memberRole === 'teacher')) {
      access.forbid('Chỉ Admin được phân công Người ra đề cho nhóm')
    }
    await group
      .related('members')
      .sync(
        Object.fromEntries(members.map((m) => [m.userId, { member_role: m.memberRole }])),
        false
      )
    return { data: { added: members.length } }
  }

  async removeMember({ params, auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    await access.assertManageGroup(user, Number(params.id))
    await db
      .from('group_members')
      .where('group_id', params.id)
      .where('user_id', params.userId)
      .delete()
    return response.noContent()
  }
}
