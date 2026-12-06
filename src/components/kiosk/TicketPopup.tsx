import { useEffect, useState } from "react";
import { Modal } from "antd";
import { QRCodeSVG } from "qrcode.react";
import dayjs from "dayjs";
import type { KioskTicket } from "../../types/kiosk";
import styles from "./TicketPopup.module.css";

const AUTO_CLOSE_SECONDS = 30;

interface Props {
  ticket: KioskTicket | null;
  onClose: () => void;
}

export default function TicketPopup({ ticket, onClose }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(AUTO_CLOSE_SECONDS);

  useEffect(() => {
    if (!ticket) return;
    let left = AUTO_CLOSE_SECONDS;
    setSecondsLeft(left);
    const timer = setInterval(() => {
      left -= 1;
      setSecondsLeft(left);
      if (left <= 0) {
        clearInterval(timer);
        onClose();
      }
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket]);

  return (
    <Modal
      open={!!ticket}
      footer={null}
      closable={false}
      centered
      width={420}
      onCancel={onClose}
    >
      {ticket && (
        <div className={styles.wrap}>
          <div className={styles.label}>Số thứ tự của bạn</div>
          <div className={styles.number}>{ticket.ticketNumber}</div>
          <div className={styles.service}>{ticket.serviceName}</div>
          <div className={styles.info}>
            <div>
              Thời gian cấp: {dayjs(ticket.issuedAt).format("HH:mm DD/MM/YYYY")}
            </div>
            <div>
              Hạn sử dụng: {dayjs(ticket.expiresAt).format("HH:mm DD/MM/YYYY")}
            </div>
            {ticket.waitMinutes !== null && (
              <div>Thời gian chờ dự kiến: {ticket.waitMinutes} phút</div>
            )}
          </div>
          <QRCodeSVG value={ticket.qrValue} size={110} />
          <div className={styles.hint}>
            Cửa sổ sẽ tự động đóng trong <b>{secondsLeft}</b> giây
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            Đóng
          </button>
        </div>
      )}
    </Modal>
  );
}
