import { Box, Paper, Stack, Typography } from '@mui/material';
import { Workflow } from 'lucide-react';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

export interface DiagramSpec {
  title: string;
  type?: 'ascii' | 'mermaid' | 'svg';
  source: string;
  caption?: string;
}

export default function MermaidOrDiagramBlock({ diagram }: { diagram: DiagramSpec }) {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        borderRadius: '14px',
        bgcolor: tokens.isDark ? 'rgba(15, 23, 42, 0.85)' : '#f8fafc',
        borderColor: tokens.isDark ? 'rgba(42,255,255,0.2)' : 'rgba(37,99,235,0.2)',
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <Workflow size={18} color={tokens.accent} />
        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
          {diagram.title}
        </Typography>
      </Stack>

      <Box
        component="pre"
        sx={{
          m: 0,
          p: 2,
          borderRadius: '10px',
          overflowX: 'auto',
          fontFamily: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: '0.84rem',
          lineHeight: 1.55,
          bgcolor: tokens.isDark ? '#0B1220' : '#0f172a',
          color: '#e2e8f0',
          border: '1px solid rgba(148, 163, 184, 0.18)',
        }}
      >
        {diagram.source}
      </Box>

      {diagram.caption && (
        <Typography variant="caption" sx={{ display: 'block', mt: 1, color: tokens.textSecondary, fontWeight: 500 }}>
          Figure: {diagram.caption}
        </Typography>
      )}
    </Paper>
  );
}
