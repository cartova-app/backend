import { z } from "@hono/zod-openapi";

/**
 * Error object schema - defined once and reused
 */
export const ErrorSchema = z
    .object({
        message: z.string().openapi({
            description: "Error message",
        }),
        code: z.string().optional().openapi({
            description: "Error code",
        }),
        details: z.unknown().optional().openapi({
            description: "Additional error details",
        }),
    })
    .openapi("Error");

/**
 * Metadata schema - defined once and reused
 */
export const MetaSchema = z
    .object({
        timestamp: z.string().openapi({
            description: "Response timestamp in ISO format",
        }),
        path: z.string().optional().openapi({
            description: "Request path",
        }),
        method: z.string().optional().openapi({
            description: "HTTP method",
        }),
    })
    .openapi("Meta");

/**
 * Creates a standardized API response schema wrapper
 */
export function createApiResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
    return z
        .object({
            success: z.boolean().openapi({
                description: "Indicates if the request was successful",
                example: true,
            }),
            data: dataSchema.optional().openapi({
                description: "Response data (present when success is true)",
            }),
            error: ErrorSchema.optional().openapi({
                description: "Error information (present when success is false)",
            }),
            meta: MetaSchema.optional().openapi({
                description: "Response metadata",
            }),
        })
        .openapi("ApiResponse");
}

/**
 * Standard error response schema
 */
export const ErrorResponseSchema = z
    .object({
        success: z.literal(false).openapi({
            description: "Indicates the request failed",
        }),
        error: ErrorSchema.openapi({
            description: "Error information",
        }),
        meta: MetaSchema.optional().openapi({
            description: "Response metadata",
        }),
    })
    .openapi("ErrorResponse");

/**
 * TypeScript types derived from Zod schemas
 */
export type ErrorType = z.infer<typeof ErrorSchema>;
export type MetaType = z.infer<typeof MetaSchema>;
export type ApiResponse<T = unknown> = {
    success: boolean;
    data?: T;
    error?: ErrorType;
    meta?: MetaType;
};

/**
 * Extended Error interface for custom API errors
 */
export interface ApiError extends Error {
    statusCode?: number;
    code?: string;
    details?: unknown;
}

