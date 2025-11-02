import { useState } from "react";
import {
  Paper,
  Typography,
  Stack,
  Select,
  MenuItem,
  TextField,
  Button,
  Tooltip,
  IconButton,
  InputAdornment,
  FormControl,
  InputLabel,
  Snackbar,
  Alert,
  CircularProgress,
} from "@mui/material";
import { FiKey, FiCopy, FiRefreshCw } from "react-icons/fi";

export const SecretGeneratorCard = ({ generateSecret }) => {
  const [type, setType] = useState("hex");
  const [length, setLength] = useState(32); // Byte length
  const [generated, setGenerated] = useState("");
  const [loading, setLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setGenerated("");
    try {
      const secret = await generateSecret(type, length);
      if (secret) {
        setGenerated(secret);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!generated) return;
    navigator.clipboard.writeText(generated);
    setCopySuccess(true);
  };

  const handleCloseSnackbar = () => {
    setCopySuccess(false);
  };

  return (
    <Paper sx={{ p: 2, borderRadius: 3 }} variant="outlined">
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
        <FiKey size={20} />
        <Typography variant="h6" fontWeight={600}>
          Gerador de Secrets
        </Typography>
      </Stack>

      <Stack spacing={2}>
        <FormControl fullWidth variant="filled">
          <InputLabel id="secret-type-label">Tipo</InputLabel>
          <Select
            labelId="secret-type-label"
            value={type}
            onChange={(e) => setType(e.target.value)}
            label="Tipo"
          >
            <MenuItem value="hex">Hexadecimal (Padrão)</MenuItem>
            <MenuItem value="base64">Base64</MenuItem>
          </Select>
        </FormControl>

        <TextField
          label="Tamanho (em bytes)"
          type="number"
          variant="filled"
          value={length}
          onChange={(e) => setLength(parseInt(e.target.value, 10) || 16)}
          helperText={`Gera ${length * 2} chars (Hex) ou ~${Math.ceil(
            length * 1.33
          )} chars (Base64)`}
          InputProps={{
            inputProps: {
              min: 16,
              max: 128,
            },
          }}
        />

        <Button
          variant="contained"
          onClick={handleGenerate}
          disabled={loading}
          startIcon={
            loading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              <FiRefreshCw />
            )
          }
        >
          {loading ? "Gerando..." : "Gerar"}
        </Button>

        {generated && (
          <TextField
            label="Secret Gerada"
            variant="filled"
            value={generated}
            multiline
            InputProps={{
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <Tooltip title="Copiar Secret">
                    <IconButton onClick={handleCopy}>
                      <FiCopy size={16} />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
          />
        )}
      </Stack>

      <Snackbar
        open={copySuccess}
        autoHideDuration={2000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity="success"
          sx={{ width: "100%" }}
        >
          Secret copiada para a área de transferência!
        </Alert>
      </Snackbar>
    </Paper>
  );
};
