# Govt. Mono Tech Institute Mardan Web Portal

![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3.3-7952B3?logo=bootstrap&logoColor=white)
![Nodemailer](https://img.shields.io/badge/Nodemailer-22B573)

## Project Overview

This repository contains the official informational and admissions website for **Govt. Mono Tech Institute Mardan**, operating under the **Workers Welfare Board, Labour Department, Khyber Pakhtunkhwa, Pakistan**.

The portal presents institute information, academic departments, faculty and IAMC directories, campus activities, admission information, contact details, and online DIT/DAE application and enquiry workflows.

## Key Features

- Responsive website layout built with Bootstrap 5 and custom CSS
- Homepage hero carousel with previous/next controls and automatic rotation
- About page campus image slider
- Mobile navigation menu with dropdown support and navbar shadow on scroll
- Institute overview and principal/IAMC chairman messages
- Department directory:
  - Diploma in Information Technology (DIT), 1 year
  - Diploma of Associate Engineer (DAE), 3 years in Electrical Technology
- Faculty and staff profiles with qualifications and contact details
- Industry Academia Management Committee (IAMC) directory with official and private-sector members
- Campus/gallery page for the main building, computer lab, workshop, library, classroom, and parking area
- Admissions guidance, required-document information, and admission enquiry form
- Online DIT and DAE application forms with:
  - Worker-son/Merit quota selection
  - Candidate and guardian information
  - Academic qualification tables
  - Automatic percentage and division/grade calculation
  - Date-of-birth text conversion
  - Passport photograph preview and validation
  - Candidate undertaking/declaration
- Admission submission through a multipart HTTP POST request
- Gmail/Nodemailer email delivery of admission applications and admission enquiries
- Admission application PDF generation with the submitted passport photograph
- PDFKit and Sharp-based PDF creation and image processing
- Browser print and print/save workflows for completed application forms
- Server-generated application reference numbers
- Success and error feedback for form submissions
- Contact information, Google Maps link, telephone link, email link, Facebook, and Instagram links
- Static contact form using the visitor's configured email client via `mailto`

## Tech Stack

### Frontend

- HTML5
- CSS3 and custom responsive styles
- Vanilla JavaScript
- Bootstrap 5.3.3
- Font Awesome 6.7.2
- Google Fonts (Poppins)
- Browser `window.print()` for print/PDF save workflows

### Backend

- Node.js
- Express 4
- Multer for passport photograph uploads
- Nodemailer with Gmail SMTP
- dotenv for environment configuration
- Node.js `fs` and `path` modules

### npm Packages

Declared by `backend/package.json`:

| Package | Purpose |
|---|---|
| `express` | HTTP server and static frontend hosting |
| `multer` | Multipart admission-form and photograph handling |
| `nodemailer` | Gmail SMTP email delivery |
| `dotenv` | Loads backend configuration from `.env` |
| `pdfkit` | Generates complete admission application PDF documents |
| `sharp` | Processes uploaded passport photographs for PDF embedding |

The root `package.json` uses npm workspaces and provides scripts for starting the backend workspace.

## Folder and File Structure

```text
MonoTech/
├── package.json               # Root npm workspace scripts
├── package-lock.json          # Reproducible npm dependency lockfile
├── backend/
│   ├── package.json           # Backend dependencies and scripts
│   ├── server.js              # Express server, routes, SMTP, and upload handling
│   ├── admission-pdf.js       # Admission PDF generation and submission-date formatting
│   ├── .env                   # Local environment configuration
│   └── uploads/
│       └── .gitkeep           # Keeps the temporary upload directory in source control
├── frontend/
│   ├── index.html             # Homepage, hero slider, principal and IAMC chairman messages
│   ├── about.html             # Institute overview and campus image slider
│   ├── departments.html       # DIT and DAE department details
│   ├── faculty.html           # Faculty directory and IAMC member directory
│   ├── admissions.html        # Admission process, documents, and enquiry form
│   ├── dit-admission.html     # Online DIT Evening Program application
│   ├── dae-admission.html     # Online DAE Regular Electrical Technology application
│   ├── gallery.html           # Campus image gallery
│   ├── contact.html           # Contact details and `mailto:` contact form
│   ├── assets/
│   │   └── images/            # Logos, portraits, campus, facilities, and page imagery
│   ├── css/
│   │   └── style.css          # Main responsive custom stylesheet
│   └── js/
│       └── main.js            # Sliders, navigation, form logic, validation, and submissions
└── node_modules/              # Installed npm packages
```

## Prerequisites

- Node.js 18 or newer (recommended)
- npm
- A Gmail account with an available app password
- Internet access for Bootstrap, Font Awesome, Google Fonts, Google Maps, Facebook, and Instagram resources

## Installation and Local Setup

1. Clone the repository and enter the project directory:

   ```bash
   git clone <repository-url>
   cd MonoTech
   ```

2. Install the root workspace dependencies:

   ```bash
   npm install
   ```

3. Configure `backend/.env` using the placeholders described below.

4. Start the Express server:

   ```bash
   npm start
   ```

   For the same server command in workspace development mode:

   ```bash
   npm run dev
   ```

5. Open the website:

   ```text
   http://localhost:3000
   ```

The default port is `3000` when `PORT` is not set.

## Environment Variables

Create or update `backend/.env`:

```dotenv
PORT=3000
GMAIL_USER=your-gmail-address@example.com
GMAIL_APP_PASSWORD=your-gmail-app-password
RECEIVER_EMAIL=recipient-address@example.com
```

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No | Express server port; defaults to `3000` |
| `GMAIL_USER` | Yes | Gmail SMTP sender account |
| `GMAIL_APP_PASSWORD` | Yes | Gmail app password used by Nodemailer |
| `RECEIVER_EMAIL` | No | Destination email; falls back to `GMAIL_USER` when omitted |

Do not commit real passwords or app passwords. If an existing `.env` contains credentials, rotate them before publishing or sharing the repository.

## Usage and Routes

### Frontend Pages

| Route/Page | Purpose |
|---|---|
| `/` or `/index.html` | Homepage, institute highlights, principal/IAMC messages, and contact cards |
| `/about.html` | Institute overview and campus image carousel |
| `/departments.html` | DIT and DAE programme information |
| `/faculty.html` | Faculty profiles and IAMC committee directory |
| `/admissions.html` | Admission process, required documents, and general enquiry form |
| `/dit-admission.html` | DIT evening-program application form |
| `/dae-admission.html` | DAE electrical-technology application form |
| `/gallery.html` | Campus and facilities gallery |
| `/contact.html` | Institute contact details and email-client contact form |

Static frontend files are served by Express from the `frontend` directory.

### Backend API Routes

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/` | Serves `frontend/index.html` |
| `POST` | `/submit-admission` | Accepts `multipart/form-data` with the `passportPhoto` field, validates image type and size through Multer, generates a complete DIT/DAE admission PDF, emails it as an attachment, and returns a generated `GM-` application reference |
| `POST` | `/submit-enquiry` | Accepts JSON admission-enquiry data and emails the institute |

Admission photograph uploads are limited to 5 MB in the frontend and backend and are removed from `backend/uploads` after an email is sent or an error is handled.

### Upload Requirements

- Field name: `passportPhoto`
- Accepted by frontend: image files
- Multer file filter: JPEG, JPG, PNG, GIF, and WebP
- Maximum size: 5 MB

## Credits and License

- **Website:** Govt. Mono Tech Institute Mardan
- **Authority:** Workers Welfare Board, Labour Department, Khyber Pakhtunkhwa
- **Development attribution:** ECW Group of Tech Companies
- **Copyright:** `© 2026 Powered by ECW Group of Tech Companies. All Rights Reserved.`

No separate LICENSE file or software license is included in the repository. The footer states an all-rights-reserved notice; consult the institute or ECW Group of Tech Companies before reuse or redistribution.
