/*
   Govt. Mono Tech Institute Mardan — Express Backend Server
   Handles DIT/DAE Admission Form submissions & General Enquiry emails
*/

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const multer = require('multer');
const nodemailer = require('nodemailer');
const fs = require('fs');
const { createAdmissionPdf, formatSubmissionDate } = require('./admission-pdf');

const app = express();
const PORT = process.env.PORT || 3000;
const RECEIVER_EMAIL = process.env.RECEIVER_EMAIL || process.env.GMAIL_USER || 'abidalistd@gmail.com';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || RECEIVER_EMAIL;

// ─── Ensure uploads directory exists ────────
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// ─── Middleware ─────────
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve the entire frontend folder as static
app.use(express.static(path.join(__dirname, '..', 'frontend')));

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
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extOk = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimeOk = allowedTypes.test(file.mimetype);
    if (extOk && mimeOk) {
        cb(null, true);
    } else {
        cb(new Error('Only image files (JPEG, JPG, PNG, GIF, WEBP) are allowed.'));
    }
};

const upload = multer({
    storage: storage,
    limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
    fileFilter: fileFilter
});

// ─── Nodemailer Transporter (Gmail SMTP) ────────
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_USER || 'abidalistd@gmail.com',
        pass: process.env.GMAIL_APP_PASSWORD
    },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 5000
});

// Verify SMTP connection on startup
transporter.verify(function (error, success) {
    if (error) {
        console.error('⚠️  SMTP connection failed. Check GMAIL_APP_PASSWORD in .env file.');
        console.error('   Error:', error.message);
    } else {
        console.log('✅ SMTP connection verified — email sending is ready.');
    }
});


/*
   ROUTE 1: POST /submit-admission
   Handles DIT & DAE admission form submissions
*/
app.post('/submit-admission', upload.single('passportPhoto'), async (req, res) => {
    try {
        const body = req.body;
        const file = req.file;

        const programName = body.programName || 'Not Specified';
        const studentName = body.studentName || 'N/A';
        const submissionDate = formatSubmissionDate(new Date());
        const applicationNumber = 'GM-' + Date.now().toString().slice(-8);
        const pdf = await createAdmissionPdf({
            body,
            programName,
            submissionDate,
            photoPath: file && file.path
        });
        const filenamePart = (value) => String(value)
            .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
            .trim()
            .replace(/\s+/g, '_') || 'Application';
        const pdfFilename = `${filenamePart(studentName)}_${filenamePart(programName)}_Admission_Form.pdf`;

        void (async () => {
            try {
                if (!process.env.RESEND_API_KEY) {
                    throw new Error('RESEND_API_KEY is not configured in the environment.');
                }

                const response = await fetch('https://api.resend.com/emails', {
                    method: 'POST',
                    headers: {
                        authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                        'content-type': 'application/json'
                    },
                    body: JSON.stringify({
                        from: 'onboarding@resend.dev',
                        to: [ADMIN_EMAIL],
                        subject: `📋 New Admission Application — ${programName} | ${studentName}`,
                        text: `Please find attached the admission application PDF for ${studentName} (Ref: ${applicationNumber}).`,
                        attachments: [{
                            filename: pdfFilename,
                            content: pdf.toString('base64')
                        }]
                    }),
                    signal: AbortSignal.timeout(15000)
                });
                const responseBody = await response.text();

                if (!response.ok) {
                    throw new Error(
                        `Resend API returned HTTP ${response.status} ${response.statusText}: ${responseBody || 'empty response body'}`
                    );
                }

                let emailId = '';
                if (responseBody) {
                    try {
                        const result = JSON.parse(responseBody);
                        emailId = result.id ? ` Email ID: ${result.id}` : '';
                    } catch (parseError) {
                        console.warn('Resend returned a successful response with non-JSON content:', responseBody);
                    }
                }
                console.info(`✅ Resend accepted admission email for ${applicationNumber}.${emailId}`);
            } catch (error) {
                console.warn('⚠️ Admission email delivery failed after submission was accepted:', error.message);
            } finally {
                try {
                    if (file && fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                } catch (cleanupError) {
                    console.warn('⚠️ Could not remove uploaded passport photo:', cleanupError.message);
                }
            }
        })();

        res.status(200).json({
            success: true,
            message: 'Your admission application has been submitted successfully! The institute will review your application.',
            applicationNumber
        });

    } catch (error) {
        console.error('❌ Admission submission error:', error);

        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({
            success: false,
            message: 'There was an error processing your application. Please try again or contact the institute directly.'
        });
    }
});


/*
   ROUTE 2: POST /submit-enquiry
   Handles general admission enquiry form from admissions.html
*/
app.post('/submit-enquiry', async (req, res) => {
    try {
        const body = req.body;
        const studentName = body.studentName || 'N/A';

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
                    📩 New Admission Enquiry
                </div>
            </div>

            <div style="padding: 25px 30px;">
                <p style="color: #666; font-size: 13px; margin-bottom: 20px;">
                    📅 Submitted on: <strong>${submissionDate}</strong>
                </p>

                <table style="width:100%; border-collapse:collapse; margin-bottom:20px;">
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600; width:35%;">Student Name</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${body.studentName || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Father's Name</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${body.fatherName || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Email Address</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${body.email || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Phone Number</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${body.phone || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Interested Department</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${body.department || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Education Level</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${body.education || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px; border:1px solid #dee2e6; background:#f8f9fa; font-weight:600;">Address</td>
                        <td style="padding:12px; border:1px solid #dee2e6;">${body.address || 'N/A'}</td>
                    </tr>
                </table>
            </div>

            <div style="background: #f1f1f1; padding: 15px 30px; text-align: center; font-size: 12px; color: #888; border-top: 1px solid #ddd;">
                This email was automatically generated by the Govt. Mono Tech Institute Mardan Online Admission Portal.<br>
                © 2026 Powered by ECW Group of Tech Companies.
            </div>
        </div>`;

        const mailOptions = {
            from: `"Mono Tech Enquiries" <${process.env.GMAIL_USER || 'abidalistd@gmail.com'}>`,
            to: RECEIVER_EMAIL,
            subject: `📩 New Admission Enquiry — ${studentName}`,
            html: htmlEmail
        };

        await transporter.sendMail(mailOptions);

        res.status(200).json({
            success: true,
            message: 'Your admission enquiry has been submitted successfully! The institute will contact you soon.'
        });

    } catch (error) {
        console.error('❌ Enquiry submission error:', error);
        res.status(500).json({
            success: false,
            message: 'There was an error sending your enquiry. Please try again or contact the institute directly.'
        });
    }
});


// ─── Default Route — serve index.html ──────
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});


// ─── Multer Error Handler ───────
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ success: false, message: 'Photograph size must be 15MB or less.' });
        }
        return res.status(400).json({ success: false, message: err.message });
    }
    if (err) {
        return res.status(400).json({ success: false, message: err.message });
    }
    next();
});


// ─── Start the Server ───────
app.listen(PORT, () => {
    console.log('');
    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║   🏫  Govt. Mono Tech Institute Mardan — Server Running    ║');
    console.log(`║   🌐  http://localhost:${PORT}                                ║`);
    console.log(`║   📧  Emails → ${RECEIVER_EMAIL}                        ║`);
    console.log('╚══════════════════════════════════════════════════════════════╝');
    console.log('');
});