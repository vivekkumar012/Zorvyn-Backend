import User from "../models/User.js";
import { paginate, paginatedResponse } from "../utils/pagination.js";

const getAllUsers = async (req, res) => {
    const { page, limit, skip } = paginate(req.query);
    const { search, role, isActive } = req.query;

    const filter = {};

    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
        ];
    }

    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === "true";

    const [users, total] = await Promise.all([
        User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
        User.countDocuments(filter),
    ]);

    res.json({
        success: true,
        ...paginatedResponse(users, total, page, limit),
    });
};

const getUserById = async (req, res) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    res.json({ success: true, user });
};

const updateUser = async (req, res) => {
    const { name, role, isActive } = req.body;

    const user = await User.findByIdAndUpdate(
        req.params.id,
        { name, role, isActive },
        { new: true, runValidators: true }
    );

    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    res.json({ success: true, message: "User updated successfully", user });
};

const deleteUser = async (req, res) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user._id.toString() === req.user._id.toString()) {
        return res.status(400).json({ success: false, message: "You cannot delete your own account" });
    }

    await user.deleteOne();

    res.json({ success: true, message: "User deleted successfully" });
};

export { getAllUsers, getUserById, updateUser, deleteUser };