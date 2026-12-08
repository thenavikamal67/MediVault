
const express = require("express");

const db = require("../database/database");
const verifyToken = require("../auth/authMiddleware");

const router = express.Router();

// VIEW ACTIVITY LOGS
router.get("/", verifyToken, (req, res) => {
    try {
        // Each user can view only their own activity logs
        const logs = db.prepare(`
            SELECT
                id,
                action,
                details,
                created_at
            FROM activity_logs
            WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
        `).all(req.user.id);

        res.json({
            message: "Activity logs fetched successfully",
            logs: logs
        });

    } catch (error) {
        console.error("Activity logs error:", error);

        res.status(500).json({
            message: "Failed to fetch activity logs"
        });
    }
});

module.exports = router;
