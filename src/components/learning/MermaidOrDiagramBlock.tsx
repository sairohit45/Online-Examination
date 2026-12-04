import { useState } from 'react';
import { Box, Dialog, DialogContent, DialogTitle, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { Maximize2, Workflow, X } from 'lucide-react';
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
  const [zoomOpen, setZoomOpen] = useState(false);

  const trimmed = String(diagram.source || '').trim();
  const isSvg = diagram.type === 'svg' || trimmed.startsWith('<svg');
  const svgDataUri = isSvg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(trimmed)}` : '';

  return (
    <>
      <Paper
        variant="outlined"
        sx={{
          p: 2.25,
          borderRadius: '14px',
          bgcolor: tokens.isDark ? 'rgba(15, 23, 42, 0.85)' : '#f8fafc',
          borderColor: tokens.isDark ? 'rgba(56,189,248,0.24)' : 'rgba(37,99,235,0.2)',
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mb: 1.5 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Workflow size={18} color={tokens.accent} />
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
              {diagram.title}
            </Typography>
          </Stack>
          {isSvg && (
            <Tooltip title="Enlarge Diagram">
              <IconButton size="small" onClick={() => setZoomOpen(true)} aria-label="Enlarge Diagram">
                <Maximize2 size={16} />
              </IconButton>
            </Tooltip>
          )}
        </Stack>

        {isSvg ? (
          <Box
            onClick={() => setZoomOpen(true)}
            sx={{
              cursor: 'zoom-in',
              borderRadius: '12px',
              overflow: 'hidden',
              bgcolor: '#0b1220',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              '& img': {
                display: 'block',
                width: '100%',
                height: 'auto',
              },
            }}
          >
            <img src={svgDataUri} alt={diagram.title} loading="lazy" />
          </Box>
        ) : (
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
        )}

        {diagram.caption && (
          <Typography variant="caption" sx={{ display: 'block', mt: 1, color: tokens.textSecondary, fontWeight: 500 }}>
            Figure: {diagram.caption}
          </Typography>
        )}
      </Paper>

      {isSvg && (
        <Dialog open={zoomOpen} onClose={() => setZoomOpen(false)} maxWidth="lg" fullWidth>
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
              {diagram.title}
            </Typography>
            <IconButton size="small" onClick={() => setZoomOpen(false)} aria-label="Close diagram preview">
              <X size={18} />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ p: 2, bgcolor: '#0b1220' }}>
            <Box sx={{ width: '100%', '& img': { display: 'block', width: '100%', height: 'auto' } }}>
              <img src={svgDataUri} alt={diagram.title} />
            </Box>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
