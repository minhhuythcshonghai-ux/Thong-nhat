import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/src/firebase';
import { DocumentFile } from '@/src/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Download, Eye, FileArchive, FileImage, FileVideo, FileCode, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { motion } from 'motion/react';

export default function DocumentSection() {
  const [documents, setDocuments] = useState<DocumentFile[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'documents'), orderBy('uploadedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        uploadedAt: doc.data().uploadedAt?.toDate() || new Date(),
      })) as DocumentFile[];
      setDocuments(docData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getFileIcon = (type: string) => {
    if (type.includes('image')) return <FileImage className="w-8 h-8 text-purple-500" />;
    if (type.includes('video')) return <FileVideo className="w-8 h-8 text-red-500" />;
    if (type.includes('pdf')) return <FileText className="w-8 h-8 text-orange-500" />;
    if (type.includes('zip') || type.includes('rar')) return <FileArchive className="w-8 h-8 text-yellow-600" />;
    return <FileCode className="w-8 h-8 text-blue-500" />;
  };

  const filteredDocs = documents.filter(doc => 
    doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="py-20 text-center">Đang tải tài liệu...</div>;

  return (
    <section id="documents" className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Kho tài liệu & Biểu mẫu</h2>
            <p className="text-gray-600">Tải về các biểu mẫu, tài liệu hướng dẫn và quy định của nhà trường</p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Tìm kiếm tài liệu..."
              className="pl-10 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDocs.map((doc, i) => (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
              viewport={{ once: true }}
            >
              <Card className="h-full hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-gray-100 p-3 rounded-xl">
                      {getFileIcon(doc.fileType)}
                    </div>
                    <div className="flex-grow min-w-0">
                      <h3 className="font-bold text-gray-900 truncate mb-1" title={doc.title}>
                        {doc.title}
                      </h3>
                      <p className="text-xs text-gray-500 mb-2">
                        {doc.category} • {format(doc.uploadedAt, 'dd/MM/yyyy')}
                      </p>
                      {doc.description && (
                        <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                          {doc.description}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1" 
                          onClick={() => window.open(doc.fileUrl, '_blank')}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          Xem
                        </Button>
                        <Button 
                          size="sm" 
                          className="flex-1 bg-blue-600 hover:bg-blue-700" 
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = doc.fileUrl;
                            link.target = "_blank";
                            link.download = doc.title;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Tải về
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {filteredDocs.length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-300">
            <p className="text-gray-500">Không tìm thấy tài liệu nào phù hợp.</p>
          </div>
        )}
      </div>
    </section>
  );
}
