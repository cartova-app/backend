import type { Context } from "hono";
import type { ApiResponse } from "../schemas/response.js";

/**
 * Creates a successful API response
 */
export function createSuccessResponse<T>(
    data: T,
    statusCode: number = 200
): Response {
    const response: ApiResponse<T> = {
        success: true,
        data,
        meta: {
            timestamp: new Date().toISOString(),
        },
    };

    return new Response(JSON.stringify(response), {
        status: statusCode,
        headers: {
            "Content-Type": "application/json",
        },
    });
}

/**
 * Creates an error API response
 */
export function createErrorResponse(
    message: string,
    statusCode: number = 500,
    code?: string,
    details?: unknown,
    meta?: { path?: string; method?: string }
): Response {
    const error: ApiResponse["error"] = {
        message,
    };
    if (code) {
        error.code = code;
    }
    if (details !== undefined) {
        error.details = details;
    }

    const response: ApiResponse = {
        success: false,
        error,
        meta: {
            timestamp: new Date().toISOString(),
            ...(meta && { ...meta }),
        },
    };

    return new Response(JSON.stringify(response), {
        status: statusCode,
        headers: {
            "Content-Type": "application/json",
        },
    });
}

/**
 * Helper to return a success response from a Hono context
 * Uses type assertion for OpenAPIHono compatibility
 */
export function successResponse<T>(
    c: Context,
    data: T,
    statusCode: number = 200
) {
    const response: ApiResponse<T> = {
        success: true,
        data,
        meta: {
            timestamp: new Date().toISOString(),
            path: c.req.path,
            method: c.req.method,
        },
    };
    return c.json(response, statusCode as any) as any;
}

/**
 * Helper to return an error response from a Hono context
 */
export function errorResponse(
    c: Context,
    message: string,
    statusCode: number = 500,
    code?: string,
    details?: unknown
) {
    const error: ApiResponse["error"] = {
        message,
    };
    if (code) {
        error.code = code;
    }
    if (details !== undefined) {
        error.details = details;
    }

    const response: ApiResponse = {
        success: false,
        error,
        meta: {
            timestamp: new Date().toISOString(),
            path: c.req.path,
            method: c.req.method,
        },
    };
    return c.json(response, statusCode as any);
}

