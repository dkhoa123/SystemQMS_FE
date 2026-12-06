import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  RefreshCw,
  QrCode,
  Keyboard,
  CircleHelp,
  Smartphone,
} from "lucide-react";
import { kioskService } from "../../../api/apiBE/kiosks";
import { ROUTES } from "../../../constants/routes";
import type { KioskLoginCode } from "../../../types/kiosk";
import { getKioskDeviceId } from "../../../utils/kioskDevice";
import styles from "./KioskLoginPage.module.css";

type Mode = "qr" | "guide" | "code" | "qrScanned" | "codeEntered";

const GUIDE_STEPS = [
  "Đăng nhập bằng ứng dụng MTC Control trên thiết bị di động.",
  'Phía thiết bị cần kết nối chọn "Đăng nhập thiết bị".',
  "Di chuyển camera đến mã QR trên thiết bị để đăng nhập.",
];

export default function KioskLoginPage() {
  const navigate = useNavigate();
  const [deviceId] = useState(getKioskDeviceId);
  const [mode, setMode] = useState<Mode>("qr");
  const [data, setData] = useState<KioskLoginCode | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isWaiting = mode === "qrScanned" || mode === "codeEntered";
  const showQrLeft = mode === "qr" || mode === "guide";

  const loadCode = async () => {
    if (!deviceId) {
      setError(
        "Chưa cấu hình mã kiosk. Hãy đặt REACT_APP_KIOSK_DEVICE_ID hoặc thêm ?deviceId=<mã thiết bị> vào URL.",
      );
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await kioskService.generateLoginCode(deviceId);
      setData(result);
      setSecondsLeft(result.expiresIn);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tạo được mã đăng nhập");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0 || isWaiting) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, isWaiting]);

  useEffect(() => {
    if (!isWaiting || !data) return;
    const controller = new AbortController();
    kioskService
      .waitForConfirm(deviceId, data.code, controller.signal)
      .then((confirmedDeviceId) => {
        if (controller.signal.aborted) return;
        if (!confirmedDeviceId) {
          setMode("qr");
          void loadCode();
          return;
        }
        try {
          localStorage.setItem("kioskDeviceId", confirmedDeviceId);
        } catch {
          // Bỏ qua nếu trình duyệt chặn localStorage.
        }
        navigate(
          `${ROUTES.KIOSK}?deviceId=${encodeURIComponent(confirmedDeviceId)}`,
        );
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            e instanceof Error
              ? e.message
              : "Không kiểm tra được trạng thái đăng nhập",
          );
        }
      });
    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWaiting, navigate, data, deviceId]);

  const handleCancel = () => {
    setMode(mode === "qrScanned" ? "qr" : "code");
    loadCode();
  };
  const expired = !loading && data !== null && secondsLeft <= 0;
  const percent = data ? (secondsLeft / data.expiresIn) * 100 : 0;

  const renderQr = () => (
    <div className={styles.qrBox}>
      {data && <QRCodeSVG value={data.qrValue} size={170} />}
      {(expired || loading || !data) && (
        <button
          className={styles.qrOverlay}
          onClick={loadCode}
          disabled={loading}
        >
          <RefreshCw size={36} />
          <span className={styles.overlayTitle}>Làm mới QR</span>
          <span className={styles.overlayHint}>Mã QR đã hết hạn</span>
        </button>
      )}
    </div>
  );

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.topBar}>
          <span className={styles.logo}>QMS</span>
          <span className={styles.lang}>VIE</span>
        </div>
        <div className={styles.body}>
          {error && (
            <div
              role="alert"
              style={{
                color: "#b42318",
                padding: "8px 16px",
                textAlign: "center",
              }}
            >
              {error}
            </div>
          )}
          {showQrLeft && (
            <div className={styles.left}>
              {renderQr()}
              {mode === "qr" && (
                <div className={styles.timer}>Hết hạn sau: {secondsLeft}s</div>
              )}
            </div>
          )}
          {mode === "qr" && (
            <div className={styles.right}>
              <h2 className={styles.title}>Quét mã QR đăng nhập</h2>
              <p className={styles.desc}>
                Sử dụng chức năng quét mã đăng nhập thiết bị trên app{" "}
                <b className={styles.highlight}>MTC Control</b> để kết nối.
              </p>
              <button
                className={styles.linkBtn}
                onClick={() => setMode("guide")}
              >
                <CircleHelp size={14} /> Hướng dẫn quét
              </button>
              <button
                className={styles.outlineBtn}
                onClick={() => setMode("code")}
              >
                <Keyboard size={14} /> Nhập mã đăng nhập
              </button>
            </div>
          )}
          {mode === "guide" && (
            <div className={styles.right}>
              <h2 className={styles.title}>Quét mã QR đăng nhập</h2>
              <ul className={styles.steps}>
                {GUIDE_STEPS.map((text, i) => (
                  <li key={text} className={styles.step}>
                    <span className={styles.stepLabel}>Bước {i + 1}</span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
              <button
                className={styles.outlineBtn}
                onClick={() => setMode("code")}
              >
                <Keyboard size={14} /> Nhập mã đăng nhập
              </button>
            </div>
          )}
          {mode === "code" && (
            <div className={styles.codeWrap}>
              <div className={styles.codeLeft}>
                <div className={styles.codeBox}>{data?.code ?? "------"}</div>
                <div className={styles.progress}>
                  <div
                    className={styles.progressBar}
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <button
                  className={styles.outlineBtnFull}
                  onClick={loadCode}
                  disabled={loading}
                >
                  <RefreshCw size={14} /> Làm mới
                </button>
              </div>
              <div className={styles.right}>
                <h2 className={styles.title}>Nhập mã đăng nhập</h2>
                <p className={styles.desc}>
                  Lấy mã đăng nhập của thiết bị từ app{" "}
                  <b className={styles.highlight}>MTC Control</b> để kết nối.
                </p>
                <button
                  className={styles.outlineBtn}
                  onClick={() => setMode("qr")}
                >
                  <QrCode size={14} /> Quét mã QR
                </button>
              </div>
            </div>
          )}
          {isWaiting && (
            <div className={styles.waiting}>
              <div className={styles.phoneCircle}>
                <Smartphone size={72} />
              </div>
              <div className={styles.right}>
                <h2 className={styles.title}>
                  {mode === "qrScanned"
                    ? "Quét mã QR đăng nhập"
                    : "Nhập mã đăng nhập"}
                </h2>
                <p className={styles.desc}>
                  {mode === "qrScanned"
                    ? "Quét mã đăng nhập thành công."
                    : "Nhập mã đăng nhập thành công."}{" "}
                  Vui lòng chọn "Đăng nhập" trên thông báo xác nhận của{" "}
                  <b className={styles.highlight}>MTC Control</b>.
                </p>
                <button className={styles.outlineBtn} onClick={handleCancel}>
                  Hủy bỏ
                </button>
              </div>
            </div>
          )}
        </div>
        {!isWaiting && (
          <button
            className={styles.demoBtn}
            onClick={() =>
              setMode(mode === "code" ? "codeEntered" : "qrScanned")
            }
            disabled={!data || expired}
          >
            {mode === "code"
              ? "Tôi đã nhập mã trên app"
              : "Tôi đã quét QR trên app"}
          </button>
        )}
        <div className={styles.footer}>Powered by Alta Software</div>
      </div>
    </div>
  );
}
