import Transaction from "../models/Transaction.js";
import { paginate, paginatedResponse } from "../utils/pagination.js";

const buildFilter = (query) => {
    const { type, category, startDate, endDate, search, minAmount, maxAmount } = query;
    const filter = { isDeleted: false };

    if (type) filter.type = type;
    if (category) filter.category = category;

    if (minAmount || maxAmount) {
        filter.amount = {};
        if (minAmount) filter.amount.$gte = parseFloat(minAmount);
        if (maxAmount) filter.amount.$lte = parseFloat(maxAmount);
    }

    if (startDate || endDate) {
        filter.date = {};
        if (startDate) filter.date.$gte = new Date(startDate);
        if (endDate) filter.date.$lte = new Date(endDate);
    }

    if (search) {
        filter.$or = [
            { notes: { $regex: search, $options: "i" } },
            { category: { $regex: search, $options: "i" } },
        ];
    }

    return filter;
};

const getAllTransactions = async (req, res) => {
    const { page, limit, skip } = paginate(req.query);
    const { sortBy = "date", sortOrder = "desc" } = req.query;

    const filter = buildFilter(req.query);
    const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

    const [transactions, total] = await Promise.all([
        Transaction.find(filter)
            .populate("createdBy", "name email")
            .skip(skip)
            .limit(limit)
            .sort(sort),
        Transaction.countDocuments(filter),
    ]);

    res.json({
        success: true,
        ...paginatedResponse(transactions, total, page, limit),
    });
};

const getTransactionById = async (req, res) => {
    const transaction = await Transaction.findOne({
        _id: req.params.id,
        isDeleted: false,
    }).populate("createdBy", "name email");

    if (!transaction) {
        return res.status(404).json({ success: false, message: "Transaction not found" });
    }

    res.json({ success: true, transaction });
};

const createTransaction = async (req, res) => {
    const { amount, type, category, date, notes } = req.body;

    const transaction = await Transaction.create({
        amount,
        type,
        category,
        date,
        notes,
        createdBy: req.user._id,
    });

    await transaction.populate("createdBy", "name email");

    res.status(201).json({
        success: true,
        message: "Transaction created successfully",
        transaction,
    });
};

const updateTransaction = async (req, res) => {
    const { amount, type, category, date, notes } = req.body;

    const transaction = await Transaction.findOneAndUpdate(
        { _id: req.params.id, isDeleted: false },
        { amount, type, category, date, notes },
        { new: true, runValidators: true }
    ).populate("createdBy", "name email");

    if (!transaction) {
        return res.status(404).json({ success: false, message: "Transaction not found" });
    }

    res.json({ success: true, message: "Transaction updated successfully", transaction });
};

const deleteTransaction = async (req, res) => {
    const transaction = await Transaction.findOneAndUpdate(
        { _id: req.params.id, isDeleted: false },
        { isDeleted: true },
        { new: true }
    );

    if (!transaction) {
        return res.status(404).json({ success: false, message: "Transaction not found" });
    }

    res.json({ success: true, message: "Transaction deleted successfully" });
};

export {
    getAllTransactions,
    getTransactionById,
    createTransaction,
    updateTransaction,
    deleteTransaction,
};