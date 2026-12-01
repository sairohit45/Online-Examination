// Master student — optional privileged roll number configured via environment variables.
// Not stored in DB so it never appears in student lists or gets accidentally deleted.

const MASTER_ROLL_NUMBER = String(process.env.MASTER_STUDENT_ROLL || '').trim().toUpperCase();
const MASTER_PASSWORD = String(process.env.MASTER_STUDENT_PASSWORD || '');

const isMasterConfigured = Boolean(MASTER_ROLL_NUMBER && MASTER_PASSWORD);

const MASTER_PROFILE = {
  id: 0,
  rollNumber: MASTER_ROLL_NUMBER || 'MASTER',
  roll_number: MASTER_ROLL_NUMBER || 'MASTER',
  email: 'master@gnits.local',
  fullName: 'Master Student',
  full_name: 'Master Student',
  department: 'ALL',
  section: 'ALL',
  year: 'ALL',
  semester: 'ALL',
  isMaster: true,
};

function isMasterRoll(roll) {
  if (!isMasterConfigured) return false;
  return String(roll || '').trim().toUpperCase() === MASTER_ROLL_NUMBER;
}

module.exports = {
  MASTER_ROLL_NUMBER,
  MASTER_PASSWORD,
  MASTER_PROFILE,
  isMasterConfigured,
  isMasterRoll,
};
