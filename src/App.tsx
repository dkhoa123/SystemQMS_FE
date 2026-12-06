import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";

import Login from "./pages/auth/login/Login";
import ForgotPassword from "./pages/auth/forgot/ForgotPassword";
import MainLayout from "./layouts/MainLayout";

import RoleListPage from "./pages/settings/roles/RoleListPage";
import RoleDetailPage from "./pages/settings/roles/RoleDetailPage";
import RoleFormPage from "./pages/settings/roles/RoleFormPage";
import AccountListPage from "./pages/settings/accounts/AccountListPage";
import LogoPage from "./pages/settings/logo/LogoPage";

// Module Cấp số
import TicketListPage from "./pages/tickets/TicketListPage";
import TicketRulePage from "./pages/tickets/TicketRulePage";

// Module Thiết bị
import DeviceListPage from "./pages/devices/DeviceListPage";
import DeviceDetailPage from "./pages/devices/DeviceDetailPage";

// Module Dịch vụ
import ServiceListPage from "./pages/services/ServiceListPage";
import AddServicePage from "./pages/services/AddServicePage";
import ServiceDetailPage from "./pages/services/ServiceDetailPage";

// Module Quầy dịch vụ
import CounterSelectPage from "./pages/counters/CounterSelectPage";
import CounterWorkPage from "./pages/counters/CounterWorkPage";

// Dashboard
import DashboardPage from "./pages/dashboard/DashboardPage";

// Module Đánh giá
import ReviewListPage from "./pages/reviews/ReviewListPage";

import { ROUTES } from "./constants/routes";
import { isAccessTokenValid } from "./api/apiBE/authToken";
import KioskHomePage from "./pages/kiosk/home/KioskHomePage";
import KioskLoginPage from "./pages/kiosk/login/KioskLoginPage";

function ProtectedRoutes() {
  const accessToken = localStorage.getItem("accessToken");

  if (!isAccessTokenValid(accessToken)) {
    if (accessToken) localStorage.removeItem("accessToken");
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return <Outlet />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to={ROUTES.LOGIN} replace />} />

        <Route path={ROUTES.LOGIN} element={<Login />} />

        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route path={ROUTES.KIOSK_LOGIN} element={<KioskLoginPage />} />
        <Route path={ROUTES.KIOSK} element={<KioskHomePage />} />

        <Route element={<ProtectedRoutes />}>
          {/* Các trang có sidebar + header chung */}
          <Route element={<MainLayout />}>
            <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />

            {/* Cài đặt hệ thống */}
            <Route path={ROUTES.ROLES} element={<RoleListPage />} />
            <Route path={ROUTES.ROLE_CREATE} element={<RoleFormPage />} />
            <Route path={ROUTES.ROLE_EDIT} element={<RoleFormPage />} />
            <Route path={ROUTES.ROLE_DETAIL} element={<RoleDetailPage />} />
            <Route path={ROUTES.ACCOUNTS} element={<AccountListPage />} />
            <Route path={ROUTES.LOGO} element={<LogoPage />} />

            {/* Thiết bị */}
            <Route path={ROUTES.DEVICES} element={<DeviceListPage />} />
            <Route path={ROUTES.DEVICE_DETAIL} element={<DeviceDetailPage />} />

            {/* Dịch vụ */}
            <Route path={ROUTES.SERVICES} element={<ServiceListPage />} />
            <Route path={ROUTES.SERVICE_CREATE} element={<AddServicePage />} />
            <Route path={ROUTES.SERVICE_EDIT} element={<AddServicePage />} />
            <Route
              path={ROUTES.SERVICE_DETAIL}
              element={<ServiceDetailPage />}
            />

            {/* Quầy dịch vụ */}
            <Route path={ROUTES.COUNTERS} element={<CounterSelectPage />} />

            {/* Cấp số */}
            <Route path={ROUTES.TICKETS} element={<TicketListPage />} />
            <Route path={ROUTES.TICKET_RULES} element={<TicketRulePage />} />

            {/* Đánh giá */}
            <Route path={ROUTES.RATINGS} element={<ReviewListPage />} />

            {/* Luôn để cuối cùng */}
            <Route
              path="*"
              element={<Navigate to={ROUTES.DASHBOARD} replace />}
            />
          </Route>

          {/* Màn làm việc của quầy: KHÔNG dùng MainLayout */}
          <Route path={ROUTES.COUNTER_WORK} element={<CounterWorkPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
