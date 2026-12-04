import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Input,
  InputNumber,
  Radio,
  Switch,
  Tooltip,
  message,
} from "antd";
import { InfoCircleOutlined, ReloadOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

import styles from "./TicketRulesPage.module.css";

import { getTicketRules, updateTicketRules } from "../../api/apiBE/tickets";
import {
  PrefixMode,
  NumberRangeMode,
  ServiceRule,
  TicketRulesResponse,
} from "../../api/apiBE/tickets";

const PAGE_SIZE = 7;

const TicketRulesPage: React.FC = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [prefixMode, setPrefixMode] = useState<PrefixMode>("prefix");

  const [customPrefixEnabled, setCustomPrefixEnabled] = useState(false);

  const [customPrefix, setCustomPrefix] = useState("");

  const [rangeMode, setRangeMode] = useState<NumberRangeMode>("independent");

  const [rules, setRules] = useState<ServiceRule[]>([]);

  const [previewRule, setPreviewRule] = useState<ServiceRule | null>(null);

  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(rules.length / PAGE_SIZE));

  const pagedRules = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;

    return rules.slice(startIndex, startIndex + PAGE_SIZE);
  }, [rules, currentPage]);

  // Chuyển dữ liệu từ API vào state của giao diện.
  const applyServerData = (data: TicketRulesResponse) => {
    setPrefixMode(data.prefixMode);
    setCustomPrefix(data.customPrefix);
    setCustomPrefixEnabled(data.useServiceCode);
    setRangeMode(data.rangeMode);

    setRules(data.rules);

    setPreviewRule(data.rules[0] ?? null);
    setCurrentPage(1);
  };

  // GET cấu hình từ Backend.
  const loadRules = async () => {
    try {
      setLoading(true);

      const data = await getTicketRules();

      applyServerData(data);
    } catch (error: any) {
      message.error(
        error?.response?.data?.message ??
          "Không thể tải cấu hình quy tắc cấp số",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRules();
  }, []);

  // Tính số xem trước.
  const getPreviewNumber = () => {
    if (!previewRule) return "";

    let prefix = "";
    let suffix = "";

    switch (prefixMode) {
      case "none":
        break;

      case "prefix":
        prefix = customPrefixEnabled
          ? previewRule.code
          : previewRule.prefix || previewRule.code;
        break;

      case "suffix":
        suffix = customPrefix;
        break;

      case "custom":
        prefix = customPrefix;
        break;
    }

    return `${prefix}${previewRule.start}${suffix}`;
  };

  // Cập nhật một trường của dịch vụ.
  const handleRuleChange = (
    serviceId: number,
    field: "prefix" | "start" | "end",
    value: string | number | null,
  ) => {
    const normalizedValue =
      field === "prefix" ? String(value ?? "") : Number(value ?? 0);

    setRules((previous) =>
      previous.map((rule) => {
        // Chế độ system: thay đổi dãy số của một dịch vụ
        // sẽ áp dụng cho toàn bộ dịch vụ.
        if (rangeMode === "system" && field !== "prefix") {
          return {
            ...rule,
            [field]: normalizedValue,
          };
        }

        if (rule.serviceId !== serviceId) {
          return rule;
        }

        return {
          ...rule,
          [field]: normalizedValue,
        };
      }),
    );
  };

  // Chuyển chế độ dãy số.
  const handleRangeModeChange = (mode: NumberRangeMode) => {
    setRangeMode(mode);

    if (mode === "system" && rules.length > 0) {
      const firstRule = rules[0];

      setRules((previous) =>
        previous.map((rule) => ({
          ...rule,
          start: firstRule.start,
          end: firstRule.end,
        })),
      );
    }
  };

  // Kiểm tra dữ liệu trước khi lưu.
  const validateRules = (): boolean => {
    if (rules.length === 0) {
      message.error("Không có dịch vụ để cấu hình");
      return false;
    }

    if (prefixMode === "custom" && !customPrefix.trim()) {
      message.error("Vui lòng nhập tiền tố tùy chỉnh");
      return false;
    }

    const invalidRule = rules.find(
      (rule) =>
        rule.start < 0 ||
        rule.end < 0 ||
        rule.start > rule.end ||
        rule.end > 999999,
    );

    if (invalidRule) {
      message.error(`Dãy số của ${invalidRule.name} không hợp lệ`);
      return false;
    }

    // Chỉ kiểm tra trùng khi dùng dãy riêng.
    if (rangeMode === "independent") {
      const sorted = [...rules].sort((a, b) => a.start - b.start);

      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].start <= sorted[i - 1].end) {
          message.error(
            `Dãy số của ${sorted[i - 1].name} và ${sorted[i].name} bị trùng`,
          );

          return false;
        }
      }
    }

    return true;
  };

  // PUT cấu hình xuống Backend.
  const handleConfirm = async () => {
    if (!validateRules()) return;

    try {
      setSaving(true);

      const payload = {
        prefixMode,
        customPrefix: customPrefix.trim(),
        useServiceCode: customPrefixEnabled,
        rangeMode,

        rules: rules.map((rule) => ({
          serviceId: rule.serviceId,
          prefix: rule.prefix,
          startNumber: rule.start,
          endNumber: rule.end,
        })),
      };

      const updated = await updateTicketRules(payload);

      applyServerData(updated);

      message.success("Cập nhật thiết lập quy tắc thành công");
    } catch (error: any) {
      message.error(
        error?.response?.data?.message ?? "Không thể cập nhật cấu hình",
      );
    } finally {
      setSaving(false);
    }
  };

  // Hủy thay đổi bằng cách GET lại dữ liệu từ DB.
  const handleCancel = async () => {
    await loadRules();

    message.info("Đã tải lại cấu hình đã lưu");
  };

  // Reset dãy số trên giao diện.
  // Chỉ lưu xuống DB khi người dùng nhấn Xác nhận.
  const handleReset = () => {
    if (rangeMode === "system") {
      setRules((previous) =>
        previous.map((rule) => ({
          ...rule,
          start: 1,
          end: 1000,
        })),
      );

      return;
    }

    setRules((previous) =>
      previous.map((rule, index) => ({
        ...rule,
        start: index * 1000 + 1,
        end: (index + 1) * 1000,
      })),
    );
  };

  return (
    <div className={styles.page}>
      {/* Tabs */}
      <div className={styles.tabs}>
        <button className={styles.tab} onClick={() => navigate("/tickets")}>
          Danh sách cấp số
        </button>

        <button className={styles.activeTab}>Cài đặt quy tắc</button>
      </div>

      <div className={styles.contentLayout}>
        {/* Cột thiết lập */}
        <div className={styles.settingsColumn}>
          <h2 className={styles.sectionTitle}>Thiết lập</h2>

          {/* Tiền tố / hậu tố */}
          <div className={styles.settingGroup}>
            <div className={styles.settingHeading}>
              <span>Tiền tố / hậu tố</span>

              <Tooltip title="Thiết lập ký tự hiển thị trước hoặc sau số thứ tự">
                <InfoCircleOutlined className={styles.infoIcon} />
              </Tooltip>
            </div>

            <Radio.Group
              value={prefixMode}
              onChange={(event) => setPrefixMode(event.target.value)}
              className={styles.prefixOptions}
            >
              <Radio.Button value="none">Không có</Radio.Button>

              <Radio.Button value="prefix">Tiền tố</Radio.Button>

              <Radio.Button value="suffix">Hậu tố</Radio.Button>

              <Radio.Button value="custom">Tùy chỉnh</Radio.Button>
            </Radio.Group>

            {prefixMode === "custom" && (
              <div className={styles.customPrefix}>
                <Input
                  value={customPrefix}
                  placeholder="Nhập tiền tố tùy chỉnh"
                  maxLength={20}
                  onChange={(event) => setCustomPrefix(event.target.value)}
                />
              </div>
            )}

            {prefixMode === "suffix" && (
              <div className={styles.customPrefix}>
                <Input
                  value={customPrefix}
                  placeholder="Nhập hậu tố"
                  maxLength={20}
                  onChange={(event) => setCustomPrefix(event.target.value)}
                />
              </div>
            )}

            <div className={styles.customToggle}>
              <span>Mặc định sử dụng mã dịch vụ</span>

              <Switch
                size="small"
                checked={customPrefixEnabled}
                onChange={setCustomPrefixEnabled}
              />
            </div>
          </div>

          {/* Dãy số cấp */}
          <div className={styles.settingGroup}>
            <div className={styles.settingHeading}>
              <span>Dãy số cấp</span>

              <button className={styles.resetLink} onClick={handleReset}>
                Reset
              </button>
            </div>

            <Radio.Group
              value={rangeMode}
              onChange={(event) => handleRangeModeChange(event.target.value)}
              className={styles.rangeOptions}
            >
              <Radio.Button value="independent">Riêng và độc lập</Radio.Button>

              <Radio.Button value="system">Chung theo hệ thống</Radio.Button>
            </Radio.Group>
          </div>

          {/* Bảng cấu hình */}
          <div className={styles.tableWrapper}>
            {loading ? (
              <div style={{ padding: 24, textAlign: "center" }}>
                Đang tải cấu hình...
              </div>
            ) : (
              <table className={styles.ruleTable}>
                <thead>
                  <tr>
                    <th>Dịch vụ</th>
                    <th>Tiền tố</th>
                    <th>Số bắt đầu</th>
                    <th>Số kết thúc</th>
                  </tr>
                </thead>

                <tbody>
                  {pagedRules.map((rule) => (
                    <tr key={rule.serviceId}>
                      <td>{rule.name}</td>

                      <td>
                        <Input
                          size="small"
                          value={customPrefixEnabled ? rule.code : rule.prefix}
                          placeholder={rule.code}
                          disabled={
                            customPrefixEnabled || prefixMode !== "prefix"
                          }
                          onChange={(event) =>
                            handleRuleChange(
                              rule.serviceId,
                              "prefix",
                              event.target.value,
                            )
                          }
                        />
                      </td>

                      <td>
                        <InputNumber
                          size="small"
                          min={0}
                          max={999999}
                          value={rule.start}
                          disabled={
                            rangeMode === "system" && rules.indexOf(rule) !== 0
                          }
                          onChange={(value) =>
                            handleRuleChange(rule.serviceId, "start", value)
                          }
                        />
                      </td>

                      <td>
                        <InputNumber
                          size="small"
                          min={0}
                          max={999999}
                          value={rule.end}
                          disabled={
                            rangeMode === "system" && rules.indexOf(rule) !== 0
                          }
                          onChange={(value) =>
                            handleRuleChange(rule.serviceId, "end", value)
                          }
                        />
                      </td>
                    </tr>
                  ))}

                  {!loading && rules.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: "center" }}>
                        Đơn vị chưa có dịch vụ
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          <div className={styles.warningText}>
            {rangeMode === "independent"
              ? "Dãy số cấp của các dịch vụ không được trùng nhau"
              : "Tất cả dịch vụ sử dụng chung một dãy số"}
          </div>

          {/* Phân trang */}
          <div className={styles.tableFooter}>
            <div className={styles.pageSize}>
              Đang hiển thị <span>{pagedRules.length}</span> kết quả
            </div>

            <div className={styles.pagination}>
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((previous) => previous - 1)}
              >
                ‹ Trước
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (pageNumber) => (
                  <button
                    key={pageNumber}
                    className={
                      currentPage === pageNumber ? styles.currentPage : ""
                    }
                    onClick={() => setCurrentPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                ),
              )}

              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((previous) => previous + 1)}
              >
                Sau ›
              </button>
            </div>
          </div>

          {/* Nút thao tác */}
          <div className={styles.formActions}>
            <Button
              className={styles.cancelButton}
              onClick={handleCancel}
              disabled={loading || saving}
            >
              Hủy bỏ
            </Button>

            <Button
              type="primary"
              className={styles.confirmButton}
              onClick={handleConfirm}
              loading={saving}
              disabled={loading}
            >
              Xác nhận
            </Button>
          </div>
        </div>

        {/* Cột xem trước */}
        <aside className={styles.previewColumn}>
          <h2 className={styles.sectionTitle}>Xem trước</h2>

          <div className={styles.previewCard}>
            <div className={styles.previewHeading}>Số thứ tự được cấp</div>

            <div className={styles.previewNumber}>{getPreviewNumber()}</div>

            <div className={styles.previewService}>
              DV: {previewRule?.name ?? "--"}
            </div>

            <div className={styles.previewTimes}>
              <div>
                <span>Thời gian cấp:</span>
                <span>--:--</span>
              </div>

              <div>
                <span>Thời gian sử dụng:</span>
                <span>--:--</span>
              </div>
            </div>

            <div className={styles.previewNote}>
              Thời gian dự kiến đến lượt của quý khách là 5 phút
            </div>

            {/* QR minh họa */}
            <div className={styles.qrSection}>
              <div className={styles.qrCode}>
                <div className={styles.qrPattern}>
                  {Array.from({ length: 9 }).map((_, index) => (
                    <span key={index} />
                  ))}
                </div>
              </div>

              <p>
                Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi. Nếu cần hỗ trợ hoặc
                đánh giá về quy trình, vui lòng liên hệ nhân viên tại quầy.
              </p>
            </div>
          </div>

          <div className={styles.previewHint}>
            <ReloadOutlined />

            <span>Bản xem trước thay đổi theo quy tắc đang thiết lập</span>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default TicketRulesPage;
