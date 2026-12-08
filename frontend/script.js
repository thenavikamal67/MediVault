
/* =========================================
   MEDIVAULT - MEDICAL RECORDS MANAGEMENT
   JavaScript Functionality
========================================= */


/* =========================================
   1. LOCAL STORAGE
========================================= */
const API_URL = "http://localhost:5000/api";

async function apiRequest(endpoint, method = "GET", data = null) {
    const token = localStorage.getItem("token");

    const options = {
        method: method,
        headers: {}
    };

    if (token) {
        options.headers["Authorization"] = `Bearer ${token}`;
    }

    if (data) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data);
    }

    const response = await fetch(`${API_URL}${endpoint}`, options);

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong");
    }

    return result;
}

const USERS_KEY = "medivault_users";
const RECORDS_KEY = "medivault_records";
const APPOINTMENTS_KEY = "medivault_appointments";
const PRESCRIPTIONS_KEY = "medivault_prescriptions";
const CURRENT_USER_KEY = "medivault_currentUser";


function getData(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch (error) {
        return [];
    }
}

function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        showToast("Storage is full. Please remove some demo files.");
        return false;
    }
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem(CURRENT_USER_KEY));
    } catch (error) {
        return null;
    }
}


/* =========================================
   2. COMMON FUNCTIONS
========================================= */

function showToast(message) {
    const toast = document.getElementById("toast");

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}


function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


function formatDate(date) {
    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}


function generateId() {
    return Date.now().toString() +
        Math.random().toString(36).substring(2, 8);
}


function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


/* =========================================
   3. NAVIGATION
========================================= */

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
        navLinks.classList.toggle("active");

        const icon = menuToggle.querySelector("i");

        icon.classList.toggle("fa-bars");
        icon.classList.toggle("fa-xmark");
    });
}


// Close mobile menu after clicking a link

document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", () => {
        navLinks.classList.remove("active");

        const icon = menuToggle.querySelector("i");

        icon.classList.remove("fa-xmark");
        icon.classList.add("fa-bars");
    });
});


/* =========================================
   4. AUTHENTICATION NAVIGATION
========================================= */

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const authTabs = document.querySelectorAll(".auth-tab");


function openAuthentication(type) {

    document.getElementById("authentication").classList.remove("hidden");

    document.getElementById("authentication").scrollIntoView({
        behavior: "smooth"
    });

    if (type === "register") {
        registerForm.classList.remove("hidden");
        loginForm.classList.add("hidden");
    } else {
        loginForm.classList.remove("hidden");
        registerForm.classList.add("hidden");
    }

    authTabs.forEach(tab => {
        tab.classList.toggle(
            "active",
            tab.dataset.auth === type
        );
    });

    document.getElementById("authMessage").textContent = "";
}


document.getElementById("loginNavBtn").addEventListener("click", () => {
    openAuthentication("login");
});

document.getElementById("registerNavBtn").addEventListener("click", () => {
    openAuthentication("register");
});

document.getElementById("heroRegisterBtn").addEventListener("click", () => {
    openAuthentication("register");
});

document.getElementById("aboutRegisterBtn").addEventListener("click", () => {
    openAuthentication("register");
});

document.getElementById("showRegister").addEventListener("click", event => {
    event.preventDefault();
    openAuthentication("register");
});

document.getElementById("showLogin").addEventListener("click", event => {
    event.preventDefault();
    openAuthentication("login");
});


authTabs.forEach(tab => {
    tab.addEventListener("click", () => {
        openAuthentication(tab.dataset.auth);
    });
});


/* =========================================
   5. SHOW / HIDE PASSWORD
========================================= */

document.querySelectorAll(".password-toggle").forEach(button => {

    button.addEventListener("click", () => {

        const input = document.getElementById(button.dataset.target);
        const icon = button.querySelector("i");

        if (input.type === "password") {
            input.type = "text";
            icon.classList.replace("fa-eye", "fa-eye-slash");
            button.setAttribute("aria-label", "Hide password");
        } else {
            input.type = "password";
            icon.classList.replace("fa-eye-slash", "fa-eye");
            button.setAttribute("aria-label", "Show password");
        }

    });

});


/* =========================================
   6. PATIENT / DOCTOR REGISTRATION
========================================= */

registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim().toLowerCase();
    const password = document.getElementById("registerPassword").value;
    const role = document.getElementById("registerRole").value;

    const message = document.getElementById("authMessage");

    try {
        const result = await apiRequest("/auth/register", "POST", {
            name,
            email,
            password,
            role
        });

        message.textContent = result.message + ". Please login.";
        message.style.color = "green";

        registerForm.reset();

        setTimeout(() => {
            openAuthentication("login");
            document.getElementById("loginEmail").value = email;
        }, 1000);

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
});


/* =========================================
   7. LOGIN FUNCTION
========================================= */


loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const role = document.getElementById("loginRole").value;

    const message = document.getElementById("authMessage");

    try {
        const result = await apiRequest("/auth/login", "POST", {
            email,
            password,
            role
        });

        // Store JWT token
        localStorage.setItem("token", result.token);

        // Store basic user information for the dashboard
        localStorage.setItem(
            CURRENT_USER_KEY,
            JSON.stringify(result.user)
        );

        message.textContent = result.message;
        message.style.color = "green";

        loginForm.reset();

        showToast("Login successful!");

        openDashboard(result.user);

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
});


// FORGOT PASSWORD
document.getElementById("forgotPasswordLink").addEventListener("click", async function(event) {

    event.preventDefault();

    const email = prompt("Enter your registered email address:");

    if (!email) return;

    try {

        // Generate reset code
        const result = await apiRequest(
            "/auth/forgot-password",
            "POST",
            { email: email }
        );

        // Display code for demonstration
        alert(
            "Your MediVault password reset code is: " +
            result.resetCode +
            "\n\nThis code expires in 5 minutes."
        );

        // Ask for reset code
        const resetCode = prompt("Enter your 6-digit reset code:");

        if (!resetCode) return;

        // Ask for new password
        const newPassword = prompt("Enter your new password:");

        if (!newPassword) return;

        // Reset password
        const resetResult = await apiRequest(
            "/auth/reset-password",
            "POST",
            {
                email: email,
                resetCode: resetCode,
                newPassword: newPassword
            }
        );

        alert(resetResult.message);

    } catch (error) {

        alert(error.message);

    }

});


/* =========================================
   8. OPEN DASHBOARD
========================================= */

function openDashboard(user) {

    const landingSections = [
        document.querySelector(".hero"),
        document.getElementById("features"),
        document.getElementById("about"),
        document.getElementById("authentication"),
        document.getElementById("contact"),
        document.querySelector(".footer")
    ];

    landingSections.forEach(section => {
        if (section) {
            section.classList.add("hidden");
        }
    });

    if (user.role === "patient") {

        document.getElementById("patientDashboard").classList.remove("hidden");
        document.getElementById("doctorDashboard").classList.add("hidden");

        renderPatientDashboard(user);

    } else if (user.role === "doctor") {

        document.getElementById("doctorDashboard").classList.remove("hidden");
        document.getElementById("patientDashboard").classList.add("hidden");

        renderDoctorDashboard(user);

    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


/* =========================================
   9. PATIENT DASHBOARD
========================================= */

async function renderPatientDashboard(user) {

    document.getElementById("patientWelcome").textContent = user.name;
    document.getElementById("patientName").textContent = user.name;
    document.getElementById("patientEmail").textContent = user.email;

    await renderMedicalRecords(user);
    await renderPatientAppointments(user);
    await renderPatientPrescriptions(user);
    await renderMedicalHistory(user);
    await renderGrantedDoctors();
    await renderActivityLogs();
}



async function renderMedicalRecords(user) {

    const table = document.getElementById("recordsTable");
    const count = document.getElementById("recordCount");

    try {

        const records = await apiRequest("/records");

        count.textContent = records.length;

        if (records.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="3">No medical records uploaded yet.</td>
                </tr>
            `;
            return;
        }

        table.innerHTML = records.map(record => `
            <tr>
                <td>
                    <i class="fas fa-file-medical"></i>
                    ${escapeHTML(record.file_name)}
                </td>

                <td>${formatDate(record.uploaded_at)}</td>

                <td>
                    <button class="btn btn-outline"
                        data-action="view-record"
                        data-id="${record.id}"
                        data-filename="${escapeHTML(record.file_name)}">
                        View
                    </button>

                    <button class="btn btn-primary"
                        data-action="download-record"
                        data-id="${record.id}"
                        data-filename="${escapeHTML(record.file_name)}">
                        Download
                    </button>

                    <button class="btn btn-outline"
                        data-action="delete-record"
                        data-id="${record.id}">
                        Delete
                    </button>
                </td>
            </tr>
        `).join("");

    } catch (error) {

        table.innerHTML = `
            <tr>
                <td colspan="3">${escapeHTML(error.message)}</td>
            </tr>
        `;

    }
}



/* =========================================
   10. UPLOAD MEDICAL REPORT
========================================= */


document.getElementById("uploadForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const user = getCurrentUser();
    const fileInput = document.getElementById("medicalFile");
    const file = fileInput.files[0];

    if (!user || user.role !== "patient") {
        showToast("Please login as a patient.");
        return;
    }

    if (!file) {
        showToast("Please select a file.");
        return;
    }

    const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png"
    ];

    if (!allowedTypes.includes(file.type)) {
        showToast("Only PDF, JPG and PNG files are allowed.");
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        showToast("File size must be below 5 MB.");
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {

        const token = localStorage.getItem("token");

        const response = await fetch(`${API_URL}/records/upload`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`
            },
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Upload failed");
        }

        showToast("Medical report uploaded successfully!");

        fileInput.value = "";

    } catch (error) {

        showToast(error.message);

    }

});



/* =========================================
   11. VIEW / DOWNLOAD / DELETE RECORDS
========================================= */

document.getElementById("recordsTable").addEventListener("click", async function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;
    const filename = button.dataset.filename || "medical-report";

    const user = getCurrentUser();

    if (!user || user.role !== "patient") {
        showToast("Please login as a patient.");
        return;
    }

    // VIEW MEDICAL REPORT
    if (action === "view-record") {

        const newWindow = window.open("", "_blank");

        if (!newWindow) {
            showToast("Please allow pop-ups to view the report.");
            return;
        }

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                `${API_URL}/records/download/${id}`,
                {
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error("Unable to view the report.");
            }

            const blob = await response.blob();
            const fileURL = URL.createObjectURL(blob);

            newWindow.location.href = fileURL;

        } catch (error) {
            newWindow.close();
            showToast(error.message);
        }
    }

    // DOWNLOAD MEDICAL REPORT
    else if (action === "download-record") {

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                `${API_URL}/records/download/${id}`,
                {
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error("Unable to download the report.");
            }

            const blob = await response.blob();
            const fileURL = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = fileURL;
            link.download = filename;

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(fileURL);

            showToast("Report downloaded successfully!");

        } catch (error) {
            showToast(error.message);
        }
    }

    // DELETE MEDICAL REPORT
    else if (action === "delete-record") {

        const confirmDelete = confirm(
            "Are you sure you want to delete this medical report?"
        );

        if (!confirmDelete) return;

        try {
            await apiRequest(`/records/${id}`, "DELETE");

            showToast("Medical report deleted successfully!");

            await renderMedicalRecords(user);

        } catch (error) {
            showToast(error.message);
        }
    }

});


/* =========================================
   12. APPOINTMENT BOOKING
========================================= */

document.getElementById("appointmentDate").min = getToday();




document.getElementById("appointmentForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const user = getCurrentUser();

    if (!user || user.role !== "patient") {
        showToast("Please login as a patient.");
        return;
    }

    const doctorName = document.getElementById("appointmentDoctor").value;
    const appointmentDate = document.getElementById("appointmentDate").value;
    const appointmentTime = document.getElementById("appointmentTime").value;

    if (!doctorName || !appointmentDate || !appointmentTime) {
        showToast("Please fill in all appointment details.");
        return;
    }

    // Temporary doctor ID mapping for the existing demo doctors
    const doctorIds = {
    "Dr. Arun": 2,
    "Dr. Priya": 3,
    "Dr. Kumar": 4
    };

    const doctorId = doctorIds[doctorName];

    try {

        await apiRequest("/appointments", "POST", {
            doctor_id: doctorId,
            appointment_date: `${appointmentDate} ${appointmentTime}`,
            reason: "General consultation"
        });

        showToast("Appointment booked successfully!");

        this.reset();

        await renderPatientAppointments(user);

    } catch (error) {

        showToast(error.message);

    }

});




/* =========================================
   13. PATIENT APPOINTMENT DISPLAY
========================================= */




async function renderPatientAppointments(user) {

    const appointments = document.getElementById("appointmentsTable");

    try {

        const data = await apiRequest("/appointments");

        console.log("FULL APPOINTMENT DATA:", JSON.stringify(data, null, 2));

        if (data.length === 0) {
            appointments.innerHTML = `
                <tr>
                    <td colspan="5">No appointments booked yet.</td>
                </tr>
            `;
            return;
        }

        appointments.innerHTML = data.map(appointment => {

            const dateTime = new Date(appointment.appointment_date);

            const date = dateTime.toLocaleDateString();

            const time = dateTime.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });

            return `
                <tr>
                    <td>${escapeHTML(appointment.doctor_name || "Doctor")}</td>

                    <td>${escapeHTML(date)}</td>

                    <td>${escapeHTML(time)}</td>

                    <td>${escapeHTML(appointment.status)}</td>

                    <td>
                        ${
                            appointment.status === "pending"
                            ? `
                                <button class="btn btn-outline"
                                    data-action="cancel-appointment"
                                    data-id="${appointment.id}">
                                    Cancel
                                </button>
                            `
                            : ""
                        }

                        <button class="btn btn-outline"
                            data-action="delete-patient-appointment"
                            data-id="${appointment.id}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;

        }).join("");

    } catch (error) {

        appointments.innerHTML = `
            <tr>
                <td colspan="5">${escapeHTML(error.message)}</td>
            </tr>
        `;

    }
}





/* =========================================
   14. CANCEL APPOINTMENT
========================================= */


document.getElementById("appointmentsTable").addEventListener("click", async function(event) {

    const button = event.target.closest(
        'button[data-action="cancel-appointment"]'
    );

    if (!button) return;

    const user = getCurrentUser();

    if (!user || user.role !== "patient") return;

    const id = button.dataset.id;

    const confirmCancel = confirm(
        "Are you sure you want to cancel this appointment?"
    );

    if (!confirmCancel) return;

    try {

        // Send cancellation request to backend
        await apiRequest(`/appointments/${id}/cancel`, "PATCH");

        // Refresh appointment table
        await renderPatientAppointments(user);

        showToast("Appointment cancelled successfully!");

    } catch (error) {

        showToast(error.message);

    }

});


document.getElementById("appointmentsTable").addEventListener("click", async function(event) {

    const button = event.target.closest(
        'button[data-action="delete-patient-appointment"]'
    );

    if (!button) return;

    const appointmentId = button.dataset.id;

    if (!confirm("Are you sure you want to delete this appointment?")) {
        return;
    }

    try {

        const result = await apiRequest(
            `/appointments/${appointmentId}`,
            "DELETE"
        );

        showToast(result.message || "Appointment deleted successfully!");

        await renderPatientAppointments(getCurrentUser());

    } catch (error) {

        showToast(error.message);
        console.error("Appointment deletion error:", error);

    }

});


/* =========================================
   15. DOCTOR DASHBOARD
========================================= */

async function renderDoctorDashboard(user) {

    document.getElementById("doctorWelcome").textContent = user.name;
    document.getElementById("doctorName").textContent = user.name;
    document.getElementById("doctorEmail").textContent = user.email;

    await renderDoctorPatients();
    await renderDoctorAppointments();
    await renderDoctorPrescriptions();
    await renderDoctorActivityLogs();
}


/* =========================================
   16. DOCTOR PATIENT RECORDS
========================================= */



async function renderDoctorPatients() {

    const table = document.getElementById("doctorPatientsTable");
    const patientSelect = document.getElementById("prescriptionPatient");
    const count = document.getElementById("doctorPatientCount");

    try {

        const patients = await apiRequest("/permissions/patients");

        count.textContent = patients.length;

        // Update prescription dropdown
        patientSelect.innerHTML = `
            <option value="">Choose patient</option>
        `;

        patients.forEach(patient => {

            patientSelect.innerHTML += `
                <option value="${escapeHTML(patient.email)}">
                    ${escapeHTML(patient.name)}
                </option>
            `;

        });

        if (patients.length === 0) {

            table.innerHTML = `
                <tr>
                    <td colspan="4">No patient accounts available.</td>
                </tr>
            `;

            return;
        }

        // Display patient information and access status
        table.innerHTML = patients.map(patient => {

            const accessStatus = Number(patient.has_access) === 1
                ? "Access Granted"
                : "Access Not Granted";

            return `
                <tr>
                    <td>${escapeHTML(patient.name)}</td>

                    <td>${escapeHTML(patient.email)}</td>

                    <td>
                        <span>${accessStatus}</span>
                    </td>

                    <td>
                        <button class="btn btn-primary"
                            data-action="view-patient"
                            data-id="${patient.id}"
                            data-name="${escapeHTML(patient.name)}"
                            data-email="${escapeHTML(patient.email)}">
                            View Records
                        </button>
                    </td>
                </tr>
            `;

        }).join("");

    } catch (error) {

        console.error("Patient loading error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="4">${escapeHTML(error.message)}</td>
            </tr>
        `;

        count.textContent = "0";
    }
}




/* =========================================
   17. DOCTOR VIEW PATIENT RECORDS
========================================= */



// DOCTOR VIEW PATIENT MEDICAL RECORDS


document.getElementById("doctorPatientsTable").addEventListener("click", async function(event) {

    const button = event.target.closest('button[data-action="view-patient"]');

    if (!button) return;

    const patientId = button.dataset.id;
    const patientName = button.dataset.name;

    const user = getCurrentUser();

    if (!user || user.role !== "doctor") {
        showToast("Please login as a doctor.");
        return;
    }

    try {
        // Get patient's medical records
        const records = await apiRequest(`/records/patient/${patientId}`);

        if (records.length === 0) {
            alert("No medical records uploaded by " + patientName);
            return;
        }

        // Open records in a new window
        const newWindow = window.open("", "_blank");

        if (!newWindow) {
            showToast("Please allow pop-ups to view records.");
            return;
        }

        newWindow.document.write(`
            <html>
            <head>
                <title>Medical Records - ${escapeHTML(patientName)}</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        padding: 20px;
                        background: #f5f7fb;
                    }

                    .record-card {
                        background: white;
                        padding: 20px;
                        margin-bottom: 20px;
                        border-radius: 10px;
                    }

                    img {
                        max-width: 100%;
                        max-height: 500px;
                        display: block;
                        margin-top: 15px;
                    }

                    iframe {
                        width: 100%;
                        height: 600px;
                        margin-top: 15px;
                    }

                    button {
                        padding: 10px 18px;
                        margin-top: 12px;
                        cursor: pointer;
                    }
                </style>
            </head>
            <body>
                <h2>Medical Records - ${escapeHTML(patientName)}</h2>
                <div id="recordsContainer"></div>
            </body>
            </html>
        `);

        newWindow.document.close();

        const container = newWindow.document.getElementById("recordsContainer");
        const token = localStorage.getItem("token");

        
for (const record of records) {

    const response = await fetch(
        `${API_URL}/records/patient/${patientId}/file/${record.id}`,
        {
            headers: {
                "Authorization": `Bearer ${localStorage.getItem("token")}`
            }
        }
    );

    if (!response.ok) {
        throw new Error("Unable to load " + record.file_name);
    }

    const blob = await response.blob();
    const fileURL = URL.createObjectURL(blob);

    const card = newWindow.document.createElement("div");
    card.className = "record-card";

    // File name
    const heading = newWindow.document.createElement("h3");
    heading.textContent = record.file_name;
    card.appendChild(heading);

    // Display image
    if (blob.type.startsWith("image/")) {

        const image = newWindow.document.createElement("img");
        image.src = fileURL;
        image.alt = record.file_name;
        image.style.maxWidth = "100%";
        image.style.maxHeight = "500px";

        card.appendChild(image);

    }

    // Display PDF
    else if (blob.type === "application/pdf") {

        const pdf = newWindow.document.createElement("iframe");
        pdf.src = fileURL;
        pdf.style.width = "100%";
        pdf.style.height = "600px";

        card.appendChild(pdf);

    }

    // Other file types
    else {
        const message = newWindow.document.createElement("p");
        message.textContent = "Preview is not available for this file type.";
        card.appendChild(message);
    }

    // Add complete record card to the new window
    container.appendChild(card);
}


    } catch (error) {
        console.error("Doctor record viewing error:", error);
        showToast(error.message);
    }

});





/* =========================================
   18. DOCTOR APPOINTMENT MANAGEMENT
========================================= */



async function renderDoctorAppointments() {

    const table = document.getElementById("doctorAppointmentsTable");

    try {

        const appointments = await apiRequest("/appointments");

        document.getElementById("doctorAppointmentCount").textContent =
            appointments.filter(item =>
                item.status === "pending" ||
                item.status === "confirmed"
            ).length;

        if (appointments.length === 0) {

            table.innerHTML = `
                <tr>
                    <td colspan="6">No appointments available.</td>
                </tr>
            `;

            return;
        }

        table.innerHTML = appointments.map(item => {

            const dateTime = new Date(item.appointment_date);

            const date = dateTime.toLocaleDateString();
            const time = dateTime.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });

            return `
                <tr>
                    <td>${escapeHTML(item.patient_name || "Patient")}</td>

                    <td>${escapeHTML(item.doctor_name || "Dr. Priya")}</td>

                    <td>${escapeHTML(date)}</td>

                    <td>${escapeHTML(time)}</td>

                    <td>${escapeHTML(item.status)}</td>

                    <td>
                        ${
                            item.status === "pending" || item.status === "confirmed"
                            ? `
                                <button class="btn btn-primary"
                                    data-action="confirm-appointment"
                                    data-id="${item.id}">
                                    Confirm
                                </button>

                                <button class="btn btn-outline"
                                    data-action="doctor-cancel-appointment"
                                    data-id="${item.id}">
                                    Cancel
                                </button>
                            `
                            : "-"
                        }
                        <button class="btn btn-outline"
                            data-action="delete-doctor-appointment"
                            data-id="${item.id}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;

        }).join("");

    } catch (error) {

        table.innerHTML = `
            <tr>
                <td colspan="6">${escapeHTML(error.message)}</td>
            </tr>
        `;

    }
}



document.getElementById("doctorAppointmentsTable").addEventListener("click", async function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const user = getCurrentUser();

    if (!user || user.role !== "doctor") return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    // DELETE APPOINTMENT
    if (action === "delete-doctor-appointment") {

        if (!confirm("Are you sure you want to delete this appointment?")) {
            return;
        }

        try {
            const result = await apiRequest(
                `/appointments/${id}`,
                "DELETE"
            );

            await renderDoctorAppointments();

            showToast(result.message || "Appointment deleted successfully!");

        } catch (error) {
            showToast(error.message);
            console.error("Delete appointment error:", error);
        }

        return;
    }

    // CONFIRM OR CANCEL APPOINTMENT
    let status;

    if (action === "confirm-appointment") {

        status = "confirmed";

    } else if (action === "doctor-cancel-appointment") {

        if (!confirm("Cancel this appointment?")) return;

        status = "cancelled";

    } else {
        return;
    }

    try {

        await apiRequest(
            `/appointments/${id}/status`,
            "PATCH",
            { status }
        );

        await renderDoctorAppointments();

        showToast("Appointment status updated!");

    } catch (error) {
        showToast(error.message);
    }

});



/* =========================================
   19. DOCTOR PRESCRIPTION MANAGEMENT
========================================= */


document.getElementById("prescriptionForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const user = getCurrentUser();

    if (!user || user.role !== "doctor") {
        showToast("Please login as a doctor.");
        return;
    }

    const patientEmail = document.getElementById("prescriptionPatient").value;
    const medicine = document.getElementById("medicineName").value.trim();
    const instructions = document.getElementById("medicineInstructions").value.trim();

    if (!patientEmail || !medicine || !instructions) {
        showToast("Please fill in all prescription details.");
        return;
    }

    // Find patient from existing users
   
    try {
        await apiRequest("/prescriptions", "POST", {
            patient_email: patientEmail,
            medicine: medicine,
            dosage: "As prescribed",
            instructions: instructions
        });

        this.reset();

        await renderDoctorDashboard(user);

        showToast("Prescription added successfully!");

    } catch (error) {
        showToast(error.message);
    }

});


// GRANT DOCTOR ACCESS

document.getElementById("permissionForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const user = getCurrentUser();

    if (!user || user.role !== "patient") {
        showToast("Please login as a patient.");
        return;
    }

    const doctorId = document.getElementById("permissionDoctor").value;

    if (!doctorId) {
        showToast("Please select a doctor.");
        return;
    }

    try {
        const result = await apiRequest("/permissions/grant", "POST", {
            doctor_id: Number(doctorId)
        });

        showToast(result.message || "Access granted successfully!");

        this.reset();

        await renderGrantedDoctors();

    } catch (error) {
        showToast(error.message);
    }
});



// DISPLAY DOCTORS WITH ACCESS

async function renderGrantedDoctors() {
    const container = document.getElementById("grantedDoctors");

    try {
        const doctors = await apiRequest("/permissions");

        if (doctors.length === 0) {
            container.innerHTML = "<p>No doctors have access yet.</p>";
            return;
        }

        container.innerHTML = doctors.map(doctor => `
            <div class="permission-item">
                <div>
                    <h4>${escapeHTML(doctor.doctor_name)}</h4>
                    <p>${escapeHTML(doctor.doctor_email)}</p>
                </div>

                <button
                    class="btn btn-outline"
                    data-doctor-id="${doctor.doctor_id}"
                    data-action="revoke-access">
                    Revoke Access
                </button>
            </div>
        `).join("");

    } catch (error) {
        console.error("Permission loading error:", error);
        container.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
    }
}


document.getElementById("grantedDoctors").addEventListener("click", async function(event) {

    const button = event.target.closest('button[data-action="revoke-access"]');

    if (!button) return;

    const doctorId = button.dataset.doctorId;

    const confirmRevoke = confirm(
        "Are you sure you want to revoke this doctor's access?"
    );

    if (!confirmRevoke) return;

    try {
        const result = await apiRequest(
            `/permissions/revoke/${doctorId}`,
            "DELETE"
        );

        showToast(result.message || "Doctor access revoked successfully!");

        await renderGrantedDoctors();

    } catch (error) {
        showToast(error.message);
    }

});

/* =========================================
   20. PATIENT PRESCRIPTION HISTORY
========================================= */


async function renderPatientPrescriptions(user) {

    const container = document.getElementById("patientPrescriptions");
    const count = document.getElementById("prescriptionCount");

    try {

        // Get prescriptions from backend
        const prescriptions = await apiRequest("/prescriptions");

        count.textContent = prescriptions.length;

        if (prescriptions.length === 0) {
            container.innerHTML = "<p>No prescriptions available.</p>";
            return;
        }

        container.innerHTML = prescriptions.map(item => `

            <div class="prescription-item">

                <h4>
                    <i class="fas fa-pills"></i>
                    ${escapeHTML(item.medicine)}
                </h4>

                <p><strong>Doctor:</strong>
                    ${escapeHTML(item.doctor_name || "Your Doctor")}
                </p>

                <p><strong>Dosage:</strong>
                    ${escapeHTML(item.dosage || "Not specified")}
                </p>

                <p><strong>Instructions:</strong>
                    ${escapeHTML(item.instructions || "No instructions")}
                </p>

                <p><strong>Date:</strong>
                    ${formatDate(item.created_at)}
                </p>

            </div>

        `).join("");

    } catch (error) {

        container.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;

        count.textContent = "0";

    }
}



/* =========================================
   21. DOCTOR PRESCRIPTION DISPLAY
========================================= */


async function renderDoctorPrescriptions() {

    const container = document.getElementById("doctorPrescriptions");
    const count = document.getElementById("doctorPrescriptionCount");

    try {

        // Get prescriptions from backend
        const prescriptions = await apiRequest("/prescriptions");

        // Update prescription count
        count.textContent = prescriptions.length;

        if (prescriptions.length === 0) {
            container.innerHTML = "<p>No prescriptions created yet.</p>";
            return;
        }

        
container.innerHTML = prescriptions.map(item => `

    <div class="prescription-item">

        <h4>${escapeHTML(item.medicine)}</h4>

        <p><strong>Patient:</strong> ${escapeHTML(item.patient_name || "")}</p>

        <p><strong>Dosage:</strong> ${escapeHTML(item.dosage || "")}</p>

        <p><strong>Instructions:</strong> ${escapeHTML(item.instructions || "")}</p>

        <small>${formatDate(item.created_at)}</small>

        <button
            class="btn btn-outline"
            data-action="delete-prescription"
            data-id="${item.id}">
            Delete
        </button>

    </div>

`).join("");


    } catch (error) {

        container.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;

        count.textContent = "0";

    }
}


document.getElementById("doctorPrescriptions").addEventListener("click", async function(event) {

    const button = event.target.closest('button[data-action="delete-prescription"]');

    if (!button) return;

    const prescriptionId = button.dataset.id;

    const confirmDelete = confirm(
        "Are you sure you want to delete this prescription?"
    );

    if (!confirmDelete) return;

    try {

        const result = await apiRequest(
            `/prescriptions/${prescriptionId}`,
            "DELETE"
        );

        showToast(result.message || "Prescription deleted successfully!");

        await renderDoctorPrescriptions();

    } catch (error) {

        showToast(error.message);
        console.error("Prescription deletion error:", error);

    }

});


/* =========================================
   22. MEDICAL HISTORY TIMELINE
========================================= */


async function renderMedicalHistory(user) {

    const container = document.getElementById("historyTimeline");

    try {

        // Fetch all three types of data from backend
        const [records, appointments, prescriptions] = await Promise.all([
            apiRequest("/records"),
            apiRequest("/appointments"),
            apiRequest("/prescriptions")
        ]);

        // Medical records
        const recordHistory = records.map(item => ({
            title: "Medical Report Uploaded",
            description: item.file_name,
            date: item.uploaded_at
        }));

        // Appointments
        const appointmentHistory = appointments.map(item => ({
            title: "Doctor Appointment",
            description: (item.doctor_name || "Doctor") + " - " + item.status,
            date: item.appointment_date
        }));

        // Prescriptions
        const prescriptionHistory = prescriptions.map(item => ({
            title: "Prescription Added",
            description: item.medicine,
            date: item.created_at
        }));

        // Combine all history
        const history = [
            ...recordHistory,
            ...appointmentHistory,
            ...prescriptionHistory
        ];

        // Sort newest first
        history.sort((a, b) =>
            new Date(b.date) - new Date(a.date)
        );

        if (history.length === 0) {
            container.innerHTML = "<p>No medical history available.</p>";
            return;
        }

        // Display timeline
        container.innerHTML = history.map(item => `

            <div class="timeline-item">

                <h4>${escapeHTML(item.title)}</h4>

                <p>${escapeHTML(item.description || "")}</p>

                <small>${formatDate(item.date)}</small>

            </div>

        `).join("");

    } catch (error) {

        container.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;

    }
}


// DISPLAY ACTIVITY LOGS

async function renderActivityLogs() {
    const container = document.getElementById("activityLogsList");

    try {
        const result = await apiRequest("/activity");

        const logs = result.logs;

        if (!logs || logs.length === 0) {
            container.innerHTML = "<p>No activity logs available.</p>";
            return;
        }

        container.innerHTML = logs.map(log => `
            <div class="timeline-item">
                <h4>${escapeHTML(log.action)}</h4>
                <p>${escapeHTML(log.details || "")}</p>
                <small>${formatDate(log.created_at)}</small>
            </div>
        `).join("");

    } catch (error) {
        container.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
    }
}


// DISPLAY DOCTOR ACTIVITY LOGS

async function renderDoctorActivityLogs() {
    const container = document.getElementById("doctorActivityLogsList");

    try {
        const result = await apiRequest("/activity");
        const logs = result.logs;

        if (!logs || logs.length === 0) {
            container.innerHTML = "<p>No activity logs available.</p>";
            return;
        }

        container.innerHTML = logs.map(log => `
            <div class="timeline-item">
                <h4>${escapeHTML(log.action)}</h4>
                <p>${escapeHTML(log.details || "")}</p>
                <small>${formatDate(log.created_at)}</small>
            </div>
        `).join("");

    } catch (error) {
        container.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
    }
}

/* =========================================
   23. CONTACT FORM
========================================= */

document.getElementById("contactForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("contactName").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const message = document.getElementById("contactMessage").value.trim();

    if (!name || !email || !message) {
        showToast("Please complete all contact fields.");
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast("Please enter a valid email address.");
        return;
    }

    // Demo only: this message is not sent to a server.

    this.reset();

    showToast("Thank you! Your demo message has been recorded.");

});


/* =========================================
   24. LOGOUT FUNCTION
========================================= */

document.querySelectorAll(".logoutBtn").forEach(button => {

    button.addEventListener("click", () => {

        if (!confirm("Are you sure you want to logout?")) {
            return;
        }

        localStorage.removeItem("token");
        localStorage.removeItem(CURRENT_USER_KEY);
        
        document.getElementById("patientDashboard").classList.add("hidden");
        document.getElementById("doctorDashboard").classList.add("hidden");

        document.querySelector(".hero").classList.remove("hidden");
        document.getElementById("features").classList.remove("hidden");
        document.getElementById("about").classList.remove("hidden");
        document.getElementById("authentication").classList.remove("hidden");
        document.getElementById("contact").classList.remove("hidden");
        document.querySelector(".footer").classList.remove("hidden");

        showToast("Logged out successfully!");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    });

});


/* =========================================
   25. INITIAL PAGE LOAD
========================================= */

document.addEventListener("DOMContentLoaded", function() {

    document.getElementById("appointmentDate").min = getToday();

    const token = localStorage.getItem("token");
    const user = getCurrentUser();

    if (token && user) {
        openDashboard(user);
    }

    console.log("MediVault application initialized successfully!");

});
