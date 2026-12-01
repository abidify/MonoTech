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
- Google Apps Script Gmail delivery of admission PDFs and Resend delivery of enquiries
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
- Google Apps Script HTTPS Web App for admission applications in production
- Resend HTTPS API for enquiries in production
- Optional Nodemailer/Gmail SMTP fallback for local development
- Helmet security headers and Express Rate Limit
- dotenv for environment configuration
- Node.js `fs` and `path` modules

### npm Packages

Declared by `backend/package.json`:

| Package | Purpose |
|---|---|
| `express` | HTTP server and static frontend hosting |
| `multer` | Multipart admission-form and photograph handling |
| `nodemailer` | Optional Gmail SMTP fallback for local development |
| `dotenv` | Loads backend configuration from `.env` |
| `pdfkit` | Generates complete admission application PDF documents |
| `sharp` | Validates and processes uploaded passport photographs |
| `helmet` | Sets browser security headers |
| `express-rate-limit` | Limits public form submissions |

The root `package.json` uses npm workspaces and provides scripts for starting the backend workspace.

## Folder and File Structure

```text
MonoTech/
├── package.json               # Root npm workspace scripts
├── package-lock.json          # Reproducible npm dependency lockfile
├── render.yaml                # Render deployment blueprint
├── backend/
│   ├── package.json           # Backend dependencies and scripts
│   ├── server.js              # Express server, routes, SMTP, and upload handling
│   ├── admission-pdf.js       # Admission PDF generation and submission-date formatting
│   ├── .env.example           # Safe local environment template
│   ├── .env                   # Local secrets (never commit)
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

- Node.js 20 or newer
- npm
- A Google Apps Script Web App configured to validate the shared secret and send mail with GmailApp
- A Resend account and verified sender domain for enquiry email delivery
- Optional Gmail app password for local-development email fallback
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

3. Copy `backend/.env.example` to `backend/.env` and add your local email-service values.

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

Copy `backend/.env.example` to `backend/.env` for local development. Gmail SMTP is used only when `NODE_ENV` is not `production` and both Gmail values are configured. In production, admission PDFs go through the Apps Script Web App and enquiries go through Resend.

```dotenv
PORT=3000
GMAIL_USER=your-gmail-address@example.com
GMAIL_APP_PASSWORD=your-gmail-app-password
RECEIVER_EMAIL=admissions@example.com
ADMIN_EMAIL=admissions@example.com
RESEND_API_KEY=re_your_resend_api_key
RESEND_FROM_EMAIL=Mono Tech Enquiries <enquiries@your-verified-domain.example>
APPS_SCRIPT_URL=https://script.google.com/macros/s/replace-with-deployment-id/exec
APPS_SCRIPT_SECRET=replace-with-apps-script-shared-secret
```

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No | Express server port; defaults to `3000` |
| `NODE_ENV` | Production | Set to `production` on Render; prevents any Gmail SMTP attempt |
| `GMAIL_USER` | Local only | Optional Gmail SMTP sender account for local development |
| `GMAIL_APP_PASSWORD` | Local only | Optional Gmail app password for local development |
| `RECEIVER_EMAIL` | Yes | Destination address for enquiries |
| `ADMIN_EMAIL` | No | Admission destination; defaults to `RECEIVER_EMAIL` |
| `RESEND_API_KEY` | Production | Resend API key for enquiry emails |
| `RESEND_FROM_EMAIL` | Production | Sender verified with Resend for enquiries |
| `APPS_SCRIPT_URL` | Production | HTTPS Google Apps Script Web App deployment URL |
| `APPS_SCRIPT_SECRET` | Production | Shared token checked by the Apps Script Web App |

Keep all real credentials in local ignored `.env` files or your host's secret environment-variable settings. Never put secrets in frontend files, Git, screenshots, or deployment logs. If a credential was ever shared or committed, revoke and replace it before deploying.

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
| `GET` | `/healthz` | Public health check used by Render |
| `POST` | `/submit-admission` | Accepts `multipart/form-data` with the `passportPhoto` field, validates the application, generates a DIT/DAE PDF, and waits for Apps Script to confirm delivery before returning the application reference |
| `POST` | `/submit-enquiry` | Accepts JSON admission-enquiry data and emails the institute |

Admission photograph uploads are limited to 5 MB in the frontend and backend and are removed from `backend/uploads` after an email is sent or an error is handled.

### Upload Requirements

- Field name: `passportPhoto`
- Accepted by frontend: image files
- Multer file filter: JPEG, JPG, PNG, GIF, and WebP
- Maximum size: 5 MB

The backend validates form fields and image content, escapes enquiry content in HTML email, rejects cross-origin browser form submissions, limits submissions to 10 requests per IP per 15 minutes, and sets Helmet security headers including a Content Security Policy. The policy allows the required Bootstrap, Font Awesome, and Google Fonts resources; inline styles remain allowed for the current page design, but inline scripts are blocked. CORS is not enabled: the frontend and API are intentionally served from the same origin.

## Deploy to Render

This project serves the website and API from one Node web service, so there is no separate frontend deployment or CORS setup.

1. **Prepare the repository.** Commit and push the project to a private GitHub repository. Check that `backend/.env` is ignored and that no real email credentials have been committed. If a real secret has ever been exposed, revoke it and create a replacement first.
2. **Prepare email delivery.**
   - In Apps Script, deploy the Web App to execute as the account that owns the institute Gmail mailbox. Its `doPost` handler must compare the incoming `token` against a script-side secret, decode `pdfBase64`, attach the file using `fileName`, send the supplied `subject` and `message` to the supplied `to` address (or a script-configured institute address), then return JSON containing `{"success":true}` only after GmailApp succeeds. Allow access to the Web App without Google sign-in so Render can call it; the shared token is the request authorization.
   - In Resend, verify a domain you control and create an API key for enquiry messages. Use a sender address on that verified domain.
   - Gmail SMTP credentials are optional and only used for local development.
   - Choose the institute inbox for `RECEIVER_EMAIL` and `ADMIN_EMAIL`.
3. **Create the Render service.** In Render, choose **New → Blueprint**, connect the repository, and approve the `render.yaml` configuration. It builds with `npm ci`, starts with `npm start`, and checks `/healthz`.
4. **Add environment values in Render.** The blueprint sets `NODE_ENV=production`. In the service's **Environment** settings, set `RECEIVER_EMAIL`, `ADMIN_EMAIL` (optional; defaults to `RECEIVER_EMAIL`), `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL`. Do not add Gmail SMTP credentials to Render. Enter secrets directly in Render; never put them in `render.yaml` or Git. Save and deploy.
5. **Wait for the deploy to become Live.** Open the Render `onrender.com` URL. Check the homepage and all navigation pages, then open `/healthz` and confirm it returns `{"status":"ok"}`.
6. **Test both forms before sharing the URL.** Submit one test enquiry and one test application using a small JPG or PNG. Confirm both arrive in the institute inbox and the application PDF opens. Verify Render logs show no configuration or email errors, and never copy secrets into support messages.
7. **Add a custom domain only after testing.** Add it in Render's settings, follow the DNS records Render provides, wait for the domain's TLS certificate, and test the site and both forms again over HTTPS.
8. **Keep a rollback path.** Before changing email settings or DNS, note the last healthy Render deploy. If the new deploy fails a check, use Render's previous successful deploy/rollback option and fix the issue before trying again.

Render's free service may sleep when idle and take time to wake up. This guide reduces deployment risk but no public service can be guaranteed risk-free. Keep dependencies updated, monitor failed submissions, and periodically rotate email credentials. Uploaded photographs are temporary; do not use the service as long-term document storage.

## Credits and License

- **Website:** Govt. Mono Tech Institute Mardan
- **Authority:** Workers Welfare Board, Labour Department, Khyber Pakhtunkhwa
- **Development attribution:** ECW Group of Tech Companies
- **Copyright:** `© 2026 Powered by ECW Group of Tech Companies. All Rights Reserved.`

No separate LICENSE file or software license is included in the repository. The footer states an all-rights-reserved notice; consult the institute or ECW Group of Tech Companies before reuse or redistribution.
