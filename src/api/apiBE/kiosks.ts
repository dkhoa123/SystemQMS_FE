import { axiosClient } from "../apiBE/axiosClient";
import type {
  KioskLoginCode,
  KioskCounterOption,
  KioskDisplayConfig,
  KioskRatingBody,
  KioskService,
  KioskTicket,
} from "../../types/kiosk";
import { getErrorMessage } from "../../utils/error";

async function request<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

// ===== Kiểu dữ liệu BE trả về =====
interface ServiceKioskDto {
  id: number;
  serviceId: string;
  serviceName: string;
  statusActive: string;
  isDisabled: boolean; // ngoài giờ làm việc
  isBlurred: boolean; // trong giờ nhưng chưa có quầy mở
  lastSTT?: string; // số cấp gần nhất, "Chưa có" nếu chưa cấp
  LastSTT?: string;
  lastMinutes: number;
}

interface TicketReceiptDto {
  ticketNumber: string;
  serviceName: string;
  issuanceTime: string;
  expiryTime: string;
  waitMinute: number | null;
  qrCodeData: string;
}

interface DeviceLoginResult {
  deviceId: string;
  deviceName: string;
  sessionToken: string;
  sessionExpiresAt: string;
}

const toKioskService = (d: ServiceKioskDto): KioskService => {
  const last = d.lastSTT ?? d.LastSTT ?? "";
  return {
    id: d.id,
    name: d.serviceName,
    currentTicket: last && last !== "Chưa có" ? last : null,
    // Chỉ cho bấm khi trong giờ làm việc và có quầy đang mở
    isOpen: !d.isDisabled && !d.isBlurred,
  };
};

export const kioskService = {
  async generateLoginCode(deviceId: string): Promise<KioskLoginCode> {
    return request(async () => {
      const res = await axiosClient.post<KioskLoginCode>("/Kiosk/login-code", {
        deviceId,
      });
      return res.data;
    });
  },

  async waitForConfirm(
    deviceId: string,
    code: string,
    signal: AbortSignal,
  ): Promise<string | null> {
    while (!signal.aborted) {
      try {
        const status = await request(async () => {
          const res = await axiosClient.get<
            | {
                confirmed?: boolean;
                expired?: boolean;
              }
            | unknown[]
            | string
            | null
          >("/Kiosk/login-status", {
            params: { deviceId, code },
            signal,
          });
          return res.data;
        });
        if (status === null || status === undefined) return deviceId;
        if (Array.isArray(status)) {
          if (status.length === 0) return deviceId;
          throw new Error(
            "API trạng thái đăng nhập trả về dữ liệu không hợp lệ",
          );
        }
        if (typeof status === "string") {
          if (!status.trim()) return deviceId;
          throw new Error(
            "API trạng thái đăng nhập trả về dữ liệu không hợp lệ",
          );
        }
        if (Object.keys(status).length === 0 || status.confirmed === true)
          return deviceId;
        if (status.expired === true) return null;
      } catch (error) {
        if (signal.aborted) return null;
        throw error;
      }

      await new Promise<void>((resolve) => {
        const onAbort = () => {
          window.clearTimeout(timeout);
          resolve();
        };
        const timeout = window.setTimeout(() => {
          signal.removeEventListener("abort", onAbort);
          resolve();
        }, 2000);
        signal.addEventListener("abort", onAbort, { once: true });
      });
    }
    return null;
  },

  // Đăng nhập thiết bị bằng deviceId + mã 6 số (POST /api/Device/login)
  async loginDevice(
    deviceId: string,
    code: string,
  ): Promise<DeviceLoginResult> {
    return request(async () => {
      const res = await axiosClient.post<DeviceLoginResult>("/Device/login", {
        deviceId,
        code,
      });
      return res.data;
    });
  },

  // CMS dùng để tạo mã đăng nhập cho một thiết bị (POST /api/Device/generate-code/{deviceId})
  async generateCodeForDevice(deviceId: string): Promise<string> {
    return request(async () => {
      const res = await axiosClient.post<{ message: string; code: string }>(
        `/Device/generate-code/${encodeURIComponent(deviceId)}`,
      );
      return res.data.code;
    });
  },

  // Danh sách dịch vụ gắn với thiết bị Kiosk
  async getServices(kioskDeviceId: string): Promise<KioskService[]> {
    return request(async () => {
      const res = await axiosClient.get<ServiceKioskDto[]>(
        `/Kiosk/${encodeURIComponent(kioskDeviceId)}`,
      );
      return res.data.map(toKioskService);
    });
  },

  async getDisplayConfig(kioskDeviceId: string): Promise<KioskDisplayConfig> {
    return request(async () => {
      const res = await axiosClient.get<KioskDisplayConfig>(
        `/Kiosk/display-config/${encodeURIComponent(kioskDeviceId)}`,
      );
      return res.data;
    });
  },

  // Bấm dịch vụ để lấy số
  async createTicket(
    serviceId: number,
    kioskDeviceId: string,
  ): Promise<KioskTicket> {
    return request(async () => {
      const res = await axiosClient.post<TicketReceiptDto>(
        `/Kiosk/ticket/${serviceId}`,
        null,
        { params: { kioskDeviceId } },
      );
      const t = res.data;
      return {
        ticketNumber: t.ticketNumber,
        serviceName: t.serviceName,
        issuedAt: t.issuanceTime,
        expiresAt: t.expiryTime,
        waitMinutes: t.waitMinute,
        qrValue: t.qrCodeData,
      };
    });
  },

  async getCounterOptions(deviceId: string): Promise<KioskCounterOption[]> {
    return request(async () => {
      const res = await axiosClient.get<KioskCounterOption[]>(
        `/Kiosk/counters/${encodeURIComponent(deviceId)}`,
      );
      return res.data;
    });
  },

  async submitRating(body: KioskRatingBody): Promise<void> {
    await request(async () => {
      await axiosClient.post("/api/Kiosk/rating", {
        deviceId: body.deviceId,
        ticketNumber: body.ticketNumber,
        counterId: body.counterId,
        time: body.scores.time,
        attitude: body.scores.attitude,
        facility: body.scores.facility,
        satisfaction: body.scores.satisfaction,
        comment: body.comment,
      });
    });
  },
};
