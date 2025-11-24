import { v } from 'convex/values'
import { mutation, query } from './_generated/server'

export const upsertByHlUser = mutation({
  args: {
    hlUserId: v.string(),
    email: v.optional(v.string()),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    locationRowId: v.string(), // our locations table _id
    hlLocationId: v.optional(v.string()),
    role: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now()
    const existing = await ctx.db.query('users').withIndex('by_hl_user', q => q.eq('hlUserId', args.hlUserId)).first()
    if (existing) {
      await ctx.db.patch(existing._id, {
        email: args.email,
        firstName: args.firstName,
        lastName: args.lastName,
        locationId: args.locationRowId,
        hlLocationId: args.hlLocationId,
        role: args.role,
        updatedAt: now,
      })
      return existing._id
    }
    return await ctx.db.insert('users', {
      hlUserId: args.hlUserId,
      email: args.email,
      firstName: args.firstName,
      lastName: args.lastName,
      locationId: args.locationRowId,
      hlLocationId: args.hlLocationId,
      role: args.role,
      createdAt: now,
      updatedAt: now,
    })
  }
})


