// Temporary: this function returns static demo data and will be replaced later with Prisma queries

export const getAllProducts = () => {
    return [
        {
            id: "21d68c3f-d9c9-48e2-8c7e-ce70105a5455",
            title: "Dell G15 5510",
            description: "A very cool laptop",
            price: 15000,
            quantity: 20,
            images: "images/dell-g15-5510",
            store_id: "a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4",
            creator_id: "be9ace56-02d4-4906-8973-ab7069982705",
        },
        {
            id: "682df294-808a-4278-bdd2-b3713555a38d",
            title: "iPhone 16 pro",
            description: "A very bad and expensive phone",
            price: 76000,
            quantity: 6,
            images: "images/iphone-16-pro",
            store_id: "a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4",
            creator_id: "be9ace56-02d4-4906-8973-ab7069982705",
        },
        {
            id: "df0ad0e7-c93b-4423-abfb-a6e9987375d3",
            title: "Samsung Galaxy A24",
            description: "A good and cheap phone",
            price: 12000,
            quantity: 30,
            images: "images/samsung-galaxy-a24",
            store_id: "a69d579e-4b35-4a3b-a9cc-cc7c6354c2a4",
            creator_id: "be9ace56-02d4-4906-8973-ab7069982705",
        },
    ];
};
