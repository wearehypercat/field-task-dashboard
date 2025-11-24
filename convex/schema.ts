// During initial setup, Convex codegen may not be present in editor typechecker.
// These imports resolve at runtime when Convex builds.
import { defineSchema, defineTable } from 'convex/schema';
import { v } from 'convex/values';

export default defineSchema({
  ghlSessions: defineTable({
    // The resource the token is for: locationId or companyId
    resourceId: v.string(),
    // Parsed from clientId (first segment before '-') to scope sessions per app
    applicationId: v.string(),
    // OAuth fields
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
    // Bookkeeping
    updatedAt: v.number(),
  })
    .index('by_resource', ['applicationId', 'resourceId'])
    .index('by_expire', ['applicationId', 'expire_at'])
  ,
  locations: defineTable({
    // HighLevel ids
    locationId: v.optional(v.string()),
    companyId: v.optional(v.string()),
    // Our app fields
    name: v.optional(v.string()),
    timezone: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index('by_hl_location', ['locationId'])
    .index('by_company', ['companyId'])
  ,
  users: defineTable({
    // HL user linkage
    hlUserId: v.optional(v.string()),
    email: v.optional(v.string()),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    // association
    locationId: v.optional(v.string()), // our locations table _id reference stored as string
    hlLocationId: v.optional(v.string()),
    role: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index('by_hl_user', ['hlUserId']).index('by_location', ['locationId'])
  ,
  tasks: defineTable({
    locationId: v.string(), // our locations table _id reference as string
    title: v.string(),
    description: v.optional(v.string()),
    status: v.string(), // pending | in_progress | completed | cancelled
    priority: v.optional(v.string()),
    dueAt: v.optional(v.number()),
    assigneeUserId: v.optional(v.string()), // our users table _id reference
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index('by_location', ['locationId']).index('by_status', ['locationId', 'status'])
});


