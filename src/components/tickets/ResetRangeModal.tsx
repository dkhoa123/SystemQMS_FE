import React, { useEffect, useState } from "react";
import { Modal, Form, InputNumber, Button, message } from "antd";
import { getRules, updateRange } from "../../api/apiBE/tickets";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ResetRangeModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;

    let isMounted = true;

    const loadRange = async () => {
      setLoading(true);
      try {
        const rules = await getRules();
        if (!isMounted) return;

        const currentRange = rules[0];
        if (!currentRange) {
          message.error("Chưa có quy tắc cấp số để thiết lập dải số.");
          return;
        }

        const hasSharedRange = rules.every(
          (rule) =>
            rule.startNumber === currentRange.startNumber &&
            rule.endNumber === currentRange.endNumber,
        );

        if (!hasSharedRange) {
          message.warning(
            "Các dịch vụ đang có dải số khác nhau. Dải hiển thị là của dịch vụ đầu tiên; lưu sẽ áp dụng cho tất cả dịch vụ.",
          );
        }

        form.setFieldsValue({
          startNumber: currentRange.startNumber,
          endNumber: currentRange.endNumber,
        });
      } catch (error: any) {
        if (isMounted) {
          message.error(
            error?.response?.data?.message ?? "Không thể tải dải số hiện tại.",
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadRange();

    return () => {
      isMounted = false;
    };
  }, [open, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      if (values.startNumber > values.endNumber) {
        message.error("Số bắt đầu phải nhỏ hơn số kết thúc.");
        return;
      }

      setSaving(true);

      await updateRange(values.startNumber, values.endNumber);

      message.success("Thiết lập dải số thành công.");

      form.resetFields();
      onSuccess();
      onClose();
    } catch (error) {
      message.error(
        (error as any)?.response?.data?.message ??
          "Không thể thiết lập dải số.",
      );
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Thiết lập dải số"
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={420}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="startNumber"
          label="Số bắt đầu"
          rules={[
            {
              required: true,
              message: "Vui lòng nhập số bắt đầu",
            },
          ]}
        >
          <InputNumber min={1} style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item
          name="endNumber"
          label="Số kết thúc"
          rules={[
            {
              required: true,
              message: "Vui lòng nhập số kết thúc",
            },
          ]}
        >
          <InputNumber min={1} style={{ width: "100%" }} />
        </Form.Item>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          <Button onClick={onClose} disabled={loading || saving}>
            Hủy
          </Button>

          <Button
            type="primary"
            loading={saving}
            disabled={loading}
            onClick={handleSubmit}
            style={{
              background: "#ff7900",
              borderColor: "#ff7900",
            }}
          >
            Lưu thiết lập
          </Button>
        </div>
      </Form>
    </Modal>
  );
};

export default ResetRangeModal;
