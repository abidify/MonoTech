/*
   Govt. Mono Tech Institute Mardan — Express Backend Server
   Handles DIT/DAE Admission Form submissions & General Enquiry emails
*/

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const multer = require('multer');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const nodemailer = require('nodemailer');
const fs = require('fs');
const sharp = require('sharp');
const { createAdmissionPdf, formatSubmissionDate } = require('./admission-pdf');

const app = express();
const PORT = process.env.PORT || 3000;
const RECEIVER_EMAIL = process.env.RECEIVER_EMAIL;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || RECEIVER_EMAIL;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_PROGRAMS = new Set(['DIT (Evening Program)', 'DAE (Electrical Technology)']);
const ALLOWED_QUOTAS = new Set(["Worker's Son", 'Merit']);

// ─── Ensure uploads directory exists ────────
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// ─── Middleware ─────────
app.set('trust proxy', 1);
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com', 'https://fonts.googleapis.com'],
            fontSrc: ["'self'", 'data:', 'https://cdnjs.cloudflare.com', 'https://fonts.gstatic.com'],
            imgSrc: ["'self'", 'data:', 'blob:'],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            frameAncestors: ["'self'"],
            formAction: ["'self'"]
        }
    },
    hsts: { maxAge: 31536000, includeSubDomains: false }
}));
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: true, limit: '32kb' }));

// Serve the entire frontend folder as static
app.use(express.static(path.join(__dirname, '..', 'frontend')));

const submissionLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many submissions. Please wait a few minutes and try again.'
    }
});

function isPlainString(value, maxLength) {
    return typeof value === 'string' &&
        value.length <= maxLength &&
        !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value);
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function validateAdmission(body) {
    const requiredFields = [
        'studentName', 'fatherName', 'fatherOccupation', 'religion', 'dobFigure', 'dobWords',
        'nationality', 'domicile', 'studentPhone', 'guardianPhone', 'whatsappNumber',
        'postalAddress', 'permanentAddress', 'exam_name_1', 'passing_year_1', 'institute_1',
        'board_1', 'obtained_marks_1', 'total_marks_1'
    ];
    if (!body || Object.keys(body).length > 40) {
        return 'Please check the application details and try again.';
    }
    if (Object.values(body).some((value) => !isPlainString(value, 2000))) {
        return 'One or more application fields are invalid or too long.';
    }
    if (!ALLOWED_PROGRAMS.has(body.programName)) {
        return 'Please select a valid admission programme.';
    }
    if (!ALLOWED_QUOTAS.has(body.quota)) {
        return 'Please select a valid quota category.';
    }
    if (requiredFields.some((key) => !body[key] || !body[key].trim())) {
        return 'Please complete all required application fields.';
    }
    if (body.undertakingCheck !== 'accepted') {
        return 'Please confirm the application declaration before submitting.';
    }
    if (body.studentName.length > 120 || body.fatherName.length > 120 ||
        /[\r\n]/.test(body.studentName)) {
        return 'Please provide valid student and father names.';
    }
    for (const row of [1, 2]) {
        const rowFields = [
            `exam_name_${row}`, `passing_year_${row}`, `institute_${row}`, `board_${row}`,
            `obtained_marks_${row}`, `total_marks_${row}`
        ];
        const hasRowData = rowFields.some((key) => body[key] && body[key].trim());
        if (row === 1 || hasRowData) {
            if (rowFields.some((key) => !body[key] || !body[key].trim())) {
                return 'Please complete all fields for each academic qualification.';
            }
            const passingYear = Number(body[`passing_year_${row}`]);
            const obtainedMarks = Number(body[`obtained_marks_${row}`]);
            const totalMarks = Number(body[`total_marks_${row}`]);
            if (!Number.isInteger(passingYear) || passingYear < 1990 || passingYear > 2027 ||
                !Number.isFinite(obtainedMarks) || obtainedMarks < 0 ||
                !Number.isFinite(totalMarks) || totalMarks <= 0 || obtainedMarks > totalMarks) {
                return 'Please check the academic year and marks entered.';
            }
        }
    }
    return null;
}

function validateEnquiry(body) {
    const limits = {
        studentName: 120,
        fatherName: 120,
        email: 254,
        phone: 40,
        department: 100,
        education: 40,
        address: 1000
    };
    if (!body || Object.keys(body).some((key) => !Object.prototype.hasOwnProperty.call(limits, key))) {
        return 'Please check the enquiry details and try again.';
    }
    for (const [key, maxLength] of Object.entries(limits)) {
        const value = body[key];
        if (value !== undefined && !isPlainString(value, maxLength)) {
            return `Please provide a valid ${key} value.`;
        }
    }
    if (!body.studentName || !body.studentName.trim() || /[\r\n]/.test(body.studentName) ||
        !body.fatherName || !body.fatherName.trim() || /[\r\n]/.test(body.fatherName) ||
        !body.phone || !body.phone.trim() ||
        !body.department || !body.department.trim() ||
        !body.education || !body.education.trim() ||
        !body.address || !body.address.trim()) {
        return 'Please complete all required enquiry fields.';
    }
    if (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
        return 'Please provide a valid email address.';
    }
    return null;
}

function removeUploadedFile(file) {
    if (file && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
    }
}

function requireSameOrigin(req, res, next) {
    const origin = req.get('origin');
    if (origin) {
        try {
            const requestOrigin = `${req.protocol}://${req.get('host')}`;
            if (new URL(origin).origin !== requestOrigin) {
                return res.status(403).json({ success: false, message: 'Cross-origin form submissions are not allowed.' });
            }
        } catch {
            return res.status(403).json({ success: false, message: 'Invalid request origin.' });
        }
    }
    next();
}

function getAppsScriptEndpoint() {
    if (!process.env.APPS_SCRIPT_URL) {
        return null;
    }
    try {
        const endpoint = new URL(process.env.APPS_SCRIPT_URL);
        if (endpoint.protocol !== 'https:' ||
            endpoint.hostname !== 'script.google.com' ||
            !/^\/macros\/s\/[^/]+\/exec\/?$/.test(endpoint.pathname)) {
            return null;
        }
        return endpoint;
    } catch {
        return null;
    }
}

function createDeliveryError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

async function sendAdmissionEmailViaAppsScript({ endpoint, pdf, fileName, subject, message, recipient }) {
    let response;
    const signal = AbortSignal.timeout(25000);
    try {
        response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                token: process.env.APPS_SCRIPT_SECRET,
                pdfBase64: pdf.toString('base64'),
                fileName,
                subject,
                message,
                to: recipient
            }),
            redirect: 'manual',
            signal
        });
        if ([301, 302, 303].includes(response.status)) {
            const location = response.headers.get('location');
            if (!location) {
                throw createDeliveryError('Apps Script returned an invalid redirect.', 502);
            }
            const redirectedEndpoint = new URL(location, endpoint);
            if (redirectedEndpoint.protocol !== 'https:' ||
                !['script.google.com', 'script.googleusercontent.com'].includes(redirectedEndpoint.hostname)) {
                throw createDeliveryError('Apps Script redirected to an untrusted host.', 502);
            }
            response = await fetch(redirectedEndpoint, {
                method: 'GET',
                redirect: 'error',
                signal
            });
        } else if (response.status >= 300 && response.status < 400) {
            throw createDeliveryError('Apps Script returned an unsupported redirect.', 502);
        }
    } catch (error) {
        if (error.statusCode) {
            throw error;
        }
        if (error.name === 'TimeoutError' || error.name === 'AbortError') {
            throw createDeliveryError('Apps Script request timed out.', 504);
        }
        throw createDeliveryError('Apps Script request failed.', 502);
    }

    if (!response.ok) {
        throw createDeliveryError(`Apps Script returned HTTP ${response.status}.`, 502);
    }

    let result;
    try {
        result = await response.json();
    } catch (error) {
        if (error.name === 'TimeoutError' || error.name === 'AbortError') {
            throw createDeliveryError('Apps Script response timed out.', 504);
        }
        throw createDeliveryError('Apps Script returned invalid JSON.', 502);
    }
    if (!result || result.success !== true) {
        throw createDeliveryError('Apps Script did not confirm email delivery.', 502);
    }
}

// ─── Multer Configuration (passport photo uploads) ───────
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

const fileFilter = function (req, file, cb) {
    const allowedExtensions = new Set(['.jpeg', '.jpg', '.png', '.gif', '.webp']);
    const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
    const extOk = allowedExtensions.has(path.extname(file.originalname).toLowerCase());
    const mimeOk = allowedMimeTypes.has(file.mimetype.toLowerCase());
    if (extOk && mimeOk) {
        cb(null, true);
    } else {
        cb(new Error('Only image files (JPEG, JPG, PNG, GIF, WEBP) are allowed.'));
    }
};

const upload = multer({
    storage: storage,
    limits: { fileSize: MAX_UPLOAD_BYTES, fields: 40, fieldSize: 2000 },
    fileFilter: fileFilter
});

// Gmail SMTP is a local-development fallback; production uses HTTP email APIs.
const transporter = process.env.NODE_ENV !== 'production' &&
    process.env.GMAIL_USER &&
    process.env.GMAIL_APP_PASSWORD
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 5000
    })
    : null;

if (transporter) {
    transporter.verify((error) => {
        if (error) {
            console.error('Local Gmail SMTP verification failed:', error.message);
        } else {
            console.log('Local Gmail SMTP connection verified.');
        }
    });
}


/*
   ROUTE 1: POST /submit-admission
   Handles DIT & DAE admission form submissions
*/
app.post('/submit-admission', requireSameOrigin, submissionLimiter, upload.single('passportPhoto'), async (req, res) => {
    const file = req.file;
    try {
        const body = req.body;
        const validationError = validateAdmission(body);
        if (validationError) {
            return res.status(400).json({ success: false, message: validationError });
        }
        if (!file) {
            return res.status(400).json({ success: false, message: 'Please attach a valid passport photograph.' });
        }
        const appsScriptEndpoint = getAppsScriptEndpoint();
        if (!ADMIN_EMAIL || (!transporter && (!appsScriptEndpoint || !process.env.APPS_SCRIPT_SECRET))) {
            console.error('Admission email unavailable: configure ADMIN_EMAIL, APPS_SCRIPT_URL, and APPS_SCRIPT_SECRET, or local Gmail credentials outside production.');
            return res.status(503).json({
                success: false,
                message: 'Admission submissions are temporarily unavailable. Please contact the institute.'
            });
        }

        const programName = body.programName;
        const studentName = body.studentName.trim();
        let imageMetadata;
        try {
            imageMetadata = await sharp(file.path, { limitInputPixels: 40000000 }).metadata();
        } catch {
            return res.status(400).json({ success: false, message: 'The uploaded photograph is not a supported image.' });
        }
        const expectedFormat = {
            '.jpg': 'jpeg',
            '.jpeg': 'jpeg',
            '.png': 'png',
            '.gif': 'gif',
            '.webp': 'webp'
        }[path.extname(file.originalname).toLowerCase()];
        if (imageMetadata.format !== expectedFormat) {
            return res.status(400).json({ success: false, message: 'The uploaded photograph is not a supported image.' });
        }
        const submissionDate = formatSubmissionDate(new Date());
        const applicationRef = 'GM-' + Date.now().toString().slice(-8);
        const filenamePart = (value) => String(value)
            .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
            .trim()
            .replace(/\s+/g, '_') || 'Application';
        const pdfFilename = `${filenamePart(studentName)}_${filenamePart(programName)}_Admission_Form.pdf`;

        const pdf = await createAdmissionPdf({
            body,
            programName,
            submissionDate,
            photoPath: file.path
        });
        const subject = `New Admission Application — ${programName} | ${studentName}`;
        const message = `Please find attached the admission application PDF for ${studentName} (Ref: ${applicationRef}).`;
        if (transporter) {
            await transporter.sendMail({
                from: `"Mono Tech Admissions" <${process.env.GMAIL_USER}>`,
                to: ADMIN_EMAIL,
                subject,
                text: message,
                attachments: [{ filename: pdfFilename, content: pdf }]
            });
        } else {
            await sendAdmissionEmailViaAppsScript({
                endpoint: appsScriptEndpoint,
                pdf,
                fileName: pdfFilename,
                subject,
                message,
                recipient: ADMIN_EMAIL
            });
        }

        res.status(200).json({
            success: true,
            message: 'Your admission application has been emailed to the institute.',
            applicationRef,
            applicationNumber: applicationRef
        });
    } catch (error) {
        console.error('Admission submission processing failed:', error.message);
        if (!res.headersSent) {
            res.status(error.statusCode || 500).json({
                success: false,
                message: error.statusCode === 504
                    ? 'The email service timed out. Please try again or contact the institute directly.'
                    : error.statusCode === 502
                        ? 'The email service did not confirm delivery. Please try again or contact the institute directly.'
                        : 'There was an error processing your application. Please try again or contact the institute directly.'
            });
        }
    } finally {
        try {
            removeUploadedFile(file);
        } catch (cleanupError) {
            console.warn('Could not remove uploaded passport photo:', cleanupError.message);
        }
    }
});


/*
   ROUTE 2: POST /submit-enquiry
   Handles general admission enquiry form from admissions.html
*/
app.post('/submit-enquiry', requireSameOrigin, submissionLimiter, async (req, res) => {
    try {
        const body = req.body;
        const validationError = validateEnquiry(body);
        if (validationError) {
            return res.status(400).json({ success: false, message: validationError });
        }
        const resendConfigured = process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL;
        if (!RECEIVER_EMAIL || (!transporter && !resendConfigured)) {
            console.error('Enquiry email unavailable: configure RECEIVER_EMAIL and Resend credentials, or local Gmail credentials outside production.');
            return res.status(503).json({
                success: false,
                message: 'Enquiry submissions are temporarily unavailable. Please contact the institute.'
            });
        }
        const studentName = body.studentName.trim();

        const submissionDate = new Date().toLocaleString('en-PK', {
            timeZone: 'Asia/Karachi',
            dateStyle: 'full',
            timeStyle: 'short'
        });

        const htmlEmail = `
        <div style="font-family: 'Segoe UI', Tahoma, sans-serif; max-width: 650px; margin: 0 auto; border: 2px solid #0d6efd; border-radius: 8px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #0d6efd 0%, #3d8bfd 100%); color: #fff; padding: 25px 30px; text-align: center;">
                <h1 style="margin: 0 0 5px; font-size: 22px; letter-spacing: 1px;">GOVT. MONO TECH INSTITUTE MARDAN</h1>
                <p style="margin: 0 0 8px; font-size: 13px; opacity: 0.9;">Workers Welfare Board, Khyber Pakhtunkhwa</p>
                <div style="display: inline-block; background: rgba(255,255,255,0.2); padding: 6px 20px; border-radius: 20px; font-size: 14px; font-weight: 600;">
                    New Admission Enquiry
                </div>
            </div>

            <div style="padding: 25px 30px;">
                <p style="color: #666; font-size: 13px; margin-bottom: 20px;">
                    Submitted on: <strong>${escapeHtml(submissionDate)}</strong>
                </p>

                <table style="width:100%; border-collapse:collapse; margin-bottom:20px;">
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600; width:35%;">Student Name</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${escapeHtml(body.studentName || 'N/A')}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Father's Name</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${escapeHtml(body.fatherName || 'N/A')}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Email Address</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${escapeHtml(body.email || 'N/A')}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Phone Number</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${escapeHtml(body.phone || 'N/A')}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Interested Department</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${escapeHtml(body.department || 'N/A')}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Education Level</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${escapeHtml(body.education || 'N/A')}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Address</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${escapeHtml(body.address || 'N/A')}</td>
                    </tr>
                </table>
            </div>

            <div style="background: #f1f1f1; padding: 15px 30px; text-align: center; font-size: 12px; color: #888; border-top: 1px solid #ddd;">
                This email was automatically generated by the Govt. Mono Tech Institute Mardan Online Admission Portal.<br>
                © 2026 Powered by ECW Group of Tech Companies.
            </div>
        </div>`;

        const subject = `New Admission Enquiry — ${studentName}`;
        if (transporter) {
            await transporter.sendMail({
                from: `"Mono Tech Enquiries" <${process.env.GMAIL_USER}>`,
                to: RECEIVER_EMAIL,
                subject,
                html: htmlEmail
            });
        } else {
            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                    'content-type': 'application/json'
                },
                body: JSON.stringify({
                    from: process.env.RESEND_FROM_EMAIL,
                    to: [RECEIVER_EMAIL],
                    subject,
                    html: htmlEmail
                }),
                signal: AbortSignal.timeout(15000)
            });
            if (!response.ok) {
                throw new Error(`Resend API rejected enquiry email with HTTP ${response.status}.`);
            }
        }

        res.status(200).json({
            success: true,
            message: 'Your admission enquiry has been submitted successfully! The institute will contact you soon.'
        });

    } catch (error) {
        console.error('Enquiry submission failed:', error.message);
        res.status(500).json({
            success: false,
            message: 'There was an error sending your enquiry. Please try again or contact the institute directly.'
        });
    }
});


// ─── Default Route — serve index.html ──────
app.get('/healthz', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});


// ─── Multer Error Handler ───────
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ success: false, message: 'Photograph size must be 5 MB or less.' });
        }
        return res.status(400).json({ success: false, message: 'The submitted form is invalid or too large.' });
    }
    if (err) {
        return res.status(400).json({ success: false, message: 'The uploaded photograph is not a supported image.' });
    }
    next();
});


// ─── Start the Server ───────
const server = app.listen(PORT, () => {
    console.log(`Mono Tech website listening on port ${PORT}.`);
});

function shutDown() {
    server.close((error) => {
        if (error) {
            console.error('Server shutdown failed:', error.message);
            process.exitCode = 1;
        }
    });
}

process.on('SIGTERM', shutDown);
process.on('SIGINT', shutDown);