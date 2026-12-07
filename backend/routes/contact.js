/**
 * backend/routes/contact.js
 * Public Contact & Enquiry submission endpoint for GNITS Learning Portal.
 */
'use strict';

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { ensureStudentFeedbackTable } = require('../utils/feedbackTable');

async function sendSupportNotification({ replyTo, subject, textContent }) {
  const BREVO_API_KEY = process.env.BREVO_API_KEY;
  const SUPPORT_TO = process.env.SUPPORT_EMAIL || process.env.BREVO_SENDER_EMAIL;
  const SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL || 'noreply@examportal.com';

  if (!BREVO_API_KEY || !SUPPORT_TO) return false;
  try {
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'api-key': BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { name: 'GNITS Learning Portal', email: SENDER_EMAIL },
        to: [{ email: SUPPORT_TO }],
        ...(replyTo ? { replyTo } : {}),
        subject,
        textContent,
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

router.post('/enquiry', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim();
    const topic = String(req.body?.topic || 'General Portal Inquiry').trim().slice(0, 120);
    const subject = String(req.body?.subject || '').trim().slice(0, 180);
    const message = String(req.body?.message || '').trim();

    if (name.length < 2) {
      return res.status(400).json({ error: true, message: 'Please enter your name (at least 2 characters).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: true, message: 'Please provide a valid email address.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ error: true, message: 'Please enter an enquiry message (at least 10 characters).' });
    }

    let persisted = false;
    try {
      await db.query(
        `INSERT INTO learning_contact_enquiries (name, email, topic, subject, message)
         VALUES (?, ?, ?, ?, ?)`,
        [name.slice(0, 120), email.slice(0, 180), topic, subject || topic, message.slice(0, 4000)]
      );
      persisted = true;
    } catch {
      // Do not fail public enquiry response if MySQL is temporarily disconnected locally
    }

    const emailed = await sendSupportNotification({
      replyTo: { email, name },
      subject: `[GNITS Contact] ${topic}: ${subject || 'Portal Enquiry'}`,
      textContent: `From: ${name} <${email}>\nTopic: ${topic}\n\n${message}`,
    });

    return res.json({
      success: true,
      persisted,
      emailed,
      message: 'Your enquiry has been received. Our academic & technical team will respond shortly.',
    });
  } catch (err) {
    console.error('[contact/enquiry]', err.message);
    return res.status(500).json({ error: true, message: 'Failed to submit enquiry. Please try again.' });
  }
});

router.post('/feedback', async (req, res) => {
  try {
    const rollNumber = String(req.body?.rollNumber || '').trim();
    const studentName = String(req.body?.studentName || '').trim();
    const department = String(req.body?.department || '').trim();
    const year = String(req.body?.year || '').trim();
    const section = String(req.body?.section || '').trim();
    const message = String(req.body?.message || '').trim();

    if (rollNumber.length < 3) {
      return res.status(400).json({ error: true, message: 'Please enter a valid roll number (at least 3 characters).' });
    }
    if (studentName.length < 2) {
      return res.status(400).json({ error: true, message: 'Please enter your student name (at least 2 characters).' });
    }
    if (!department) {
      return res.status(400).json({ error: true, message: 'Please select your department.' });
    }
    if (!year) {
      return res.status(400).json({ error: true, message: 'Please select your year.' });
    }
    if (!section) {
      return res.status(400).json({ error: true, message: 'Please select your section.' });
    }
    if (message.length < 5) {
      return res.status(400).json({ error: true, message: 'Please enter your feedback message (at least 5 characters).' });
    }

    await ensureStudentFeedbackTable(db);
    const [result] = await db.query(
      `INSERT INTO learning_student_feedback (roll_number, student_name, department, year, section, message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        rollNumber.slice(0, 64),
        studentName.slice(0, 150),
        department.slice(0, 120),
        year.slice(0, 32),
        section.slice(0, 32),
        message.slice(0, 4000),
      ]
    );

    const emailed = await sendSupportNotification({
      subject: `[GNITS Feedback] ${department} (Year ${year}, Sec ${section}) - ${rollNumber}`,
      textContent: [
        `Roll Number: ${rollNumber}`,
        `Student Name: ${studentName}`,
        `Department: ${department}`,
        `Year: ${year}`,
        `Section: ${section}`,
        '',
        'Feedback:',
        message,
      ].join('\n'),
    });

    return res.status(201).json({
      success: true,
      id: result?.insertId || null,
      emailed,
      message: 'Thank you! Your feedback has been submitted to IT Admin.',
    });
  } catch (err) {
    console.error('[contact/feedback]', err.message);
    return res.status(500).json({ error: true, message: 'Failed to submit feedback. Please try again.' });
  }
});

module.exports = router;
