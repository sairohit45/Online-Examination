import { Link } from 'react-router-dom';
import { Breadcrumbs, Typography } from '@mui/material';
import { ChevronRight } from 'lucide-react';
import { useThemeContext } from '@/context/ThemeContext';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export default function PublicBreadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  return (
    <nav aria-label="Breadcrumb">
      <Breadcrumbs
        separator={
          <ChevronRight
            size={15}
            color={isDark ? 'rgba(255,255,255,0.4)' : 'rgba(15,23,42,0.4)'}
          />
        }
        sx={{ mb: 3 }}
      >
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1 || !item.to;
          if (isLast) {
            return (
              <Typography
                key={item.label}
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: isDark ? '#2affff' : '#2563eb',
                }}
              >
                {item.label}
              </Typography>
            );
          }
          return (
            <Typography
              key={item.label}
              component={Link}
              to={item.to!}
              variant="body2"
              sx={{
                textDecoration: 'none',
                fontWeight: 600,
                color: isDark ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.65)',
                '&:hover': {
                  color: isDark ? '#2affff' : '#2563eb',
                  textDecoration: 'underline',
                },
              }}
            >
              {item.label}
            </Typography>
          );
        })}
      </Breadcrumbs>
    </nav>
  );
}
