import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Zoom from '@mui/material/Zoom';

interface StatusBadgeProps {
  isOpen: boolean;
}

export function StatusBadge({ isOpen }: StatusBadgeProps) {
  return (
    <Zoom in={isOpen} unmountOnExit>
      <Box
        sx={{
          px: 2,
          py: 0.75,
          borderRadius: 2,
          bgcolor: 'success.main',
          boxShadow: 4,
        }}
      >
        <Typography variant="caption" fontWeight={700} color="common.white" letterSpacing={1}>
          OPENED
        </Typography>
      </Box>
    </Zoom>
  );
}
