

# Plan: Allow Additional Roll Number Format

## Overview
Update the roll number validation to accept both formats:
- `23251A6601` (original: 5 digits + 1 letter + 4 digits)
- `23251A66A1` (new: 5 digits + 1 letter + 2 digits + 1 letter + 1 digit)

## Change Required

### File: `src/lib/validation.ts`

**Current Pattern (line 4):**
```
/^[0-9]{5}[A-Z][0-9]{4}$/
```

**Updated Pattern:**
```
/^[0-9]{5}[A-Z][0-9]{2}[A-Z0-9][0-9]$/
```

This pattern allows:
- 5 digits (year + college code)
- 1 uppercase letter 
- 2 digits
- 1 alphanumeric character (letter OR digit)
- 1 digit

**Also update the error message example** to show both formats:
```
'Invalid roll number format (e.g., 23251A6601 or 23251A66A1)'
```

## Technical Summary

| File | Change |
|------|--------|
| `src/lib/validation.ts` | Update regex pattern on line 4 and error message on line 10 |

