const express = require("express");

const db = require("../database/database");
const verifyToken = require("../auth/authMiddleware");

const router = express.Router();

// BOOK APPOINTMENT (PATIENT ONLY)
router.post("/", verifyToken, (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                message: "Only patients can book appointments"
            });
        }

        const { doctor_id, appointment_date, reason } = req.body;

        if (!doctor_id || !appointment_date) {
            return res.status(400).json({
                message: "Doctor ID and appointment date are required"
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

        // Check date format and ensure it is in the future
        const appointmentTime = new Date(appointment_date);

        if (
            Number.isNaN(appointmentTime.getTime()) ||
            appointmentTime <= new Date()
        ) {
            return res.status(400).json({
                message: "Please provide a valid future appointment date"
            });
        }

        const result = db.prepare(`
            INSERT INTO appointments
            (patient_id, doctor_id, appointment_date, reason)
            VALUES (?, ?, ?, ?)
        `).run(
            req.user.id,
            doctor_id,
            appointment_date,
            reason || ""
        );

        // Save activity
        db.prepare(`
            INSERT INTO activity_logs (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "BOOK_APPOINTMENT",
            `Booked appointment with doctor ${doctor_id}`
        );

        res.status(201).json({
            message: "Appointment booked successfully",
            appointmentId: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Booking error:", error);

        res.status(500).json({
            message: "Failed to book appointment"
        });
    }
});


// VIEW APPOINTMENTS


router.get("/", verifyToken, (req, res) => {
    console.log("APPOINTMENT GET ROUTE CALLED");
    try {

        let appointments;

        if (req.user.role === "patient") {
            console.log("PATIENT SECTION EXECUTED");
            appointments = db.prepare(`
    SELECT
        appointments.id,
        appointments.patient_id,
        appointments.doctor_id,
        appointments.appointment_date,
        appointments.reason,
        appointments.status,
        users.name AS doctor_name
    FROM appointments
    LEFT JOIN users
        ON appointments.doctor_id = users.id
    WHERE appointments.patient_id = ?
`).all(req.user.id);

console.log("JOIN QUERY RESULT:", appointments);
        } 
        else if (req.user.role === "doctor") {

            appointments = db.prepare(`
                SELECT
                    a.*,
                    p.name AS patient_name,
                    d.name AS doctor_name
                FROM appointments AS a
                LEFT JOIN users AS p
                    ON a.patient_id = p.id
                LEFT JOIN users AS d
                    ON a.doctor_id = d.id
                WHERE a.doctor_id = ?
                ORDER BY a.appointment_date DESC
            `).all(req.user.id);

        } else {

            return res.status(403).json({
                message: "Access denied"
            });

        }

        res.json(appointments);

    } catch (error) {

        console.error("Appointment retrieval error:", error);

        res.status(500).json({
            message: "Failed to retrieve appointments"
        });

    }

});




// UPDATE APPOINTMENT STATUS (DOCTOR ONLY)
router.patch("/:id/status", verifyToken, (req, res) => {
    try {
        if (req.user.role !== "doctor") {
            return res.status(403).json({
                message: "Only doctors can update appointment status"
            });
        }

        const { status } = req.body;

        const allowedStatuses = [
            "confirmed",
            "completed",
            "cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid appointment status"
            });
        }

        const result = db.prepare(`
            UPDATE appointments
            SET status = ?
            WHERE id = ? AND doctor_id = ?
        `).run(status, req.params.id, req.user.id);

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        db.prepare(`
            INSERT INTO activity_logs (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "UPDATE_APPOINTMENT",
            `Changed appointment ${req.params.id} to ${status}`
        );

        res.json({
            message: "Appointment status updated successfully"
        });

    } catch (error) {
        console.error("Status update error:", error);

        res.status(500).json({
            message: "Failed to update appointment status"
        });
    }
});


// CANCEL APPOINTMENT (PATIENT ONLY)
router.patch("/:id/cancel", verifyToken, (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                message: "Only patients can cancel their appointments"
            });
        }

        const result = db.prepare(`
            UPDATE appointments
            SET status = 'cancelled'
            WHERE id = ?
            AND patient_id = ?
            AND status = 'pending'
        `).run(req.params.id, req.user.id);

        if (result.changes === 0) {
            return res.status(404).json({
                message: "Pending appointment not found"
            });
        }

        db.prepare(`
            INSERT INTO activity_logs (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "CANCEL_APPOINTMENT",
            `Cancelled appointment ${req.params.id}`
        );

        res.json({
            message: "Appointment cancelled successfully"
        });

    } catch (error) {
        console.error("Cancellation error:", error);

        res.status(500).json({
            message: "Failed to cancel appointment"
        });
    }
});


 // DELETE APPOINTMENT
router.delete("/:id", verifyToken, (req, res) => {

    try {

        const appointmentId = req.params.id;

        // Find appointment
        const appointment = db.prepare(`
            SELECT id, patient_id, doctor_id, appointment_date
            FROM appointments
            WHERE id = ?
        `).get(appointmentId);

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Check whether the logged-in user owns this appointment
        const isPatient =
            req.user.role === "patient" &&
            appointment.patient_id === req.user.id;

        const isDoctor =
            req.user.role === "doctor" &&
            appointment.doctor_id === req.user.id;

        if (!isPatient && !isDoctor) {
            return res.status(403).json({
                message: "You are not allowed to delete this appointment"
            });
        }

        // Record deletion in activity logs
        db.prepare(`
            INSERT INTO activity_logs (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "DELETE_APPOINTMENT",
            `Deleted appointment ID ${appointmentId}`
        );

        // Delete appointment
        db.prepare(`
            DELETE FROM appointments
            WHERE id = ?
        `).run(appointmentId);

        res.json({
            message: "Appointment deleted successfully"
        });

    } catch (error) {

        console.error("Appointment deletion error:", error);

        res.status(500).json({
            message: "Failed to delete appointment"
        });

    }

});

module.exports = router;
