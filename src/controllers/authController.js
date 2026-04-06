import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";

const register = async (req, res) => {
    const { name, email, password, role } = req.body;

    const user = await User.create({ name, email, password, role });
    const token = generateToken(user._id);

    res.status(201).json({
        success: true,
        message: "User registered successfully",
        token,
        user,
    });
};

const login = async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    if (!user.isActive) {
        return res.status(403).json({ success: false, message: "Account is deactivated" });
    }

    const token = generateToken(user._id);
    user.password = undefined;

    res.json({
        success: true,
        message: "Login successful",
        token,
        user,
    });
};

const getMe = async (req, res) => {
    res.json({ success: true, user: req.user });
};

export { register, login, getMe };