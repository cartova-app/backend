/**
 * Standard API Response Structure
 */
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: {
        message: string;
        code?: string;
        details?: unknown;
    };
    meta?: {
        timestamp: string;
        path?: string;
        method?: string;
    };
}

export interface ApiError extends Error {
    statusCode?: number;
    code?: string;
    details?: unknown;
}

