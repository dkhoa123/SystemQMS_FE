import React, { useState } from "react";
import AuthLayout from "../../../components/AuthLayout/AuthLayout";
import styles from "./ForgotPassword.module.css";
import {
  Mail,
  ArrowLeft,
  AlertCircle,
  KeyRound,
  LockKeyhole,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { message } from "antd";
import {
  forgotPassword,
  resetPassword,
  verifyOtp,
} from "../../../api/apiBE/auth";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState<"email" | "otp" | "reset">("email");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const getErrorMessage = (requestError: unknown) =>
    (axios.isAxiosError<{ message?: string }>(requestError)
      ? requestError.response?.data?.message
      : undefined) ?? "Đã xảy ra lỗi. Vui lòng thử lại.";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);
    try {
      if (step === "email") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
          setError("Vui lòng nhập email hợp lệ đã đăng ký.");
          return;
        }
        await forgotPassword(email.trim());
        setStep("otp");
        message.success(
          "Nếu email đã đăng ký, mã OTP sẽ được gửi đến hộp thư.",
        );
      } else if (step === "otp") {
        if (!/^\d{6}$/.test(otp)) {
          setError("Mã OTP phải gồm 6 chữ số.");
          return;
        }
        await verifyOtp(email.trim(), otp);
        setStep("reset");
      } else {
        if (newPassword.length < 6) {
          setError("Mật khẩu mới cần có ít nhất 6 ký tự.");
          return;
        }
        if (newPassword !== confirmPassword) {
          setError("Mật khẩu xác nhận không khớp.");
          return;
        }
        await resetPassword({
          email: email.trim(),
          newPassword,
          confirmPassword,
        });
        message.success("Đặt lại mật khẩu thành công. Vui lòng đăng nhập.");
        navigate("/login", { replace: true });
      }
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  const title =
    step === "email"
      ? "Quên mật khẩu"
      : step === "otp"
        ? "Xác thực OTP"
        : "Đặt lại mật khẩu";

  return (
    <AuthLayout>
      <div className={styles.content}>
        <h1>{title}</h1>
        <p className={styles.description}>
          {step === "email" &&
            "Nhập email đã đăng ký để nhận mã OTP đặt lại mật khẩu."}
          {step === "otp" && `Nhập mã OTP gồm 6 chữ số đã gửi đến ${email}.`}
          {step === "reset" && "Tạo mật khẩu mới cho tài khoản của bạn."}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          {step === "email" && (
            <div
              className={`${styles.inputWrapper} ${error ? styles.error : ""}`}
            >
              <Mail
                className={error ? styles.iconError : styles.iconDefault}
                size={20}
              />
              <input
                type="email"
                placeholder="Nhập email..."
                value={email}
                className={styles.input}
                autoComplete="email"
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
              />
            </div>
          )}
          {step === "otp" && (
            <div
              className={`${styles.inputWrapper} ${error ? styles.error : ""}`}
            >
              <KeyRound
                className={error ? styles.iconError : styles.iconDefault}
                size={20}
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Nhập mã OTP"
                value={otp}
                className={styles.input}
                autoComplete="one-time-code"
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, ""));
                  setError("");
                }}
              />
            </div>
          )}
          {step === "reset" && (
            <>
              <div
                className={`${styles.inputWrapper} ${error ? styles.error : ""}`}
              >
                <LockKeyhole
                  className={error ? styles.iconError : styles.iconDefault}
                  size={20}
                />
                <input
                  type="password"
                  placeholder="Mật khẩu mới"
                  value={newPassword}
                  className={styles.input}
                  autoComplete="new-password"
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setError("");
                  }}
                />
              </div>
              <div
                className={`${styles.inputWrapper} ${error ? styles.error : ""}`}
              >
                <LockKeyhole
                  className={error ? styles.iconError : styles.iconDefault}
                  size={20}
                />
                <input
                  type="password"
                  placeholder="Xác nhận mật khẩu mới"
                  value={confirmPassword}
                  className={styles.input}
                  autoComplete="new-password"
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                />
              </div>
            </>
          )}

          {/* Dòng cảnh báo lỗi */}
          {error && (
            <div className={styles.errorMess}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Nút Tiếp tục */}
          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading
              ? "Đang xử lý..."
              : step === "email"
                ? "Gửi mã OTP"
                : step === "otp"
                  ? "Xác thực mã"
                  : "Đặt lại mật khẩu"}
          </button>

          {/* Nút Quay lại đăng nhập */}
          <div className={styles.backLinkWrapper}>
            <a href="/login" className={styles.backLink}>
              <ArrowLeft size={16} />
              <span>Quay lại trang đăng nhập</span>
            </a>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;
