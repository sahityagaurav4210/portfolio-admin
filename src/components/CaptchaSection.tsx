import React, { memo, ReactNode } from "react";
import { Box, Button, CircularProgress, Fab, Grid2 as Grid, TextField, Typography } from "@mui/material";
import { Headset, Replay, Security, Verified } from "@mui/icons-material";
import CaptchaValidated from "./CaptchaValidated";

interface ICaptchaSectionProps {
  captchaBlobUri: string;
  captchaInput: string;
  onCaptchaInputChange: (value: string) => void;
  isCaptchaLoading: boolean;
  isCaptchaAudioLoading: boolean;
  isCaptchaValidating: boolean;
  isCaptchaValidated: boolean;
  onRefreshCaptcha: (event: React.MouseEvent<HTMLButtonElement>) => Promise<void>;
  onPlayCaptchaAudio: () => Promise<void>;
  onValidateCaptcha: () => Promise<void>;
  showVerifyButton?: boolean;
  helperText?: string;
}

function CaptchaSection({
  captchaBlobUri,
  captchaInput,
  onCaptchaInputChange,
  isCaptchaLoading,
  isCaptchaAudioLoading,
  isCaptchaValidating,
  isCaptchaValidated,
  onRefreshCaptcha,
  onPlayCaptchaAudio,
  onValidateCaptcha,
  showVerifyButton = true,
  helperText = "Enter exactly 6 characters shown in the image.",
}: Readonly<ICaptchaSectionProps>): ReactNode {
  if (isCaptchaValidated) {
    return (
      <Grid size={12}>
        <CaptchaValidated />
      </Grid>
    );
  }

  return (
    <>
      <Grid size={12}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <Box flex={1} display="flex" alignItems="center">
            {isCaptchaLoading ? (
              <>
                <CircularProgress size={16} color="secondary" />
                <Typography variant="body2" ml={1}>
                  Loading…
                </Typography>
              </>
            ) : (
              <img src={captchaBlobUri} width={180} height={56} alt="Captcha" style={{ display: "block" }} />
            )}
          </Box>

          <Fab color="info" size="small" onClick={onRefreshCaptcha} disabled={isCaptchaLoading} title="Refresh Captcha">
            {isCaptchaLoading ? <CircularProgress size={16} color="inherit" /> : <Replay fontSize="small" />}
          </Fab>

          <Fab
            color="info"
            size="small"
            onClick={onPlayCaptchaAudio}
            disabled={isCaptchaAudioLoading || isCaptchaLoading}
            title="Listen to Captcha"
          >
            {isCaptchaAudioLoading ? <CircularProgress size={16} color="inherit" /> : <Headset fontSize="small" />}
          </Fab>
        </Box>
      </Grid>

      <Grid size={12}>
        <TextField
          label="Captcha"
          type="text"
          fullWidth
          color="warning"
          autoComplete="off"
          id="captcha"
          value={captchaInput}
          onChange={(e) => onCaptchaInputChange(e.target.value)}
          helperText={helperText}
          sx={{ fontWeight: 700 }}
          slotProps={{
            input: {
              startAdornment: (
                <Fab tabIndex={-1} color="warning" variant="extended" size="small" sx={{ mr: 1 }}>
                  <Security fontSize="small" sx={{ color: "white" }} />
                </Fab>
              ),
            },
          }}
        />
      </Grid>

      {showVerifyButton && (
        <Grid size={12}>
          <Button
            variant="contained"
            color="success"
            fullWidth
            onClick={onValidateCaptcha}
            disabled={isCaptchaValidating || !captchaInput.trim()}
            startIcon={isCaptchaValidating ? <CircularProgress size={16} color="inherit" /> : <Verified fontSize="small" />}
          >
            Verify Captcha
          </Button>
        </Grid>
      )}
    </>
  );
}

export default memo(CaptchaSection);
