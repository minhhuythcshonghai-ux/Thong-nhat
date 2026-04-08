import React, { useState, useEffect } from 'react';
import { useAuth } from '@/src/context/AuthContext';
import { db, storage } from '@/src/firebase';
import { collection, addDoc, serverTimestamp, deleteDoc, doc, updateDoc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Trash2, Upload, FileText, Users, Calendar, Newspaper, ShieldAlert, Download, Edit, X } from 'lucide-react';
import { toast } from 'sonner';
import { useDropzone, DropzoneOptions } from 'react-dropzone';
import { Document, Packer, Paragraph, Table, TableCell, TableRow, WidthType, AlignmentType, HeadingLevel, TextRun } from 'docx';
import { saveAs } from 'file-saver';
import { format } from 'date-fns';
import * as mammoth from 'mammoth';
import { News, Teacher, Schedule, DocumentFile, OperationType } from '@/src/types';
import { auth } from '@/src/firebase';

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function handleStorageError(error: any) {
  console.error('Storage Error:', error);
  if (error.code === 'storage/unauthorized') {
    toast.error('Lỗi: Bạn không có quyền tải lên/xóa file. Vui lòng kiểm tra quy tắc bảo mật Storage (tab Rules).');
  } else if (error.code === 'storage/canceled') {
    toast.error('Tải lên đã bị hủy.');
  } else if (error.code === 'storage/retry-limit-exceeded') {
    toast.error('Lỗi kết nối Storage: Vượt quá thời gian chờ. ĐIỀU NÀY THƯỜNG XẢY RA KHI DỊCH VỤ STORAGE CHƯA ĐƯỢC KÍCH HOẠT. Vui lòng vào Firebase Console -> Storage -> Nhấn "Get Started".');
  } else if (error.code === 'storage/unknown') {
    toast.error('Lỗi không xác định từ Storage. Vui lòng kiểm tra xem bạn đã bật Storage trong Firebase Console chưa.');
  } else {
    toast.error(`Lỗi Storage: ${error.message || 'Không xác định'}`);
  }
}

function StorageTest() {
  const [status, setStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const testStorage = async () => {
    setStatus('testing');
    setErrorMsg('');
    try {
      const testRef = ref(storage, 'test_connection.txt');
      const blob = new Blob(['test'], { type: 'text/plain' });
      await uploadBytes(testRef, blob);
      const url = await getDownloadURL(testRef);
      console.log('Storage test success, URL:', url);
      setStatus('success');
      toast.success('Kết nối Storage hoạt động bình thường!');
    } catch (err: any) {
      console.error('Storage test failed:', err);
      setStatus('error');
      setErrorMsg(err.code || err.message);
      handleStorageError(err);
    }
  };

  return (
    <Card className="border-blue-200 bg-blue-50 mb-8">
      <CardHeader className="pb-2">
        <CardTitle className="text-blue-800 text-lg flex items-center gap-2">
          <Upload className="w-5 h-5" /> Kiểm tra kết nối Storage
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-blue-700 mb-4">
          Nhấn nút bên dưới để kiểm tra xem dịch vụ lưu trữ file (Storage) của bạn đã được cấu hình đúng chưa.
        </p>
        <div className="flex items-center gap-4">
          <Button 
            onClick={testStorage} 
            disabled={status === 'testing'}
            variant={status === 'error' ? 'destructive' : 'default'}
          >
            {status === 'testing' ? 'Đang kiểm tra...' : 'Bắt đầu kiểm tra'}
          </Button>
          {status === 'success' && <span className="text-green-600 font-bold flex items-center gap-1"><Plus className="w-4 h-4" /> Hoạt động tốt</span>}
          {status === 'error' && <span className="text-red-600 font-bold flex items-center gap-1"><ShieldAlert className="w-4 h-4" /> Lỗi: {errorMsg}</span>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminPanel() {
  const { role } = useAuth();

  if (role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <Card className="max-w-md w-full text-center p-8">
          <ShieldAlert className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Truy cập bị từ chối</h2>
          <p className="text-gray-600 mb-6">Bạn không có quyền truy cập vào trang quản trị này.</p>
          <Button asChild className="w-full">
            <a href="#home">Quay lại trang chủ</a>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <section id="admin" className="py-20 bg-gray-50 min-h-screen pt-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Bảng điều khiển Quản trị</h2>
          <p className="text-gray-600">Quản lý nội dung và tài liệu của nhà trường</p>
        </div>

        <StorageTest />

        <Tabs defaultValue="news" className="space-y-8">
          <TabsList className="bg-white p-1 rounded-xl shadow-sm border border-gray-200">
            <TabsTrigger value="news" className="flex items-center gap-2 px-6">
              <Newspaper className="w-4 h-4" /> Tin tức
            </TabsTrigger>
            <TabsTrigger value="teachers" className="flex items-center gap-2 px-6">
              <Users className="w-4 h-4" /> Giáo viên
            </TabsTrigger>
            <TabsTrigger value="schedule" className="flex items-center gap-2 px-6">
              <Calendar className="w-4 h-4" /> Lịch trình
            </TabsTrigger>
            <TabsTrigger value="documents" className="flex items-center gap-2 px-6">
              <FileText className="w-4 h-4" /> Tài liệu
            </TabsTrigger>
          </TabsList>

          <TabsContent value="news">
            <NewsForm />
          </TabsContent>
          <TabsContent value="teachers">
            <TeacherForm />
          </TabsContent>
          <TabsContent value="schedule">
            <ScheduleForm />
          </TabsContent>
          <TabsContent value="documents">
            <DocumentForm />
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}

function NewsForm() {
  const [formData, setFormData] = useState({ title: '', content: '', category: 'Tin tức', imageUrl: '', videoUrl: '' });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [newsList, setNewsList] = useState<News[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'news'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNewsList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as News[]);
    });
    return () => unsubscribe();
  }, []);

  const onDrop = (acceptedFiles: File[]) => {
    setFile(acceptedFiles[0]);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png']
    }
  } as any);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let imageUrl = formData.imageUrl;

      if (file) {
        try {
          const storageRef = ref(storage, `news/${Date.now()}_${file.name}`);
          const uploadResult = await uploadBytes(storageRef, file);
          imageUrl = await getDownloadURL(uploadResult.ref);
        } catch (storageErr: any) {
          handleStorageError(storageErr);
          setLoading(false);
          return;
        }
      }

      const data = {
        ...formData,
        imageUrl,
      };

      if (editingId) {
        await updateDoc(doc(db, 'news', editingId), {
          ...data,
          updatedAt: serverTimestamp(),
        });
        toast.success('Đã cập nhật tin tức');
      } else {
        await addDoc(collection(db, 'news'), {
          ...data,
          date: serverTimestamp(),
        });
        toast.success('Đã đăng tin tức mới');
      }
      setFormData({ title: '', content: '', category: 'Tin tức', imageUrl: '', videoUrl: '' });
      setFile(null);
      setEditingId(null);
    } catch (error) {
      toast.error('Lỗi khi xử lý tin tức');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (news: News) => {
    setFormData({
      title: news.title,
      content: news.content,
      category: news.category,
      imageUrl: news.imageUrl || '',
      videoUrl: news.videoUrl || '',
    });
    setEditingId(news.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'news', id));
      toast.success('Đã xóa tin tức');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `news/${id}`);
      toast.error('Lỗi khi xóa tin tức');
    }
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            {editingId ? 'Chỉnh sửa tin tức' : 'Thêm tin tức mới'}
            {editingId && (
              <Button variant="ghost" size="sm" onClick={() => {
                setEditingId(null);
                setFormData({ title: '', content: '', category: 'Tin tức', imageUrl: '', videoUrl: '' });
              }}>
                <X className="w-4 h-4 mr-2" /> Hủy
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input placeholder="Tiêu đề tin tức" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
            <Select value={formData.category} onValueChange={v => setFormData({...formData, category: v})}>
              <SelectTrigger><SelectValue placeholder="Danh mục" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Tin tức">Tin tức</SelectItem>
                <SelectItem value="Thông báo">Thông báo</SelectItem>
                <SelectItem value="Sự kiện">Sự kiện</SelectItem>
                <SelectItem value="Thành tích">Thành tích</SelectItem>
              </SelectContent>
            </Select>
            <Textarea placeholder="Nội dung tin tức" value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} required className="min-h-[150px]" />
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Hình ảnh tin tức (JPEG/PNG)</label>
              <div 
                {...getRootProps()} 
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                {file ? (
                  <p className="text-blue-600 font-medium">{file.name}</p>
                ) : (
                  <div>
                    <p className="text-gray-900 font-medium text-sm">Kéo thả ảnh vào đây hoặc click để chọn</p>
                    <p className="text-gray-500 text-xs mt-1">Hệ thống ưu tiên ảnh bạn tải lên trực tiếp</p>
                  </div>
                )}
              </div>
              <Input placeholder="Hoặc dán URL hình ảnh vào đây" value={formData.imageUrl} onChange={e => setFormData({...formData, imageUrl: e.target.value})} />
            </div>

            <Input placeholder="URL video (tùy chọn)" value={formData.videoUrl} onChange={e => setFormData({...formData, videoUrl: e.target.value})} />
            <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
              {loading ? 'Đang xử lý...' : editingId ? 'Cập nhật tin tức' : 'Đăng tin tức'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Danh sách tin tức</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {newsList.map(news => (
              <div key={news.id} className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-100 shadow-sm">
                <div className="min-w-0 flex-grow mr-4">
                  <h4 className="font-bold text-gray-900 truncate">{news.title}</h4>
                  <p className="text-sm text-gray-500">{news.category}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="icon" variant="outline" onClick={() => handleEdit(news)}>
                    <Edit className="w-4 h-4 text-blue-600" />
                  </Button>
                  <Button size="icon" variant="outline" onClick={() => handleDelete(news.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
            {newsList.length === 0 && <p className="text-center text-gray-500 py-4">Chưa có tin tức nào.</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function TeacherForm() {
  const [formData, setFormData] = useState({ name: '', subject: '', bio: '', email: '', photoUrl: '' });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'teachers'), orderBy('name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTeachers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Teacher[]);
    });
    return () => unsubscribe();
  }, []);

  const onDrop = (acceptedFiles: File[]) => {
    setFile(acceptedFiles[0]);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png']
    }
  } as any);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let photoUrl = formData.photoUrl;

      if (file) {
        try {
          const storageRef = ref(storage, `teachers/${Date.now()}_${file.name}`);
          const uploadResult = await uploadBytes(storageRef, file);
          photoUrl = await getDownloadURL(uploadResult.ref);
        } catch (storageErr: any) {
          handleStorageError(storageErr);
          setLoading(false);
          return;
        }
      }

      const data = {
        ...formData,
        photoUrl,
      };

      if (editingId) {
        await updateDoc(doc(db, 'teachers', editingId), data);
        toast.success('Đã cập nhật thông tin giáo viên');
      } else {
        await addDoc(collection(db, 'teachers'), data);
        toast.success('Đã thêm giáo viên mới');
      }
      setFormData({ name: '', subject: '', bio: '', email: '', photoUrl: '' });
      setFile(null);
      setEditingId(null);
    } catch (error) {
      toast.error('Lỗi khi xử lý thông tin giáo viên');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (teacher: Teacher) => {
    setFormData({
      name: teacher.name,
      subject: teacher.subject,
      bio: teacher.bio || '',
      email: teacher.email || '',
      photoUrl: teacher.photoUrl || '',
    });
    setEditingId(teacher.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'teachers', id));
      toast.success('Đã xóa giáo viên');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `teachers/${id}`);
      toast.error('Lỗi khi xóa giáo viên');
    }
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            {editingId ? 'Chỉnh sửa giáo viên' : 'Thêm giáo viên mới'}
            {editingId && (
              <Button variant="ghost" size="sm" onClick={() => {
                setEditingId(null);
                setFormData({ name: '', subject: '', bio: '', email: '', photoUrl: '' });
              }}>
                <X className="w-4 h-4 mr-2" /> Hủy
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input placeholder="Họ và tên giáo viên" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            <Input placeholder="Môn học giảng dạy" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} required />
            <Input placeholder="Email liên hệ" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            <Textarea placeholder="Tiểu sử / Giới thiệu ngắn" value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} />
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Ảnh chân dung (JPEG/PNG)</label>
              <div 
                {...getRootProps()} 
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                {file ? (
                  <p className="text-blue-600 font-medium">{file.name}</p>
                ) : (
                  <div>
                    <p className="text-gray-900 font-medium text-sm">Kéo thả ảnh vào đây hoặc click để chọn</p>
                    <p className="text-gray-500 text-xs mt-1">Hệ thống ưu tiên ảnh bạn tải lên trực tiếp</p>
                  </div>
                )}
              </div>
              <Input placeholder="Hoặc dán URL ảnh chân dung vào đây" value={formData.photoUrl} onChange={e => setFormData({...formData, photoUrl: e.target.value})} />
            </div>

            <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
              {loading ? 'Đang xử lý...' : editingId ? 'Cập nhật giáo viên' : 'Thêm giáo viên'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Danh sách giáo viên</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teachers.map(teacher => (
              <div key={teacher.id} className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-100 shadow-sm">
                <div className="min-w-0 flex-grow mr-4">
                  <h4 className="font-bold text-gray-900 truncate">{teacher.name}</h4>
                  <p className="text-sm text-gray-500">{teacher.subject}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="icon" variant="outline" onClick={() => handleEdit(teacher)}>
                    <Edit className="w-4 h-4 text-blue-600" />
                  </Button>
                  <Button size="icon" variant="outline" onClick={() => handleDelete(teacher.id)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
            {teachers.length === 0 && <p className="text-center text-gray-500 py-4">Chưa có giáo viên nào.</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ScheduleForm() {
  const [formData, setFormData] = useState({ title: '', content: '', performer: '', date: '', type: 'weekly' });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryMode, setEntryMode] = useState<'manual' | 'file'>('manual');
  const [parsedRows, setParsedRows] = useState<any[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'schedules'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSchedules(snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        date: doc.data().date?.toDate() ? format(doc.data().date.toDate(), "yyyy-MM-dd'T'HH:mm") : ''
      })) as any);
    });
    return () => unsubscribe();
  }, []);

  const downloadTemplate = async () => {
    try {
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: "MẪU LỊCH CÔNG TÁC - TRƯỜNG TH&THCS THỐNG NHẤT",
                  bold: true,
                  size: 32,
                }),
              ],
              alignment: AlignmentType.CENTER,
            }),
            new Paragraph({ text: "" }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Ngày tháng", bold: true })] })] }),
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Nội dung công việc", bold: true })] })] }),
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Người thực hiện", bold: true })] })] }),
                  ],
                }),
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph({ text: "01/01/2024" })] }),
                    new TableCell({ children: [new Paragraph({ text: "Họp hội đồng sư phạm đầu tháng" })] }),
                    new TableCell({ children: [new Paragraph({ text: "BGH & Toàn thể GV" })] }),
                  ],
                }),
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph({ text: "05/01/2024" })] }),
                    new TableCell({ children: [new Paragraph({ text: "Kiểm tra chuyên đề khối 6, 7" })] }),
                    new TableCell({ children: [new Paragraph({ text: "Tổ chuyên môn" })] }),
                  ],
                }),
              ],
            }),
          ],
        }],
      });

      const blob = await Packer.toBlob(doc);
      
      // Fallback for iFrame download
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = "Mau_Lich_Cong_Tac_Thong_Nhat.docx";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Đã tải xuống bản mẫu');
    } catch (error) {
      console.error('Error generating template:', error);
      toast.error('Lỗi khi tạo bản mẫu Word');
    }
  };

  const onDrop = async (acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0];
    setFile(selectedFile);
    setParsedRows([]);
    
    if (selectedFile && (selectedFile.name.endsWith('.docx') || selectedFile.name.endsWith('.doc'))) {
      try {
        const arrayBuffer = await selectedFile.arrayBuffer();
        
        // Convert to HTML to detect tables
        const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlResult.value, 'text/html');
        const rows = Array.from(doc.querySelectorAll('tr'));
        
        if (rows.length > 1) {
          const dataRows = rows.slice(1).map(row => {
            const cells = Array.from(row.querySelectorAll('td')).map(td => td.textContent?.trim() || '');
            return {
              dateStr: cells[0] || '',
              content: cells[1] || '',
              performer: cells[2] || ''
            };
          }).filter(r => r.content || r.dateStr);
          
          if (dataRows.length > 0) {
            setParsedRows(dataRows);
            toast.success(`Đã tìm thấy ${dataRows.length} dòng dữ liệu trong file Word`);
          }
        }

        // Extract raw text for fallback
        const result = await mammoth.extractRawText({ arrayBuffer });
        if (result.value) {
          setFormData(prev => ({ ...prev, content: result.value }));
          if (parsedRows.length === 0) {
            toast.success('Đã trích xuất nội dung từ file Word');
          }
        }
      } catch (err) {
        console.error('Error parsing Word file:', err);
        toast.error('Không thể đọc nội dung file Word, bạn hãy nhập thủ công nếu cần.');
      }
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    }
  } as any);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let fileUrl = '';
      let fileType = '';

      if (file) {
        try {
          const storageRef = ref(storage, `schedules/${Date.now()}_${file.name}`);
          const uploadResult = await uploadBytes(storageRef, file);
          fileUrl = await getDownloadURL(uploadResult.ref);
          fileType = file.type || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        } catch (storageErr: any) {
          handleStorageError(storageErr);
          if (storageErr.code === 'storage/retry-limit-exceeded' || storageErr.code === 'storage/unknown') {
            const proceed = window.confirm('Không thể tải file lên Storage. Bạn có muốn tiếp tục lưu chỉ phần nội dung văn bản không?');
            if (!proceed) {
              setLoading(false);
              return;
            }
          } else {
            setLoading(false);
            return;
          }
        }
      }

      // If we have parsed rows and we are in file mode, we can do a batch import
      if (entryMode === 'file' && parsedRows.length > 0 && !editingId) {
        const batch = parsedRows.map(row => {
          // Try to parse date from string (format DD/MM/YYYY)
          let finalDate = new Date();
          const dateParts = row.dateStr.split('/');
          if (dateParts.length === 3) {
            const d = parseInt(dateParts[0]);
            const m = parseInt(dateParts[1]) - 1;
            const y = parseInt(dateParts[2]);
            const parsed = new Date(y, m, d);
            if (!isNaN(parsed.getTime())) finalDate = parsed;
          }

          return addDoc(collection(db, 'schedules'), {
            title: row.content.substring(0, 50) || 'Lịch trình từ file',
            content: row.content,
            performer: row.performer,
            date: finalDate,
            type: formData.type,
            fileUrl,
            fileType
          });
        });

        await Promise.all(batch);
        toast.success(`Đã nhập thành công ${parsedRows.length} lịch trình`);
      } else {
        const scheduleDate = new Date(formData.date);
        if (isNaN(scheduleDate.getTime())) {
          toast.error('Ngày tháng không hợp lệ');
          setLoading(false);
          return;
        }

        const data = {
          ...formData,
          date: scheduleDate,
          ...(fileUrl ? { fileUrl, fileType } : {})
        };

        if (editingId) {
          await updateDoc(doc(db, 'schedules', editingId), data);
          toast.success('Đã cập nhật lịch công tác');
        } else {
          await addDoc(collection(db, 'schedules'), data);
          toast.success('Đã thêm lịch công tác');
        }
      }

      setFormData({ title: '', content: '', performer: '', date: '', type: 'weekly' });
      setFile(null);
      setEditingId(null);
      setParsedRows([]);
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('Lỗi khi xử lý lịch');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (schedule: any) => {
    setFormData({
      title: schedule.title,
      content: schedule.content,
      performer: schedule.performer || '',
      date: schedule.date, // Already formatted in useEffect
      type: schedule.type,
    });
    setEditingId(schedule.id);
    setEntryMode(schedule.fileUrl ? 'file' : 'manual');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (schedule: Schedule) => {
    try {
      if (schedule.fileUrl) {
        try {
          const fileRef = ref(storage, schedule.fileUrl);
          await deleteObject(fileRef);
        } catch (e) {
          console.error("Error deleting file:", e);
        }
      }
      await deleteDoc(doc(db, 'schedules', schedule.id));
      toast.success('Đã xóa lịch công tác');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `schedules/${schedule.id}`);
      toast.error('Lỗi khi xóa lịch');
    }
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>
            {editingId ? 'Chỉnh sửa lịch công tác' : 'Thêm lịch công tác'}
          </CardTitle>
          <div className="flex gap-2">
            {editingId && (
              <Button variant="ghost" size="sm" onClick={() => {
                setEditingId(null);
                setFormData({ title: '', content: '', performer: '', date: '', type: 'weekly' });
                setFile(null);
              }}>
                <X className="w-4 h-4 mr-2" /> Hủy
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={downloadTemplate} className="flex items-center gap-2">
              <Download className="w-4 h-4" /> Tải bản mẫu Word
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-6 p-1 bg-gray-100 rounded-lg w-fit">
            <Button 
              variant={entryMode === 'manual' ? 'default' : 'ghost'} 
              size="sm" 
              onClick={() => setEntryMode('manual')}
              className="rounded-md"
            >
              Nhập thủ công
            </Button>
            <Button 
              variant={entryMode === 'file' ? 'default' : 'ghost'} 
              size="sm" 
              onClick={() => setEntryMode('file')}
              className="rounded-md"
            >
              Tải lên file Word
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input placeholder="Tiêu đề công việc" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
            <Input placeholder="Người thực hiện" value={formData.performer} onChange={e => setFormData({...formData, performer: e.target.value})} />
            <Input type="datetime-local" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            <Select value={formData.type} onValueChange={v => setFormData({...formData, type: v})}>
              <SelectTrigger><SelectValue placeholder="Loại lịch" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="weekly">Lịch tuần</SelectItem>
                <SelectItem value="monthly">Lịch tháng</SelectItem>
                <SelectItem value="event">Sự kiện</SelectItem>
              </SelectContent>
            </Select>

            {entryMode === 'manual' ? (
              <Textarea 
                placeholder="Nội dung chi tiết công việc..." 
                value={formData.content} 
                onChange={e => setFormData({...formData, content: e.target.value})} 
                required 
                className="min-h-[150px]"
              />
            ) : (
              <div className="space-y-4">
                <div 
                  {...getRootProps()} 
                  className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                    isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'
                  }`}
                >
                  <input {...getInputProps()} />
                  <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                  {file ? (
                    <p className="text-blue-600 font-medium">{file.name}</p>
                  ) : (
                    <div>
                      <p className="text-gray-900 font-medium">Kéo thả file Word vào đây</p>
                      <p className="text-gray-500 text-sm mt-1">Hoặc click để chọn file từ máy tính</p>
                    </div>
                  )}
                </div>
                
                {parsedRows.length > 0 && (
                  <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                    <p className="text-xs font-bold text-green-700 mb-2 uppercase">Dữ liệu tìm thấy trong bảng:</p>
                    <div className="max-h-40 overflow-y-auto text-xs">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b border-green-200">
                            <th className="text-left p-1">Ngày</th>
                            <th className="text-left p-1">Nội dung</th>
                            <th className="text-left p-1">Người thực hiện</th>
                          </tr>
                        </thead>
                        <tbody>
                          {parsedRows.map((row, idx) => (
                            <tr key={idx} className="border-b border-green-100 last:border-0">
                              <td className="p-1">{row.dateStr}</td>
                              <td className="p-1 truncate max-w-[200px]">{row.content}</td>
                              <td className="p-1">{row.performer}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[10px] text-green-600 mt-2">* Hệ thống sẽ tự động tạo {parsedRows.length} mục lịch trình tương ứng.</p>
                  </div>
                )}

                {formData.content && parsedRows.length === 0 && (
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-xs font-bold text-blue-700 uppercase">Nội dung trích xuất từ file:</p>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 text-[10px] text-blue-600"
                        onClick={() => setFormData(prev => ({ ...prev, content: '' }))}
                      >
                        Xóa nội dung
                      </Button>
                    </div>
                    <div className="max-h-40 overflow-y-auto">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap italic">
                        {formData.content}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
              {loading ? 'Đang xử lý...' : editingId ? 'Cập nhật lịch trình' : 'Thêm lịch trình'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Danh sách lịch công tác</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {schedules.map(schedule => (
              <div key={schedule.id} className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-100 shadow-sm">
                <div className="min-w-0 flex-grow mr-4">
                  <h4 className="font-bold text-gray-900 truncate">{schedule.title}</h4>
                  <p className="text-sm text-gray-500">{schedule.type} • {schedule.date.split('T')[0]}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="icon" variant="outline" onClick={() => handleEdit(schedule)}>
                    <Edit className="w-4 h-4 text-blue-600" />
                  </Button>
                  <Button size="icon" variant="outline" onClick={() => handleDelete(schedule)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
            {schedules.length === 0 && <p className="text-center text-gray-500 py-4">Chưa có lịch trình nào.</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DocumentForm() {
  const [formData, setFormData] = useState({ title: '', description: '', category: 'Biểu mẫu' });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState<DocumentFile[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'documents'), orderBy('uploadedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDocuments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as DocumentFile[]);
    });
    return () => unsubscribe();
  }, []);

  const onDrop = (acceptedFiles: File[]) => {
    setFile(acceptedFiles[0]);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false
  } as any);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let fileUrl = '';
      let fileType = '';

      if (file) {
        try {
          const storageRef = ref(storage, `documents/${Date.now()}_${file.name}`);
          const uploadResult = await uploadBytes(storageRef, file);
          fileUrl = await getDownloadURL(uploadResult.ref);
          fileType = file.type || 'application/octet-stream';
        } catch (storageErr: any) {
          handleStorageError(storageErr);
          if (storageErr.code === 'storage/retry-limit-exceeded' || storageErr.code === 'storage/unknown') {
            const proceed = window.confirm('Không thể tải file lên Storage. Bạn có muốn tiếp tục lưu tài liệu mà không có file đính kèm không?');
            if (!proceed) {
              setLoading(false);
              return;
            }
          } else {
            setLoading(false);
            return;
          }
        }
      }

      const data = {
        ...formData,
        ...(fileUrl ? { fileUrl, fileType } : {}),
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, 'documents', editingId), data);
        toast.success('Đã cập nhật tài liệu');
      } else {
        if (!file) {
          toast.error('Vui lòng chọn file cho tài liệu mới');
          setLoading(false);
          return;
        }
        await addDoc(collection(db, 'documents'), {
          ...data,
          uploadedAt: serverTimestamp(),
        });
        toast.success('Đã tải lên tài liệu thành công');
      }

      setFormData({ title: '', description: '', category: 'Biểu mẫu' });
      setFile(null);
      setEditingId(null);
    } catch (error) {
      console.error('Document submit error:', error);
      toast.error('Lỗi khi xử lý tài liệu');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (doc: DocumentFile) => {
    setFormData({
      title: doc.title,
      description: doc.description || '',
      category: doc.category,
    });
    setEditingId(doc.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (document: DocumentFile) => {
    try {
      if (document.fileUrl) {
        try {
          const fileRef = ref(storage, document.fileUrl);
          await deleteObject(fileRef);
        } catch (e) {
          console.error("Error deleting file:", e);
        }
      }
      await deleteDoc(doc(db, 'documents', document.id));
      toast.success('Đã xóa tài liệu');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `documents/${document.id}`);
      toast.error('Lỗi khi xóa tài liệu');
    }
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            {editingId ? 'Chỉnh sửa tài liệu' : 'Tải lên tài liệu / Biểu mẫu'}
            {editingId && (
              <Button variant="ghost" size="sm" onClick={() => {
                setEditingId(null);
                setFormData({ title: '', description: '', category: 'Biểu mẫu' });
              }}>
                <X className="w-4 h-4 mr-2" /> Hủy
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input placeholder="Tên tài liệu" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
            <Select value={formData.category} onValueChange={v => setFormData({...formData, category: v})}>
              <SelectTrigger><SelectValue placeholder="Danh mục" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Biểu mẫu">Biểu mẫu</SelectItem>
                <SelectItem value="Hướng dẫn">Hướng dẫn</SelectItem>
                <SelectItem value="Quy định">Quy định</SelectItem>
                <SelectItem value="Khác">Khác</SelectItem>
              </SelectContent>
            </Select>
            <Textarea placeholder="Mô tả tài liệu" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
            
            <div 
              {...getRootProps()} 
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
              {file ? (
                <p className="text-blue-600 font-medium">{file.name}</p>
              ) : (
                <p className="text-gray-500">
                  {editingId ? 'Kéo thả file mới để thay thế (tùy chọn)' : 'Kéo thả file vào đây hoặc click để chọn file'}
                </p>
              )}
            </div>

            <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
              {loading ? 'Đang xử lý...' : editingId ? 'Cập nhật tài liệu' : 'Tải lên tài liệu'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Danh sách tài liệu</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {documents.map(doc => (
              <div key={doc.id} className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-100 shadow-sm">
                <div className="min-w-0 flex-grow mr-4">
                  <h4 className="font-bold text-gray-900 truncate">{doc.title}</h4>
                  <p className="text-sm text-gray-500">{doc.category}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="icon" variant="outline" onClick={() => handleEdit(doc)}>
                    <Edit className="w-4 h-4 text-blue-600" />
                  </Button>
                  <Button size="icon" variant="outline" onClick={() => handleDelete(doc)}>
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
            {documents.length === 0 && <p className="text-center text-gray-500 py-4">Chưa có tài liệu nào.</p>}
          </div>
        </CardContent>
      </Card>

      <Card className="border-amber-200 bg-amber-50 mt-8">
        <CardHeader>
          <CardTitle className="text-amber-800 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" /> Hướng dẫn khắc phục lỗi Storage
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-amber-700 space-y-2">
          <p>Nếu bạn gặp lỗi <strong>"Max retry time exceeded"</strong> hoặc không thể tải file lên, hãy thực hiện các bước sau:</p>
          <ol className="list-decimal ml-5 space-y-1">
            <li>Truy cập <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" className="underline font-bold">Firebase Console</a>.</li>
            <li>Chọn dự án của bạn và vào mục <strong>Storage</strong> ở menu bên trái.</li>
            <li>Nhấn nút <strong>"Get Started"</strong> (nếu có) để kích hoạt dịch vụ Storage.</li>
            <li>Kiểm tra tab <strong>Rules</strong> và đảm bảo quy tắc cho phép ghi (ví dụ: <code>allow read, write: if request.auth != null;</code>).</li>
            <li>Đảm bảo bạn không sử dụng VPN hoặc trình chặn quảng cáo (Ad-blocker) có thể chặn kết nối đến máy chủ Google.</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
