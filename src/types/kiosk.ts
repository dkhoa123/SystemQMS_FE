export interface KioskLoginCode {
    code: string;
    qrValue: string;
    expiresIn: number;
}

export interface KioskService {
    id: number;
    name: string;
    currentTicket: string | null; // STT đang gọi hiện tại
    isOpen: boolean;              // false = "Quầy tạm đóng"
    image?: string;
}

export interface KioskDisplayConfig {
    unitName: string;
    bannerText: string;
}

export interface KioskTicket {
    ticketNumber: string;
    serviceName: string;
    issuedAt: string;
    expiresAt: string;
    waitMinutes: number | null;
    qrValue: string;
}

export interface KioskRatingBody {
    deviceId: string;
    ticketNumber: string;
    counterId: number;
    scores: Record<string, number>; // key tiêu chí -> 1..4
    comment: string;
}

export interface KioskCounterOption {
    value: number;
    label: string;
}

