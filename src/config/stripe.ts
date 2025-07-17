export const PLANS = [
    {
        name: 'Free',
        slug: 'free',
        quota: 10,
        pagesPerPdf: 5,
        maxFileSize: 4, // 4MB
        price: {
            amount: 0,
            priceIds: {
                test: '',
                production: '',
            },
        },
        features: [
            '5 pages per PDF',
            '4MB file size limit',
            'Mobile & tablet optimized',
            'Basic AI response quality',
        ],
    },
    {
        name: 'Pro',
        slug: 'pro',
        quota: 50,
        pagesPerPdf: -1, // Unlimited
        maxFileSize: 16, // 16MB
        price: {
            amount: 1900, // $19.00 in cents
            yearlyAmount: 18000, // $180.00 in cents ($15/month × 12 months)
            priceIds: {
                test: 'price_1NyWuYSDjnbsb0Wah430mAyP',
                production: '',
            },
            yearlyPriceIds: {
                test: 'price_yearly_test_id', // You'll need to create this in Stripe
                production: '',
            },
        },
        features: [
            'Unlimited pages per PDF',
            '16MB file size limit',
            'Mobile & tablet optimized',
            'Enhanced AI response quality',
            'Priority email support',
        ],
    },
    {
        name: 'Enterprise',
        slug: 'enterprise',
        quota: -1, // Unlimited
        pagesPerPdf: -1, // Unlimited
        maxFileSize: 1024, // 1GB
        price: {
            amount: 'custom',
            yearlyAmount: 'custom',
            priceIds: {
                test: '',
                production: '',
            },
            yearlyPriceIds: {
                test: '',
                production: '',
            },
        },
        features: [
            'Unlimited pages per PDF',
            '1GB+ file size support',
            'Team collaboration dashboard',
            'Custom AI tuning',
            'Dedicated onboarding & SLA support',
        ],
    },
];