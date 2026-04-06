import Transaction from "../models/Transaction.js";

const getSummary = async (req, res) => {
    const result = await Transaction.aggregate([
        { $match: { isDeleted: false } },
        {
            $group: {
                _id: "$type",
                total: { $sum: "$amount" },
                count: { $sum: 1 },
            },
        },
    ]);

    const income = result.find((r) => r._id === "income") || { total: 0, count: 0 };
    const expense = result.find((r) => r._id === "expense") || { total: 0, count: 0 };

    res.json({
        success: true,
        summary: {
            totalIncome: income.total,
            totalExpenses: expense.total,
            netBalance: income.total - expense.total,
            incomeCount: income.count,
            expenseCount: expense.count,
        },
    });
};

const getCategoryBreakdown = async (req, res) => {
    const { type } = req.query;
    const match = { isDeleted: false };
    if (type) match.type = type;

    const breakdown = await Transaction.aggregate([
        { $match: match },
        {
            $group: {
                _id: { type: "$type", category: "$category" },
                total: { $sum: "$amount" },
                count: { $sum: 1 },
            },
        },
        {
            $group: {
                _id: "$_id.type",
                categories: {
                    $push: {
                        category: "$_id.category",
                        total: "$total",
                        count: "$count",
                    },
                },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, breakdown });
};

const getMonthlyTrends = async (req, res) => {
    const { year = new Date().getFullYear() } = req.query;

    const trends = await Transaction.aggregate([
        {
            $match: {
                isDeleted: false,
                date: {
                    $gte: new Date(`${year}-01-01`),
                    $lte: new Date(`${year}-12-31`),
                },
            },
        },
        {
            $group: {
                _id: { month: { $month: "$date" }, type: "$type" },
                total: { $sum: "$amount" },
                count: { $sum: 1 },
            },
        },
        { $sort: { "_id.month": 1 } },
    ]);

    const months = Array.from({ length: 12 }, (_, i) => ({
        month: i + 1,
        income: 0,
        expense: 0,
        net: 0,
    }));

    trends.forEach(({ _id, total }) => {
        const m = months[_id.month - 1];
        if (_id.type === "income") m.income = total;
        else m.expense = total;
    });

    months.forEach((m) => {
        m.net = m.income - m.expense;
    });

    res.json({ success: true, year: parseInt(year), trends: months });
};

const getWeeklyTrends = async (req, res) => {
    const weeksAgo = parseInt(req.query.weeks) || 8;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - weeksAgo * 7);

    const trends = await Transaction.aggregate([
        {
            $match: {
                isDeleted: false,
                date: { $gte: startDate },
            },
        },
        {
            $group: {
                _id: {
                    week: { $isoWeek: "$date" },
                    year: { $isoWeekYear: "$date" },
                    type: "$type",
                },
                total: { $sum: "$amount" },
                count: { $sum: 1 },
            },
        },
        { $sort: { "_id.year": 1, "_id.week": 1 } },
    ]);

    res.json({ success: true, trends });
};

const getRecentActivity = async (req, res) => {
    const limit = Math.min(50, parseInt(req.query.limit) || 10);

    const transactions = await Transaction.find({ isDeleted: false })
        .populate("createdBy", "name")
        .sort({ createdAt: -1 })
        .limit(limit);

    res.json({ success: true, transactions });
};

export { getSummary, getCategoryBreakdown, getMonthlyTrends, getWeeklyTrends, getRecentActivity };