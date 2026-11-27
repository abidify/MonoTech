const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const sharp = require('sharp');

const GREEN = '#1b7a43';
const DARK_GREEN = '#166534';
const BORDER = '#d7dee6';
const LABEL_BACKGROUND = '#f3f5f7';
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const PAGE_MARGIN = 24;
const CONTENT_X = PAGE_MARGIN;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;
const BODY_SCALE_Y = 1.38;
const BODY_SCALE_ORIGIN_Y = 124;

function fieldValue(body, key) {
    const value = body[key];
    return value === undefined || value === null || String(value).trim() === '' ? '-' : String(value).trim();
}

function formatSubmissionDate(date) {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Karachi',
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    }).formatToParts(date);
    const part = (type) => parts.find((item) => item.type === type).value;

    return `${part('weekday')}, ${part('day')} ${part('month')} ${part('year')} at ${part('hour')}:${part('minute')} ${part('dayPeriod').toLowerCase()}`;
}

function rowHeight(doc, columns, values, options) {
    const fontSize = options.fontSize;
    let height = options.minimumHeight;
    doc.font(options.valueFont).fontSize(fontSize);

    values.forEach((value, index) => {
        const textHeight = doc.heightOfString(value, {
            width: columns[index] - 12,
            fontSize,
            lineGap: 0
        });
        height = Math.max(height, textHeight + options.verticalPadding * 2);
    });

    return height;
}

function drawTwoColumnRow(doc, y, label, value, height) {
    const labelWidth = 176;
    const valueWidth = CONTENT_WIDTH - labelWidth;

    doc.rect(CONTENT_X, y, labelWidth, height).fillAndStroke(LABEL_BACKGROUND, BORDER);
    doc.rect(CONTENT_X + labelWidth, y, valueWidth, height).fillAndStroke('#ffffff', BORDER);
    doc.fillColor('#202a33').font('Helvetica-Bold').fontSize(7.5).text(label, CONTENT_X + 7, y + 5, {
        width: labelWidth - 14,
        height: height - 8,
        ellipsis: true
    });
    doc.fillColor('#202a33').font('Helvetica').fontSize(7.5).text(value, CONTENT_X + labelWidth + 7, y + 5, {
        width: valueWidth - 14,
        height: height - 8,
        lineGap: 0
    });
}

function drawSectionHeading(doc, y, title) {
    doc.fillColor(DARK_GREEN).font('Helvetica-Bold').fontSize(11).text(title, CONTENT_X, y);
    doc.moveTo(CONTENT_X, y + 16).lineTo(CONTENT_X + CONTENT_WIDTH, y + 16)
        .lineWidth(1.4).strokeColor(GREEN).stroke();
    return y + 22;
}

async function createAdmissionPdf({ body, programName, submissionDate, photoPath }) {
    const doc = new PDFDocument({
        size: 'LETTER',
        margins: { top: 0, right: 0, bottom: 0, left: 0 },
        compress: true,
        info: { Title: `${programName} Admission Application`, Author: 'Govt. Mono Tech Institute Mardan' }
    });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    const pdfComplete = new Promise((resolve, reject) => {
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);
    });

    const frameX = 20;
    const frameY = 18;
    const frameWidth = PAGE_WIDTH - frameX * 2;
    const headerHeight = 94;
    doc.roundedRect(frameX, frameY, frameWidth, PAGE_HEIGHT - frameY * 2, 8)
        .lineWidth(1.5).strokeColor(GREEN).stroke();

    doc.roundedRect(frameX, frameY, frameWidth, headerHeight, 8).fill(GREEN);
    doc.rect(frameX, frameY + 8, frameWidth, headerHeight - 8).fill(GREEN);

    const logoPath = path.join(__dirname, '..', 'frontend', 'assets', 'images', 'college-logo.jpeg');
    doc.roundedRect(34, 31, 66, 66, 6).fill('#ffffff');
    doc.image(logoPath, 40, 37, { fit: [54, 54], align: 'center', valign: 'center' });

    const photoX = 512;
    const photoY = 31;
    const photoWidth = 66;
    const photoHeight = 66;
    if (photoPath && fs.existsSync(photoPath)) {
        const photoExtension = path.extname(photoPath).toLowerCase();
        const photo = ['.jpg', '.jpeg', '.png'].includes(photoExtension)
            ? photoPath
            : await sharp(photoPath).rotate().jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer();
        doc.save();
        doc.roundedRect(photoX, photoY, photoWidth, photoHeight, 6).clip();
        doc.image(photo, photoX, photoY, {
            cover: [photoWidth, photoHeight],
            align: 'center',
            valign: 'center'
        });
        doc.restore();
    } else {
        doc.fillColor('#5b6570').font('Helvetica').fontSize(7)
            .text('Photo not supplied', photoX + 3, photoY + 30, { width: photoWidth - 6, align: 'center' });
    }
    doc.roundedRect(photoX, photoY, photoWidth, photoHeight, 6)
        .lineWidth(1.5).strokeColor('#ffffff').stroke();

    const centerX = 108;
    const centerWidth = 398;
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(12)
        .text('GOVT. MONO TECH INSTITUTE MARDAN', centerX, 37, { width: centerWidth, align: 'center' });
    doc.fillColor('#f0f7f2').font('Helvetica').fontSize(8.5)
        .text('Workers Welfare Board, Khyber Pakhtunkhwa', centerX, 55, { width: centerWidth, align: 'center' });

    const badgeText = `New Admission Application — ${programName}`;
    doc.font('Helvetica-Bold').fontSize(7.5);
    const badgeWidth = Math.min(centerWidth - 12, doc.widthOfString(badgeText) + 22);
    const badgeX = centerX + (centerWidth - badgeWidth) / 2;
    doc.save().fillOpacity(0.2).roundedRect(badgeX, 73, badgeWidth, 19, 9).fill('#ffffff').restore();
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(7.5)
        .text(badgeText, badgeX + 8, 79, { width: badgeWidth - 16, align: 'center', ellipsis: true });

    doc.fillColor('#727b84').font('Helvetica').fontSize(8)
        .text(`Submitted on: ${submissionDate}`, CONTENT_X, 124, { width: CONTENT_WIDTH });

    doc.save();
    doc.translate(0, -BODY_SCALE_ORIGIN_Y * (BODY_SCALE_Y - 1));
    doc.scale(1, BODY_SCALE_Y);

    let y = drawSectionHeading(doc, 145, '1. Quota Selection');
    [
        ['Programme', programName],
        ['Quota Category', fieldValue(body, 'quota')]
    ].forEach(([label, value]) => {
        const height = rowHeight(doc, [176, CONTENT_WIDTH - 176], [label, value], {
            fontSize: 7.5, valueFont: 'Helvetica', minimumHeight: 20, verticalPadding: 5
        });
        drawTwoColumnRow(doc, y, label, value, height);
        y += height;
    });

    y += 8;
    y = drawSectionHeading(doc, y, '2. Candidate Personal Information');
    const personalFields = [
        ['Student Name', 'studentName'],
        ["Father's Name", 'fatherName'],
        ["Father's Occupation", 'fatherOccupation'],
        ['Religion', 'religion'],
        ['Date of Birth (Figure)', 'dobFigure'],
        ['Date of Birth (Words)', 'dobWords'],
        ['Nationality', 'nationality'],
        ['Domicile', 'domicile'],
        ['Student Phone', 'studentPhone'],
        ['Guardian Phone', 'guardianPhone'],
        ['WhatsApp Number', 'whatsappNumber'],
        ['Postal Address', 'postalAddress'],
        ['Permanent Address', 'permanentAddress']
    ];

    personalFields.forEach(([label, key]) => {
        const value = fieldValue(body, key);
        const height = rowHeight(doc, [176, CONTENT_WIDTH - 176], [label, value], {
            fontSize: 7.5, valueFont: 'Helvetica', minimumHeight: 18, verticalPadding: 4
        });
        drawTwoColumnRow(doc, y, label, value, height);
        y += height;
    });

    y += 8;
    y = drawSectionHeading(doc, y, '3. Record of Academic Qualification');
    const academicColumns = [28, 75, 42, 100, 62, 54, 46, 99, 58];
    const academicHeadings = ['S.#', 'Exam', 'Year', 'Institute', 'Board', 'Obtained', 'Total', 'Grade', '%'];
    let columnX = CONTENT_X;
    doc.font('Helvetica-Bold').fontSize(6.5);
    academicHeadings.forEach((heading, index) => {
        doc.rect(columnX, y, academicColumns[index], 20).fillAndStroke(DARK_GREEN, BORDER);
        doc.fillColor('#ffffff').text(heading, columnX + 2, y + 6, {
            width: academicColumns[index] - 4,
            align: 'center',
            ellipsis: true
        });
        columnX += academicColumns[index];
    });
    y += 20;

    const academicRows = [];
    for (let index = 1; index <= 2; index += 1) {
        const fields = [
            `exam_name_${index}`,
            `passing_year_${index}`,
            `institute_${index}`,
            `board_${index}`,
            `obtained_marks_${index}`,
            `total_marks_${index}`,
            `grade_${index}`,
            `percentage_${index}`
        ];
        if (index > 1 && fields.every((key) => fieldValue(body, key) === '-')) {
            continue;
        }
        academicRows.push([
            String(index),
            ...fields.map((key) => fieldValue(body, key))
        ]);
    }

    academicRows.forEach((values) => {
        const height = rowHeight(doc, academicColumns, values, {
            fontSize: 6.5, valueFont: 'Helvetica', minimumHeight: 20, verticalPadding: 4
        });
        columnX = CONTENT_X;
        values.forEach((value, index) => {
            doc.rect(columnX, y, academicColumns[index], height).fillAndStroke('#ffffff', BORDER);
            doc.fillColor(index === 8 ? GREEN : '#202a33')
                .font(index === 8 ? 'Helvetica-Bold' : 'Helvetica')
                .fontSize(6.5)
                .text(value, columnX + 3, y + 5, {
                    width: academicColumns[index] - 6,
                    height: height - 8,
                    align: 'center',
                    lineGap: 0
                });
            columnX += academicColumns[index];
        });
        y += height;
    });

    const contentEndY = BODY_SCALE_ORIGIN_Y + (y - BODY_SCALE_ORIGIN_Y) * BODY_SCALE_Y;
    doc.restore();

    const footerY = 738;
    doc.rect(frameX + 1, footerY, frameWidth - 2, 32).fill('#f1f1f1');
    doc.fillColor('#888888').font('Helvetica').fontSize(6.5)
        .text(
            'This email was automatically generated by the Govt. Mono Tech Institute Mardan Online Admission Portal. © 2026 Powered by ECW Group of Tech Companies.',
            frameX + 28,
            footerY + 8,
            { width: frameWidth - 56, align: 'center', lineGap: 1 }
        );

    if (contentEndY > footerY - 8) {
        throw new Error(`Admission PDF content exceeds one Letter page (content ends at ${Math.ceil(contentEndY)}pt).`);
    }

    doc.end();
    return pdfComplete;
}

module.exports = { createAdmissionPdf, formatSubmissionDate };
