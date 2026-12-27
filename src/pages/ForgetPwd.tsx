import {
  Alert,
  Autocomplete,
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
import { memo, ReactNode, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  AlternateEmail,
  ArrowBack,
  CheckCircle,
  Headset,
  LockReset,
  Replay,
  Security,
  Verified,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";

import ForgetPwdImg from "../assets/forget-pwd.jpg";
import Footer from "../views/Footer";
import CaptchaValidated from "../components/CaptchaValidated";
import { LoginController } from "../controllers/login.controller";
import { ApiStatus } from "../api";
import { AppPatterns } from "../constants";
import { AppStrings } from "../i18n";
import { getGlobalToastConfig } from "../configs/toasts.config";
import { COUNTRIES_DATA, ICountryOption } from "../data/countries.data";

const STEPS = ["Account & Captcha", "OTP Verification", "New Password"];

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

  // Captcha states
  const [captchaId, setCaptchaId] = useState<number>(0);
  const [captchaBlobUri, setCaptchaBlobUri] = useState<string>("");
  const [captchaInput, setCaptchaInput] = useState<string>("");
  const [isCaptchaLoading, setIsCaptchaLoading] = useState<boolean>(false);
  const [isCaptchaAudioLoading, setIsCaptchaAudioLoading] = useState<boolean>(false);
  const [isCaptchaValidating, setIsCaptchaValidating] = useState<boolean>(false);
  const [isCaptchaValidated, setIsCaptchaValidated] = useState<boolean>(false);

  // Detect country from identifier if phone dial code is matched
  const detectedCountry = useMemo(() => {
    if (!identifier || identifier.includes("@")) return null;
    const trimmed = identifier.trim();
    return COUNTRIES_DATA.find((c) => trimmed.startsWith(c.dialCode)) || null;
  }, [identifier]);

  // Fetch a new captcha ID
  async function loadCaptcha(): Promise<void> {
    setIsCaptchaLoading(true);
    setIsCaptchaValidated(false);
    setCaptchaInput("");

    const controller = new LoginController();
    const response = await controller.makeGetCaptchaReq("captcha");

    if (response.status !== ApiStatus.SUCCESS) {
      toast.error(response.message, getGlobalToastConfig());
      setIsCaptchaLoading(false);
      return;
    }

    setCaptchaId(response.data.captchaId);
  }

  // Fetch captcha image blob for current captchaId
  async function loadCaptchaImage(): Promise<void> {
    if (!captchaId) return;
    const controller = new LoginController();
    const response = await controller.makeGetCaptchaImgReq(captchaId);

    if (!(response instanceof Blob)) {
      toast.error(response.message, getGlobalToastConfig());
      setIsCaptchaLoading(false);
      return;
    }

    setCaptchaBlobUri(URL.createObjectURL(response));
    setIsCaptchaLoading(false);
  }

  // Refresh captcha
  async function handleRefCaptcha(event: React.MouseEvent<HTMLButtonElement>): Promise<void> {
    event.preventDefault();
    setIsCaptchaLoading(true);

    const controller = new LoginController();
    const response = await controller.makeGetRefCaptchaReq("ref-captcha", captchaId);

    if (response.status !== ApiStatus.SUCCESS) {
      setIsCaptchaLoading(false);
      toast.error(response.message, getGlobalToastConfig());
      return;
    }

    await loadCaptchaImage();
  }

  // Play captcha audio
  async function handleCaptchaAudioBtn(): Promise<void> {
    setIsCaptchaAudioLoading(true);

    const controller = new LoginController();
    const response = await controller.makeGetCaptchaAudioReq(captchaId);

    if (!(response instanceof Blob)) {
      setIsCaptchaAudioLoading(false);
      toast.error(response.message, getGlobalToastConfig());
      return;
    }

    const url = URL.createObjectURL(response);
    const audio = new Audio(url);
    await audio.play();
    setIsCaptchaAudioLoading(false);
  }

  // Validate captcha
  async function handleCaptchaValidateBtn(): Promise<void> {
    if (!captchaInput.trim()) {
      toast("Please enter the characters shown in the captcha image.", getGlobalToastConfig());
      return;
    }

    setIsCaptchaValidating(true);
    const controller = new LoginController();
    const response = await controller.makeGetCaptchaValidateReq(captchaId, captchaInput.trim());

    if (response.status !== ApiStatus.SUCCESS) {
      setIsCaptchaValidating(false);
      toast.error(response.message, getGlobalToastConfig());
      return;
    }

    setIsCaptchaValidated(true);
    setIsCaptchaValidating(false);
    toast.success("Captcha verified successfully!", getGlobalToastConfig());
  }

  // Initial load of captcha for step 1
  useEffect(() => {
    loadCaptcha();
  }, []);

  // When captchaId changes, load its image
  useEffect(() => {
    if (captchaId) {
      loadCaptchaImage();
    }
  }, [captchaId]);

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
      // Load fresh captcha for Step 3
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
                    <Autocomplete<ICountryOption, false, false, true>
                      freeSolo
                      forcePopupIcon={true}
                      options={COUNTRIES_DATA}
                      getOptionLabel={(option) => {
                        if (typeof option === "string") return option;
                        return option.dialCode;
                      }}
                      filterOptions={(options, params) => {
                        const input = params.inputValue.toLowerCase().trim();
                        if (!input) return options;

                        if (input.includes("@")) return [];

                        const matched = options.find((c) => input.startsWith(c.dialCode));
                        if (matched && input.length > matched.dialCode.length) {
                          return [];
                        }

                        return options.filter(
                          (c) =>
                            c.name.toLowerCase().includes(input) ||
                            c.code.toLowerCase().includes(input) ||
                            c.dialCode.includes(input),
                        );
                      }}
                      value={null}
                      inputValue={identifier}
                      onInputChange={(_, newInputValue, reason) => {
                        if (reason === "input" || reason === "clear") {
                          setIdentifier(newInputValue);
                        }
                      }}
                      onChange={(_, value) => {
                        if (!value) {
                          setIdentifier("");
                          return;
                        }
                        if (typeof value === "string") {
                          setIdentifier(value);
                          return;
                        }
                        const current = identifier || "";
                        const matched = COUNTRIES_DATA.find((c) => current.trim().startsWith(c.dialCode));
                        const nationalNumber = matched ? current.trim().slice(matched.dialCode.length) : "";
                        setIdentifier(`${value.dialCode}${nationalNumber}`);
                      }}
                      renderOption={(props, option) => {
                        const { key, ...otherProps } = props;
                        return (
                          <Box
                            component="li"
                            key={option.code}
                            {...otherProps}
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1.5,
                              py: 1,
                              px: 1.5,
                              cursor: "pointer",
                              "&:hover": { bgcolor: "#fff7ed" },
                            }}
                          >
                            <Box
                              component="img"
                              loading="lazy"
                              width={28}
                              height={21}
                              src={option.flag}
                              alt={option.name}
                              sx={{
                                borderRadius: 0.5,
                                objectFit: "cover",
                                boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
                              }}
                            />
                            <Typography variant="body2" sx={{ fontWeight: 600, flex: 1, color: "#1e293b" }}>
                              {option.name}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                color: "warning.dark",
                                fontWeight: 700,
                                fontFamily: "monospace",
                                bgcolor: "#ffedd5",
                                px: 1,
                                py: 0.25,
                                borderRadius: 1,
                              }}
                            >
                              {option.dialCode}
                            </Typography>
                          </Box>
                        );
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          color="warning"
                          label="Registered Email or Phone Number"
                          placeholder="Ex: your-email@codingworks.in or select country for dial code"
                          fullWidth
                          autoFocus
                          required
                          autoComplete="username"
                          helperText="Enter your email or select your country to enter your phone number"
                          slotProps={{
                            input: {
                              ...params.InputProps,
                              startAdornment: (
                                <>
                                  {detectedCountry ? (
                                    <Box
                                      component="img"
                                      src={detectedCountry.flag}
                                      alt={detectedCountry.name}
                                      title={`${detectedCountry.name} (${detectedCountry.dialCode})`}
                                      sx={{
                                        width: 24,
                                        height: 18,
                                        borderRadius: 0.5,
                                        mr: 1,
                                        objectFit: "cover",
                                        boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                                      }}
                                    />
                                  ) : (
                                    <Fab
                                      tabIndex={-1}
                                      color="warning"
                                      variant="extended"
                                      size="small"
                                      sx={{ mr: 1, minHeight: 32, height: 32, width: 32, p: 0 }}
                                    >
                                      <AlternateEmail fontSize="small" />
                                    </Fab>
                                  )}
                                  {params.InputProps.startAdornment}
                                </>
                              ),
                            },
                          }}
                        />
                      )}
                    />
                  </Grid>

                  {/* Captcha section */}
                  {isCaptchaValidated ? (
                    <Grid size={12}>
                      <CaptchaValidated />
                    </Grid>
                  ) : (
                    <>
                      <Grid size={12}>
                        <Box display="flex" alignItems="center" gap={1.5}>
                          <Box flex={1} display="flex" alignItems="center">
                            {isCaptchaLoading ? (
                              <>
                                <CircularProgress size={16} color="warning" />
                                <Typography variant="body2" ml={1}>
                                  Loading captcha…
                                </Typography>
                              </>
                            ) : (
                              <img
                                src={captchaBlobUri}
                                width={180}
                                height={56}
                                alt="Captcha"
                                style={{ display: "block", borderRadius: 4, border: "1px solid #fed7aa" }}
                              />
                            )}
                          </Box>

                          <Fab
                            color="info"
                            size="small"
                            onClick={handleRefCaptcha}
                            disabled={isCaptchaLoading}
                            title="Refresh Captcha"
                          >
                            {isCaptchaLoading ? (
                              <CircularProgress size={16} color="inherit" />
                            ) : (
                              <Replay fontSize="small" />
                            )}
                          </Fab>

                          <Fab
                            color="info"
                            size="small"
                            onClick={handleCaptchaAudioBtn}
                            disabled={isCaptchaAudioLoading || isCaptchaLoading}
                            title="Listen to Captcha"
                          >
                            {isCaptchaAudioLoading ? (
                              <CircularProgress size={16} color="inherit" />
                            ) : (
                              <Headset fontSize="small" />
                            )}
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
                          value={captchaInput}
                          onChange={(e) => setCaptchaInput(e.target.value)}
                          helperText="Enter exactly 6 characters shown in the image."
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

                      <Grid size={12}>
                        <Button
                          variant="contained"
                          color="success"
                          fullWidth
                          onClick={handleCaptchaValidateBtn}
                          disabled={isCaptchaValidating || !captchaInput.trim()}
                          startIcon={
                            isCaptchaValidating ? <CircularProgress size={16} color="inherit" /> : <Verified fontSize="small" />
                          }
                        >
                          Verify Captcha
                        </Button>
                      </Grid>
                    </>
                  )}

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

                  <Grid size={12} display="flex" justifyContent="center" alignItems="center" mt={1}>
                    <Link
                      to={`/${AppStrings.ROUTES.LOGIN}`}
                      className="text-sm text-orange-600 hover:text-orange-700 underline font-semibold flex items-center gap-1"
                    >
                      <ArrowBack fontSize="inherit" /> Back to Sign In
                    </Link>
                  </Grid>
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

                  <Grid size={12} display="flex" justifyContent="center" alignItems="center" mt={1}>
                    <Link
                      to={`/${AppStrings.ROUTES.LOGIN}`}
                      className="text-sm text-orange-600 hover:text-orange-700 underline font-semibold flex items-center gap-1"
                    >
                      <ArrowBack fontSize="inherit" /> Back to Sign In
                    </Link>
                  </Grid>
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
                  {isCaptchaValidated ? (
                    <Grid size={12}>
                      <CaptchaValidated />
                    </Grid>
                  ) : (
                    <>
                      <Grid size={12}>
                        <Box display="flex" alignItems="center" gap={1.5}>
                          <Box flex={1} display="flex" alignItems="center">
                            {isCaptchaLoading ? (
                              <>
                                <CircularProgress size={16} color="warning" />
                                <Typography variant="body2" ml={1}>
                                  Loading captcha…
                                </Typography>
                              </>
                            ) : (
                              <img
                                src={captchaBlobUri}
                                width={180}
                                height={56}
                                alt="Captcha"
                                style={{ display: "block", borderRadius: 4, border: "1px solid #fed7aa" }}
                              />
                            )}
                          </Box>

                          <Fab
                            color="info"
                            size="small"
                            onClick={handleRefCaptcha}
                            disabled={isCaptchaLoading}
                            title="Refresh Captcha"
                          >
                            {isCaptchaLoading ? (
                              <CircularProgress size={16} color="inherit" />
                            ) : (
                              <Replay fontSize="small" />
                            )}
                          </Fab>

                          <Fab
                            color="info"
                            size="small"
                            onClick={handleCaptchaAudioBtn}
                            disabled={isCaptchaAudioLoading || isCaptchaLoading}
                            title="Listen to Captcha"
                          >
                            {isCaptchaAudioLoading ? (
                              <CircularProgress size={16} color="inherit" />
                            ) : (
                              <Headset fontSize="small" />
                            )}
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
                          value={captchaInput}
                          onChange={(e) => setCaptchaInput(e.target.value)}
                          helperText="Enter exactly 6 characters shown in the image."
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

                      <Grid size={12}>
                        <Button
                          variant="contained"
                          color="success"
                          fullWidth
                          onClick={handleCaptchaValidateBtn}
                          disabled={isCaptchaValidating || !captchaInput.trim()}
                          startIcon={
                            isCaptchaValidating ? <CircularProgress size={16} color="inherit" /> : <Verified fontSize="small" />
                          }
                        >
                          Verify Captcha
                        </Button>
                      </Grid>
                    </>
                  )}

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

                  <Grid size={12} display="flex" justifyContent="center" alignItems="center" mt={1}>
                    <Link
                      to={`/${AppStrings.ROUTES.LOGIN}`}
                      className="text-sm text-orange-600 hover:text-orange-700 underline font-semibold flex items-center gap-1"
                    >
                      <ArrowBack fontSize="inherit" /> Back to Sign In
                    </Link>
                  </Grid>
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
