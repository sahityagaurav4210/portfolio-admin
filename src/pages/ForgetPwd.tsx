import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Fab,
  Grid2 as Grid,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { memo, ReactNode, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  AlternateEmail,
  ArrowBack,
  CheckCircle,
  LockReset,
  Verified,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";

import ForgetPwdImg from "../assets/forget-pwd.jpg";
import Footer from "../views/Footer";
import { LoginController } from "../controllers/login.controller";
import { ApiStatus } from "../api";
import { AppPatterns } from "../constants";
import { AppStrings } from "../i18n";
import { getGlobalToastConfig } from "../configs/toasts.config";
import useCaptcha from "../hooks/useCaptcha";
import CaptchaSection from "../components/CaptchaSection";
import CountryPhoneAutocomplete from "../components/CountryPhoneAutocomplete";

const STEPS = ["Account & Captcha", "OTP Verification", "New Password"];

function BackToSignInLink(): ReactNode {
  return (
    <Grid size={12} display="flex" justifyContent="center" alignItems="center" mt={1}>
      <Link
        to={`/${AppStrings.ROUTES.LOGIN}`}
        className="text-sm text-orange-600 hover:text-orange-700 underline font-semibold flex items-center gap-1"
      >
        <ArrowBack fontSize="inherit" /> Back to Sign In
      </Link>
    </Grid>
  );
}

function ForgetPwd(): ReactNode {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const navigate = useNavigate();

  // Active step (1: Identifier & Captcha, 2: OTP, 3: New Password)
  const [step, setStep] = useState<number>(1);

  // Form fields
  const [identifier, setIdentifier] = useState<string>("");
  const [otp, setOtp] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  // Loading states
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(0);

  const {
    captchaId,
    captchaBlobUri,
    captchaInput,
    setCaptchaInput,
    isCaptchaLoading,
    isCaptchaAudioLoading,
    isCaptchaValidating,
    isCaptchaValidated,
    loadCaptcha,
    handleRefCaptcha,
    handleCaptchaAudioBtn,
    handleCaptchaValidateBtn,
  } = useCaptcha();

  // Countdown timer for OTP resend
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Step 1: Send OTP
  async function handleRequestOtp(event: React.FormEvent | React.MouseEvent): Promise<void> {
    event.preventDefault();

    const trimmed = identifier.trim();
    if (!trimmed) {
      toast.warning("Please enter your registered email address or phone number.", getGlobalToastConfig());
      return;
    }

    const cleanedPhone = trimmed.replace(/\s+/g, "");
    const isEmail = AppPatterns.email.test(trimmed);
    const isPhone = AppPatterns.phone.test(cleanedPhone);

    if (!isEmail && !isPhone) {
      toast.warning("Please enter a valid email address or phone number.", getGlobalToastConfig());
      return;
    }

    if (!isCaptchaValidated) {
      toast.warning("Please solve and verify the captcha first.", getGlobalToastConfig());
      return;
    }

    const finalIdentifier = isPhone ? cleanedPhone : trimmed;

    setIsSubmitting(true);
    const controller = new LoginController();
    const reply = await controller.makePostRequestOtpReq({
      identifier: finalIdentifier,
      email: finalIdentifier,
      phone: finalIdentifier,
      captchaId,
    });
    setIsSubmitting(false);

    if (reply.status === ApiStatus.SUCCESS) {
      toast.success("OTP sent successfully.", getGlobalToastConfig());
      setStep(2);
      setCountdown(60);
    } else {
      toast.error(reply.message || "Failed to request OTP.", getGlobalToastConfig());
      loadCaptcha();
    }
  }

  // Step 2: Verify OTP
  async function handleVerifyOtp(event: React.FormEvent | React.MouseEvent): Promise<void> {
    event.preventDefault();

    const trimmedOtp = otp.trim();
    if (!trimmedOtp || trimmedOtp.length !== 6) {
      toast.warning("Please enter the 6-digit OTP code.", getGlobalToastConfig());
      return;
    }

    setIsSubmitting(true);
    const controller = new LoginController();
    const reply = await controller.makePostVerifyOtpReq({
      identifier: identifier.trim(),
      email: identifier.trim(),
      phone: identifier.trim(),
      otp: trimmedOtp,
    });
    setIsSubmitting(false);

    if (reply.status === ApiStatus.SUCCESS) {
      toast.success(reply.message || "OTP verified successfully!", getGlobalToastConfig());
      setStep(3);
      loadCaptcha();
    } else {
      toast.error(reply.message || "Invalid or expired OTP.", getGlobalToastConfig());
    }
  }

  // Step 3: Reset Password
  async function handleResetPassword(event: React.FormEvent | React.MouseEvent): Promise<void> {
    event.preventDefault();

    if (!newPassword || !confirmPassword) {
      toast.warning("Please fill in both password fields.", getGlobalToastConfig());
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.warning("Passwords do not match.", getGlobalToastConfig());
      return;
    }

    if (!AppPatterns.pwd.test(newPassword)) {
      toast.warning(
        "Password must be 8-32 characters and include at least one uppercase letter, one lowercase letter, one number, and one special character.",
        getGlobalToastConfig(),
      );
      return;
    }

    if (!isCaptchaValidated) {
      toast.warning("Please solve and verify the captcha to update your password.", getGlobalToastConfig());
      return;
    }

    setIsSubmitting(true);
    const controller = new LoginController();
    const reply = await controller.makePostResetPasswordReq({
      identifier: identifier.trim(),
      email: identifier.trim(),
      phone: identifier.trim(),
      newPassword,
      confirmPassword,
      captchaId,
    });
    setIsSubmitting(false);

    if (reply.status === ApiStatus.SUCCESS) {
      toast.success(reply.message || "Password updated successfully!", getGlobalToastConfig());
      navigate(`/${AppStrings.ROUTES.LOGIN}`);
    } else {
      toast.error(reply.message || "Failed to reset password.", getGlobalToastConfig());
      loadCaptcha();
    }
  }

  const captchaProps = {
    captchaBlobUri,
    captchaInput,
    onCaptchaInputChange: setCaptchaInput,
    isCaptchaLoading,
    isCaptchaAudioLoading,
    isCaptchaValidating,
    isCaptchaValidated,
    onRefreshCaptcha: handleRefCaptcha,
    onPlayCaptchaAudio: handleCaptchaAudioBtn,
    onValidateCaptcha: handleCaptchaValidateBtn,
  };

  return (
    <Box
      sx={{
        width: "100%",
        flex: 1,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        bgcolor: "#f8fafc",
      }}
    >
      <Box
        sx={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
        }}
      >
        {/* ── Left panel: visual branding ── */}
        <Box
          sx={{
            display: { xs: "none", md: "flex" },
            flex: { md: 1, lg: 1 },
            minHeight: "100%",
            position: "relative",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            p: { md: 4, lg: 6 },
            bgcolor: "#fff7ed",
            borderRight: "1px solid #fed7aa",
          }}
        >
          <Box
            component="img"
            src={ForgetPwdImg}
            alt="Account Recovery"
            sx={{
              maxWidth: { md: 460, lg: 540 },
              width: "85%",
              height: "auto",
              objectFit: "contain",
              borderRadius: 3,
              boxShadow: "0 10px 25px -5px rgba(234, 88, 12, 0.15)",
            }}
          />
          <Typography variant="h5" fontWeight={800} color="warning.main" mt={3} textAlign="center">
            Account Recovery
          </Typography>
          <Typography variant="body2" color="text.secondary" textAlign="center" mt={1} maxWidth={500}>
            Follow the 3-step verification process to securely reset your credentials and regain access.
          </Typography>
        </Box>

        {/* ── Right panel: 3-step recovery flow ── */}
        <Box
          sx={{
            flex: { md: 1, lg: 1 },
            width: { xs: "100%", md: "50%" },
            minWidth: { md: 380 },
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            py: { xs: 4, md: 5 },
            px: { xs: 2.5, sm: 4, md: 6, lg: 8 },
            bgcolor: "white",
            overflowY: "auto",
          }}
        >
          <Box sx={{ width: "100%" }}>
            {/* Header */}
            <Box display="flex" alignItems="center" gap={1} mb={1}>
              <Fab color="warning" size="small" tabIndex={-1}>
                <LockReset fontSize="small" />
              </Fab>
              <Typography variant={isMobile ? "h5" : "h4"} fontWeight={800} color="warning.main">
                Forgot Password
              </Typography>
            </Box>

            <Typography variant="body2" color="text.secondary" mb={3}>
              {step === 1 && "Step 1: Enter your registered email or phone number and verify the captcha to receive an OTP."}
              {step === 2 && `Step 2: Enter the 6-digit OTP code sent to ${identifier}.`}
              {step === 3 && "Step 3: Choose a strong new password and verify the security captcha."}
            </Typography>

            {/* Stepper Indicator */}
            <Stepper activeStep={step - 1} alternativeLabel sx={{ mb: 4 }}>
              {STEPS.map((label, index) => (
                <Step key={label} completed={step > index + 1}>
                  <StepLabel
                    slotProps={{
                      stepIcon: {
                        sx: {
                          "&.Mui-active": { color: "#ea580c" },
                          "&.Mui-completed": { color: "#16a34a" },
                        },
                      },
                    }}
                  >
                    <Typography variant="caption" fontWeight={step === index + 1 ? 700 : 500}>
                      {label}
                    </Typography>
                  </StepLabel>
                </Step>
              ))}
            </Stepper>

            <Divider sx={{ mb: 3 }} />

            {/* ══════════════════════════════════════════════════
                STEP 1: Email / Phone and Captcha with Autocomplete
               ══════════════════════════════════════════════════ */}
            {step === 1 && (
              <Box component="form" onSubmit={handleRequestOtp}>
                <Grid container spacing={2.5}>
                  <Grid size={12}>
                    <CountryPhoneAutocomplete
                      value={identifier}
                      onChange={setIdentifier}
                      label="Email or Phone Number"
                      type="text"
                      placeholder="Ex: user@example.com or +919646560135"
                      helperText="Enter your registered email, or select a country for dial code"
                      id="identifier"
                      FallbackIcon={AlternateEmail}
                      skipEmailDetection
                    />
                  </Grid>

                  <CaptchaSection {...captchaProps} />

                  <Grid size={12}>
                    <Button
                      type="submit"
                      variant="contained"
                      color="warning"
                      fullWidth
                      size="large"
                      disabled={isSubmitting || !isCaptchaValidated || !identifier.trim()}
                      startIcon={
                        isSubmitting ? <CircularProgress size={18} color="inherit" /> : <Verified fontSize="small" />
                      }
                      sx={{ py: 1.2, fontWeight: 700 }}
                    >
                      {isSubmitting ? "Requesting OTP…" : "Get OTP"}
                    </Button>
                  </Grid>

                  <BackToSignInLink />
                </Grid>
              </Box>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 2: OTP Verification
               ══════════════════════════════════════════════════ */}
            {step === 2 && (
              <Box component="form" onSubmit={handleVerifyOtp}>
                <Grid container spacing={2.5}>
                  <Grid size={12}>
                    <Alert severity="info" sx={{ bgcolor: "#eff6ff", color: "#1e40af" }}>
                      OTP sent successfully.
                    </Alert>
                  </Grid>

                  <Grid size={12}>
                    <TextField
                      color="warning"
                      label="6-Digit OTP"
                      placeholder="••••••"
                      fullWidth
                      autoFocus
                      required
                      value={otp}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                        setOtp(val);
                      }}
                      helperText="Enter the 6-digit verification code sent to your contact"
                      slotProps={{
                        htmlInput: {
                          maxLength: 6,
                          inputMode: "numeric",
                          autoComplete: "one-time-code",
                        },
                      }}
                      sx={{
                        "& .MuiInputBase-input": {
                          textAlign: "center",
                          letterSpacing: { xs: "12px", sm: "20px", md: "24px" },
                          fontSize: { xs: "1.6rem", sm: "2rem", md: "2.4rem" },
                          fontWeight: 800,
                          fontFamily: '"Roboto Mono", "Courier New", monospace',
                          paddingLeft: { xs: "12px", sm: "20px", md: "24px" },
                          py: { xs: 1.5, sm: 2 },
                          color: "#ea580c",
                        },
                        "& .MuiOutlinedInput-root": {
                          bgcolor: "#fff7ed",
                          borderRadius: 2,
                          "& fieldset": {
                            borderColor: "#fdba74",
                            borderWidth: 2,
                          },
                          "&:hover fieldset": {
                            borderColor: "#f97316",
                          },
                          "&.Mui-focused fieldset": {
                            borderColor: "#ea580c",
                            borderWidth: 2,
                          },
                        },
                      }}
                    />
                  </Grid>

                  {/* Resend OTP & Change Contact */}
                  <Grid size={12} display="flex" justifyContent="space-between" alignItems="center">
                    <Button
                      size="small"
                      color="inherit"
                      onClick={() => {
                        setStep(1);
                        loadCaptcha();
                      }}
                      startIcon={<ArrowBack fontSize="inherit" />}
                    >
                      Change Contact
                    </Button>

                    {countdown > 0 ? (
                      <Typography variant="caption" color="text.secondary">
                        Resend code in <strong>{countdown}s</strong>
                      </Typography>
                    ) : (
                      <Button
                        size="small"
                        color="warning"
                        onClick={() => {
                          setStep(1);
                          loadCaptcha();
                          toast.info("Please solve the captcha to resend OTP.", getGlobalToastConfig());
                        }}
                      >
                        Resend OTP
                      </Button>
                    )}
                  </Grid>

                  <Grid size={12}>
                    <Button
                      type="submit"
                      variant="contained"
                      color="warning"
                      fullWidth
                      size="large"
                      disabled={isSubmitting || otp.trim().length !== 6}
                      startIcon={
                        isSubmitting ? <CircularProgress size={18} color="inherit" /> : <CheckCircle fontSize="small" />
                      }
                      sx={{ py: 1.2, fontWeight: 700 }}
                    >
                      {isSubmitting ? "Verifying OTP…" : "Verify OTP"}
                    </Button>
                  </Grid>

                  <BackToSignInLink />
                </Grid>
              </Box>
            )}

            {/* ══════════════════════════════════════════════════
                STEP 3: New Password, Confirm Password & Captcha
               ══════════════════════════════════════════════════ */}
            {step === 3 && (
              <Box component="form" onSubmit={handleResetPassword}>
                <Grid container spacing={2.5}>
                  <Grid size={12}>
                    <Alert severity="success" sx={{ bgcolor: "#f0fdf4", color: "#166534" }}>
                      OTP Verified! Please enter your new password and verify the security captcha.
                    </Alert>
                  </Grid>

                  {/* New Password */}
                  <Grid size={12}>
                    <TextField
                      color="warning"
                      label="New Password"
                      type={showNewPassword ? "text" : "password"}
                      fullWidth
                      autoFocus
                      required
                      autoComplete="new-password"
                      placeholder="Ex: P@ssw0rd123"
                      helperText="Min. 8 characters, with uppercase, lowercase, number, and special character."
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      slotProps={{
                        input: {
                          endAdornment: (
                            <Fab
                              color="warning"
                              variant="extended"
                              size="small"
                              onClick={() => setShowNewPassword((prev) => !prev)}
                            >
                              {showNewPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                            </Fab>
                          ),
                        },
                      }}
                    />
                  </Grid>

                  {/* Confirm Password */}
                  <Grid size={12}>
                    <TextField
                      color="warning"
                      label="Confirm New Password"
                      type={showConfirmPassword ? "text" : "password"}
                      fullWidth
                      required
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      error={Boolean(confirmPassword && newPassword !== confirmPassword)}
                      helperText={
                        confirmPassword && newPassword !== confirmPassword ? "Passwords do not match." : ""
                      }
                      slotProps={{
                        input: {
                          endAdornment: (
                            <Fab
                              color="warning"
                              variant="extended"
                              size="small"
                              onClick={() => setShowConfirmPassword((prev) => !prev)}
                            >
                              {showConfirmPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                            </Fab>
                          ),
                        },
                      }}
                    />
                  </Grid>

                  {/* Fresh Captcha for step 3 */}
                  <CaptchaSection {...captchaProps} />

                  <Grid size={12}>
                    <Button
                      type="submit"
                      variant="contained"
                      color="warning"
                      fullWidth
                      size="large"
                      disabled={
                        isSubmitting ||
                        !newPassword ||
                        !confirmPassword ||
                        newPassword !== confirmPassword ||
                        !isCaptchaValidated
                      }
                      startIcon={
                        isSubmitting ? <CircularProgress size={18} color="inherit" /> : <CheckCircle fontSize="small" />
                      }
                      sx={{ py: 1.2, fontWeight: 700 }}
                    >
                      {isSubmitting ? "Updating Password…" : "Update Password"}
                    </Button>
                  </Grid>

                  <BackToSignInLink />
                </Grid>
              </Box>
            )}
          </Box>
        </Box>
      </Box>

      {/* Footer */}
      <Footer />
    </Box>
  );
}

export default memo(ForgetPwd);
