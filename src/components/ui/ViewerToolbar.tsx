import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import LightModeIcon from '@mui/icons-material/LightMode';
import StopCircleIcon from '@mui/icons-material/StopCircle';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import TuneIcon from '@mui/icons-material/Tune';
import type { BackgroundPresetId, ViewerThemeMode } from '../../App';

interface ViewerToolbarProps {
  background: BackgroundPresetId;
  canRecord: boolean;
  isRecording: boolean;
  isRotationEnabled: boolean;
  isTuningOpen: boolean;
  themeMode: ViewerThemeMode;
  onBackgroundChange: (background: BackgroundPresetId) => void;
  onScreenshot: () => void;
  onThemeToggle: () => void;
  onToggleRotation: () => void;
  onToggleTuning: () => void;
  onToggleRecording: () => void;
}

const BACKGROUND_OPTIONS: Array<{ label: string; value: BackgroundPresetId }> = [
  { label: 'Studio', value: 'studio' },
  { label: 'Classroom', value: 'classroom' },
  { label: 'Gallery', value: 'gallery' },
  { label: 'Paper', value: 'paper' },
];

export function ViewerToolbar({
  background,
  canRecord,
  isRecording,
  isRotationEnabled,
  isTuningOpen,
  themeMode,
  onBackgroundChange,
  onScreenshot,
  onThemeToggle,
  onToggleRotation,
  onToggleTuning,
  onToggleRecording,
}: ViewerToolbarProps) {
  return (
    <Box
      sx={{
        position: 'absolute',
        top: { xs: 78, sm: 84 },
        right: { xs: 12, sm: 32 },
        left: { xs: 12, sm: 'auto' },
        zIndex: 12,
        display: 'flex',
        justifyContent: { xs: 'center', sm: 'flex-end' },
        pointerEvents: 'none',
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{
          pointerEvents: 'auto',
          alignItems: 'center',
          border: '1px solid rgba(255,255,255,0.16)',
          borderRadius: 2,
          bgcolor: themeMode === 'dark' ? 'rgba(8,12,20,0.72)' : 'rgba(255,255,255,0.78)',
          boxShadow: '0 18px 50px rgba(0,0,0,0.25)',
          backdropFilter: 'blur(14px)',
          p: 1,
        }}
      >
        <FormControl size="small" sx={{ minWidth: 128 }}>
          <InputLabel id="background-select-label">Background</InputLabel>
          <Select
            labelId="background-select-label"
            value={background}
            label="Background"
            onChange={(event) => onBackgroundChange(event.target.value as BackgroundPresetId)}
          >
            {BACKGROUND_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Tooltip title={themeMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
          <Button
            aria-label="Toggle theme"
            variant="outlined"
            size="small"
            onClick={onThemeToggle}
            sx={{ minWidth: 38, px: 1 }}
          >
            {themeMode === 'dark' ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </Button>
        </Tooltip>

        <Tooltip title={isTuningOpen ? 'Hide lid tuning' : 'Show lid tuning'}>
          <Button
            aria-label={isTuningOpen ? 'Hide lid tuning' : 'Show lid tuning'}
            variant={isTuningOpen ? 'contained' : 'outlined'}
            size="small"
            onClick={onToggleTuning}
            sx={{ minWidth: 38, px: 1 }}
          >
            <TuneIcon fontSize="small" />
          </Button>
        </Tooltip>

        <Tooltip title={isRotationEnabled ? 'Disable idle rotation' : 'Enable idle rotation'}>
          <Button
            aria-label={isRotationEnabled ? 'Disable idle rotation' : 'Enable idle rotation'}
            variant={isRotationEnabled ? 'contained' : 'outlined'}
            size="small"
            onClick={onToggleRotation}
            sx={{ minWidth: 38, px: 1 }}
          >
            <ThreeDRotationIcon fontSize="small" />
          </Button>
        </Tooltip>

        <Tooltip title="Save screenshot">
          <Button
            aria-label="Save screenshot"
            variant="outlined"
            size="small"
            onClick={onScreenshot}
            sx={{ minWidth: 38, px: 1 }}
          >
            <CameraAltIcon fontSize="small" />
          </Button>
        </Tooltip>

        <Tooltip title={canRecord ? (isRecording ? 'Stop recording' : 'Start video recording') : 'Recording is not supported in this browser'}>
          <span>
            <Button
              aria-label={isRecording ? 'Stop recording' : 'Start video recording'}
              variant={isRecording ? 'contained' : 'outlined'}
              color={isRecording ? 'error' : 'primary'}
              disabled={!canRecord}
              size="small"
              onClick={onToggleRecording}
              sx={{ minWidth: 38, px: 1 }}
            >
              {isRecording ? <StopCircleIcon fontSize="small" /> : <FiberManualRecordIcon fontSize="small" />}
            </Button>
          </span>
        </Tooltip>
      </Stack>
    </Box>
  );
}
