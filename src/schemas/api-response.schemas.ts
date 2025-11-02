import { z } from "@hono/zod-openapi";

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
            error: z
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
                .optional()
                .openapi({
                    description: "Error information (present when success is false)",
                }),
            meta: z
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
                .optional()
                .openapi({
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
        error: z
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
            .openapi({
                description: "Error information",
            }),
        meta: z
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
            .optional()
            .openapi({
                description: "Response metadata",
            }),
    })
    .openapi("ErrorResponse");

