export const PLANS = [
  {
    name: "Free",
    slug: "free",
    quota: 10,
    pagesPerPdf: 5,
    maxFileSize: 4,
    price: {
      amount: 0,
      priceIds: {
        test: "",
        production: "",
      },
    },
    features: [
      "Up to 10 uploaded PDFs",
      "5 pages per PDF",
      "4MB file size limit",
      "Vector RAG semantic answers",
    ],
  },
  {
    name: "Pro",
    slug: "pro",
    quota: 50,
    pagesPerPdf: -1, // Unlimited pages
    maxFileSize: 16,
    price: {
      amount: 1900,
      yearlyAmount: 18000,
      priceIds: {
        test: process.env.STRIPE_PRO_MONTHLY_PRICE_ID_TEST || "price_1NyWuYSDjnbsb0Wah430mAyP",
        production: process.env.STRIPE_PRO_MONTHLY_PRICE_ID || "",
      },
      yearlyPriceIds: {
        test: process.env.STRIPE_PRO_YEARLY_PRICE_ID_TEST || "",
        production: process.env.STRIPE_PRO_YEARLY_PRICE_ID || "",
      },
    },
    features: [
      "Up to 50 uploaded PDFs",
      "Unlimited pages per PDF",
      "16MB file size limit",
      "Streaming RAG chat & priority access",
    ],
  },
  {
    name: "Enterprise",
    slug: "enterprise",
    quota: -1,
    pagesPerPdf: -1,
    maxFileSize: 1024,
    price: {
      amount: "custom",
      yearlyAmount: "custom",
      priceIds: {
        test: "",
        production: "",
      },
      yearlyPriceIds: {
        test: "",
        production: "",
      },
    },
    features: [
      "Unlimited PDFs & pages",
      "Custom storage & deployment limits",
      "Team workspace management",
      "Dedicated SLA support",
    ],
  },
];