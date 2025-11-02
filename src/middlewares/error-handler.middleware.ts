import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";
import { errorResponse } from "../utils/response.util.js";
import type { ApiError } from "../schemas/response.js";

/**
 * Extracts error information from different error types
 */
function extractErrorInfo(err: Error): {
    message: string;
    statusCode: number;
    code: string;
    details?: unknown;
} {
    // Handle HTTPException from Hono
    if (err instanceof HTTPException) {
        return {
            message: err.message,
            statusCode: err.status,
            code: "HTTP_EXCEPTION",
            details:
                err.getResponse() instanceof Response
                    ? undefined
                    : err.getResponse(),
        };
    }

    // Handle Zod validation errors (from OpenAPIHono)
    if (err instanceof ZodError) {
        return {
            message: "Validation error",
            statusCode: 400,
            code: "VALIDATION_ERROR",
            details: err.issues.map((e) => ({
                path: e.path.join("."),
                message: e.message,
                code: e.code,
            })),
        };
    }

    // Handle custom ApiError
    if ("statusCode" in err && (err as ApiError).statusCode) {
        const apiError = err as ApiError;
        return {
            message: apiError.message,
            statusCode: apiError.statusCode ?? 500,
            code: apiError.code || "API_ERROR",
            details: apiError.details,
        };
    }

    // Handle unexpected errors
    const isDevelopment = process.env.NODE_ENV !== "production";
    return {
        message: isDevelopment ? err.message : "Internal server error",
        statusCode: 500,
        code: "INTERNAL_SERVER_ERROR",
        details: isDevelopment
            ? {
                  stack: err.stack,
                  name: err.name,
              }
            : undefined,
    };
}

/**
 * Global error handler hook
 * Handles all errors including HTTP exceptions, Zod validation errors, and unexpected errors
 */
export function errorHandler(err: Error, c: Context) {
    const { message, statusCode, code, details } = extractErrorInfo(err);
    return errorResponse(c, message, statusCode, code, details);
}

/**
 * 404 Not Found handler
 */
export function notFoundHandler(c: Context) {
    return errorResponse(c, "Resource not found", 404, "NOT_FOUND");
}

