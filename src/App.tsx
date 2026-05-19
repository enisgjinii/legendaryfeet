import { useState, useCallback } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import theme from './theme';
import { SceneCanvas } from './components/scene/SceneCanvas';
import { HintChip } from './components/ui/HintChip';
import { StatusBadge } from './components/ui/StatusBadge';

function App() {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = useCallback(() => setIsOpen(true), []);
  const handleClose = useCallback(() => setIsOpen(false), []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          width: '100vw',
          height: '100vh',
          position: 'relative',
          bgcolor: '#080c14',
          overflow: 'hidden',
        }}
      >
        {/* Background radial glow */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse at 50% 60%, rgba(25, 118, 210, 0.18) 0%, transparent 70%)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {/* Three.js Canvas */}
        <Box sx={{ position: 'absolute', inset: 0, zIndex: 1 }}>
          <SceneCanvas onOpen={handleOpen} onClose={handleClose} />
        </Box>

        {/* Header */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            px: 4,
            pt: 3,
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography
            variant="h6"
            fontWeight={700}
            letterSpacing={2}
            sx={{ color: 'common.white', textTransform: 'uppercase' }}
          >
            3D Viewer
          </Typography>
          <StatusBadge isOpen={isOpen} />
        </Box>

        {/* Bottom hint chip */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 40,
            left: 0,
            right: 0,
            zIndex: 10,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <HintChip isOpen={isOpen} />
        </Box>

        {/* Swap hint */}
        <Box
          sx={{
            position: 'absolute',
            bottom: 10,
            left: 0,
            right: 0,
            zIndex: 10,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.22)', letterSpacing: 1 }}>
            Replace PlaceholderModel with ASSET.glb when ready
          </Typography>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export default App;
