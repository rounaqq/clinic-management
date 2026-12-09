import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/admin/AdminLayout';
import { Layout } from './components/layout/Layout';
import { ScrollToTop } from './components/ui/ScrollToTop';
import { SiteDataProvider } from './context/SiteDataContext';
import { AboutPage } from './pages/AboutPage';
import { BookingPage } from './pages/BookingPage';
import { ContactPage } from './pages/ContactPage';
import { DoctorProfilePage } from './pages/DoctorProfilePage';
import { DoctorsPage } from './pages/DoctorsPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ServicesPage } from './pages/ServicesPage';
import { AdminAppointmentsPage } from './pages/admin/AdminAppointmentsPage';
import { AdminContactChangesPage } from './pages/admin/AdminContactChangesPage';
import { AdminContentPage } from './pages/admin/AdminContentPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminDoctorsPage } from './pages/admin/AdminDoctorsPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminPatientsPage } from './pages/admin/AdminPatientsPage';
import { AdminSchedulesPage } from './pages/admin/AdminSchedulesPage';
import { AdminServicesPage } from './pages/admin/AdminServicesPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminStaffPage } from './pages/admin/AdminStaffPage';
import { ReceptionAppointmentsPage } from './pages/reception/ReceptionAppointmentsPage';
import { ReceptionDashboardPage } from './pages/reception/ReceptionDashboardPage';
import { ReceptionLoginPage } from './pages/reception/ReceptionLoginPage';
import { ReceptionPatientsPage } from './pages/reception/ReceptionPatientsPage';
import { ReceptionWalkInPage } from './pages/reception/ReceptionWalkInPage';
import { ReceptionLayout } from './components/reception/ReceptionLayout';

export function App() {
  return (
    <SiteDataProvider>
      <BrowserRouter>
        <ScrollToTop />
      <Routes>
        {/* Admin Portal Routes */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="appointments" element={<AdminAppointmentsPage />} />
          <Route path="doctors" element={<AdminDoctorsPage />} />
          <Route path="patients" element={<AdminPatientsPage />} />
          <Route path="staff" element={<AdminStaffPage />} />
          <Route path="contact-changes" element={<AdminContactChangesPage />} />
          <Route path="services" element={<AdminServicesPage />} />
          <Route path="schedules" element={<AdminSchedulesPage />} />
          <Route path="content" element={<AdminContentPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>

        {/* Receptionist (Front Desk) Portal Routes */}
        <Route path="/reception/login" element={<ReceptionLoginPage />} />
        <Route path="/reception" element={<ReceptionLayout />}>
          <Route index element={<ReceptionDashboardPage />} />
          <Route path="walk-in" element={<ReceptionWalkInPage />} />
          <Route path="patients" element={<ReceptionPatientsPage />} />
          <Route path="appointments" element={<ReceptionAppointmentsPage />} />
        </Route>

        {/* Public Clinic Website Routes */}
        <Route
          path="/"
          element={
            <Layout>
              <HomePage />
            </Layout>
          }
        />
        <Route
          path="/about"
          element={
            <Layout>
              <AboutPage />
            </Layout>
          }
        />
        <Route
          path="/services"
          element={
            <Layout>
              <ServicesPage />
            </Layout>
          }
        />
        <Route
          path="/doctors"
          element={
            <Layout>
              <DoctorsPage />
            </Layout>
          }
        />
        <Route
          path="/doctors/:slug"
          element={
            <Layout>
              <DoctorProfilePage />
            </Layout>
          }
        />
        <Route
          path="/book"
          element={
            <Layout>
              <BookingPage />
            </Layout>
          }
        />
        <Route
          path="/contact"
          element={
            <Layout>
              <ContactPage />
            </Layout>
          }
        />
        <Route
          path="*"
          element={
            <Layout>
              <NotFoundPage />
            </Layout>
          }
        />
      </Routes>
      </BrowserRouter>
    </SiteDataProvider>
  );
}

export default App;
