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
