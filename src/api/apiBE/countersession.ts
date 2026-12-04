import axios from "axios";
import type { QueueTicket } from "../../types/counter";
import { axiosClient } from "./axiosClient";

export async function finishTickets(
  counterId: string,
  tickets: QueueTicket[],
  result: "DONE" | "ABSENT",
): Promise<{ completedTickets: QueueTicket[]; failures: string[] }> {
  const sessionResponse = await axiosClient.get<{
    currentUserId: number | null;
  }>(`/counters/${counterId}/session`);
  const userId = sessionResponse.data.currentUserId;
  if (!userId) {
    throw new Error("Quầy chưa có nhân viên mở phiên trực.");
  }

  const action = result === "DONE" ? "complete" : "skip";
  const completedTickets: QueueTicket[] = [];
  const failures: string[] = [];

  for (const ticket of tickets) {
    try {
      await axiosClient.post(
        `/counters/${counterId}/tickets/${encodeURIComponent(ticket.id)}/${action}`,
        null,
        { params: { userId } },
      );
      completedTickets.push(ticket);
    } catch (error) {
      const apiMessage = axios.isAxiosError(error)
        ? error.response?.data?.message
        : error instanceof Error
          ? error.message
          : undefined;
      failures.push(
        `${ticket.number}: ${apiMessage ?? "không thể cập nhật trạng thái"}`,
      );
    }
  }

  return { completedTickets, failures };
}
