import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { CheckCircle2, XCircle } from 'lucide-react';
import AdminLayout from '@/components/layouts/AdminLayout';
import { useAdmin } from '@/context/AdminContext';
import { learningAPI } from '@/lib/learning-api';
import { useToast } from '@/hooks/use-toast';

export default function ContentReportsPage() {
  const { logout } = useAdmin();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<any[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await learningAPI.getAdminReports();
      if (!res?.error) setReports(res.reports || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleResolve = async (id: number, status: 'resolved' | 'dismissed') => {
    const res = await learningAPI.updateAdminReport(id, {
      status,
      resolutionNote: notes[id] || '',
    });
    if (!res?.error) {
      toast({ title: `Report ${status}` });
      loadReports();
    }
  };

  return (
    <AdminLayout onLogout={logout}>
      <Box sx={{ p: { xs: 1, md: 2 } }}>
        <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.75 }}>
          Student Content Issue Reports
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Review and resolve student-submitted error reports across syllabus topics, MCQs, and code examples.
        </Typography>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : reports.length === 0 ? (
          <Alert severity="success">All clear! No student issue reports submitted yet.</Alert>
        ) : (
          <Stack spacing={2}>
            {reports.map((rep) => (
              <Paper key={rep.id} variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 1 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip size="small" label={rep.report_type.replace('_', ' ')} color="warning" variant="outlined" />
                    <Chip size="small" label={rep.status} color={rep.status === 'resolved' ? 'success' : 'default'} />
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                      {rep.subject_title} — <Link to={`/learning/topic/${rep.topic_slug}`} target="_blank" rel="noreferrer">{rep.topic_title}</Link>
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    Reporter: {rep.reporter_roll || 'Anonymous'} • {new Date(rep.created_at).toLocaleString()}
                  </Typography>
                </Stack>

                <Typography variant="body2" sx={{ mb: 2 }}>{rep.description}</Typography>

                {rep.status === 'open' || rep.status === 'in_review' ? (
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                    <TextField
                      size="small"
                      fullWidth
                      placeholder="Resolution note..."
                      value={notes[rep.id] || ''}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))}
                    />
                    <Button size="small" variant="contained" color="success" startIcon={<CheckCircle2 size={15} />} onClick={() => handleResolve(rep.id, 'resolved')}>
                      Mark Resolved
                    </Button>
                    <Button size="small" variant="outlined" color="inherit" startIcon={<XCircle size={15} />} onClick={() => handleResolve(rep.id, 'dismissed')}>
                      Dismiss
                    </Button>
                  </Stack>
                ) : (
                  rep.resolution_note && (
                    <Typography variant="caption" color="text.secondary">
                      Resolution ({rep.resolved_by}): {rep.resolution_note}
                    </Typography>
                  )
                )}
              </Paper>
            ))}
          </Stack>
        )}
      </Box>
    </AdminLayout>
  );
}
