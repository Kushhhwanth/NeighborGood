import { Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import { ProtectedRoute, PublicRoute } from "./context/RoleRoute";
import Spinner from "./components/shared/Spinner";

const Login                = lazy(() => import("./pages/auth/Login"));
const Register             = lazy(() => import("./pages/auth/Register"));
const ForgotPassword       = lazy(() => import("./pages/auth/ForgotPassword"));
const PendingApproval      = lazy(() => import("./pages/auth/PendingApproval"));

const DonorDashboard       = lazy(() => import("./pages/donor/DonorDashboard"));
const PostDonation         = lazy(() => import("./pages/donor/PostDonation"));
const MyDonations          = lazy(() => import("./pages/donor/MyDonations"));
const DonationDetail       = lazy(() => import("./pages/donor/DonationDetail"));
const UserProfile          = lazy(() => import("./pages/shared/UserProfile"));

const ReceiverDashboard    = lazy(() => import("./pages/receiver/ReceiverDashboard"));
const BrowseDonations      = lazy(() => import("./pages/receiver/BrowseDonations"));
const MyBookings           = lazy(() => import("./pages/receiver/MyBookings"));
const BrowseOrganisations  = lazy(() => import("./pages/receiver/BrowseOrganisations"));
const ReceivedDonations    = lazy(() => import("./pages/receiver/ReceivedDonations"));

const AdminDashboard       = lazy(() => import("./pages/admin/AdminDashboard"));
const PendingVerifications = lazy(() => import("./pages/admin/PendingVerifications"));
const AllUsers             = lazy(() => import("./pages/admin/AllUsers"));
const ManageOrganisations  = lazy(() => import("./pages/admin/ManageOrganisations"));

const DonateMoneyPage      = lazy(() => import("./pages/donate/DonateMoneyPageV2"));
const PaymentSuccess       = lazy(() => import("./pages/donate/PaymentSuccess"));
const PaymentCancel        = lazy(() => import("./pages/donate/PaymentCancel"));

export default function App() {
  return (
    <Suspense fallback={<Spinner fullPage />}>
      <Routes>
        {/* Public */}
        <Route path="/"         element={<Navigate to="/login" replace />} />
        <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
        <Route path="/pending-approval" element={<PendingApproval />} />

        {/* Donor */}
        <Route path="/donor/dashboard"     element={<ProtectedRoute allowedRoles={["donor"]}><DonorDashboard /></ProtectedRoute>} />
        <Route path="/donor/post"          element={<ProtectedRoute allowedRoles={["donor"]}><PostDonation /></ProtectedRoute>} />
        <Route path="/donor/donations"     element={<ProtectedRoute allowedRoles={["donor"]}><MyDonations /></ProtectedRoute>} />
        <Route path="/donor/donations/:id" element={<ProtectedRoute allowedRoles={["donor"]}><DonationDetail /></ProtectedRoute>} />
        <Route path="/donor/profile"       element={<ProtectedRoute allowedRoles={["donor"]}><UserProfile /></ProtectedRoute>} />

        {/* Receiver */}
        <Route path="/receiver/dashboard"      element={<ProtectedRoute allowedRoles={["receiver"]}><ReceiverDashboard /></ProtectedRoute>} />
        <Route path="/receiver/browse"         element={<ProtectedRoute allowedRoles={["receiver"]}><BrowseDonations /></ProtectedRoute>} />
        <Route path="/receiver/bookings"       element={<ProtectedRoute allowedRoles={["receiver"]}><MyBookings /></ProtectedRoute>} />
        <Route path="/receiver/donations"      element={<ProtectedRoute allowedRoles={["receiver"]}><ReceivedDonations /></ProtectedRoute>} />
        <Route path="/receiver/apply"          element={<ProtectedRoute allowedRoles={["receiver"]}><BrowseOrganisations /></ProtectedRoute>} />
        <Route path="/receiver/organisations"  element={<Navigate to="/receiver/apply" replace />} />
        <Route path="/receiver/profile"        element={<ProtectedRoute allowedRoles={["receiver"]}><UserProfile /></ProtectedRoute>} />

        {/* Admin */}
        <Route path="/admin/dashboard"      element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/verifications"  element={<ProtectedRoute allowedRoles={["admin"]}><PendingVerifications /></ProtectedRoute>} />
        <Route path="/admin/users"          element={<ProtectedRoute allowedRoles={["admin"]}><AllUsers /></ProtectedRoute>} />
        <Route path="/admin/organisations"  element={<ProtectedRoute allowedRoles={["admin"]}><ManageOrganisations /></ProtectedRoute>} />

        {/* Payments */}
        <Route path="/donate"          element={<ProtectedRoute allowedRoles={["donor"]}><DonateMoneyPage/></ProtectedRoute>}/>
        <Route path="/donate/success"  element={<PaymentSuccess />} />
        <Route path="/donate/cancel"   element={<PaymentCancel />} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}
