import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";
import { errorResponse } from "../utils/response.util.js";
import type { ApiError } from "../types/response.js";

/**
 * Global error handler hook
 * Handles all errors including HTTP exceptions, Zod validation errors, and unexpected errors
 */
export function errorHandler(err: Error, c: Context) {
    // Handle HTTPException from Hono
    if (err instanceof HTTPException) {
        return errorResponse(
            c,
            err.message,
            err.status,
            "HTTP_EXCEPTION",
            err.getResponse() instanceof Response
                ? undefined
                : err.getResponse()
        );
    }

    // Handle Zod validation errors (from OpenAPIHono)
    if (err instanceof ZodError) {
        const details = err.issues.map((e) => ({
            path: e.path.join("."),
            message: e.message,
            code: e.code,
        }));

        return errorResponse(
            c,
            "Validation error",
            400,
            "VALIDATION_ERROR",
            details
        );
    }

    // Handle custom ApiError
    if ("statusCode" in err && (err as ApiError).statusCode) {
        const apiError = err as ApiError;
        return errorResponse(
            c,
            apiError.message,
            apiError.statusCode,
            apiError.code || "API_ERROR",
            apiError.details
        );
    }

    // Handle unexpected errors
    const isDevelopment = process.env.NODE_ENV !== "production";

    return errorResponse(
        c,
        isDevelopment ? err.message : "Internal server error",
        500,
        "INTERNAL_SERVER_ERROR",
        isDevelopment
            ? {
                stack: err.stack,
                name: err.name,
            }
            : undefined
    );
}

/**
 * 404 Not Found handler
 */
export function notFoundHandler(c: Context) {
    return errorResponse(c, "Resource not found", 404, "NOT_FOUND");
}

