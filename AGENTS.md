# Project Architecture

- Keep student academic-context normalization in `backend/utils/studentContextFilters.js` so student rosters match equivalent department, year, semester, and section labels.
- Route Judge0 submissions through `backend/utils/judge0Client.js` so every execution endpoint shares credential handling and subscription-error fallback behavior.