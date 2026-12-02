/**
 * backend/middleware/learningAuth.js
 * Role-based access control and DTO safety guards for Learning Hub APIs.
 */
'use strict';

const jwt = require('jsonwebtoken');
const db = require('../config/db');

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

/**
 * Optional student authentication on public catalog/topic routes.
 * Populates req.student when a valid student JWT is provided; ignores missing/other tokens cleanly.
 */
function optionalStudentAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) return next();
  try {
    const decoded = verifyToken(token);
    if (decoded && decoded.role === 'student' && decoded.rollNumber) {
      req.student = decoded;
    }
  } catch {
    // Public routes degrade cleanly to anonymous browsing on expired guest tokens
  }
  return next();
}

/**
 * Strict student authentication for writing progress, bookmarks, attempts, and code submissions.
 */
function requireStudentAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: true, message: 'Student authentication required' });
  }
  try {
    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'student' || !decoded.rollNumber) {
      return res.status(403).json({ error: true, message: 'Student role required' });
    }
    req.student = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: true, message: 'Invalid or expired student token' });
  }
}

/**
 * Staff role gate for faculty, admin, and itadmin.
 * Re-validates active status of faculty accounts against DB to enforce revocation immediately.
 */
function requireLearningActor(allowedRoles = ['faculty', 'admin', 'itadmin']) {
  return async (req, res, next) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: true, message: 'Authentication token required' });
    }
    try {
      const decoded = verifyToken(token);
      if (!decoded || !allowedRoles.includes(decoded.role)) {
        return res.status(403).json({ error: true, message: 'Insufficient permissions for this action' });
      }

      if (decoded.role === 'faculty') {
        const [rows] = await db.query(
          'SELECT id, username, full_name, department_scope, is_active FROM learning_faculty_users WHERE id = ? LIMIT 1',
          [decoded.facultyId || 0]
        );
        if (!rows.length || !rows[0].is_active) {
          return res.status(403).json({ error: true, message: 'Faculty account is inactive or removed' });
        }
        req.actor = {
          role: 'faculty',
          facultyId: rows[0].id,
          username: rows[0].username,
          fullName: rows[0].full_name,
          departmentScope: rows[0].department_scope,
        };
      } else {
        req.actor = {
          role: decoded.role,
          username: decoded.username || decoded.role,
          department: decoded.department || null,
        };
      }
      return next();
    } catch {
      return res.status(401).json({ error: true, message: 'Invalid or expired authentication token' });
    }
  };
}

/**
 * Enforces that faculty members can only edit content for subjects assigned to them.
 */
async function canActorAccessSubject(actor, subjectId) {
  if (!actor) return false;
  if (actor.role === 'itadmin' || actor.role === 'admin') return true;
  if (actor.role === 'faculty') {
    const [rows] = await db.query(
      'SELECT can_edit FROM learning_faculty_assignments WHERE faculty_id = ? AND subject_id = ? LIMIT 1',
      [actor.facultyId, subjectId]
    );
    return rows.length > 0 && Boolean(rows[0].can_edit);
  }
  return false;
}

const INTERNAL_AUDIT_KEYS = new Set([
  'source_pdf',
  'pdf_pages',
  'program_branch',
  'year_sem',
  'course_group',
  'subject_code',
  'academic_year',
  'semester',
  'branch',
  'regulation',
  'credits',
  'offering_dept',
  'source_mappings',
]);

/**
 * Defensive serializer guaranteeing internal PDF/branch/code metadata never leaks to public/student JSON.
 */
function stripInternalAuditFields(value) {
  if (Array.isArray(value)) {
    return value.map(stripInternalAuditFields);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (INTERNAL_AUDIT_KEYS.has(k)) continue;
      out[k] = stripInternalAuditFields(v);
    }
    return out;
  }
  return value;
}

module.exports = {
  optionalStudentAuth,
  requireStudentAuth,
  requireLearningActor,
  canActorAccessSubject,
  stripInternalAuditFields,
};
