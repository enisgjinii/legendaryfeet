import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Slider from '@mui/material/Slider';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { LidTuning } from '../scene/AssetModel';

interface LidTuningPanelProps {
  open: boolean;
  tuning: LidTuning;
  onChange: (next: LidTuning) => void;
  onReset: () => void;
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
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, mb: 0.75 }}>
        <Typography variant="caption" sx={{ color: 'common.white', letterSpacing: 0.6, textTransform: 'uppercase' }}>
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
              padding: '6px 8px',
              textAlign: 'right',
              width: 88,
            },
          }}
          sx={{
            width: 96,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'rgba(255,255,255,0.04)',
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
      />
    </Box>
  );
}

const toDegrees = (value: number) => (value * 180) / Math.PI;
const toRadians = (value: number) => (value * Math.PI) / 180;

export function LidTuningPanel({ open, tuning, onChange, onReset }: LidTuningPanelProps) {
  if (!open) return null;

  return (
    <Box
      sx={{
        position: 'absolute',
        left: { xs: 12, sm: 24 },
        top: { xs: 132, sm: 96 },
        zIndex: 12,
        width: { xs: 'calc(100vw - 24px)', sm: 340 },
        maxHeight: 'calc(100vh - 180px)',
        overflowY: 'auto',
        border: '1px solid rgba(255,255,255,0.16)',
        borderRadius: 2,
        bgcolor: 'rgba(8,12,20,0.82)',
        boxShadow: '0 18px 50px rgba(0,0,0,0.3)',
        backdropFilter: 'blur(14px)',
        p: 2,
      }}
    >
      <Typography variant="subtitle2" sx={{ color: 'common.white', mb: 0.5, letterSpacing: 1, textTransform: 'uppercase' }}>
        Lid Tuning
      </Typography>
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.62)', display: 'block', mb: 2 }}>
        Adjust the lid pose live until it sits where you want.
      </Typography>

      <Stack spacing={1.5}>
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
      </Stack>

      <Button
        fullWidth
        variant="outlined"
        onClick={onReset}
        sx={{ mt: 2 }}
      >
        Reset Lid Tuning
      </Button>
    </Box>
  );
}
