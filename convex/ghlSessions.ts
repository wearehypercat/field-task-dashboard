import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

export const upsert = mutation({
  args: {
    applicationId: v.string(),
    resourceId: v.string(),
    data: v.object({
      access_token: v.optional(v.string()),
      refresh_token: v.optional(v.string()),
      token_type: v.optional(v.string()),
      scope: v.optional(v.string()),
      userType: v.optional(v.string()),
      locationId: v.optional(v.string()),
      companyId: v.optional(v.string()),
      userId: v.optional(v.string()),
      expires_in: v.optional(v.number()),
      expire_at: v.optional(v.number()),
    })
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('ghlSessions')
      .withIndex('by_resource', q => q.eq('applicationId', args.applicationId).eq('resourceId', args.resourceId))
      .first();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { ...args.data, updatedAt: now });
      return existing._id;
    }
    return await ctx.db.insert('ghlSessions', {
      applicationId: args.applicationId,
      resourceId: args.resourceId,
      ...args.data,
      updatedAt: now,
    });
  }
});

export const getByResource = query({
  args: { applicationId: v.string(), resourceId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('ghlSessions')
      .withIndex('by_resource', q => q.eq('applicationId', args.applicationId).eq('resourceId', args.resourceId))
      .first();
  }
});

export const getAccessToken = query({
  args: { applicationId: v.string(), resourceId: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query('ghlSessions')
      .withIndex('by_resource', q => q.eq('applicationId', args.applicationId).eq('resourceId', args.resourceId))
      .first();
    return row?.access_token ?? null;
  }
});


