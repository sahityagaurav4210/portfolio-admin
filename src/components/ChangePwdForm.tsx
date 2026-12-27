import { Box, Divider, Fab, TextField } from "@mui/material";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { Grid } from "@mui/system";
import { memo, ReactNode, useMemo, useState } from "react";
import { BtnClick, InputChange } from "../interfaces";
import { IChangePwd } from "../interfaces/models.interface";
import useAppCss from "../hooks/useAppCss";
import Notes from "./Notes";

export const CHANGE_PWD_NOTES = [
  "All fields marked with asterisk are mandatory to fill.",
  "Password must be atleast 8 characters long.",
  "Password must contain atleast one captial, one small, one digit and one special character.",
  "Only @,$,! and % special characters are allowed.",
];

export function validateChangePwdForm(form?: IChangePwd): string | null {
  if (!form) {
    return "Please fill-up the form completely and correctly!!!";
  }
  if (form.newPwd !== form.cnfNewPwd) {
    return "Your password do not match, please correct it!!!";
  }
  return null;
}

interface IChangePwdFormProps {
  formData?: IChangePwd;
  onInputChange: (e: InputChange) => void;
  spacing?: number;
  dividerMy?: number;
  notesMb?: number;
  firstFieldMt?: number;
}

function ChangePwdForm({
  formData,
  onInputChange,
  spacing = 2,
  dividerMy = 2,
  notesMb = 0,
  firstFieldMt = 0,
}: Readonly<IChangePwdFormProps>): ReactNode {
  const { RequiredFieldCss } = useAppCss();
  const [isVisible, setIsVisible] = useState(false);
  const [isNewPwdVisible, setIsNewPwdVisible] = useState(false);
  const [isCnfPwdVisible, setIsCnfPwdVisible] = useState(false);
  const notes = useMemo(() => CHANGE_PWD_NOTES, []);

  const fields = [
    {
      label: "Current Password",
      name: "oldPwd" as const,
      value: formData?.oldPwd || "",
      helperText: "Please enter your current password, i.e., the one which you've used during the sign-in process.",
      visible: isVisible,
      toggle: (e: BtnClick) => {
        e.preventDefault();
        setIsVisible((prev) => !prev);
      },
      autoFocus: true,
      mt: firstFieldMt,
    },
    {
      label: "New Password",
      name: "newPwd" as const,
      value: formData?.newPwd || "",
      helperText: "Please enter your new password. It should match the criteria given below.",
      visible: isNewPwdVisible,
      toggle: (e: BtnClick) => {
        e.preventDefault();
        setIsNewPwdVisible((prev) => !prev);
      },
      autoFocus: false,
      mt: 0,
    },
    {
      label: "Confirm Password",
      name: "cnfNewPwd" as const,
      value: formData?.cnfNewPwd || "",
      helperText: "Please re-enter your new password. It should match with your new password.",
      visible: isCnfPwdVisible,
      toggle: (e: BtnClick) => {
        e.preventDefault();
        setIsCnfPwdVisible((prev) => !prev);
      },
      autoFocus: false,
      mt: 0,
    },
  ];

  return (
    <>
      <Grid container spacing={spacing}>
        {fields.map((field) => (
          <Grid key={field.name} size={12} mt={field.mt}>
            <TextField
              label={field.label}
              type={field.visible ? "text" : "password"}
              inputMode="text"
              autoFocus={field.autoFocus}
              required
              fullWidth
              sx={RequiredFieldCss}
              helperText={field.helperText}
              name={field.name}
              value={field.value}
              onChange={onInputChange}
              slotProps={{
                input: {
                  endAdornment: (
                    <Fab color="warning" variant="extended" size="small" onClick={field.toggle}>
                      {field.visible ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </Fab>
                  ),
                },
              }}
            />
          </Grid>
        ))}
      </Grid>

      <Divider sx={{ my: dividerMy }} />

      <Box component="div" sx={{ mb: notesMb }}>
        <Notes notes={notes} />
      </Box>
    </>
  );
}

export default memo(ChangePwdForm);
