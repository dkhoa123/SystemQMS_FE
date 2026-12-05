import { Review } from "../../types/review";
import { axiosClient } from "./axiosClient";
import { PageResult } from "../../types/common";
export async function getReview(
  page = 1,
  pageSize = 10,
  code = "",
  counter = "",
  startDate = "",
  endDate = "",
): Promise<PageResult<Review>> {
  try {
    const response = await axiosClient.get(`/Review/GetReviews`, {
      params: {
        page,
        pageSize,
        code,
        counter,
        startDate,
        endDate,
      },
    });
    console.log("Response from getReview:", response.data);
    return response.data.data ?? response.data;
  } catch (error) {
    console.error("Error fetching reviews:", error);
    throw error;
  }
}

/** Payload sent by the public review form. Rating values use the form's
 * `bad | normal | good | veryGood` values so the caller can submit its state
 * without coupling this API module to a specific component.
 */
export type ReviewRatingValue = "bad" | "normal" | "good" | "veryGood";

export interface SubmitReviewRequest {
  ticketNumber: string;
  serviceDate: string;
  ratings: {
    processingTime: ReviewRatingValue;
    staffAttitude: ReviewRatingValue;
    facilities: ReviewRatingValue;
    satisfaction: ReviewRatingValue;
  };
}

export interface SubmitReviewResponse {
  message?: string;
}

/** Submit a guest's review form. */
export async function submitReview(
  request: SubmitReviewRequest,
): Promise<SubmitReviewResponse> {
  try {
    const response = await axiosClient.post<
      ApiResponse<SubmitReviewResponse>
    >("/Review/submit", request);
    return unwrapResponse(response.data);
  } catch (error) {
    console.error("Error submitting review:", error);
    throw error;
  }
}

export interface ReviewTemplateOption {
  id: number;
  value: string;
  displayOrder: number;
}

export interface ReviewTemplateQuestion {
  id: number;
  title: string;
  type: "choice" | "text";
  required: boolean;
  allowOther: boolean;
  displayOrder: number;
  options: ReviewTemplateOption[];
}

export interface ReviewTemplate {
  id: number;
  code: string;
  name: string;
  content: string;
  questionCount: number;
  status: string;
  isActive: boolean;
  createdAt: string;
}

export interface ReviewTemplateDetail extends ReviewTemplate {
  questions: ReviewTemplateQuestion[];
}

export interface ReviewTemplatePage {
  page: number;
  pageSize: number;
  total: number;
  items: ReviewTemplate[];
}

export interface SaveReviewTemplateRequest {
  code: string;
  name: string;
  content: string;
  questions: {
    title: string;
    type: "choice" | "text";
    required: boolean;
    allowOther: boolean;
    options: { value: string }[];
  }[];
}

type ApiResponse<T> = T | { data: T };

function unwrapResponse<T extends object>(response: ApiResponse<T>): T {
  return "data" in response ? response.data : response;
}

export async function getReviewTemplates(
  page = 1,
  pageSize = 10,
  keyword = "",
): Promise<ReviewTemplatePage> {
  try {
    const response = await axiosClient.get<ApiResponse<ReviewTemplatePage>>(
      "/Review",
      { params: { page, pageSize, keyword } },
    );
    return unwrapResponse(response.data);
  } catch (error) {
    console.error("Error fetching review templates:", error);
    throw error;
  }
}

export async function getReviewTemplateById(
  id: number,
): Promise<ReviewTemplateDetail> {
  try {
    const response = await axiosClient.get<ApiResponse<ReviewTemplateDetail>>(
      `/Review/${id}`,
    );
    return unwrapResponse(response.data);
  } catch (error) {
    console.error(`Error fetching review template ${id}:`, error);
    throw error;
  }
}

export async function createReviewTemplate(
  request: SaveReviewTemplateRequest,
): Promise<ReviewTemplateDetail> {
  try {
    const response = await axiosClient.post<ApiResponse<ReviewTemplateDetail>>(
      "/Review",
      request,
    );
    return unwrapResponse(response.data);
  } catch (error) {
    console.error("Error creating review template:", error);
    throw error;
  }
}

export async function updateReviewTemplate(
  id: number,
  request: SaveReviewTemplateRequest,
): Promise<ReviewTemplateDetail> {
  try {
    const response = await axiosClient.put<ApiResponse<ReviewTemplateDetail>>(
      `/Review/${id}`,
      request,
    );
    return unwrapResponse(response.data);
  } catch (error) {
    console.error(`Error updating review template ${id}:`, error);
    throw error;
  }
}

export async function deleteReviewTemplate(id: number): Promise<void> {
  try {
    await axiosClient.delete(`/Review/${id}`);
  } catch (error) {
    console.error(`Error deleting review template ${id}:`, error);
    throw error;
  }
}

export async function deleteReviewTemplates(ids: number[]): Promise<void> {
  try {
    await axiosClient.post("/Review/delete-many", { ids });
  } catch (error) {
    console.error("Error deleting review templates:", error);
    throw error;
  }
}
