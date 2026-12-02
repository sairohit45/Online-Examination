import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import AdminLayout from '@/components/layouts/AdminLayout';
import { useAdmin } from '@/context/AdminContext';
import { learningAPI } from '@/lib/learning-api';

export default function CurriculumCoveragePage() {
  const { logout } = useAdmin();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    learningAPI
      .getCurriculumCoverage()
      .then((res) => {
        if (active && !res?.error) setData(res);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const summary = data?.summary || {};
  const anomalies = data?.anomalies || [];
  const filteredSubjects = (data?.subjects || []).filter((s: any) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      String(s.title || '').toLowerCase().includes(q) ||
      String(s.audit_sources || '').toLowerCase().includes(q) ||
      String(s.browse_category || '').toLowerCase().includes(q)
    );
  });

  const enrichmentPct = summary.totalTopics
    ? Math.round((Number(summary.fullContentTopics || 0) / Number(summary.totalTopics)) * 100)
    : 0;

  return (
    <AdminLayout onLogout={logout}>
      <Box sx={{ p: { xs: 1, md: 2 } }}>
        <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.75 }}>
          Curriculum Audit &amp; Coverage Dashboard
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Admin-only traceability view mapping canonical student subjects back to CSE.pdf, CSD.pdf, and CSM.pdf pages, subject codes, collisions, and real topic authoring progress.
        </Typography>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              {[
                { label: 'Canonical Subjects', val: summary.totalSubjects || 0 },
                { label: 'Official Units', val: summary.totalUnits || 0 },
                { label: 'Total Syllabus Topics', val: summary.totalTopics || 0 },
                { label: 'Enriched Full Topics', val: `${summary.fullContentTopics || 0} (${enrichmentPct}%)` },
                { label: 'Awaiting Authoring', val: summary.awaitingContentTopics || 0 },
                { label: 'Source PDF Rows Mapped', val: summary.totalSourceMappings || 0 },
              ].map((stat) => (
                <Grid item xs={6} sm={4} md={2} key={stat.label}>
                  <Card variant="outlined" sx={{ borderRadius: 2.5, height: '100%' }}>
                    <CardContent sx={{ p: 2 }}>
                      <Typography variant="h5" sx={{ fontWeight: 900 }}>{stat.val}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{stat.label}</Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            {anomalies.length > 0 && (
              <Alert severity="warning" icon={<AlertTriangle size={18} />} sx={{ mb: 3, borderRadius: 2 }}>
                <strong>Flagged Curriculum Anomalies &amp; Code Collisions ({anomalies.length}):</strong>
                <Stack spacing={0.5} sx={{ mt: 1 }}>
                  {anomalies.slice(0, 8).map((a: any) => (
                    <Typography key={a.id} variant="caption" sx={{ display: 'block' }}>
                      • [{a.source_pdf} pp.{a.pdf_pages}] <strong>{a.subject_code}</strong> ({a.canonical_title}): {a.extraction_status} — {a.verification_notes}
                    </Typography>
                  ))}
                </Stack>
              </Alert>
            )}

            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Canonical Subjects vs Source PDFs ({filteredSubjects.length})
                </Typography>
                <TextField
                  size="small"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Search subject, code (e.g. 126EQ), or PDF..."
                  sx={{ minWidth: 290 }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search size={16} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Stack>

              <TableContainer sx={{ maxHeight: 540 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800 }}>Canonical Subject</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Category</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Units / Topics</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Full Content</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Qs / Code</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Internal PDF Audit Traceability</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredSubjects.map((s: any) => (
                      <TableRow key={s.id} hover>
                        <TableCell sx={{ fontWeight: 700 }}>
                          <Link to={`/learning/subject/${s.slug}`} target="_blank" rel="noreferrer">
                            {s.title}
                          </Link>
                        </TableCell>
                        <TableCell>{s.browse_category}</TableCell>
                        <TableCell>{s.unit_count} / {s.topic_count}</TableCell>
                        <TableCell>{s.full_content_count} / {s.topic_count}</TableCell>
                        <TableCell>{s.question_count} / {s.coding_count}</TableCell>
                        <TableCell sx={{ maxWidth: 340, fontSize: '0.75rem' }}>{s.audit_sources || '—'}</TableCell>
                        <TableCell>
                          {s.flagged_status ? (
                            <Chip size="small" label={s.flagged_status} color="warning" />
                          ) : (
                            <Chip size="small" icon={<CheckCircle2 size={13} />} label="Verified" color="success" variant="outlined" />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </>
        )}
      </Box>
    </AdminLayout>
  );
}
