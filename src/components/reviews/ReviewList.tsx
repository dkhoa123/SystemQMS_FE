import { useState, useEffect } from "react";
import {
  Table,
  Input,
  Select,
  DatePicker,
  Tooltip,
  Modal,
  Pagination,
  Radio,
  Button,
  message,
} from "antd";
import {
  SearchOutlined,
  CalendarOutlined,
  InfoCircleOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs, { Dayjs } from "dayjs";

import styles from "./ReviewList.module.css";
import { getReview, submitReview } from "../../api/apiBE/reviews";
import type { Review } from "../../types/review";

const { RangePicker } = DatePicker;

interface ReviewItem {
  key: number;
  code: string;
  counter: string;
  time: string;
  content: string;
}

const ReviewList = () => {
  // Dữ liệu từ Backend
  const [data, setData] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc
  const [searchText, setSearchText] = useState("");
  const [counter, setCounter] = useState("all");
  const [dateRange, setDateRange] = useState<
    [Dayjs | null, Dayjs | null] | null
  >(null);

  // Phân trang
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  // Chi tiết
  const [detail, setDetail] = useState<ReviewItem | null>(null);

  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const [openReviewForm, setOpenReviewForm] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [ticketNumber, setTicketNumber] = useState("");
  const [serviceDate, setServiceDate] = useState<Dayjs | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [ratings, setRatings] = useState<Record<string, string>>({
    "Thời gian xử lý": "normal",
    "Thái độ nhân viên": "normal",
    "Vật chất trang thiết bị": "normal",
    "Mức độ hài lòng của bạn": "normal",
  });

  // Gọi API lấy danh sách đánh giá
  useEffect(() => {
    let isMounted = true;

    const fetchReviews = async () => {
      try {
        setLoading(true);

        const result = await getReview(
          page,
          pageSize,
          searchText.trim(),
          counter === "all" ? "" : counter,
          dateRange?.[0] ? dateRange[0].format("YYYY-MM-DD") : "",
          dateRange?.[1] ? dateRange[1].format("YYYY-MM-DD") : "",
        );

        if (!isMounted) return;

        const reviews = result.items ?? [];

        const mappedData: ReviewItem[] = reviews.map((item: Review) => ({
          key: item.id,
          code: item.code,
          counter: item.counter,
          time: dayjs(item.reviewTime).isValid()
            ? dayjs(item.reviewTime).format("HH:mm - DD/MM/YYYY")
            : item.reviewTime,
          content: item.content || "-",
        }));

        setData(mappedData);
        setTotal(result.total ?? 0);
        setSelectedRowKeys([]);
      } catch (error) {
        console.error("Lỗi lấy danh sách đánh giá:", error);
        message.error("Không thể tải danh sách đánh giá");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchReviews();

    return () => {
      isMounted = false;
    };
  }, [page, pageSize, searchText, counter, dateRange, refreshKey]);

  // Đổi bộ lọc thì quay về trang 1
  const handleSearch = (value: string) => {
    setSearchText(value);
    setPage(1);
  };

  const handleCounterChange = (value: string) => {
    setCounter(value);
    setPage(1);
  };

  const handleDateChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    setDateRange(dates);
    setPage(1);
  };

  // Columns
  const columns: ColumnsType<ReviewItem> = [
    {
      title: "STT đánh giá",
      dataIndex: "code",
      width: "22%",
    },
    {
      title: "Quầy dịch vụ",
      dataIndex: "counter",
      width: "22%",
    },
    {
      title: "Thời gian đánh giá",
      dataIndex: "time",
      width: "22%",
    },
    {
      title: "Nội dung",
      dataIndex: "content",
      width: "22%",
      ellipsis: true,
    },
    {
      title: "Hành động",
      key: "action",
      width: "12%",
      align: "center",
      render: (_, record) => (
        <Tooltip title="Xem chi tiết">
          <InfoCircleOutlined
            className={styles.actionIcon}
            onClick={() => setDetail(record)}
          />
        </Tooltip>
      ),
    },
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (keys: React.Key[]) => setSelectedRowKeys(keys),
  };

  const ratingQuestions = [
    "Thời gian xử lý",
    "Thái độ nhân viên",
    "Vật chất trang thiết bị",
    "Mức độ hài lòng của bạn",
  ];

  const ratingOptions = [
    { label: "Tệ", value: "bad" },
    { label: "Bình thường", value: "normal" },
    { label: "Tốt", value: "good" },
    { label: "Rất tốt", value: "veryGood" },
  ];

  const handleRatingChange = (question: string, value: string) => {
    setRatings((prev) => ({
      ...prev,
      [question]: value,
    }));
  };

  const handleSubmitReview = async () => {
    if (!ticketNumber.trim() || !serviceDate) {
      message.warning("Vui lòng nhập số thứ tự và chọn ngày dịch vụ");
      return;
    }

    const completed = ratingQuestions.every((question) => ratings[question]);
    if (!completed) {
      message.warning("Vui lòng hoàn thành thông tin đánh giá");
      return;
    }

    setSubmittingReview(true);
    try {
      const ratingValue = (question: string) =>
        ratings[question] as "bad" | "normal" | "good" | "veryGood";

      await submitReview({
        ticketNumber: ticketNumber.trim(),
        serviceDate: serviceDate.format("YYYY-MM-DD"),
        ratings: {
          processingTime: ratingValue(ratingQuestions[0]),
          staffAttitude: ratingValue(ratingQuestions[1]),
          facilities: ratingValue(ratingQuestions[2]),
          satisfaction: ratingValue(ratingQuestions[3]),
        },
      });

      message.success("Gửi đánh giá thành công");
      setOpenReviewForm(false);
      setTicketNumber("");
      setServiceDate(null);
      setRatings({});
      setRefreshKey((value) => value + 1);
    } catch (error) {
      const apiMessage = (error as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      message.error(apiMessage ?? "Không thể gửi đánh giá. Vui lòng thử lại.");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Bộ lọc */}
      <div className={styles.filterArea}>
        <div className={styles.filterItem}>
          <label>Tìm kiếm</label>
          <Input
            placeholder="Tìm kiếm mã đánh giá"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => handleSearch(e.target.value)}
            allowClear
          />
        </div>

        <div className={styles.filterItem}>
          <label>Quầy dịch vụ</label>
          <Select
            value={counter}
            onChange={handleCounterChange}
            options={[
              { label: "Tất cả", value: "all" },
              { label: "Khám tim mạch", value: "Khám tim mạch" },
              {
                label: "Khám sản - Phụ Khoa",
                value: "Khám sản - Phụ Khoa",
              },
              {
                label: "Khám răng hàm mặt",
                value: "Khám răng hàm mặt",
              },
              {
                label: "Khám tai mũi họng",
                value: "Khám tai mũi họng",
              },
              { label: "Khám hô hấp", value: "Khám hô hấp" },
              {
                label: "Khám tổng quát",
                value: "Khám tổng quát",
              },
            ]}
          />
        </div>

        <div className={styles.filterItem}>
          <label>Chọn thời gian</label>
          <RangePicker
            value={dateRange}
            onChange={handleDateChange}
            format="DD/MM/YYYY"
            placeholder={["Ngày bắt đầu", "Ngày kết thúc"]}
            suffixIcon={<CalendarOutlined />}
          />
        </div>
      </div>

      {/* Bảng đánh giá */}
      <div className={styles.tableWrapper}>
        <Table
          rowKey="key"
          columns={columns}
          dataSource={data}
          rowSelection={rowSelection}
          loading={loading}
          pagination={false}
          size="small"
          tableLayout="fixed"
          rowClassName={(record) =>
            selectedRowKeys.includes(record.key) ? styles.selectedRow : ""
          }
        />
      </div>

      {/* Phân trang */}
      <div className={styles.footer}>
        <div className={styles.pageSize}>
          <span>Đang hiển thị</span>
          <Select
            value={pageSize}
            onChange={(value) => {
              setPageSize(value);
              setPage(1);
            }}
            options={[
              { label: "10", value: 10 },
              { label: "20", value: 20 },
              { label: "50", value: 50 },
            ]}
          />
          <span>kết quả</span>
        </div>

        <Pagination
          current={page}
          pageSize={pageSize}
          total={total}
          onChange={setPage}
          showSizeChanger={false}
          itemRender={(current, type, originalElement) => {
            if (type === "prev") return <span>‹ Trước</span>;
            if (type === "next") return <span>Sau ›</span>;
            return originalElement;
          }}
        />
      </div>

      {/* Nút mở form */}
      <div className={styles.sideAction}>
        <Tooltip title="Thông tin đánh giá">
          <button onClick={() => { setRatings({}); setTicketNumber(""); setServiceDate(null); setOpenReviewForm(true); }}>
            <MessageOutlined />
          </button>
        </Tooltip>
      </div>

      {/* Modal thông tin đánh giá */}
      <Modal
        open={openReviewForm}
        onCancel={() => setOpenReviewForm(false)}
        footer={null}
        centered
        width={800}
        closable={false}
        className={styles.reviewModal}
      >
        <div className={styles.reviewForm}>
          <h2 className={styles.reviewTitle}>Thông tin đánh giá</h2>

          <div className={styles.reviewContent}>
            <div className={styles.reviewLeft}>
              <div className={styles.reviewField}>
                <label>
                  Số thứ tự của bạn <span>*</span>
                </label>
                <Input
                  placeholder="Nhập số thứ tự của bạn"
                  value={ticketNumber}
                  onChange={(event) => setTicketNumber(event.target.value)}
                />
              </div>

              <div className={styles.reviewField}>
                <label>
                  Ngày dịch vụ <span>*</span>
                </label>
                <DatePicker
                  className={styles.reviewDate}
                  placeholder="Chọn ngày"
                  format="DD/MM/YYYY"
                  suffixIcon={<CalendarOutlined />}
                  value={serviceDate}
                  onChange={setServiceDate}
                  disabledDate={(date) => date.isAfter(dayjs(), "day")}
                />
              </div>

              <div className={styles.reviewField}>
                <label>
                  Quầy dịch vụ <span>*</span>
                </label>
                <Input
                  className={styles.reviewCounter}
                  value="Quầy được xác định theo số thứ tự"
                  readOnly
                />
              </div>

              <div className={styles.handlerSection}>
                <label>Người xử lý</label>
                <div className={styles.handlerInfo}>
                  <span>Thông tin quầy được tra từ số thứ tự.</span>
                
              </div>
            </div>

            </div>
            <div className={styles.reviewRight}>
              <div className={styles.ratingHeading}>
                Các thông tin đánh giá <span>*</span>
              </div>

              <div className={styles.ratingTable}>
                <div className={styles.ratingHeader}>
                  <div />
                  {ratingOptions.map((option) => (
                    <div key={option.value}>{option.label}</div>
                  ))}
                </div>

                {ratingQuestions.map((question) => (
                  <div className={styles.ratingRow} key={question}>
                    <div className={styles.ratingQuestion}>{question}</div>

                    <Radio.Group
                      value={ratings[question]}
                      onChange={(e) =>
                        handleRatingChange(question, e.target.value)
                      }
                    >
                      {ratingOptions.map((option) => (
                        <Radio key={option.value} value={option.value} />
                      ))}
                    </Radio.Group>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.reviewActions}>
            <Button
              className={styles.cancelReview}
              onClick={() => setOpenReviewForm(false)}
            >
              Hủy bỏ
            </Button>

            <Button
              type="primary"
              className={styles.submitReview}
              onClick={handleSubmitReview}
              loading={submittingReview}
              disabled={submittingReview}
            >
              Gửi đánh giá
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal chi tiết */}
      <Modal
        title="Chi tiết đánh giá"
        open={!!detail}
        onCancel={() => setDetail(null)}
        footer={null}
        centered
      >
        {detail && (
          <div className={styles.detailContent}>
            <p>
              <b>STT đánh giá:</b> {detail.code}
            </p>
            <p>
              <b>Quầy dịch vụ:</b> {detail.counter}
            </p>
            <p>
              <b>Thời gian:</b> {detail.time}
            </p>
            <p>
              <b>Nội dung:</b> {detail.content}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ReviewList;
