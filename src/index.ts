import { serve } from "@hono/node-server";
import app from "./app.js";

serve({ fetch: app.fetch, port: 3000 }, () => {
    console.log(" Server is running on http://localhost:3000");
    console.log(" API Documentation: http://localhost:3000/docs");
    console.log(" OpenAPI JSON: http://localhost:3000/docs/json");
});
