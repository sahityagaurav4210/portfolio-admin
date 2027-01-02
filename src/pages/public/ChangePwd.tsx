import React, { useCallback, useEffect, useState } from "react";
import { Box, Button, CircularProgress, Container, Paper } from "@mui/material";
import { Edit } from "@mui/icons-material";
import PasswordIcon from "@mui/icons-material/Password";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import useAppCss from "../../hooks/useAppCss";
import { IChangePwd } from "../../interfaces/models.interface";
import { BtnClick, InputChange } from "../../interfaces";
import useAppAlert from "../../hooks/useAppAlert";
import CWPSAlert from "../../components/CWPSAlert";
import ChangePwdForm, { validateChangePwdForm } from "../../components/ChangePwdForm";
import { ApiStatus } from "../../api";
import LayoutController from "../../controllers/layout.controller";
import Footer from "../../views/Footer";
import ModalHeading from "../../components/headings/ModalHeading";
import InvalidChangePwdReq from "../../views/InvalidChangePwdReq";
import { getGlobalToastConfig } from "../../configs/toasts.config";
import VerifyingRequest from "../../views/VerifyingRequest";

function ChangePwd(): React.ReactNode {
  const [changePwdForm, setChangePwdForm] = useState<IChangePwd>();
  const { AlignItemsCss, FlexCss, JustifyItemsEndCss } = useAppCss();
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const navigate = useNavigate();
  const [queryParams] = useSearchParams();
  const [isXuidValid, setIsXuidValid] = useState<boolean>(true);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const { alert, handleAlertOnClose, setAlert } = useAppAlert();

  const handleInputOnChange = useCallback((e: InputChange) => {
    const { name, value } = e.target;
    setChangePwdForm((prev) => ({ ...(prev as IChangePwd), [name]: value }));
  }, []);

  async function verifyXuidToken() {
    const xuid = queryParams.get("xuid");
    const xuidAuthorizer = queryParams.get("authorizer");
    const controller = new LayoutController();

    if (!xuid || !xuidAuthorizer) {
      setIsXuidValid(false);
      return;
    }

    try {
      const response = await controller.makeGetVerifyXuidTokenReq(xuid, xuidAuthorizer);

      if (response.status !== ApiStatus.SUCCESS) throw new Error(response.message);
      setIsXuidValid(true);
    } catch (error: any) {
      setAlert((prev) => ({
        ...prev,
        isOpen: true,
        message: error?.message || "Something went wrong while processing your request, please try again!!!",
      }));
      setIsXuidValid(false);
    } finally {
      setIsVerifying(false);
    }
  }

  const handleChangePwdButton = useCallback(
    async function (e: BtnClick) {
      e.preventDefault();
      setIsEditing(true);

      const validationError = validateChangePwdForm(changePwdForm);
      if (validationError) {
        setAlert((prev) => ({ ...prev, isOpen: true, message: validationError }));
        setIsEditing(false);
        return;
      }

      try {
        const controller = new LayoutController();
        const { newPwd, oldPwd } = changePwdForm as IChangePwd;
        const payload = { newPwd, oldPwd, token: queryParams.get("xuid") as string };
        const response = await controller.makePublicChangePwdReq(payload);

        if (response.status !== ApiStatus.SUCCESS) throw new Error(response.message);

        toast.success("Your password has been changed successfully!!!", getGlobalToastConfig());
        await navigate("/auth/login");
      } catch (error: any) {
        const message = error?.message || "Something went wrong while processing your request, please try again!!!";
        setAlert((prev) => ({ ...prev, isOpen: true, message }));
      } finally {
        setIsEditing(false);
      }
    },
    [changePwdForm, navigate, queryParams, setAlert],
  );

  useEffect(() => {
    setIsVerifying(true);
    verifyXuidToken();
  }, []);

  if (!queryParams.get("xuid") || !isXuidValid) {
    return (
      <Box className="flex flex-col justify-between min-h-screen w-full">
        <InvalidChangePwdReq />
        <Footer />
      </Box>
    );
  }

  if (isVerifying) {
    return (
      <Box component="div" className="flex flex-col justify-between min-h-screen w-full">
        <VerifyingRequest />
        <Footer />
      </Box>
    );
  }

  return (
    <Box className="flex flex-col justify-between min-h-screen w-full">
      <Paper variant="elevation" elevation={3} component="div" className="mx-2 md:mx-auto my-4 border border-slate-400">
        <Container maxWidth="xl" className="my-10 flex-grow">
          <Box mb={4}>
            <ModalHeading Icon={PasswordIcon} text="Change Password" />
          </Box>

          <CWPSAlert alert={alert} handleAlertOnClose={handleAlertOnClose} />

          <ChangePwdForm
            formData={changePwdForm}
            onInputChange={handleInputOnChange}
            spacing={3}
            dividerMy={4}
            notesMb={4}
            firstFieldMt={0}
          />

          <Box component="div" sx={{ ...FlexCss, ...AlignItemsCss, ...JustifyItemsEndCss }}>
            <Button
              disabled={
                isEditing ||
                changePwdForm?.cnfNewPwd !== changePwdForm?.newPwd ||
                !changePwdForm?.cnfNewPwd ||
                !changePwdForm.newPwd
              }
              onClick={handleChangePwdButton}
              startIcon={isEditing ? <CircularProgress size={16} color="secondary" /> : <Edit fontSize="small" />}
              variant="contained"
              color="success"
              sx={{ color: "white" }}
            >
              Change Password
            </Button>
          </Box>
        </Container>
      </Paper>

      <Footer />
    </Box>
  );
}

export default React.memo(ChangePwd);
