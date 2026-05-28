import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Slider from '@mui/material/Slider';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import type { LidTuning } from '../scene/AssetModel';

interface LidTuningPanelProps {
  open: boolean;
  tuning: LidTuning;
  onChange: (next: LidTuning) => void;
  onReset: () => void;
  onToggle: () => void;
}

interface TuneRowProps {
  decimals?: number;
  label: string;
  max: number;
  min: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

function TuneRow({ label, min, max, step, value, onChange, decimals = 3 }: TuneRowProps) {
  const displayValue = value.toFixed(decimals);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.5 }}>
        <Typography
          variant="caption"
          sx={{
            color: 'common.white',
            letterSpacing: 0.4,
            textTransform: 'uppercase',
            fontSize: 10.5,
            lineHeight: 1.2,
          }}
        >
          {label}
        </Typography>
        <TextField
          size="small"
          value={displayValue}
          onChange={(event) => {
            const nextValue = Number(event.target.value);
            if (Number.isNaN(nextValue)) return;
            onChange(nextValue);
          }}
          inputProps={{
            inputMode: 'decimal',
            style: {
              color: '#f7f8fb',
              fontSize: 12,
              fontVariantNumeric: 'tabular-nums',
              padding: '5px 7px',
              textAlign: 'right',
              width: 68,
            },
          }}
          sx={{
            width: 76,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'rgba(255,255,255,0.08)',
              borderRadius: 2,
            },
          }}
        />
      </Box>
      <Slider
        size="small"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(_event, nextValue) => onChange(nextValue as number)}
        sx={{
          py: 0.25,
          '& .MuiSlider-thumb': { width: 12, height: 12 },
          '& .MuiSlider-track, & .MuiSlider-rail': { height: 2 },
        }}
      />
    </Box>
  );
}

const toDegrees = (value: number) => (value * 180) / Math.PI;
const toRadians = (value: number) => (value * Math.PI) / 180;

export function LidTuningPanel({ open, tuning, onChange, onReset, onToggle }: LidTuningPanelProps) {
  return (
    <Box
      sx={{
        position: 'absolute',
        top: { xs: 144, sm: '50%' },
        right: { xs: 12, sm: 86, md: 98 },
        left: { xs: 12, sm: 'auto' },
        transform: { xs: 'none', sm: 'translateY(-50%)' },
        zIndex: 12,
        width: { xs: 'calc(100vw - 24px)', sm: open ? 300 : 230, md: open ? 320 : 240 },
        maxHeight: { xs: 'calc(100vh - 210px)', sm: 'min(68vh, 560px)' },
        overflow: 'hidden',
        border: '1px solid rgba(255,255,255,0.42)',
        borderRadius: 4,
        bgcolor: 'rgba(18,24,38,0.42)',
        boxShadow: '0 20px 60px rgba(31,38,75,0.2), inset 0 1px 0 rgba(255,255,255,0.42)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        transition: 'width 220ms ease, transform 220ms ease, background-color 220ms ease',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          px: 1.5,
          py: 1.25,
        }}
      >
        <Box>
          <Typography variant="subtitle2" sx={{ color: 'common.white', letterSpacing: 1, textTransform: 'uppercase', fontSize: 12 }}>
            Lid Tuning
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.68)', display: { xs: 'none', sm: 'block' }, fontSize: 11 }}>
            Adjust the lid pose live.
          </Typography>
        </Box>
        <IconButton
          aria-label={open ? 'Collapse lid tuning' : 'Expand lid tuning'}
          size="small"
          onClick={onToggle}
          sx={{
            color: 'common.white',
            width: 34,
            height: 34,
            border: '1px solid rgba(255,255,255,0.28)',
            bgcolor: 'rgba(255,255,255,0.08)',
            backdropFilter: 'blur(10px)',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.16)' },
          }}
        >
          {open ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
        </IconButton>
      </Box>

      <Collapse in={open} timeout={240} unmountOnExit>
        <Stack
          spacing={1.15}
          sx={{
            maxHeight: { xs: 'calc(100vh - 305px)', sm: 'min(52vh, 430px)' },
            overflowY: 'auto',
            px: 1.5,
            pb: 1.5,
            scrollbarWidth: 'thin',
          }}
        >
          <TuneRow
            label="Closed Rotation"
            min={-180}
            max={180}
            step={1}
            decimals={3}
            value={(tuning.closedRotation * 180) / Math.PI}
            onChange={(value) => onChange({ ...tuning, closedRotation: (value * Math.PI) / 180 })}
          />
          <TuneRow
            label="Closed X"
            min={-0.2}
            max={0.2}
            step={0.001}
            value={tuning.closedPosition[0]}
            onChange={(value) => onChange({ ...tuning, closedPosition: [value, tuning.closedPosition[1], tuning.closedPosition[2]] })}
          />
          <TuneRow
            label="Closed Y"
            min={-0.1}
            max={0.2}
            step={0.001}
            value={tuning.closedPosition[1]}
            onChange={(value) => onChange({ ...tuning, closedPosition: [tuning.closedPosition[0], value, tuning.closedPosition[2]] })}
          />
          <TuneRow
            label="Closed Z"
            min={-0.2}
            max={0.2}
            step={0.001}
            value={tuning.closedPosition[2]}
            onChange={(value) => onChange({ ...tuning, closedPosition: [tuning.closedPosition[0], tuning.closedPosition[1], value] })}
          />
          <TuneRow
            label="Hinge X"
            min={-0.2}
            max={0.2}
            step={0.001}
            value={tuning.hingePosition[0]}
            onChange={(value) => onChange({ ...tuning, hingePosition: [value, tuning.hingePosition[1], tuning.hingePosition[2]] })}
          />
          <TuneRow
            label="Hinge Y"
            min={-0.1}
            max={0.2}
            step={0.001}
            value={tuning.hingePosition[1]}
            onChange={(value) => onChange({ ...tuning, hingePosition: [tuning.hingePosition[0], value, tuning.hingePosition[2]] })}
          />
          <TuneRow
            label="Hinge Z"
            min={-0.2}
            max={0.2}
            step={0.001}
            value={tuning.hingePosition[2]}
            onChange={(value) => onChange({ ...tuning, hingePosition: [tuning.hingePosition[0], tuning.hingePosition[1], value] })}
          />
          <TuneRow
            label="Bottom Hinge Left Rot X"
            min={-360}
            max={360}
            step={1}
            decimals={3}
            value={toDegrees(tuning.bottomHingeLeftRotation[0])}
            onChange={(value) => onChange({ ...tuning, bottomHingeLeftRotation: [toRadians(value), tuning.bottomHingeLeftRotation[1], tuning.bottomHingeLeftRotation[2]] })}
          />
        <TuneRow
          label="Bottom Hinge Left Rot Y"
          min={-360}
          max={360}
          step={1}
          decimals={3}
          value={toDegrees(tuning.bottomHingeLeftRotation[1])}
          onChange={(value) => onChange({ ...tuning, bottomHingeLeftRotation: [tuning.bottomHingeLeftRotation[0], toRadians(value), tuning.bottomHingeLeftRotation[2]] })}
        />
        <TuneRow
          label="Bottom Hinge Left Rot Z"
          min={-360}
          max={360}
          step={1}
          decimals={3}
          value={toDegrees(tuning.bottomHingeLeftRotation[2])}
          onChange={(value) => onChange({ ...tuning, bottomHingeLeftRotation: [tuning.bottomHingeLeftRotation[0], tuning.bottomHingeLeftRotation[1], toRadians(value)] })}
        />
        <TuneRow
          label="Bottom Hinge Left Y"
          min={-0.08}
          max={0.08}
          step={0.001}
          value={tuning.bottomHingeLeftYOffset}
          onChange={(value) => onChange({ ...tuning, bottomHingeLeftYOffset: value })}
        />
        <TuneRow
          label="Bottom Hinge Right Rot X"
          min={-360}
          max={360}
          step={1}
          decimals={3}
          value={toDegrees(tuning.bottomHingeRightRotation[0])}
          onChange={(value) => onChange({ ...tuning, bottomHingeRightRotation: [toRadians(value), tuning.bottomHingeRightRotation[1], tuning.bottomHingeRightRotation[2]] })}
        />
        <TuneRow
          label="Bottom Hinge Right Rot Y"
          min={-360}
          max={360}
          step={1}
          decimals={3}
          value={toDegrees(tuning.bottomHingeRightRotation[1])}
          onChange={(value) => onChange({ ...tuning, bottomHingeRightRotation: [tuning.bottomHingeRightRotation[0], toRadians(value), tuning.bottomHingeRightRotation[2]] })}
        />
        <TuneRow
          label="Bottom Hinge Right Rot Z"
          min={-360}
          max={360}
          step={1}
          decimals={3}
          value={toDegrees(tuning.bottomHingeRightRotation[2])}
          onChange={(value) => onChange({ ...tuning, bottomHingeRightRotation: [tuning.bottomHingeRightRotation[0], tuning.bottomHingeRightRotation[1], toRadians(value)] })}
        />
        <TuneRow
          label="Bottom Hinge Right Y"
          min={-0.08}
          max={0.08}
          step={0.001}
          value={tuning.bottomHingeRightYOffset}
          onChange={(value) => onChange({ ...tuning, bottomHingeRightYOffset: value })}
        />
          <Button
            fullWidth
            variant="outlined"
            onClick={onReset}
          >
            Reset Lid Tuning
          </Button>
        </Stack>
      </Collapse>
    </Box>
  );
}
