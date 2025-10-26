import type { Context } from "hono";

export const getProductByIdHandler = async (c: Context) => {
    const id = c.req.param("id");
    const product = {
        id,
        title: "Dell G15 5510",
        description: "A very cool laptop",
        price: 15000,
        quantity: 15,
        images: "images/dell-g15-5510",
        store_id: "a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4",
        creator_id: "be9ace56-02d4-4906-8973-ab7069982705",
    };

    return c.json(product);
};
