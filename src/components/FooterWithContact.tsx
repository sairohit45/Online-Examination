import { useState } from 'react';
import { Box, Typography, Stack } from '@mui/material';
import ContactDialog from '@/components/ContactDialog';
import { useNavigate } from 'react-router-dom';

export default function FooterWithContact({ mounted = true }: { mounted?: boolean, variant?: any }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const links = [
    { label: 'Privacy Policy', path: '/privacy-policy' },
    { label: 'Terms & Conditions', path: '/terms-and-conditions' },
    { label: 'Contact', path: 'contact' },
    { label: 'About', path: '/about' }
  ];

  const handleLinkClick = (path: string) => {
    if (path === 'contact') {
      setOpen(true);
    } else {
      navigate(path);
    }
  };

  return (
    <Box
      sx={{
        py: 8,
        mt: 'auto',
        position: 'relative',
        zIndex: 10,
        opacity: mounted ? 1 : 0,
        transition: 'opacity 0.6s ease'
      }}
    >
      <Stack 
        direction="row" 
        spacing={{ xs: 3, md: 5 }} 
        justifyContent="center" 
        alignItems="center"
        flexWrap="wrap"
        useFlexGap
      >
        {links.map((link) => (
          <Typography 
            key={link.label} 
            variant="body2" 
            onClick={() => handleLinkClick(link.path)}
            sx={{ 
              color: 'rgba(255,255,255,0.3)', 
              fontWeight: 800, 
              cursor: 'pointer', 
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              '&:hover': { 
                color: '#2affff',
                transform: 'translateY(-1px)'
              }, 
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' 
            }}
          >
            {link.label}
          </Typography>
        ))}
      </Stack>

      <ContactDialog open={open} onClose={() => setOpen(false)} />
    </Box>
  );
}
