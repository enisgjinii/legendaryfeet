import Chip from '@mui/material/Chip';
import TouchAppIcon from '@mui/icons-material/TouchApp';
import CloseIcon from '@mui/icons-material/Close';
import Fade from '@mui/material/Fade';

interface HintChipProps {
  isOpen: boolean;
}

export function HintChip({ isOpen }: HintChipProps) {
  return (
    <Fade in>
      <Chip
        icon={isOpen ? <CloseIcon /> : <TouchAppIcon />}
        label={isOpen ? 'Click to close' : 'Click the object'}
        variant="outlined"
        sx={{
          color: 'common.white',
          borderColor: 'rgba(255,255,255,0.4)',
          bgcolor: 'rgba(0,0,0,0.35)',
          backdropFilter: 'blur(8px)',
          '& .MuiChip-icon': { color: 'common.white' },
        }}
      />
    </Fade>
  );
}
