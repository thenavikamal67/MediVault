
const express = require("express");

const db = require("../database/database");
const verifyToken = require("../auth/authMiddleware");

const router = express.Router();

// CREATE PRESCRIPTION (DOCTOR ONLY)
router.post("/", verifyToken, (req, res) => {
    try {
        // Only doctors can create prescriptions
        if (req.user.role !== "doctor") {
            return res.status(403).json({
                message: "Only doctors can create prescriptions"
            });
        }

        const {
            patient_id,
            patient_email,
            medicine,
            dosage,
            instructions
        } = req.body;

        // Check required fields
        if ((!patient_id && !patient_email) || !medicine) {
    return res.status(400).json({
        message: "Patient email and medicine are required"
    });
}

        // Check whether the patient exists
        const patient = patient_id
            ? db.prepare(`
                SELECT id FROM users
                WHERE id = ? AND role = 'patient'
            `).get(patient_id)
            : db.prepare(`
                SELECT id FROM users
                WHERE email = ? AND role = 'patient'
            `).get(patient_email);

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Save prescription
        const result = db.prepare(`
            INSERT INTO prescriptions
            (patient_id, doctor_id, medicine, dosage, instructions)
            VALUES (?, ?, ?, ?, ?)
        `).run(
            patient.id,
            req.user.id,
            medicine.trim(),
            dosage || "",
            instructions || ""
        );

        // Save activity log
        db.prepare(`
            INSERT INTO activity_logs
            (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "CREATE_PRESCRIPTION",
            `Created prescription for patient ${patient_id}`
        );

        res.status(201).json({
            message: "Prescription created successfully",
            prescriptionId: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Prescription creation error:", error);

        res.status(500).json({
            message: "Failed to create prescription"
        });
    }
});


// VIEW PRESCRIPTIONS
router.get("/", verifyToken, (req, res) => {
    try {
        let prescriptions;

        if (req.user.role === "patient") {
            // Patient sees only their prescriptions
            prescriptions = db.prepare(`
                SELECT
                    prescriptions.id,
                    prescriptions.medicine,
                    prescriptions.dosage,
                    prescriptions.instructions,
                    prescriptions.created_at,
                    users.name AS doctor_name
                FROM prescriptions
                JOIN users
                    ON prescriptions.doctor_id = users.id
                WHERE prescriptions.patient_id = ?
                ORDER BY prescriptions.created_at DESC
            `).all(req.user.id);

        } else {
            // Doctor sees prescriptions created by them
            prescriptions = db.prepare(`
                SELECT
                    prescriptions.id,
                    prescriptions.patient_id,
                    prescriptions.medicine,
                    prescriptions.dosage,
                    prescriptions.instructions,
                    prescriptions.created_at,
                    users.name AS patient_name
                FROM prescriptions
                JOIN users
                    ON prescriptions.patient_id = users.id
                WHERE prescriptions.doctor_id = ?
                ORDER BY prescriptions.created_at DESC
            `).all(req.user.id);
        }

        res.json(prescriptions);

    } catch (error) {
        console.error("Fetch prescriptions error:", error);

        res.status(500).json({
            message: "Failed to fetch prescriptions"
        });
    }
});


// DELETE PRESCRIPTION
router.delete("/:id", verifyToken, (req, res) => {

    try {

        // Only doctors can delete prescriptions
        if (req.user.role !== "doctor") {
            return res.status(403).json({
                message: "Only doctors can delete prescriptions"
            });
        }

        const prescriptionId = req.params.id;

        // Check whether this prescription belongs to this doctor
        const prescription = db.prepare(`
            SELECT id, medicine
            FROM prescriptions
            WHERE id = ? AND doctor_id = ?
        `).get(prescriptionId, req.user.id);

        if (!prescription) {
            return res.status(404).json({
                message: "Prescription not found or you do not have permission to delete it"
            });
        }

        // Delete prescription
        db.prepare(`
            DELETE FROM prescriptions
            WHERE id = ? AND doctor_id = ?
        `).run(prescriptionId, req.user.id);

        // Record activity
        db.prepare(`
            INSERT INTO activity_logs (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "DELETE_PRESCRIPTION",
            `Deleted prescription: ${prescription.medicine}`
        );

        res.json({
            message: "Prescription deleted successfully"
        });

    } catch (error) {

        console.error("Prescription deletion error:", error);

        res.status(500).json({
            message: "Failed to delete prescription"
        });

    }

});

module.exports = router;
