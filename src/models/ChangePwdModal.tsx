import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  useTheme,
} from "@mui/material";
import React, { useCallback, useState } from "react";
import PasswordIcon from "@mui/icons-material/Password";
import { Close, Edit } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { IChangePwdProp } from "../interfaces/component_props.interface";
import { IChangePwd } from "../interfaces/models.interface";
import { BtnClick, InputChange } from "../interfaces";
import useAppCss from "../hooks/useAppCss";
import useAppAlert from "../hooks/useAppAlert";
import CWPSAlert from "../components/CWPSAlert";
import ChangePwdForm, { validateChangePwdForm } from "../components/ChangePwdForm";
import { ApiStatus } from "../api";
import LayoutController from "../controllers/layout.controller";
import ModalCloseButton from "../components/styled/ModalCloseButton";
import ModalHeading from "../components/headings/ModalHeading";

function ChangePwdModal({ open, callback }: Readonly<IChangePwdProp>): React.ReactNode {
  const theme = useTheme();
  const [changePwdForm, setChangePwdForm] = useState<IChangePwd>();
  const { AlignItemsCss, FlexCss, JustifyItemsEndCss } = useAppCss();
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const navigate = useNavigate();
  const { alert, handleAlertOnClose, setAlert } = useAppAlert();

  const handleInputOnChange = useCallback((e: InputChange) => {
    const { name, value } = e.target;
    setChangePwdForm((prev) => ({ ...(prev as IChangePwd), [name]: value }));
  }, []);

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
        const response = await controller.makeChangePwdReq({ newPwd, oldPwd });

        if (response.status !== ApiStatus.SUCCESS) throw new Error(response.message);

        await controller.makeLogoutReq();
        callback();
        localStorage.clear();
        await navigate("/auth/login");
      } catch (error: any) {
        const message = error?.message || "Something went wrong while processing your request, please try again!!!";
        setAlert((prev) => ({ ...prev, isOpen: true, message }));
      } finally {
        setIsEditing(false);
      }
    },
    [changePwdForm, callback, navigate, setAlert],
  );

  return (
    <Dialog maxWidth="lg" fullWidth open={open}>
      <Box component="div" className="flex justify-end p-1">
        <ModalCloseButton onClick={callback}>
          <Close fontSize="small" />
        </ModalCloseButton>
      </Box>

      <DialogTitle>
        <ModalHeading Icon={PasswordIcon} text="Change Password" />
      </DialogTitle>

      <DialogContent sx={{ borderTop: `1px solid ${theme.palette.secondary.A100}` }}>
        <CWPSAlert alert={alert} handleAlertOnClose={handleAlertOnClose} />

        <Container maxWidth="md" className="mx-auto my-2">
          <Alert severity="warning" variant="filled" className="flex items-center">
            Your session will be terminated and you'll be loggged out of your account once your password gets changed.
          </Alert>
        </Container>

        <ChangePwdForm
          formData={changePwdForm}
          onInputChange={handleInputOnChange}
          spacing={2}
          dividerMy={2}
          notesMb={0}
          firstFieldMt={2}
        />
      </DialogContent>

      <DialogActions>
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
            Change
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
}

export default React.memo(ChangePwdModal);
