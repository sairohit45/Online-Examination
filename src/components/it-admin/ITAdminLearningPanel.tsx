import { useEffect, useState } from 'react';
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
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Database, Play, Plus, RefreshCw, Users } from 'lucide-react';
import { LearningSubjectSummary, learningAPI } from '@/lib/learning-api';
import { useToast } from '@/hooks/use-toast';

export default function ITAdminLearningPanel() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [importLogs, setImportLogs] = useState<any[]>([]);
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<LearningSubjectSummary[]>([]);

  const [dryRunResult, setDryRunResult] = useState<any>(null);
  const [runningImport, setRunningImport] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newDeptScope, setNewDeptScope] = useState('');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<number[]>([]);

  const [assignTarget, setAssignTarget] = useState<any>(null);
  const [assignIds, setAssignIds] = useState<number[]>([]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [logsRes, facRes, subjRes] = await Promise.all([
        learningAPI.getImportLogs(),
        learningAPI.getFacultyUsers(),
        learningAPI.getSubjects({ limit: 200 }),
      ]);
      if (!logsRes?.error) setImportLogs(logsRes.logs || []);
      if (!facRes?.error) setFacultyList(facRes.faculty || []);
      if (!subjRes?.error) setSubjects(subjRes.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRunCatalog = async (dryRun: boolean) => {
    setRunningImport(true);
    try {
      const res = await learningAPI.runCatalogImport(dryRun);
      if (res?.error) {
        toast({ title: 'Import Error', description: res.message, variant: 'destructive' });
      } else if (dryRun) {
        setDryRunResult(res);
        toast({ title: 'Dry-Run Verified', description: `Ready: ${res.subjectsCount} subjects, ${res.unitsCount} units.` });
      } else {
        setDryRunResult(null);
        toast({ title: 'Catalogue Imported', description: `Upserted ${res.subjectsUpserted} subjects & ${res.topicsUpserted} topics.` });
        loadAll();
      }
    } finally {
      setRunningImport(false);
    }
  };

  const handleRunContentPacks = async () => {
    setRunningImport(true);
    try {
      const res = await learningAPI.runContentPackImport();
      if (res?.error) {
        toast({ title: 'Content Import Failed', description: res.message, variant: 'destructive' });
      } else {
        toast({ title: 'Reviewed Content Packs Synced', description: `Enriched ${res.topicsEnriched} topics with ${res.questionsAdded} questions.` });
        loadAll();
      }
    } finally {
      setRunningImport(false);
    }
  };

  const handleCreateFaculty = async () => {
    if (!newUsername || !newPassword || !newFullName) return;
    const res = await learningAPI.createFacultyUser({
      username: newUsername,
      password: newPassword,
      fullName: newFullName,
      departmentScope: newDeptScope || null,
      subjectIds: selectedSubjectIds,
    });
    if (res?.error) {
      toast({ title: 'Failed', description: res.message, variant: 'destructive' });
    } else {
      toast({ title: 'Faculty Account Created' });
      setCreateOpen(false);
      setNewUsername(''); setNewPassword(''); setNewFullName(''); setSelectedSubjectIds([]);
      loadAll();
    }
  };

  const handleToggleActive = async (id: number, current: boolean) => {
    await learningAPI.toggleFacultyActive(id, !current);
    loadAll();
  };

  const openAssignDialog = (faculty: any) => {
    const parsed = String(faculty.assigned_subject_ids || '')
      .split(',')
      .map((n) => parseInt(n.trim(), 10))
      .filter(Boolean);
    setAssignTarget(faculty);
    setAssignIds(parsed);
  };

  const handleSaveAssignments = async () => {
    if (!assignTarget) return;
    const res = await learningAPI.assignFacultySubjects(assignTarget.id, assignIds);
    if (res?.error) {
      toast({ title: 'Failed', description: res.message, variant: 'destructive' });
    } else {
      toast({ title: 'Subjects Updated', description: `Assigned ${assignIds.length} subjects to ${assignTarget.full_name}.` });
      setAssignTarget(null);
      loadAll();
    }
  };

  const normalizeMultiIds = (val: string | number[]) =>
    (typeof val === 'string' ? val.split(',').map((s) => Number(s)) : val).filter((n) => !Number.isNaN(n));

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Stack spacing={4}>
      {/* Syllabus Catalogue Importer */}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Database size={18} /> Unified R22 Syllabus Importer &amp; Content Pipeline
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Transactional upsert across all 143 canonical subjects, 555+ units, 27 labs, and internal PDF traceability mappings.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Button size="small" variant="outlined" disabled={runningImport} startIcon={<RefreshCw size={15} />} onClick={() => handleRunCatalog(true)}>
              Dry-Run Preview
            </Button>
            <Button size="small" variant="contained" disabled={runningImport} startIcon={<Play size={15} />} onClick={() => handleRunCatalog(false)}>
              Import Catalogue
            </Button>
            <Button size="small" variant="contained" color="secondary" disabled={runningImport} onClick={handleRunContentPacks}>
              Sync Content Packs
            </Button>
          </Stack>
        </Stack>

        {dryRunResult && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Dry-run batch <strong>{dryRunResult.batchId}</strong>: {dryRunResult.subjectsCount} subjects, {dryRunResult.unitsCount} units, {dryRunResult.topicsCount} topics, {dryRunResult.sourceMappingsCount} source PDF mappings verified ready for import.
          </Alert>
        )}

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Batch ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Actor</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Subjects</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Units</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Topics</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Errors</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {importLogs.map((log) => (
                <TableRow key={log.id} hover>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{log.batch_id}</TableCell>
                  <TableCell>{log.imported_by}</TableCell>
                  <TableCell>{log.subjects_upserted}</TableCell>
                  <TableCell>{log.units_upserted}</TableCell>
                  <TableCell>{log.topics_upserted}</TableCell>
                  <TableCell><Chip size="small" label={log.errors_count} color={log.errors_count > 0 ? 'error' : 'success'} variant="outlined" /></TableCell>
                  <TableCell>{new Date(log.created_at).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Faculty Accounts Manager */}
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Users size={18} /> Faculty Authoring Accounts ({facultyList.length})
          </Typography>
          <Button variant="contained" size="small" startIcon={<Plus size={15} />} onClick={() => setCreateOpen(true)}>
            Create Faculty Account
          </Button>
        </Stack>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Username</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Full Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Assigned Subjects</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Active</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {facultyList.map((f) => (
                <TableRow key={f.id} hover>
                  <TableCell sx={{ fontWeight: 700 }}>{f.username}</TableCell>
                  <TableCell>{f.full_name}</TableCell>
                  <TableCell sx={{ maxWidth: 360 }}>{f.assigned_subjects || 'None assigned yet'}</TableCell>
                  <TableCell>
                    <Switch checked={Boolean(f.is_active)} onChange={() => handleToggleActive(f.id, Boolean(f.is_active))} size="small" />
                  </TableCell>
                  <TableCell align="right">
                    <Button size="small" variant="outlined" onClick={() => openAssignDialog(f)}>
                      Assign Subjects
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Create Faculty Authoring Account</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12} sm={6}><TextField fullWidth size="small" label="Username" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} /></Grid>
            <Grid item xs={12} sm={6}><TextField fullWidth size="small" label="Password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></Grid>
            <Grid item xs={12} sm={6}><TextField fullWidth size="small" label="Full Name" value={newFullName} onChange={(e) => setNewFullName(e.target.value)} /></Grid>
            <Grid item xs={12} sm={6}><TextField fullWidth size="small" label="Department Scope (internal)" value={newDeptScope} onChange={(e) => setNewDeptScope(e.target.value)} /></Grid>
            <Grid item xs={12}>
              <Divider sx={{ my: 1 }} />
              <FormControl fullWidth size="small">
                <InputLabel>Assign Subjects</InputLabel>
                <Select
                  multiple
                  value={selectedSubjectIds}
                  label="Assign Subjects"
                  onChange={(e) => setSelectedSubjectIds(normalizeMultiIds(e.target.value))}
                  renderValue={(sel) => `${sel.length} subject(s) selected`}
                >
                  {subjects.map((s) => (
                    <MenuItem key={s.id} value={s.id}>{s.title}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateFaculty}>Create Account</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(assignTarget)} onClose={() => setAssignTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>
          Assign Subjects — {assignTarget?.full_name}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Assigned Subjects</InputLabel>
              <Select
                multiple
                value={assignIds}
                label="Assigned Subjects"
                onChange={(e) => setAssignIds(normalizeMultiIds(e.target.value))}
                renderValue={(sel) => `${sel.length} subject(s) selected`}
              >
                {subjects.map((s) => (
                  <MenuItem key={s.id} value={s.id}>{s.title}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setAssignTarget(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveAssignments}>Save Assignments</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
