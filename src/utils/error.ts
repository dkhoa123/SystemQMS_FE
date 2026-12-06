import axios from 'axios';

// Lấy câu báo lỗi của BE ({ message }) nếu có
export function getErrorMessage(error: unknown, fallback = 'Đã có lỗi xảy ra') {
    if (axios.isAxiosError(error)) {
        const msg = error.response?.data?.message;
        if (typeof msg === 'string' && msg) return msg;
    }
    return error instanceof Error ? error.message : fallback;
}