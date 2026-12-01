import { Link } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import { ArrowRight, CheckCircle2, Cpu } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { CS_SUBJECTS } from '@/data/subjectsData';
import { useThemeContext } from '@/context/ThemeContext';

export default function ComputerScienceHub() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  const cardSx = {
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Computer Science Subjects & Core Curriculum"
        description="Explore all 12 core Computer Science subjects: C, C++, Java, Python, DSA, DBMS, Operating Systems, Computer Networks, OOP, Machine Learning, AI, and Web Development."
        path="/computer-science"
      />

      <PublicBreadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Computer Science' }]}
      />

      <Box sx={{ mb: 5 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
          <Cpu size={28} color={isDark ? '#2affff' : '#2563eb'} />
          <Typography variant="h3" component="h1" sx={{ fontWeight: 900 }}>
            Computer Science Learning Resources
          </Typography>
        </Stack>
        <Typography
          variant="body1"
          sx={{
            maxWidth: 780,
            lineHeight: 1.75,
            color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)',
          }}
        >
          Twelve foundational Computer Science subjects organized with high-yield exam topics and
          detailed technical articles for semester preparation and technical interviews.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {CS_SUBJECTS.map((subj) => (
          <Grid item xs={12} sm={6} md={4} key={subj.id}>
            <Card sx={{ ...cardSx, height: '100%' }}>
              <CardContent sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Chip
                  label={subj.track}
                  size="small"
                  sx={{
                    alignSelf: 'flex-start',
                    mb: 1.5,
                    fontWeight: 700,
                    fontSize: '0.7rem',
                    bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                    color: isDark ? '#2affff' : '#2563eb',
                  }}
                />
                <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 1 }}>
                  {subj.title}
                </Typography>
                <Typography variant="body2" sx={{ lineHeight: 1.65, mb: 2, opacity: 0.82 }}>
                  {subj.shortSummary}
                </Typography>
                <Stack spacing={0.6} sx={{ mb: 2.5, flex: 1 }}>
                  {subj.examFocus.map((item) => (
                    <Stack key={item} direction="row" spacing={0.8} alignItems="flex-start">
                      <CheckCircle2
                        size={14}
                        color={isDark ? '#34d399' : '#16a34a'}
                        style={{ marginTop: 4, flexShrink: 0 }}
                      />
                      <Typography variant="caption" sx={{ lineHeight: 1.5, fontSize: '0.8rem' }}>
                        {item}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Button
                    component={Link}
                    to={`/subjects/${subj.id}`}
                    variant="contained"
                    size="small"
                    endIcon={<ArrowRight size={14} />}
                    sx={{
                      borderRadius: '10px',
                      textTransform: 'none',
                      fontWeight: 800,
                      bgcolor: isDark ? '#2affff' : '#2563eb',
                      color: isDark ? '#0B1220' : '#ffffff',
                    }}
                  >
                    Open Subject Guide
                  </Button>
                  <Button
                    component={Link}
                    to={`/learn/${subj.featuredArticleSlug}`}
                    size="small"
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      color: isDark ? '#2affff' : '#2563eb',
                    }}
                  >
                    Article &rarr;
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <AdBanner />
    </PublicPageLayout>
  );
}
