import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  Paper,
  Grid,
  CircularProgress,
  Alert,
  Stack,
  Chip,
  Tooltip,
} from "@mui/material";
import {
  FiTerminal,
  FiGitPullRequest,
  FiAlertCircle,
  FiArchive,
  FiPlayCircle,
  FiStopCircle,
  FiRefreshCw,
  FiTrash2,
  FiKey,
} from "react-icons/fi"; // Import FiKey
import ImportGitModal from "../../components/modals/ImportGitModal";
import ImportZipModal from "../../components/modals/ImportZipModal";
import api from "../../utils/api";
import { StatusChip } from "../../components/subsystems/StatusChip";
import { formatBytes } from "../../utils/formatBytes";
import { useApplicationGitStatus } from "../../hooks/useApplicationGitStatus";

// Helper function to format uptime (from ms)
const formatUptime = (ms) => {
  if (!ms || ms === 0) return "0s";
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  let str = "";
  if (days > 0) str += `${days}d `;
  if (hours > 0) str += `${hours}h `;
  if (minutes > 0) str += `${minutes}m `;
  if (seconds > 0 || str === "") str += `${seconds}s`;
  return str.trim();
};

function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isGitModalOpen, setIsGitModalOpen] = useState(false);
  const [isZipModalOpen, setIsZipModalOpen] = useState(false);
  const [pullLoading, setPullLoading] = useState(false);
  const [stashLoading, setStashLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  // 'start', 'stop', 'restart'

  // Git Status Hook
  const {
    status: gitStatus,
    loading: gitLoading,
    error: gitError,
    setError: setGitError,
    handlePull,
    handleStash,
    fetchStatus: fetchGitStatus,
  } = useApplicationGitStatus(id);

  const fetchApplication = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // The backend endpoint /applications/:id is now populated with subsystems
      const { data } = await api.get(`/applications/${id}`);

      if (data.success && data.data) {
        setApplication(data.data); // data.data includes the 'subsystems' array
      } else {
        setError(data.error || "Aplicação não encontrada.");
      }
    } catch (err) {
      setError(
        err.response?.data?.error || err.message || "Erro ao buscar dados."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchApplication();
  }, [id, fetchApplication]);

  const handleImportSuccess = () => {
    setIsGitModalOpen(false);
    setIsZipModalOpen(false);
    fetchApplication(); // Refresh the data
    fetchGitStatus();
  };

  const handlePullClick = async () => {
    setPullLoading(true);
    setError(null);
    // Clear page error
    setGitError(null); // Clear git error
    try {
      const { data } = await handlePull();
      // Call the hook's pull function
      if (data.success) {
        alert(
          `Pull executado com sucesso! Alterações: ${data.data.pullResult.summary.changes} arquivos.`
        );
        fetchApplication(); // Refresh application data
        fetchGitStatus();
      } else {
        throw new Error(data.error || "Falha no Pull");
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setPullLoading(false);
    }
  };

  const handleStashClick = async () => {
    if (
      !window.confirm(
        "Tem certeza que deseja descartar TODAS as alterações locais (staged, unstaged e untracked) neste workspace? Esta ação não pode ser desfeita."
      )
    ) {
      return;
    }
    setStashLoading(true);
    setError(null);
    setGitError(null);
    try {
      const { data } = await handleStash();
      // From hook
      if (data.success) {
        alert(data.data.message || "Alterações descartadas com sucesso.");
        fetchGitStatus(); // Refresh git status
      } else {
        throw new Error(data.error || "Falha ao descartar alterações.");
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setStashLoading(false);
    }
  };

  // --- NOVO: Handler para controles em massa da aplicação ---
  const handleControlAllApp = async (action) => {
    setActionLoading(action);
    setError(null);
    const actionMap = {
      start: "start-all",
      stop: "stop-all",
      restart: "restart-all",
    };
    try {
      await api.post(`/applications/${id}/control/${actionMap[action]}`);
      // O backend irá executar a ação.
      // A UI de status (dentro dos cards) será atualizada pelo polling
      // que já existe no `ApplicationService.getAll` (backend) e `fetchApplication` (frontend).
      // Vamos forçar um refresh para ver a mudança mais rápido.
      setTimeout(fetchApplication, 1500);
      // Aguarda 1.5s para o PM2 atualizar
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          `Falha ao executar ${action} em todos.`
      );
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error && !application) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        {error}
      </Alert>
    );
  }

  if (!application) {
    return null;
  }

  const hasDeployedSubsystems = application.subsystems?.some(
    (s) => s.last_deploy
  );

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 4,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            {application.name}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {application.description}
          </Typography>
        </Box>
        <Stack direction="row" spacing={2} flexWrap="wrap" gap={1}>
          <Button
            variant="contained"
            size="large"
            onClick={() => setIsGitModalOpen(true)}
          >
            Importar de Git
          </Button>
          <Button
            variant="outlined"
            size="large"
            onClick={() => setIsZipModalOpen(true)}
          >
            Importar de .ZIP
          </Button>

          {/* Git Status / Actions */}
          {gitLoading && !gitStatus && (
            <Button
              variant="contained"
              size="large"
              disabled
              startIcon={<CircularProgress size={20} color="inherit" />}
            >
              Verificando Git...
            </Button>
          )}

          {gitStatus && gitStatus.isRepo && (
            <>
              {!gitStatus.isClean && (
                <Tooltip
                  title={`Descarta todas as alterações locais (staged, unstaged e untracked) e reseta o workspace para HEAD.
 Arquivos: ${gitStatus.files?.join(", ")}`}
                >
                  <span>
                    <Button
                      variant="contained"
                      size="large"
                      onClick={handleStashClick}
                      startIcon={
                        stashLoading ? (
                          <CircularProgress size={20} color="inherit" />
                        ) : (
                          <FiTrash2 />
                        )
                      }
                      disabled={stashLoading}
                      color="error"
                    >
                      {stashLoading ? "Descartando..." : "Descartar Alterações"}
                    </Button>
                  </span>
                </Tooltip>
              )}

              {gitStatus.isClean && gitStatus.behind > 0 && (
                <Tooltip title={`Branch: ${gitStatus.current}`}>
                  <span>
                    <Button
                      variant="contained"
                      size="large"
                      onClick={handlePullClick}
                      startIcon={
                        pullLoading ? (
                          <CircularProgress size={20} color="inherit" />
                        ) : (
                          <FiGitPullRequest />
                        )
                      }
                      disabled={pullLoading}
                      color="success"
                    >
                      {pullLoading
                        ? "Puxando..."
                        : `Puxar ${gitStatus.behind} Alterações`}
                    </Button>
                  </span>
                </Tooltip>
              )}

              {gitStatus.isClean && gitStatus.behind === 0 && (
                <Tooltip title={`Branch: ${gitStatus.current}`}>
                  <span>
                    <Button
                      variant="contained"
                      size="large"
                      disabled
                      startIcon={<FiGitPullRequest />}
                      color="primary"
                    >
                      Atualizado
                    </Button>
                  </span>
                </Tooltip>
              )}
            </>
          )}

          {/* Botão de Env Centralizado */}
          <Button
            variant="outlined"
            size="large"
            onClick={() => navigate(`/applications/${id}/env`)}
            startIcon={<FiKey />}
            disabled={
              !application.subsystems || application.subsystems.length === 0
            }
          >
            Gerenciar Env
          </Button>

          <Button
            variant="outlined"
            size="large"
            onClick={() => navigate(`/applications/${id}/logs`)}
            startIcon={<FiTerminal />}
            disabled={
              !application.subsystems || application.subsystems.length === 0
            }
          >
            Visualizar Logs
          </Button>
        </Stack>
      </Box>

      {/* Page-level Errors (e.g., from Pull) */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Git-specific Errors */}

      {gitError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setGitError(null)}
        >
          {gitError}
        </Alert>
      )}

      {/* Git Status Alert (Non-clean) */}
      {gitStatus && gitStatus.isRepo && !gitStatus.isClean && (
        <Alert severity="warning" icon={<FiAlertCircle />} sx={{ mb: 2 }}>
          O workspace local possui alterações não commitadas. Descarte as
          alterações para limpá-lo antes de puxar.
        </Alert>
      )}

      {/* --- NOVOS Botões de Controle --- */}
      <Paper sx={{ p: 2, borderRadius: 3, mb: 3 }} variant="outlined">
        <Stack direction="row" spacing={2} alignItems="center">
          <Typography variant="body1" fontWeight={600}>
            Controles da Aplicação:
          </Typography>
          <Button
            variant="contained"
            color="success"
            startIcon={
              actionLoading === "start" ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                <FiPlayCircle />
              )
            }
            disabled={!!actionLoading || !hasDeployedSubsystems}
            onClick={() => handleControlAllApp("start")}
          >
            Iniciar Todos
          </Button>
          <Button
            variant="contained"
            color="error"
            startIcon={
              actionLoading === "stop" ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                <FiStopCircle />
              )
            }
            disabled={!!actionLoading || !hasDeployedSubsystems}
            onClick={() => handleControlAllApp("stop")}
          >
            Parar Todos
          </Button>
          <Button
            variant="outlined"
            color="primary"
            startIcon={
              actionLoading === "restart" ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                <FiRefreshCw />
              )
            }
            disabled={!!actionLoading || !hasDeployedSubsystems}
            onClick={() => handleControlAllApp("restart")}
          >
            Reiniciar Todos
          </Button>
        </Stack>
        {!hasDeployedSubsystems && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ mt: 1, display: "block" }}
          >
            Controles desabilitados pois nenhum sub-sistema teve o deploy
            executado.
          </Typography>
        )}
      </Paper>
      {/* --- FIM Botões de Controle --- */}

      <Typography
        variant="h5"
        fontWeight={600}
        gutterBottom
        sx={{ mt: 4, mb: 2 }}
      >
        Sub-sistemas
      </Typography>
      <Grid container spacing={3}>
        {application.subsystems && application.subsystems.length > 0 ? (
          application.subsystems.map((sub) => (
            <Grid item xs={12} md={6} lg={4} key={sub._id}>
              <Paper
                sx={{
                  p: 3,
                  borderRadius: 3,
                  height: "100%",
                  cursor: "pointer",
                  "&:hover": { boxShadow: 3 },
                  display: "flex",
                  flexDirection: "column",
                }}
                onClick={() => navigate(`/subsystems/${sub._id}`)}
                elevation={1}
              >
                <Stack spacing={2} sx={{ flexGrow: 1 }}>
                  {/* Top Part */}
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography
                      variant="h6"
                      fontWeight={600}
                      noWrap
                      title={sub.name}
                    >
                      {sub.name}
                    </Typography>
                    <StatusChip status={sub.pm2?.status} />
                  </Box>

                  {/* Info Chips */}
                  <Stack direction="row" spacing={1}>
                    <Chip
                      label={sub.sub_system_type}
                      color={
                        sub.sub_system_type === "BACKEND"
                          ? "primary"
                          : "secondary"
                      }
                      size="small"
                      sx={{ fontWeight: 500 }}
                    />
                    <Chip
                      label={`Porta: ${sub.assigned_port}`}
                      color="default"
                      size="small"
                    />
                  </Stack>

                  {/* Metrics Grid */}
                  <Grid container spacing={1.5} sx={{ mt: 1 }}>
                    <Grid item xs={6}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                      >
                        CPU
                      </Typography>

                      <Typography variant="body1" fontWeight={500}>
                        {sub.pm2?.monit?.cpu || 0} %
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                      >
                        Memória
                      </Typography>

                      <Typography variant="body1" fontWeight={500}>
                        {formatBytes(sub.pm2?.monit?.memory || 0)}
                      </Typography>
                    </Grid>

                    <Grid item xs={6}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                      >
                        Uptime
                      </Typography>
                      <Typography variant="body1" fontWeight={500}>
                        {formatUptime(sub.pm2?.uptime || 0)}
                      </Typography>
                    </Grid>

                    <Grid item xs={6}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                      >
                        Restarts
                      </Typography>
                      <Typography variant="body1" fontWeight={500}>
                        {sub.pm2?.restart_time || 0}
                      </Typography>
                    </Grid>
                  </Grid>
                </Stack>

                {/* Bottom Part */}
                <Box sx={{ pt: 2, mt: "auto" }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mt: 1, wordBreak: "break-all" }}
                  >
                    PM2 Name: {sub.pm2_name}
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          ))
        ) : (
          <Grid item xs={12}>
            <Paper
              sx={{ p: 4, borderRadius: 3, textAlign: "center" }}
              variant="outlined"
            >
              <Typography color="text.secondary">
                Nenhum sub-sistema importado ainda.
              </Typography>
            </Paper>
          </Grid>
        )}
      </Grid>

      <ImportGitModal
        open={isGitModalOpen}
        onClose={() => setIsGitModalOpen(false)}
        applicationId={id}
        onImportSuccess={handleImportSuccess}
      />

      <ImportZipModal
        open={isZipModalOpen}
        onClose={() => setIsZipModalOpen(false)}
        applicationId={id}
        onImportSuccess={handleImportSuccess}
      />
    </Box>
  );
}

export default ApplicationDetailPage;
