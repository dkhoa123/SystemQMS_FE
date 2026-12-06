import { useEffect, useState } from "react";
import {
  HubConnectionBuilder,
  HubConnectionState,
} from "@microsoft/signalr";
import { axiosClient } from "../api/apiBE/axiosClient";

export function useTicketChanged(): number {
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const apiUrl = new URL(
      axiosClient.defaults.baseURL ?? "/api",
      window.location.origin,
    );
    apiUrl.pathname = `${apiUrl.pathname
      .replace(/\/api\/?$/i, "")
      .replace(/\/$/, "")}/hubs/qms`;
    apiUrl.search = "";

    let stopped = false;
    let reconnectTimer: number | undefined;
    const connection = new HubConnectionBuilder()
      .withUrl(apiUrl.toString())
      .withAutomaticReconnect()
      .build();

    const onTicketChanged = () => setRefreshKey((current) => current + 1);
    const scheduleReconnect = () => {
      if (stopped || reconnectTimer !== undefined) return;
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = undefined;
        void startConnection();
      }, 5000);
    };

    const startConnection = async () => {
      if (stopped || connection.state !== HubConnectionState.Disconnected)
        return;
      try {
        await connection.start();
      } catch (error) {
        console.error("SignalR connection failed:", error);
        scheduleReconnect();
      }
    };

    connection.on("TicketChanged", onTicketChanged);
    connection.onclose(scheduleReconnect);
    void startConnection();

    return () => {
      stopped = true;
      if (reconnectTimer !== undefined) {
        window.clearTimeout(reconnectTimer);
      }
      connection.off("TicketChanged", onTicketChanged);
      void connection.stop();
    };
  }, []);

  return refreshKey;
}
