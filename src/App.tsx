import Navbar from './components/Navbar';
import Hero from './components/Hero';
import NewsSection from './components/NewsSection';
import TeacherSection from './components/TeacherSection';
import ScheduleSection from './components/ScheduleSection';
import DocumentSection from './components/DocumentSection';
import AdminPanel from './components/AdminPanel';
import { AuthProvider } from './context/AuthContext';
import { Toaster } from '@/components/ui/sonner';
import { Mail, Phone, MapPin, Facebook, Youtube } from 'lucide-react';

function Footer() {
  return (
    <footer className="bg-gray-900 text-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
                TN
              </div>
              <span className="font-bold text-xl">TH&THCS Thống Nhất</span>
            </div>
            <p className="text-gray-400 mb-6">
              Xây dựng môi trường giáo dục hạnh phúc, nơi mỗi học sinh đều có cơ hội tỏa sáng và phát triển toàn diện.
            </p>
            <div className="flex gap-4">
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center hover:bg-blue-600 transition-colors">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors">
                <Youtube className="w-5 h-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold mb-6">Liên hệ</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3 text-gray-400">
                <MapPin className="w-5 h-5 text-blue-500 shrink-0" />
                <span>Xã Thống Nhất, Huyện Hoành Bồ, TP. Hạ Long, Quảng Ninh</span>
              </li>
              <li className="flex items-center gap-3 text-gray-400">
                <Phone className="w-5 h-5 text-blue-500 shrink-0" />
                <span>0203 3858 123</span>
              </li>
              <li className="flex items-center gap-3 text-gray-400">
                <Mail className="w-5 h-5 text-blue-500 shrink-0" />
                <span>thcsthongnhat@quangninh.edu.vn</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-bold mb-6">Liên kết nhanh</h3>
            <ul className="space-y-3">
              {['Trang chủ', 'Giáo viên', 'Lịch công tác', 'Tin tức', 'Tài liệu'].map((item) => (
                <li key={item}>
                  <a href={`#${item.toLowerCase()}`} className="text-gray-400 hover:text-white transition-colors">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-12 pt-8 border-t border-gray-800 text-center text-gray-500 text-sm">
          <p>© {new Date().getFullYear()} Trường TH&THCS Thống Nhất. Tất cả quyền được bảo lưu.</p>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-white font-sans selection:bg-blue-100 selection:text-blue-900">
        <Navbar />
        <main>
          <Hero />
          <NewsSection />
          <TeacherSection />
          <ScheduleSection />
          <DocumentSection />
          <AdminPanel />
        </main>
        <Footer />
        <Toaster position="top-right" />
      </div>
    </AuthProvider>
  );
}
