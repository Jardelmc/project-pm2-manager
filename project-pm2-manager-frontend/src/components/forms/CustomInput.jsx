import { FormControl, InputLabel, FilledInput, FormHelperText } from '@mui/material'

function CustomInput({ label, error, helperText, ...props }) {
  return (
    <FormControl variant="filled" fullWidth error={error}>
      <InputLabel>{label}</InputLabel>
      <FilledInput {...props} />
      {helperText && <FormHelperText>{helperText}</FormHelperText>}
    </FormControl>
  )
}

export default CustomInput