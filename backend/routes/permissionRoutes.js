const express = require("express");
const db = require("../database/database");
const verifyToken = require("../auth/authMiddleware");

const router = express.Router();

// GRANT ACCESS TO A DOCTOR
router.post("/grant", verifyToken, (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                message: "Only patients can grant access"
            });
        }

        const { doctor_id } = req.body;

        if (!doctor_id) {
            return res.status(400).json({
                message: "Doctor ID is required"
            });
        }

        // Check whether doctor exists
        const doctor = db.prepare(`
            SELECT id FROM users
            WHERE id = ? AND role = 'doctor'
        `).get(doctor_id);

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        // Check existing permission
        const existingPermission = db.prepare(`
            SELECT id FROM permissions
            WHERE patient_id = ? AND doctor_id = ?
        `).get(req.user.id, doctor_id);

        if (existingPermission) {
            return res.status(409).json({
                message: "Access already granted"
            });
        }

        // Grant permission
        db.prepare(`
            INSERT INTO permissions (patient_id, doctor_id)
            VALUES (?, ?)
        `).run(req.user.id, doctor_id);

        // Save activity
        db.prepare(`
            INSERT INTO activity_logs
            (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "GRANT_ACCESS",
            `Granted access to doctor ${doctor_id}`
        );

        res.status(201).json({
            message: "Doctor access granted successfully"
        });

    } catch (error) {
        console.error("Grant access error:", error);

        res.status(500).json({
            message: "Failed to grant access"
        });
    }
});


// VIEW GRANTED PERMISSIONS
router.get("/", verifyToken, (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                message: "Only patients can view their permissions"
            });
        }

        const permissions = db.prepare(`
            SELECT
                permissions.id,
                users.id AS doctor_id,
                users.name AS doctor_name,
                users.email AS doctor_email,
                permissions.granted_at
            FROM permissions
            JOIN users
                ON permissions.doctor_id = users.id
            WHERE permissions.patient_id = ?
        `).all(req.user.id);

        res.json(permissions);

    } catch (error) {
        console.error("Permission fetch error:", error);

        res.status(500).json({
            message: "Failed to fetch permissions"
        });
    }
});


// REVOKE DOCTOR ACCESS
router.delete("/revoke/:doctor_id", verifyToken, (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                message: "Only patients can revoke access"
            });
        }

        const result = db.prepare(`
            DELETE FROM permissions
            WHERE patient_id = ? AND doctor_id = ?
        `).run(req.user.id, req.params.doctor_id);

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Permission not found"
            });
        }

        // Save activity
        db.prepare(`
            INSERT INTO activity_logs
            (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "REVOKE_ACCESS",
            `Revoked access from doctor ${req.params.doctor_id}`
        );

        res.json({
            message: "Doctor access revoked successfully"
        });

    } catch (error) {
        console.error("Revoke access error:", error);

        res.status(500).json({
            message: "Failed to revoke access"
        });
    }
});


// Get all registered patients for doctor dashboard

router.get("/patients", verifyToken, (req, res) => {

    try {

        if (req.user.role !== "doctor") {
            return res.status(403).json({
                message: "Only doctors can view patients"
            });
        }

        const patients = db.prepare(`
            SELECT
                users.id,
                users.name,
                users.email,
                CASE
                    WHEN permissions.id IS NOT NULL THEN 1
                    ELSE 0
                END AS has_access
            FROM users
            LEFT JOIN permissions
                ON permissions.patient_id = users.id
                AND permissions.doctor_id = ?
            WHERE users.role = 'patient'
            ORDER BY users.name ASC
        `).all(req.user.id);

        res.json(patients);

    } catch (error) {

        console.error("Patient fetching error:", error);

        res.status(500).json({
            message: "Failed to fetch patients"
        });

    }

});


module.exports = router;
