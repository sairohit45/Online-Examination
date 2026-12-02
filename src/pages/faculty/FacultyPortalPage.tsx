import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { LogOut, Save, Send } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import SeoHead from '@/components/SeoHead';
import { learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useToast } from '@/hooks/use-toast';

export default function FacultyPortalPage() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { toast } = useToast();

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('facultyToken'));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [actor, setActor] = useState<any>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [subjectId, setSubjectId] = useState<number | ''>('');
  const [topics, setTopics] = useState<any[]>([]);
  const [topicId, setTopicId] = useState<number | ''>('');

  const [intro, setIntro] = useState('');
  const [detailed, setDetailed] = useState('');
  const [revisionNotes, setRevisionNotes] = useState('');
  const [summary, setSummary] = useState('');
  const [comments, setComments] = useState('');
  const [saving, setSaving] = useState(false);

  const loadWorkspace = async () => {
    const res = await learningAPI.getCmsOverview();
    if (res?.error) {
      if (res.statusCode === 401 || res.statusCode === 403) {
        localStorage.removeItem('facultyToken');
        setToken(null);
      }
      return;
    }
    setActor(res.actor);
    setSubjects(res.subjects || []);
    if (res.subjects?.length) setSubjectId(res.subjects[0].id);
  };

  useEffect(() => {
    if (token) loadWorkspace();
  }, [token]);

  useEffect(() => {
    if (!subjectId || !token) return;
    learningAPI.getCmsSubjectTopics(Number(subjectId)).then((res) => {
      if (!res?.error) {
        setTopics(res.topics || []);
        if (res.topics?.length) setTopicId(res.topics[0].id);
      }
    });
  }, [subjectId, token]);

  useEffect(() => {
    if (!topicId || !token) return;
    learningAPI.getCmsTopicEditor(Number(topicId)).then((res) => {
      if (!res?.error) {
        setIntro(res.content?.introduction || '');
        setDetailed(res.content?.detailed_explanation || '');
        setRevisionNotes(res.content?.revision_notes || '');
        setSummary(res.content?.summary || '');
      }
    });
  }, [topicId, token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    setLoggingIn(true);
    try {
      const res = await learningAPI.facultyLogin(username, password);
      if (res?.error || !res.token) {
        setLoginErr(res?.message || 'Invalid faculty credentials');
      } else {
        localStorage.setItem('facultyToken', res.token);
        setToken(res.token);
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('facultyToken');
    setToken(null);
    setActor(null);
  };

  const handleSaveDraft = async () => {
    if (!topicId) return;
    setSaving(true);
    try {
      const res = await learningAPI.saveCmsTopicContent(Number(topicId), {
        introduction: intro,
        detailedExplanation: detailed,
        revisionNotes,
        summary,
      });
      if (!res?.error) toast({ title: 'Draft Saved' });
      else toast({ title: 'Error', description: res.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!topicId) return;
    setSaving(true);
    try {
      const res = await learningAPI.submitCmsTopicReview(Number(topicId), comments);
      if (!res?.error) {
        toast({ title: 'Submitted for Admin Review' });
        setComments('');
      } else {
        toast({ title: 'Submit Failed', description: res.message, variant: 'destructive' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead title="Faculty Authoring Workspace" description="Faculty curriculum authoring and review submission." path="/faculty" noIndex />

      {!token ? (
        <Paper sx={{ ...tokens.cardSx, p: 4, maxWidth: 460, mx: 'auto', mt: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 900, mb: 1 }}>
            Faculty Curriculum Author Login
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 3 }}>
            Sign in with your IT Admin provisioned faculty credentials to author and submit subject updates for Admin approval.
          </Typography>
          {loginErr && <Alert severity="error" sx={{ mb: 2 }}>{loginErr}</Alert>}
          <Box component="form" onSubmit={handleLogin}>
            <Stack spacing={2}>
              <TextField label="Faculty Username" fullWidth value={username} onChange={(e) => setUsername(e.target.value)} required />
              <TextField label="Password" type="password" fullWidth value={password} onChange={(e) => setPassword(e.target.value)} required />
              <Button type="submit" variant="contained" size="large" disabled={loggingIn} sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 800 }}>
                Sign In to Workspace
              </Button>
            </Stack>
          </Box>
        </Paper>
      ) : (
        <Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900 }}>
                Faculty Authoring Workspace
              </Typography>
              <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                Signed in as {actor?.fullName || actor?.username} • Drafts require Admin/IT Admin approval before publishing live.
              </Typography>
            </Box>
            <Button variant="outlined" color="error" startIcon={<LogOut size={15} />} onClick={handleLogout}>
              Sign Out
            </Button>
          </Stack>

          {subjects.length === 0 ? (
            <Alert severity="info">
              No subjects are assigned to your faculty account yet. Ask an IT Admin to assign subjects in the IT Admin Learning Hub tab.
            </Alert>
          ) : (
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={4}>
                <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                  <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                    <InputLabel>Assigned Subject</InputLabel>
                    <Select value={subjectId} label="Assigned Subject" onChange={(e) => setSubjectId(Number(e.target.value))}>
                      {subjects.map((s) => (
                        <MenuItem key={s.id} value={s.id}>{s.title}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                    <InputLabel>Topic</InputLabel>
                    <Select value={topicId} label="Topic" onChange={(e) => setTopicId(Number(e.target.value))}>
                      {topics.map((t) => (
                        <MenuItem key={t.id} value={t.id}>U{t.unit_number}: {t.title}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  {topics.find((t) => t.id === topicId) && (
                    <Stack direction="row" spacing={1}>
                      <Chip size="small" label={topics.find((t) => t.id === topicId).has_full_content ? 'Published' : 'Draft / Awaiting'} />
                      <Button
                        size="small"
                        component={Link}
                        to={`/learning/topic/${topics.find((t) => t.id === topicId).slug}`}
                        target="_blank"
                      >
                        Preview Live
                      </Button>
                    </Stack>
                  )}
                </Paper>
              </Grid>

              <Grid item xs={12} md={8}>
                <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                  <Stack spacing={2}>
                    <TextField label="Topic Introduction" multiline rows={2} fullWidth value={intro} onChange={(e) => setIntro(e.target.value)} />
                    <TextField label="Detailed Technical Explanation" multiline rows={6} fullWidth value={detailed} onChange={(e) => setDetailed(e.target.value)} />
                    <TextField label="Revision Notes" multiline rows={2} fullWidth value={revisionNotes} onChange={(e) => setRevisionNotes(e.target.value)} />
                    <TextField label="Summary" multiline rows={2} fullWidth value={summary} onChange={(e) => setSummary(e.target.value)} />
                    <TextField label="Reviewer Notes (optional)" fullWidth size="small" value={comments} onChange={(e) => setComments(e.target.value)} />
                    <Stack direction="row" spacing={1.5} justifyContent="flex-end">
                      <Button variant="outlined" disabled={saving} startIcon={<Save size={15} />} onClick={handleSaveDraft}>
                        Save Draft
                      </Button>
                      <Button variant="contained" disabled={saving} startIcon={<Send size={15} />} onClick={handleSubmitReview}>
                        Submit for Admin Review
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              </Grid>
            </Grid>
          )}
        </Box>
      )}
    </PublicPageLayout>
  );
}
