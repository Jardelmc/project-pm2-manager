import { useState } from "react";
import {
  Box,
  Button,
  Typography,
  Modal,
  CircularProgress,
  Alert,
  List,
  ListItem,
  Checkbox,
  ListItemText,
  ListItemButton,
  Paper,
  Stack,
  ListItemIcon,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from "@mui/material";
import { FiUpload } from "react-icons/fi";
import api from "../../utils/api";

const modalStyle = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: { xs: "90%", sm: 700 },
  bgcolor: "background.paper",
  borderRadius: 3,
  boxShadow: 24,
  p: 4,
  maxHeight: "90vh",
  display: "flex",
  flexDirection: "column",
};

function ImportZipModal({ open, onClose, applicationId, onImportSuccess }) {
  const [step, setStep] = useState("form"); // 'form' | 'list'
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [analysisResults, setAnalysisResults] = useState([]);
  const [tempPath, setTempPath] = useState("");
  // { [path]: { selected: true, type: 'BACKEND', port: '9797' } }
  const [selectedSystems, setSelectedSystems] = useState({});

  const resetStateAndClose = () => {
    setStep("form");
    setFile(null);
    setIsLoading(false);
    setError(null);
    setAnalysisResults([]);
    setTempPath("");
    setSelectedSystems({});
    onClose();
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Por favor, selecione um arquivo .zip.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const { data } = await api.post("/import/analyze-zip", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (!data.success || !data.data) {
        throw new Error(data.error || "Failed to analyze");
      }

      setAnalysisResults(data.data.results);
      setTempPath(data.data.tempPath); // API returns this

      const initialSelected = {};
      data.data.results.forEach((item) => {
        const hasBuild = item.packageJsonContent?.scripts?.build;
        const hasStart =
          item.packageJsonContent?.scripts?.start ||
          item.packageJsonContent?.main;
        const defaultType = hasBuild && !hasStart ? "FRONTEND" : "BACKEND";

        initialSelected[item.path] = {
          selected: true,
          type: defaultType,
          port: item.detected_port || "",
        };
      });
      setSelectedSystems(initialSelected);
      setStep("list");
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Falha ao analisar arquivo .zip."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = async () => {
    setIsLoading(true);
    setError(null);

    let validationError = null;
    const systemsToImport = analysisResults
      .filter((item) => selectedSystems[item.path]?.selected)
      .map((item) => {
        const systemConfig = selectedSystems[item.path];

        if (!systemConfig.type) {
          validationError = `Sistema '${item.name}' requer um tipo (BACKEND/FRONTEND).`;
        }
        if (!systemConfig.port || isNaN(parseInt(systemConfig.port, 10))) {
          validationError = `Sistema '${item.name}' requer uma Porta numérica válida.`;
        }

        return {
          name: item.name,
          repo_path: item.path,
          source_url: file.name, // Use the zip file name as the source URL
          import_type: "ZIP",
          sub_system_type: systemConfig.type,
          assigned_port: parseInt(systemConfig.port, 10),
        };
      });

    if (validationError) {
      setError(validationError);
      setIsLoading(false);
      return;
    }

    if (systemsToImport.length === 0) {
      setError("Selecione ao menos um sub-sistema para importar.");
      setIsLoading(false);
      return;
    }

    const payload = {
      applicationId: applicationId,
      systems: systemsToImport,
      tempPath: tempPath, // Send the tempPath to the backend
    };

    try {
      await api.post("/subsystems/bulk-create", payload);
      onImportSuccess(); // Call success callback
      resetStateAndClose(); // Close modal
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Falha ao importar sistemas."
      );
      setIsLoading(false);
    }
  };

  const handleToggleCheckbox = (path) => {
    setSelectedSystems((prev) => ({
      ...prev,
      [path]: {
        ...prev[path],
        selected: !prev[path].selected,
      },
    }));
  };

  const handleSystemChange = (path, field, value) => {
    setSelectedSystems((prev) => ({
      ...prev,
      [path]: {
        ...prev[path],
        [field]: value,
      },
    }));
  };

  const selectedCount = Object.values(selectedSystems).filter(
    (s) => s.selected
  ).length;

  return (
    <Modal open={open} onClose={resetStateAndClose}>
      <Box sx={modalStyle}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Importar de Arquivo .ZIP
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2, flexShrink: 0 }}>
            {error}
          </Alert>
        )}

        {step === "form" && (
          <Box
            component="form"
            onSubmit={handleAnalyze}
            sx={{ display: "flex", flexDirection: "column", gap: 3, mt: 2 }}
          >
            <Stack spacing={2} alignItems="center">
              <Button
                component="label"
                variant="outlined"
                size="large"
                fullWidth
                startIcon={<FiUpload />}
                disabled={isLoading}
              >
                Selecionar Arquivo .ZIP
                <input
                  type="file"
                  accept=".zip,application/zip,application/x-zip-compressed"
                  hidden
                  onChange={handleFileChange}
                />
              </Button>
              {file && (
                <Typography variant="body2" color="text.secondary">
                  Arquivo: <strong>{file.name}</strong>
                </Typography>
              )}
            </Stack>

            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={isLoading || !file}
            >
              {isLoading ? (
                <CircularProgress size={26} color="inherit" />
              ) : (
                "Analisar Arquivo"
              )}
            </Button>
          </Box>
        )}

        {step === "list" && (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              flexGrow: 1,
              minHeight: 0,
            }}
          >
            <Typography variant="body1" sx={{ mb: 2, flexShrink: 0 }}>
              Selecione os sub-sistemas (package.json) encontrados para
              importar:
            </Typography>
            <Paper
              variant="outlined"
              sx={{ flexGrow: 1, overflowY: "auto", mb: 2 }}
            >
              <List dense>
                {analysisResults.map((item) => (
                  <ListItem
                    key={item.path}
                    disablePadding
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                    }}
                  >
                    <ListItemButton
                      onClick={() => handleToggleCheckbox(item.path)}
                      dense
                      sx={{ width: "100%" }}
                    >
                      <ListItemIcon sx={{ minWidth: 40 }}>
                        <Checkbox
                          edge="start"
                          checked={!!selectedSystems[item.path]?.selected}
                          tabIndex={-1}
                          disableRipple
                        />
                      </ListItemIcon>
                      <ListItemText
                        primary={item.name}
                        secondary={
                          item.path === "." ? "Raiz do repositório" : item.path
                        }
                      />
                    </ListItemButton>

                    {selectedSystems[item.path]?.selected && (
                      <Stack
                        direction="row"
                        spacing={2}
                        sx={{ pl: 9, pr: 2, pb: 2, pt: 1, width: "100%" }}
                      >
                        <FormControl size="small" fullWidth>
                          <InputLabel>Tipo</InputLabel>
                          <Select
                            value={selectedSystems[item.path].type}
                            label="Tipo"
                            onChange={(e) =>
                              handleSystemChange(
                                item.path,
                                "type",
                                e.target.value
                              )
                            }
                          >
                            <MenuItem value="BACKEND">
                              BACKEND (Servidor Node)
                            </MenuItem>
                            <MenuItem value="FRONTEND">
                              FRONTEND (Estático/Build)
                            </MenuItem>
                          </Select>
                        </FormControl>
                        <TextField
                          label="Porta"
                          size="small"
                          type="number"
                          required
                          value={selectedSystems[item.path].port}
                          onChange={(e) =>
                            handleSystemChange(
                              item.path,
                              "port",
                              e.target.value
                            )
                          }
                          error={
                            !selectedSystems[item.path].port ||
                            isNaN(parseInt(selectedSystems[item.path].port, 10))
                          }
                          helperText={
                            !selectedSystems[item.path].port
                              ? "Obrigatório"
                              : ""
                          }
                        />
                      </Stack>
                    )}
                  </ListItem>
                ))}
              </List>
            </Paper>
            <Button
              variant="contained"
              size="large"
              onClick={handleImport}
              disabled={isLoading || selectedCount === 0}
              sx={{ width: "100%", flexShrink: 0 }}
            >
              {isLoading ? (
                <CircularProgress size={26} color="inherit" />
              ) : (
                `Importar ${selectedCount} Sistema(s)`
              )}
            </Button>
          </Box>
        )}
      </Box>
    </Modal>
  );
}

export default ImportZipModal;
