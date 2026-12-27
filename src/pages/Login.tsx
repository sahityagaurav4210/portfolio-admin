import {
  Box,
  Button,
  CircularProgress,
  Divider,
  Fab,
  Grid2 as Grid,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { ReactNode, useEffect, useState } from "react";
import FormTermsAndCondition from "../components/FormTermsAndCondition";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { ILoginModel } from "../interfaces/models.interface";
import { getGlobalToastConfig } from "../configs/toasts.config";
import { AppPatterns } from "../constants";
import { AppStrings } from "../i18n";
import { LoginController } from "../controllers/login.controller";
import { ApiStatus } from "../api";
import { BtnClick } from "../interfaces";
import { LockOpen, LockReset, Phone, Verified, Visibility } from "@mui/icons-material";
import useCaptcha from "../hooks/useCaptcha";
import CaptchaSection from "../components/CaptchaSection";
import CountryPhoneAutocomplete from "../components/CountryPhoneAutocomplete";

function Login(): ReactNode {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [loginFrmData, setLoginFrmData] = useState<ILoginModel>({
    phone: "",
    password: "",
    captcha: "",
  });
  const [frmLoading, setFrmLoading] = useState<boolean>(false);
  const [inputType, setInputType] = useState<string>("password");
  const navigate = useNavigate();
  const loginStatus = Boolean(localStorage.getItem("login_status"));

  const {
    captchaId,
    captchaBlobUri,
    captchaInput,
    setCaptchaInput,
    isCaptchaLoading,
    isCaptchaAudioLoading,
    isCaptchaValidating,
    isCaptchaValidated,
    handleRefCaptcha,
    handleCaptchaAudioBtn,
    handleCaptchaValidateBtn,
  } = useCaptcha({ autoLoad: !loginStatus });

  useEffect(() => {
    if (loginStatus) {
      navigate("/");
    }
  }, [loginStatus, navigate]);

  async function handleLogin(event: React.MouseEvent<HTMLButtonElement, MouseEvent>): Promise<void> {
    event.preventDefault();
    const rawPhone = loginFrmData?.phone || "";
    const cleanedPhone = rawPhone.replace(/\s+/g, "");
    const { password } = loginFrmData || {};

    if (!cleanedPhone || !password) {
      toast.warning(AppStrings.LOGIN.ERR_MSGS.FIELD_REQ, getGlobalToastConfig());
      return;
    }

    if (!AppPatterns.phone.test(cleanedPhone)) {
      toast.warning(AppStrings.LOGIN.ERR_MSGS.INV_PHONE, getGlobalToastConfig());
      return;
    }
    if (!AppPatterns.pwd.test(password)) {
      toast.warning(AppStrings.LOGIN.ERR_MSGS.INV_PWD, getGlobalToastConfig());
      return;
    }

    setFrmLoading(true);

    const controller = new LoginController();
    const payload = { phone: cleanedPhone, password: loginFrmData.password, captchaId };
    const reply = await controller.makePostLoginReq("authentication/login", payload);

    setFrmLoading(false);

    if (reply.status === ApiStatus.SUCCESS) {
      toast.success(reply.message, getGlobalToastConfig());
      navigate("/");
    } else {
      toast.error(reply.message, getGlobalToastConfig());
    }
  }

  function handlePwdClick(event: BtnClick) {
    event.preventDefault();
    if (inputType === "password") setInputType("text");
    else setInputType("password");
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        bgcolor: "#f1f5f9",
      }}
    >
      {/* ── Left panel: logo background ── */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          flex: { md: 1, lg: 1.2 },
          minHeight: "100vh",
          position: "relative",
          backgroundImage: "url('/login-bg.png')",
          backgroundSize: "cover",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "cover",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          "&::before": {
            content: '""',
            position: "absolute",
            inset: 0,
            background: "linear-gradient(160deg, rgba(15,23,42,0.45) 0%, rgba(15,23,42,0.78) 100%)",
          },
        }}
      >
        <Box sx={{ position: "relative", zIndex: 1, textAlign: "center", px: 3 }}>
          <Box
            component="img"
            src="/logo.jpeg"
            alt="Logo"
            sx={{
              width: 110,
              height: 110,
              borderRadius: "50%",
              objectFit: "cover",
              border: "3px solid",
              borderColor: "warning.main",
              boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
              mb: 2.5,
              mx: "auto",
              display: "block",
            }}
          />
          <Typography variant="h2" fontWeight={900} color="white" mb={1}>
            Portfolio Builder
          </Typography>
          <Typography variant="subtitle1" fontWeight={500} color="white" sx={{ opacity: 0.85 }}>
            Powered by Coding Works
          </Typography>
        </Box>
      </Box>

      {/* ── Right panel: form ── */}
      <Box
        sx={{
          width: { xs: "100%", md: "45%", lg: "38%", xl: "32%" },
          minWidth: { md: 360 },
          flexShrink: 0,
          display: "flex",
          alignItems: { xs: "flex-start", md: "center" },
          justifyContent: "center",
          minHeight: { xs: "auto", md: "100vh" },
          py: { xs: 5, md: 4 },
          px: { xs: 2.5, sm: 4, md: 4 },
          bgcolor: "white",
          boxShadow: { md: "-6px 0 32px rgba(0,0,0,0.07)" },
          overflowY: "auto",
        }}
      >
        <Box sx={{ width: "100%" }}>
          {/* Mobile: circular logo avatar */}
          <Box sx={{ display: { xs: "flex", md: "none" }, justifyContent: "center", mb: 3 }}>
            <Box
              component="img"
              src="/logo.jpeg"
              alt="Logo"
              sx={{
                width: 90,
                height: 90,
                borderRadius: "50%",
                objectFit: "cover",
                border: "3px solid",
                borderColor: "warning.main",
                boxShadow: "0 4px 20px rgba(0,0,0,0.13)",
              }}
            />
          </Box>

          {/* Headings */}
          <Typography variant={isMobile ? "h5" : "h4"} fontWeight={800} color="warning.main" mb={0.5}>
            Welcome back
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3.5}>
            Sign in to your admin account to continue.
          </Typography>

          {/* Form */}
          <Grid container spacing={2}>
            {/* Phone */}
            <Grid size={12}>
              <CountryPhoneAutocomplete
                value={loginFrmData?.phone || ""}
                onChange={(val) => setLoginFrmData((prev) => ({ ...prev, phone: val }))}
                label="Phone Number"
                type="tel"
                placeholder="Ex: +919646560135"
                helperText="Include your country code or select country to enter dial code"
                id="phone"
                FallbackIcon={Phone}
              />
            </Grid>

            {/* Password */}
            <Grid size={12}>
              <TextField
                color="warning"
                label="Password"
                type={inputType}
                fullWidth
                autoComplete="off"
                placeholder="Ex: Abc!123"
                helperText="Min. one capital, one small, one digit, one special character."
                id="password"
                value={loginFrmData?.password}
                onChange={(e) => setLoginFrmData((prev) => ({ ...prev, password: e.target.value }))}
                slotProps={{
                  input: {
                    endAdornment: (
                      <Fab color="warning" variant="extended" size="small" onClick={handlePwdClick}>
                        <Visibility fontSize="small" />
                      </Fab>
                    ),
                  },
                }}
              />
            </Grid>

            {/* Captcha section */}
            <CaptchaSection
              captchaBlobUri={captchaBlobUri}
              captchaInput={captchaInput}
              onCaptchaInputChange={setCaptchaInput}
              isCaptchaLoading={isCaptchaLoading}
              isCaptchaAudioLoading={isCaptchaAudioLoading}
              isCaptchaValidating={isCaptchaValidating}
              isCaptchaValidated={isCaptchaValidated}
              onRefreshCaptcha={handleRefCaptcha}
              onPlayCaptchaAudio={handleCaptchaAudioBtn}
              onValidateCaptcha={handleCaptchaValidateBtn}
              showVerifyButton={false}
              helperText="Exactly 6 alphanumeric characters."
            />

            {/* Forgot password */}
            <Grid size={12} display="flex" justifyContent="flex-end" alignItems="center" gap={0.5}>
              <LockReset fontSize="small" color="warning" />
              <Link to="/auth/forgot-pwd" className="text-sm text-orange-500 underline underline-offset-2 font-semibold">
                Forgot password?
              </Link>
            </Grid>

            {/* Action buttons */}
            <Grid size={12} display="flex" columnGap={1.5}>
              {!isCaptchaValidated && (
                <Button
                  variant="contained"
                  onClick={handleCaptchaValidateBtn}
                  startIcon={isCaptchaValidating ? <CircularProgress size={16} /> : <Verified fontSize="small" />}
                  disabled={isCaptchaValidated || isCaptchaValidating}
                  fullWidth
                  color="success"
                >
                  Not a robot
                </Button>
              )}

              <Button
                variant="contained"
                onClick={handleLogin}
                startIcon={frmLoading ? <CircularProgress size={16} /> : <LockOpen fontSize="small" />}
                disabled={frmLoading}
                fullWidth
                autoFocus={isCaptchaValidated}
                color="warning"
              >
                Sign In
              </Button>
            </Grid>

            <Grid size={12}>
              <Divider />
            </Grid>

            <FormTermsAndCondition />
          </Grid>
        </Box>
      </Box>
    </Box>
  );
}

export default Login;
