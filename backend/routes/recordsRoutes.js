
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const db = require("../database/database");
const verifyToken = require("../auth/authMiddleware");

const router = express.Router();

// Upload folder
const uploadDir = path.join(__dirname, "../uploads");

// Create uploads folder if it does not exist
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const uniqueName = crypto.randomUUID() + extension;

        cb(null, uniqueName);
    }
});

// Allow only PDF and image files
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png"
    ];

    const allowedExtensions = [".pdf", ".jpg", ".jpeg", ".png"];
    const extension = path.extname(file.originalname).toLowerCase();

    if (
        allowedTypes.includes(file.mimetype) &&
        allowedExtensions.includes(extension)
    ) {
        cb(null, true);
    } else {
        cb(new Error("Only PDF, JPG, JPEG and PNG files are allowed"));
    }
};

// Multer upload configuration
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

// UPLOAD MEDICAL RECORD
router.post(
    "/upload",
    verifyToken,
    upload.single("file"),
    (req, res) => {
        try {
            if (req.user.role !== "patient") {
                if (req.file) {
                    fs.unlinkSync(req.file.path);
                }

                return res.status(403).json({
                    message: "Only patients can upload medical records"
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    message: "Please select a file"
                });
            }

            const { description } = req.body;

            const result = db.prepare(`
                INSERT INTO records
                (user_id, file_name, file_path, description)
                VALUES (?, ?, ?, ?)
            `).run(
                req.user.id,
                req.file.originalname,
                req.file.filename,
                description || ""
            );

            // Save activity
            db.prepare(`
                INSERT INTO activity_logs (user_id, action, details)
                VALUES (?, ?, ?)
            `).run(
                req.user.id,
                "UPLOAD_RECORD",
                `Uploaded ${req.file.originalname}`
            );

            res.status(201).json({
                message: "Medical record uploaded successfully",
                recordId: result.lastInsertRowid,
                fileName: req.file.originalname
            });

        } catch (error) {
            console.error("Upload error:", error);

            if (req.file && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }

            res.status(500).json({
                message: "Failed to upload medical record"
            });
        }
    }
);


// VIEW PATIENT'S MEDICAL RECORDS
router.get("/", verifyToken, (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                message: "Only patients can view this record list"
            });
        }

        const records = db.prepare(`
            SELECT id, file_name, description, uploaded_at
            FROM records
            WHERE user_id = ?
            ORDER BY uploaded_at DESC
        `).all(req.user.id);

        res.json(records);

    } catch (error) {
        console.error("Fetch records error:", error);

        res.status(500).json({
            message: "Failed to fetch medical records"
        });
    }
});


// DOWNLOAD MEDICAL RECORD
router.get("/download/:id", verifyToken, (req, res) => {
    try {
        const record = db.prepare(`
            SELECT * FROM records
            WHERE id = ? AND user_id = ?
        `).get(req.params.id, req.user.id);

        if (!record) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        const filePath = path.join(uploadDir, record.file_path);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                message: "File not found on server"
            });
        }

        res.download(filePath, record.file_name);

    } catch (error) {
        console.error("Download error:", error);

        res.status(500).json({
            message: "Failed to download medical record"
        });
    }
});


// DELETE MEDICAL RECORD
router.delete("/:id", verifyToken, (req, res) => {
    try {
        if (req.user.role !== "patient") {
            return res.status(403).json({
                message: "Only patients can delete their records"
            });
        }

        const record = db.prepare(`
            SELECT * FROM records
            WHERE id = ? AND user_id = ?
        `).get(req.params.id, req.user.id);

        if (!record) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        const filePath = path.join(uploadDir, record.file_path);

        // Delete physical file
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        // Delete database entry
        db.prepare(`
            DELETE FROM records
            WHERE id = ? AND user_id = ?
        `).run(req.params.id, req.user.id);

        // Save activity
        db.prepare(`
            INSERT INTO activity_logs (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "DELETE_RECORD",
            `Deleted ${record.file_name}`
        );

        res.json({
            message: "Medical record deleted successfully"
        });

    } catch (error) {
        console.error("Delete error:", error);

        res.status(500).json({
            message: "Failed to delete medical record"
        });
    }
});


// DOCTOR VIEWS A PATIENT'S RECORDS
router.get("/patient/:patient_id", verifyToken, (req, res) => {
    try {
        if (req.user.role !== "doctor") {
            return res.status(403).json({
                message: "Only doctors can use this endpoint"
            });
        }

        // Check patient permission
        const permission = db.prepare(`
            SELECT id FROM permissions
            WHERE patient_id = ? AND doctor_id = ?
        `).get(req.params.patient_id, req.user.id);

        if (!permission) {
            return res.status(403).json({
                message: "Patient has not granted you access"
            });
        }

        const records = db.prepare(`
            SELECT id, file_name, description, uploaded_at
            FROM records
            WHERE user_id = ?
            ORDER BY uploaded_at DESC
        `).all(req.params.patient_id);

        // Record the access
        db.prepare(`
            INSERT INTO activity_logs
            (user_id, action, details)
            VALUES (?, ?, ?)
        `).run(
            req.user.id,
            "VIEW_PATIENT_RECORDS",
            `Viewed records of patient ${req.params.patient_id}`
        );

        res.json(records);

    } catch (error) {
        console.error("Doctor record access error:", error);

        res.status(500).json({
            message: "Failed to access patient records"
        });
    }
});


// DOCTOR VIEW PATIENT MEDICAL REPORT

router.get(
    "/patient/:patient_id/file/:record_id",
    verifyToken,
    (req, res) => {
        try {
            // Only doctors can use this route
            if (req.user.role !== "doctor") {
                return res.status(403).json({
                    message: "Only doctors can view patient files"
                });
            }

            const patientId = req.params.patient_id;
            const recordId = req.params.record_id;

            // Check whether the patient granted access
            const permission = db.prepare(`
                SELECT id FROM permissions
                WHERE patient_id = ? AND doctor_id = ?
            `).get(patientId, req.user.id);

            if (!permission) {
                return res.status(403).json({
                    message: "Patient has not granted you access"
                });
            }

            // Find the patient's medical record
            const record = db.prepare(`
                SELECT * FROM records
                WHERE id = ? AND user_id = ?
            `).get(recordId, patientId);

            if (!record) {
                return res.status(404).json({
                    message: "Medical record not found"
                });
            }

            // Get the actual file location
            const filePath = path.join(uploadDir, record.file_path);

            if (!fs.existsSync(filePath)) {
                return res.status(404).json({
                    message: "Medical file not found on server"
                });
            }

            // Record doctor activity
            db.prepare(`
                INSERT INTO activity_logs
                (user_id, action, details)
                VALUES (?, ?, ?)
            `).run(
                req.user.id,
                "VIEW_PATIENT_FILE",
                `Viewed ${record.file_name}`
            );

            // Send the actual image or PDF
            res.sendFile(filePath);

        } catch (error) {
            console.error("Doctor file viewing error:", error);

            if (!res.headersSent) {
                res.status(500).json({
                    message: "Failed to view patient medical file"
                });
            }
        }
    }
);

module.exports = router;
