import axios from "axios";
import type {
  KioskCounterOption,
  KioskLoginCode,
  KioskRatingBody,
  KioskService,
  KioskTicket,
} from "../../types/kiosk";
import { getErrorMessage } from "../../utils/error";

const CODE_LIFETIME = 60;

// TODO: BE đang bắt buộc counterId và userId khi cấp số (đáng lẽ BE tự chọn quầy).
// Tạm dùng quầy và người dùng đang thử, gỡ đi khi BE sửa.
const TEMP_COUNTER_ID = 5;
const TEMP_USER_ID = 4;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const randomCode = () => String(Math.floor(100000 + Math.random() * 900000));

async function request<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

// ===== Kiểu dữ liệu BE trả về =====
interface ServiceKioskDto {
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

const MOCK_COUNTERS: KioskCounterOption[] = [
  { value: 1, label: "Quầy 1" },
  { value: 2, label: "Quầy 2" },
  { value: 3, label: "Quầy 3" },
];

const toKioskService = (d: ServiceKioskDto): KioskService => {
  const last = d.lastSTT ?? d.LastSTT ?? "";
  return {
    id: Number(String(d.serviceId).replace(/\D/g, "")),
    name: d.serviceName,
    currentTicket: last && last !== "Chưa có" ? last : null,
    // Chỉ cho bấm khi trong giờ làm việc và có quầy đang mở
    isOpen: !d.isDisabled && !d.isBlurred,
  };
};

export const kioskService = {
  // TODO: luồng thật của BE là CMS tạo mã (POST /api/Device/generate-code/{deviceId}),
  // rồi nhập deviceId + mã vào Kiosk. Tạm giữ bản giả cho màn QR hiện tại.
  async generateLoginCode(): Promise<KioskLoginCode> {
    await delay(300);
    const code = randomCode();
    return {
      code,
      qrValue: `qms-kiosk://login?code=${code}`,
      expiresIn: CODE_LIFETIME,
    };
  },

  // TODO: BE chưa có API chờ xác nhận ghép nối
  async waitForConfirm(): Promise<string> {
    await delay(3000);
    return "KSK-001";
  },

  // Đăng nhập thiết bị bằng deviceId + mã 6 số (POST /api/Device/login)
  async loginDevice(
    deviceId: string,
    code: string,
  ): Promise<DeviceLoginResult> {
    return request(async () => {
      const res = await axios.post<DeviceLoginResult>("/api/Device/login", {
        deviceId,
        code,
      });
      return res.data;
    });
  },

  // CMS dùng để tạo mã đăng nhập cho một thiết bị (POST /api/Device/generate-code/{deviceId})
  async generateCodeForDevice(deviceId: string): Promise<string> {
    return request(async () => {
      const res = await axios.post<{ message: string; code: string }>(
        `/api/Device/generate-code/${encodeURIComponent(deviceId)}`,
      );
      return res.data.code;
    });
  },

  // Danh sách dịch vụ gắn với thiết bị Kiosk
  async getServices(kioskDeviceId: string): Promise<KioskService[]> {
    return request(async () => {
      const res = await axios.get<ServiceKioskDto[]>(
        `/api/Kiosk/${encodeURIComponent(kioskDeviceId)}`,
      );
      return res.data.map(toKioskService);
    });
  },

  // Bấm dịch vụ để lấy số
  async createTicket(serviceId: number): Promise<KioskTicket> {
    return request(async () => {
      const res = await axios.post<TicketReceiptDto>(
        `/api/Kiosk/ticket/${serviceId}`,
        null,
        { params: { counterId: TEMP_COUNTER_ID, userId: TEMP_USER_ID } },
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

  // TODO: BE chưa có API đánh giá, giữ bản giả
  async getCounterOptions(): Promise<KioskCounterOption[]> {
    await delay(200);
    return MOCK_COUNTERS;
  },

  async submitRating(_body: KioskRatingBody): Promise<void> {
    await delay(500);
  },
};
