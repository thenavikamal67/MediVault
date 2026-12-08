# MediVault – Secure Personal Medical Records Management System

MediVault is a full-stack web application that helps patients securely store, organize, and manage their medical records.

## Features

- Patient and Doctor Authentication
- Secure Login and Registration
- Medical Report Upload and Viewing
- Appointment Booking and Management
- Prescription Management
- Medical History Timeline
- Patient-Doctor Access Permissions
- Activity and Audit Logs
- Demo Forgot Password Feature

## Technologies Used

**Frontend**
- HTML
- CSS
- JavaScript

**Backend**
- Node.js
- Express.js
- SQLite
- JWT Authentication
- Multer

## Project Structure

```text
MediVault/
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
└── backend/
    ├── auth/
    ├── database/
    ├── routes/
    ├── server.js
    ├── package.json
    └── .gitignore
```

## How to Run

1. Clone or download this repository.
2. Open the backend folder in a terminal.
3. Install dependencies:

```bash
npm install
```

4. Configure the required environment variables in a local `.env` file.
5. Start the backend server using:

```bash
node server.js
```

6. Open `frontend/index.html` in your browser.


## Application Screenshots


### Login Page
![MediVault Login](screenshots/login-page.png)


### Patient Dashboard
![Patient Dashboard](screenshots/patient-dashboard.png)


### Doctor Dashboard
![Doctor Dashboard](screenshots/doctor-dashboard.png)


## Security Note

The database, uploaded medical documents, and environment secrets are excluded from this public repository. This project is an educational demonstration and is not intended for storing real patient medical information.

## Author

Developed as a Full-Stack Development Project.
