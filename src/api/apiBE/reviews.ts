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
