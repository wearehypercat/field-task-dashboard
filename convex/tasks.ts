import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

export const create = mutation({
  args: {
    locationId: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    priority: v.optional(v.string()),
    dueAt: v.optional(v.number()),
    assigneeUserId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now()
    return await ctx.db.insert('tasks', {
      locationId: args.locationId,
      title: args.title,
      description: args.description,
      status: 'pending',
      priority: args.priority,
      dueAt: args.dueAt,
      assigneeUserId: args.assigneeUserId,
      createdAt: now,
      updatedAt: now,
    })
  }
})

export const listByLocation = query({
  args: { locationId: v.string(), status: v.optional(v.string()) },
  handler: async (ctx, args) => {
    let q = ctx.db.query('tasks').withIndex('by_location', x => x.eq('locationId', args.locationId))
    if (args.status) {
      q = ctx.db.query('tasks').withIndex('by_status', x => x.eq('locationId', args.locationId).eq('status', args.status!))
    }
    return await q.collect()
  }
})

export const update = mutation({
  args: {
    id: v.id('tasks'),
    patch: v.object({
      title: v.optional(v.string()),
      description: v.optional(v.string()),
      status: v.optional(v.string()),
      priority: v.optional(v.string()),
      dueAt: v.optional(v.number()),
      assigneeUserId: v.optional(v.string()),
    })
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { ...args.patch, updatedAt: Date.now() })
  }
})


