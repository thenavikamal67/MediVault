const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../database/database");

const router = express.Router();

// PATIENT / DOCTOR REGISTRATION
router.post("/register", (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Check required fields
        if (!name || !email || !password || !role) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        // Validate role
        if (!["patient", "doctor"].includes(role)) {
            return res.status(400).json({
                message: "Role must be patient or doctor"
            });
        }

        // Validate password
        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        // Check whether email already exists
        const existingUser = db.prepare(
            "SELECT id FROM users WHERE email = ?"
        ).get(cleanEmail);

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = bcrypt.hashSync(password, 10);

        // Save user
        const result = db.prepare(`
            INSERT INTO users (name, email, password, role)
            VALUES (?, ?, ?, ?)
        `).run(name.trim(), cleanEmail, hashedPassword, role);

        res.status(201).json({
            message: "Registration successful",
            user: {
                id: result.lastInsertRowid,
                name: name.trim(),
                email: cleanEmail,
                role: role
            }
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            message: "Registration failed"
        });
    }
});


// PATIENT / DOCTOR LOGIN
router.post("/login", (req, res) => {
    try {
        const { email, password, role } = req.body;

        if (!email || !password || !role) {
            return res.status(400).json({
                message: "Please enter email, password and role"
            });
        }

        if (!["patient", "doctor"].includes(role)) {
            return res.status(400).json({
                message: "Invalid role"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        // Find user
        const user = db.prepare(
            "SELECT * FROM users WHERE email = ? AND role = ?"
        ).get(cleanEmail, role);

        if (!user) {
            return res.status(401).json({
                message: "Invalid email, password or role"
            });
        }

        // Compare password
        const passwordMatch = bcrypt.compareSync(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email, password or role"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful",
            token: token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed"
        });
    }
});


// FORGOT PASSWORD
router.post("/forgot-password", (req, res) => {
    try {
        const email = req.body.email.trim().toLowerCase();

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const user = db.prepare(`
            SELECT id FROM users WHERE email = ?
        `).get(email);

        if (!user) {
            return res.status(404).json({
                message: "No account found with this email"
            });
        }

        // Generate a 6-digit reset code
        const resetCode = crypto.randomInt(100000, 1000000).toString();

        // Code expires after 5 minutes
        const expiresAt = new Date(
            Date.now() + 5 * 60 * 1000
        ).toISOString();

        // Remove previous reset codes for this email
        db.prepare(`
            DELETE FROM password_resets WHERE email = ?
        `).run(email);

        // Save new reset code
        db.prepare(`
            INSERT INTO password_resets
            (email, reset_code, expires_at)
            VALUES (?, ?, ?)
        `).run(email, resetCode, expiresAt);

        res.json({
            message: "Password reset code generated successfully",
            resetCode: resetCode
        });

    } catch (error) {
        console.error("Forgot password error:", error);

        res.status(500).json({
            message: "Failed to generate reset code"
        });
    }
});


// RESET PASSWORD
router.post("/reset-password", async (req, res) => {
    try {
        const { email, resetCode, newPassword } = req.body;

        if (!email || !resetCode || !newPassword) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const reset = db.prepare(`
            SELECT * FROM password_resets
            WHERE email = ? AND reset_code = ?
        `).get(normalizedEmail, resetCode);

        if (!reset) {
            return res.status(400).json({
                message: "Invalid reset code"
            });
        }

        if (new Date(reset.expires_at) < new Date()) {
            db.prepare(`
                DELETE FROM password_resets WHERE email = ?
            `).run(normalizedEmail);

            return res.status(400).json({
                message: "Reset code has expired. Please try again."
            });
        }

        // Hash the new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update password in users table
        db.prepare(`
            UPDATE users
            SET password = ?
            WHERE email = ?
        `).run(hashedPassword, normalizedEmail);

        // Delete used reset code
        db.prepare(`
            DELETE FROM password_resets WHERE email = ?
        `).run(normalizedEmail);

        res.json({
            message: "Password changed successfully. Please login."
        });

    } catch (error) {
        console.error("Reset password error:", error);

        res.status(500).json({
            message: "Failed to reset password"
        });
    }
});

module.exports = router;
