# Course Registration & Dashboard Management System

A full-stack web application built with **Google Apps Script** and **Google Sheets** designed for **Malaysian Digital Skills Academy**. It provides a seamless public portal for participants to browse and register for courses, alongside a comprehensive Admin Dashboard for managing courses, tracking real-time seat occupancy, viewing participant lists, and automating email confirmations.

---

## 🔗 Live Demo & Quick Access

Participants can access the public course registration portal using the link or QR code below:

* **Public Registration Portal:** [https://tinyurl.com/reg-myclass](https://tinyurl.com/reg-myclass)

<p align="center">
  <img src="img/QR.png" alt="Scan to Register QR Code" width="220"/>
  <br/>
  <em>Scan to open the Course Registration Portal</em>
</p>

---

## ✨ Key Features

### 🌐 Public Participant Portal
* **Course Catalog & Discovery:** Clean card-based layout showcasing available workshops with posters, dates, times, instructors, locations/links, registration deadlines, and live seat availability.
* **Interactive Registration Form:** Dynamic course selection dropdown, real-time remaining seat indicator, participant details collection (Full Name, Email, WhatsApp Phone Number, Organization/School, Notes), and consent checkbox.
* **Instant Confirmation Screen:** Displays a unique generated **Registration ID** (e.g., `REG-261220-2033`) and course summary immediately upon submission.
* **Automated Email Receipts:** Sends an official HTML confirmation receipt directly to the participant's email with full event details and contact info.

### 🛠️ Admin Management Dashboard
* **Role-Based Access Control (Security):** Restricts access to the Admin Portal so only authorized administrator Google accounts can view or manage system data.
* **Live Analytics Dashboard:** Real-time metrics powered by Google Sheets (Total Courses, Open Courses, Valid Registrations, Monthly Registrations, Available Seats) with filter controls by course and date range.
* **Data Visualizations:** Interactive charts displaying *Registration Trends by Date*, *Seat Occupancy Rate*, *Participants by Course*, *Courses Nearly Full*, and *Recent Registrations*.
* **Course Management (CRUD):** Add, edit, search, filter, and delete courses. Includes one-click **Copy Registration Link** functionality for easy sharing.
* **Participant Management:** Searchable, filterable, and paginated table showing registration status, email delivery status, action buttons (*Details*, *Resend Email*), and **Export CSV** support.
* **Organizer Settings:** Configure organizer name, email, and phone number displayed on the public portal and confirmation emails, plus quick-copy access to the main public portal link.
* **Google Sheets Database & Logging:** Automated backend logging across dedicated sheets (`Courses`, `Registrations`, `Settings`, and `EmailLogs`) to track every email sent and any potential errors.

---

## 📸 Screenshots

### 1. Admin Dashboard & Analytics
Real-time overview of courses, registrations, seat occupancy, and recent sign-ups.
![Admin Dashboard](img/Dashboard%20Records.png)

### 2. Course Management
View, search, filter by status, edit, delete, or copy registration links for all courses.
![Manage Courses](img/Manage%20Course.png)

### 3. Add New Course Modal
Easily publish new workshops with details including instructor, schedule, location/link, capacity, registration deadline, status, and optional poster URL.
![Add New Course](img/Add%20Courses.png)

### 4. Participant List Management
Track confirmed participants, check email delivery status, resend confirmation emails, and export records to CSV.
![Participant List](img/Participant%20Lists.png)

### 5. Organizer Settings
Manage organizer details (Name, Email, Phone) shown on the Participant Portal and in confirmation emails, and quickly copy the Main Public Portal Link.
![Organizer Settings](img/Settings.png)

### 6. Unauthorized Access Protection (Access Denied)
Built-in security screen preventing unauthorized or signed-out Google accounts from accessing the Admin Portal.
![Access Denied](img/Access%20Denied.png)

### 7. Public Registration Portal (Course Selection)
Participants can browse open courses with live seat counts and select a course to attend.
![Participant Registration Form Top](img/Participant%20Registration%20Form.jpeg)

### 8. Participant Registration Form
Simple and responsive registration form with live course selection and WhatsApp contact collection.
![Participant Registration Form Bottom](img/Participant%20Registration%20Form%20(bottom).png)
![Participant Registration Selected Course](img/Participant%20Register.png)

### 9. Registration Success Confirmation
Immediate on-screen confirmation displaying the participant's unique Registration ID and course details.
![Registration Successfully Saved](img/Registration%20Sucessfully%20Saved.png)

### 10. Automated Email Confirmation
Official HTML confirmation receipt automatically emailed to participants upon successful registration.
![Email Confirmation](img/Email%20Confirmation.png)

### 11. Google Sheets Database & Email Logs
Automated audit trail recording every email sent, recipient, timestamp, subject, status, and error messages.
![Email Logs](img/Email%20Logs.png)

---

## 🗂️ Database Structure (Google Sheets)

The application uses a single Google Spreadsheet (`Class Registration System - Database`) with four sheets:
1. **`Courses`** – Stores course IDs, titles, descriptions, instructors, dates, times, links/locations, capacities, deadlines, statuses, and poster URLs.
2. **`Registrations`** – Records all participant submissions, generated Registration IDs, timestamps, and statuses.
3. **`Settings`** – Holds organization details, contact info, and system configurations.
4. **`EmailLogs`** – Logs every automated email (`LogID`, `Timestamp`, `RegID`, `Recipient`, `Subject`, `Status`, `ErrorMessage`).

---

## 🚀 Tech Stack

* **Backend / Hosting:** Google Apps Script (Web App)
* **Database:** Google Sheets
* **Email Automation:** Google Apps Script `MailApp` / `GmailApp`
* **Frontend:** HTML5, CSS3, JavaScript (served via Apps Script HTML Service)
