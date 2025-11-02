import { useState, useEffect, useRef } from "react";
import api from "../utils/api";

// Helper function to create a map
const createPM2Map = (pm2List) => {
  return new Map(pm2List.map((p) => [p.name, p]));
};

// Helper function to merge PM2 data into DB data
const mergeData = (dbSystems, pm2Map) => {
  if (!Array.isArray(dbSystems)) {
    return [];
  }
  return dbSystems.map((sys) => {
    const pm2 = pm2Map.get(sys.pm2_name);

    // FIX: Calculate uptime duration
    let calculatedUptime = 0;
    if (
      pm2 &&
      pm2.pm2_env &&
      pm2.pm2_env.pm_uptime &&
      (pm2.pm2_env.status === "online" || pm2.pm2_env.status === "RUNNING")
    ) {
      // pm_uptime is the timestamp when the process started
      calculatedUptime = Date.now() - pm2.pm2_env.pm_uptime;
    }

    // Extract AXM metrics (if they exist)
    const axm_monitor = pm2?.pm2_env?.axm_monitor || {};

    const http_metric = axm_monitor["HTTP"] || {};
    const active_req_metric = axm_monitor["Active requests"] || {};

    const pm2_data = pm2
      ? {
          status: pm2.pm2_env.status,
          monit: pm2.monit,
          restart_time: pm2.pm2_env.restart_time || 0,
          uptime: calculatedUptime, // Use calculated duration
          // Add new metrics
          active_requests: active_req_metric.value || 0,
          req_per_min: http_metric.value || "0 req/min",
        }
      : {
          status: "STOPPED",

          monit: { cpu: 0, memory: 0 },
          restart_time: sys.pm2?.restart_time || 0, // Keep old restart count if stopped
          uptime: 0,
          // Add new metrics with defaults
          active_requests: 0,
          req_per_min: "0 req/min",
        };
    return { ...sys, pm2: pm2_data };
  });
};

// Helper function to recalculate stats client-side
const recalculateStats = (systemsList) => {
  let totalRunning = 0,
    totalStopped = 0,
    totalErrored = 0,
    totalCpu = 0,
    totalMemory = 0;

  if (!Array.isArray(systemsList)) {
    return {
      total: 0,
      running: 0,
      stopped: 0,
      errored: 0,
      totalCpu: 0,
      totalMemory: 0,
    };
  }

  for (const sys of systemsList) {
    const status = sys.pm2?.status?.toUpperCase() || "UNKNOWN";
    if (status === "RUNNING" || status === "ONLINE") totalRunning++;
    else if (status === "ERRORED" || status === "FAILED") totalErrored++;
    else totalStopped++; // Covers STOPPED, UNKNOWN, etc.

    totalCpu += sys.pm2?.monit?.cpu || 0;
    totalMemory += sys.pm2?.monit?.memory || 0;
  }

  return {
    total: systemsList.length,
    running: totalRunning,
    stopped: totalStopped,
    errored: totalErrored,
    totalCpu: totalCpu,
    totalMemory: totalMemory,
  };
};

export const useDashboard = () => {
  const [systems, setSystems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const ws = useRef(null);
  const isCleaningUp = useRef(false); // Flag to prevent errors on StrictMode unmount

  // 1. Initial Data Fetch
  useEffect(() => {
    const fetchInitialStatus = async () => {
      try {
        setLoading(true);
        setError(null);
        const { data } = await api.get("/dashboard/status");
        if (data.success) {
          setSystems(data.data.systems);
          setStats(data.data.stats); // Set initial stats from backend
        } else {
          throw new Error(data.error || "Failed to fetch status");
        }
      } catch (err) {
        setError(err.response?.data?.error || err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialStatus();
  }, []);

  // 2. WebSocket Connection
  useEffect(() => {
    isCleaningUp.current = false; // Set flag on mount

    // FIX: Standardize WebSocket URL construction to match other hooks
    const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsHost = api.defaults.baseURL.replace(/^(http|https):\/\//, "");
    const wsUrl = `${wsProto}//${wsHost}/logs-stream`; // Backend path

    try {
      ws.current = new WebSocket(wsUrl);
    } catch (err) {
      setError("Failed to establish WebSocket connection.");
      return;
    }

    ws.current.onopen = () => {
      if (isCleaningUp.current) return; // Prevent firing on unmounted component
      setError(null);
      ws.current.send(JSON.stringify({ action: "subscribe_dashboard" }));
    };

    ws.current.onmessage = (event) => {
      if (isCleaningUp.current) return; // Prevent firing on unmounted component

      try {
        const msg = JSON.parse(event.data);

        if (msg.type === "process:list") {
          // Full update from poller
          const pm2Map = createPM2Map(msg.data);

          setSystems((prevSystems) => {
            // We must use the *full* previous system list (from DB)
            // to merge against the new PM2 list.
            const newSystemsList = mergeData(prevSystems, pm2Map);

            // Recalculate stats based on the newly merged list
            const newStats = recalculateStats(newSystemsList);
            setStats(newStats); // Update stats state

            return newSystemsList; // Update systems state
          });
        } else if (msg.type === "process:event") {
          // Instant event update (e.g., 'start', 'stop', 'exit')
          // This updates the *table* row instantly.
          // The aggregate stats will be corrected by the next 'process:list' poll.
          setSystems((prevSystems) => {
            return prevSystems.map((sys) => {
              if (sys.pm2_name === msg.data.name) {
                let newStatus;
                if (msg.data.event === "exit" || msg.data.event === "stop") {
                  newStatus = "STOPPED";
                } else if (
                  msg.data.event === "start" ||
                  msg.data.event === "restart"
                ) {
                  newStatus = "RUNNING"; // PM2 might say 'online'
                } else {
                  newStatus = msg.data.event.toUpperCase();
                }

                return {
                  ...sys,
                  pm2: {
                    ...sys.pm2,
                    status: newStatus,
                    uptime: newStatus === "STOPPED" ? 0 : sys.pm2.uptime,
                    monit:
                      newStatus === "STOPPED"
                        ? { cpu: 0, memory: 0 }
                        : sys.pm2.monit,
                  },
                };
              }
              return sys;
            });
          });
        }
      } catch (e) {
        console.error("Failed to parse dashboard message", e);
      }
    };

    ws.current.onerror = (err) => {
      if (isCleaningUp.current) return; // Prevent firing on unmounted component
      console.error("Dashboard WebSocket Error:", err);
      setError("WebSocket connection error. Real-time updates paused.");
    };

    ws.current.onclose = () => {
      if (isCleaningUp.current) return; // Prevent firing on unmounted component
      // Handle unexpected close
      if (error) return; // Don't override an existing error
      setError("WebSocket connection closed unexpectedly. Real-time updates paused.");
    };

    // Cleanup
    return () => {
      isCleaningUp.current = true; // Set flag on unmount
      if (ws.current) {
        // Detach handlers *before* closing
        ws.current.onopen = null;
        ws.current.onmessage = null;
        ws.current.onerror = null;
        ws.current.onclose = null;
        ws.current.close();
      }
    };
  }, []); // Empty dependency array ensures this runs once

  return { systems, stats, loading, error };
};