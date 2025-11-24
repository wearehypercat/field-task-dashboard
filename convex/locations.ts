import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

export const upsertByHlLocation = mutation({
  args: {
    hlLocationId: v.optional(v.string()),
    companyId: v.optional(v.string()),
    name: v.optional(v.string()),
    timezone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now()
    let existing = null as any
    if (args.hlLocationId) {
      existing = await ctx.db.query('locations').withIndex('by_hl_location', q => q.eq('locationId', args.hlLocationId!)).first()
    }
    if (!existing && args.companyId) {
      existing = await ctx.db.query('locations').withIndex('by_company', q => q.eq('companyId', args.companyId!)).first()
    }
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: now })
      return existing._id
    }
    return await ctx.db.insert('locations', {
      locationId: args.hlLocationId,
      companyId: args.companyId,
      name: args.name,
      timezone: args.timezone,
      createdAt: now,
      updatedAt: now,
    })
  }
})

export const getByHlLocation = query({
  args: { hlLocationId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db.query('locations').withIndex('by_hl_location', q => q.eq('locationId', args.hlLocationId)).first()
  }
})


