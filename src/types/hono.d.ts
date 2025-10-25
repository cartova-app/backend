import "hono";

declare module "hono" {
    interface HonoRequest {
        validatedBody?: unknown;
        validatedQuery?: unknown;
        validatedParams?: unknown;
    }
}
