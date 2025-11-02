import { logger as honoLogger } from "hono/logger";


export const honoLoggerMiddleware = honoLogger((message, ...rest) => {
    console.log(message, ...rest);
});

