import { z } from "zod";

export const postStatusSchema = z.enum([
  "draft",
  "scheduled",
  "processing",
  "published",
  "partial",
  "failed",
  "cancelled"
]);

export const mediaInputSchema = z.object({
  type: z.enum(["image"]).default("image"),
  storagePath: z.string().min(1),
  publicUrl: z.string().url().optional(),
  position: z.number().int().min(0).default(0)
});

export const createPostSchema = z.object({
  caption: z.string().max(2200).default(""),
  scheduledAt: z.string().datetime({ offset: true }).nullable().optional(),
  status: z.enum(["draft", "scheduled"]).default("scheduled"),
  targets: z.array(z.string().uuid()).default([]),
  media: z.array(mediaInputSchema).default([])
}).superRefine((value, context) => {
  if (value.status === "scheduled" && !value.scheduledAt) {
    context.addIssue({
      code: "custom",
      path: ["scheduledAt"],
      message: "scheduledAt is required when status is scheduled."
    });
  }
});

export const updatePostSchema = z.object({
  caption: z.string().max(2200).optional(),
  scheduledAt: z.string().datetime({ offset: true }).nullable().optional(),
  status: z.enum(["draft", "scheduled", "cancelled"]).optional(),
  targets: z.array(z.string().uuid()).optional(),
  media: z.array(mediaInputSchema).optional()
});

export const listPostsQuerySchema = z.object({
  status: postStatusSchema.optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional()
});

export const retryPostSchema = z.object({
  targetIds: z.array(z.string().uuid()).optional()
});
