import { memo, ReactNode, useMemo } from "react";
import { Autocomplete, Box, Fab, TextField, Typography } from "@mui/material";
import { SvgIconComponent } from "@mui/icons-material";
import { COUNTRIES_DATA, ICountryOption } from "../data/countries.data";

interface ICountryPhoneAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  type?: string;
  placeholder: string;
  helperText: string;
  id: string;
  FallbackIcon: SvgIconComponent;
  skipEmailDetection?: boolean;
  autoFocus?: boolean;
}

function CountryPhoneAutocomplete({
  value,
  onChange,
  label,
  type = "tel",
  placeholder,
  helperText,
  id,
  FallbackIcon,
  skipEmailDetection = false,
  autoFocus = true,
}: Readonly<ICountryPhoneAutocompleteProps>): ReactNode {
  const detectedCountry = useMemo(() => {
    if (!value || (skipEmailDetection && value.includes("@"))) return null;
    const trimmed = value.trim();
    return COUNTRIES_DATA.find((c) => trimmed.startsWith(c.dialCode)) || null;
  }, [value, skipEmailDetection]);

  return (
    <Autocomplete<ICountryOption, false, false, true>
      freeSolo
      forcePopupIcon
      options={COUNTRIES_DATA}
      getOptionLabel={(option) => {
        if (typeof option === "string") return option;
        return `${option.name} (${option.dialCode})`;
      }}
      filterOptions={(options, { inputValue }) => {
        const search = inputValue.trim().toLowerCase();
        if (!search) return options;
        return options.filter(
          (opt) => opt.name.toLowerCase().includes(search) || opt.dialCode.toLowerCase().includes(search),
        );
      }}
      inputValue={value}
      onInputChange={(_event, newInputValue, reason) => {
        if (reason === "input" || reason === "clear") {
          onChange(newInputValue);
        }
      }}
      onChange={(_event, selectedValue) => {
        if (!selectedValue) {
          onChange("");
          return;
        }
        if (typeof selectedValue === "string") {
          onChange(selectedValue);
          return;
        }
        const matched = COUNTRIES_DATA.find((c) => value.trim().startsWith(c.dialCode));
        const nationalNumber = matched ? value.trim().slice(matched.dialCode.length) : "";
        onChange(`${selectedValue.dialCode}${nationalNumber}`);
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
          label={label}
          type={type}
          placeholder={placeholder}
          fullWidth
          autoFocus={autoFocus}
          autoComplete="off"
          helperText={helperText}
          id={id}
          inputMode={type === "tel" ? "tel" : "text"}
          color="warning"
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
                      <FallbackIcon fontSize="small" />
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
  );
}

export default memo(CountryPhoneAutocomplete);
