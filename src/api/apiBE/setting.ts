import { axiosClient } from "./axiosClient";
import type { AudioSetting, SpeechSpeed } from "../../types/setting";

export const BACKEND_ORIGIN = "https://localhost:7058";

const DISPLAY_API_URL = `${BACKEND_ORIGIN}/alta-api/api/configs/display`;
const AUDIO_API_URL = `${BACKEND_ORIGIN}/api/v1/configs/audio`;

export interface DisplayConfigResponse {
  unitName?: string;
  logoUrl?: string;
  backgroundImageUrl?: string;
  bannerText?: string;
  toneColorHex?: string;
}

export interface AudioConfigResponse {
  templateId: number;
  readingSpeed: SpeechSpeed;
}

export interface AudioTemplateResponse {
  id: number;
  name: string;
  description: string;
}

export interface AudioPreviewPayload {
  sampleTicketNumber: string;
  sampleCounterName: string;
  templateId: number;
  readingSpeed: number;
}

export interface AudioPreviewResponse {
  playSequence: string[];
  readingSpeed: number;
}

export async function getDisplayConfig(): Promise<DisplayConfigResponse> {
  const response = await axiosClient.get<DisplayConfigResponse>(DISPLAY_API_URL);
  return response.data;
}

export async function updateDisplayConfig(
  formData: FormData,
): Promise<DisplayConfigResponse> {
  const response = await axiosClient.put<{ data: DisplayConfigResponse }>(
    DISPLAY_API_URL,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return response.data.data;
}

export async function resetDisplayConfigField(fieldName: string): Promise<void> {
  await axiosClient.delete(`${DISPLAY_API_URL}/${fieldName}`);
}

export async function getAudioConfig(): Promise<AudioConfigResponse> {
  const response =
    await axiosClient.get<AudioConfigResponse>(AUDIO_API_URL);
  return response.data;
}

export async function getAudioSetting(): Promise<AudioSetting> {
  const response = await axiosClient.get<AudioSetting>(AUDIO_API_URL);
  return response.data;
}

export async function getAudioTemplates(): Promise<AudioTemplateResponse[]> {
  const response = await axiosClient.get<AudioTemplateResponse[]>(
    `${AUDIO_API_URL}/AudioTemplates`,
  );
  return response.data;
}

export async function updateAudioConfig(
  payload: { templateId: number; readingSpeed: number },
): Promise<void> {
  await axiosClient.put(AUDIO_API_URL, payload);
}

export async function previewAudioConfig(
  payload: AudioPreviewPayload,
): Promise<AudioPreviewResponse> {
  const response = await axiosClient.post<AudioPreviewResponse>(
    `${AUDIO_API_URL}/preview`,
    payload,
  );
  return response.data;
}
