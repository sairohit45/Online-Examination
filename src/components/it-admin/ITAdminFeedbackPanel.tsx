import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { MessageSquare, RefreshCw, Search, Trash2 } from 'lucide-react';
import { itAdminAPI, StudentFeedbackItem } from '@/lib/itadmin-api';
import { useToast } from '@/hooks/use-toast';

function formatSubmittedAt(raw: string): string {
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ITAdminFeedbackPanel() {
  const { toast } = useToast();
  const [items, setItems] = useState<StudentFeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [deleteTarget, setDeleteTarget] = useState<StudentFeedbackItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data: any = await itAdminAPI.getFeedback();
      if (!Array.isArray(data)) {
        setItems([]);
        setError(data?.message || 'Unable to load student feedback responses.');
        return;
      }
      setItems(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load student feedback responses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const departmentOptions = useMemo(() => {
    const unique = new Set(items.map((item) => item.department).filter(Boolean));
    return ['ALL', ...Array.from(unique).sort()];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (departmentFilter !== 'ALL' && item.department !== departmentFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.rollNumber.toLowerCase().includes(q) ||
        item.studentName.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        item.year.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, departmentFilter]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res: any = await itAdminAPI.deleteFeedback(deleteTarget.id);
      if (res?.error) throw new Error(res.message || 'Failed to delete feedback');
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast({
        title: 'Feedback Deleted',
        description: `Removed feedback from ${deleteTarget.rollNumber}.`,
      });
      setDeleteTarget(null);
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err?.message || 'Failed to delete feedback entry.',
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 3,
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <MessageSquare size={22} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Student Feedback Responses ({items.length})
          </Typography>
        </Stack>

        <Button
          variant="outlined"
          size="small"
          startIcon={loading ? <CircularProgress size={14} /> : <RefreshCw size={15} />}
          onClick={loadFeedback}
          disabled={loading}
        >
          Refresh
        </Button>
      </Box>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by roll number, student name, department, or message..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search size={16} />
              </InputAdornment>
            ),
          }}
        />
        <TextField
          select
          size="small"
          label="Department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          sx={{ minWidth: { xs: '100%', sm: 210 } }}
        >
          {departmentOptions.map((dept) => (
            <MenuItem key={dept} value={dept}>
              {dept === 'ALL' ? 'All Departments' : dept}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : filteredItems.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            {items.length === 0 ? 'No student feedback responses yet' : 'No matching feedback responses'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {items.length === 0
              ? 'Feedback submitted by students on Contact Us will appear here.'
              : 'Try adjusting your search query or department filter.'}
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Roll Number</TableCell>
                <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Student Name</TableCell>
                <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Class Details</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Feedback Message</TableCell>
                <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Submitted</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredItems.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {item.rollNumber}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{item.studentName}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                      <Chip label={item.department} size="small" color="primary" variant="outlined" />
                      <Chip label={item.year} size="small" variant="outlined" />
                      <Chip label={`Sec ${item.section}`} size="small" variant="outlined" />
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ maxWidth: 420, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {item.message}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary', fontSize: '0.8rem' }}>
                    {formatSubmittedAt(item.createdAt)}
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Delete feedback">
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={`Delete feedback from ${item.rollNumber}`}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 size={16} />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Feedback Entry?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Remove the feedback submitted by{' '}
            <strong>
              {deleteTarget?.studentName} ({deleteTarget?.rollNumber})
            </strong>
            ? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button onClick={handleConfirmDelete} color="error" variant="contained" disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
