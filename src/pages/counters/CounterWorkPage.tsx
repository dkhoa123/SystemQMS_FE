import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Alert } from "antd";
import styles from "./CounterWorkPage.module.css";
import CounterHeader from "../../components/counters/CounterHeader";
import QueuePanel from "../../components/counters/QueuePanel";
import CallPanel from "../../components/counters/CallPanel";
import { CounterSummary, QueueStats, QueueTicket } from "../../types/counter";
import { getQueueStats } from "../../api/apiBE/queue";
import axios from "axios";
import { getCounterById } from "../../api/apiBE/counters";

export default function CounterWorkPage() {
  const { counterId = "" } = useParams();

  const [counter, setCounter] = useState<
    Pick<CounterSummary, "id" | "name" | "services"> | null
  >(null);
  const [stats, setStats] = useState<QueueStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Số đang được chọn ở bảng bên trái, chờ bấm "Gọi Số" bên phải
  const [selectedTicket, setSelectedTicket] = useState<QueueTicket | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    const parsedCounterId = Number(counterId);
    if (!Number.isSafeInteger(parsedCounterId) || parsedCounterId <= 0) {
      setCounter(null);
      return () => {
        cancelled = true;
      };
    }

    getCounterById(parsedCounterId)
      .then((result) => {
        if (!cancelled) setCounter(result);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCounter(null);
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          setStatsError(
            "Quầy không tồn tại hoặc không thuộc đơn vị của tài khoản hiện tại. Hãy chọn lại quầy từ danh sách.",
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [counterId]);

  useEffect(() => {
    let cancelled = false;
    const parsedCounterId = Number(counterId);

    setStats(null);
    setStatsError(null);
    if (!Number.isSafeInteger(parsedCounterId) || parsedCounterId <= 0) {
      setStatsError("Mã quầy không hợp lệ.");
      return () => {
        cancelled = true;
      };
    }

    getQueueStats(parsedCounterId)
      .then((result) => {
        if (!cancelled) setStats(result);
      })
      .catch((error: unknown) => {
        if (cancelled) return;

        setStatsError(
          axios.isAxiosError(error) && error.response?.status === 404
            ? "Không tìm thấy quầy hoặc quầy không thuộc đơn vị của tài khoản hiện tại. Hãy chọn lại quầy từ danh sách."
            : "Không thể tải thống kê hàng đợi. Vui lòng thử lại.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [counterId, refreshKey]);

  const reload = () => setRefreshKey((k) => k + 1);

  return (
    <div className={styles.page}>
      <CounterHeader title={counter?.name ?? "Quầy dịch vụ"} />

      {statsError && (
        <Alert
          type="error"
          showIcon
          message="Không tải được dữ liệu hàng đợi"
          description={statsError}
          style={{ margin: "8px 24px 0" }}
        />
      )}

      <div className={styles.body}>
        <QueuePanel
          counterId={counterId}
          serviceName={counter?.services[0] ?? ""}
          stats={stats}
          refreshKey={refreshKey}
          selectedId={selectedTicket?.id}
          onSelectTicket={setSelectedTicket}
        />

        <CallPanel
          counterId={counterId}
          waiting={stats?.waiting ?? 0}
          selectedTicket={selectedTicket}
          onClearSelected={() => setSelectedTicket(null)}
          onChanged={reload}
        />
      </div>
    </div>
  );
}
