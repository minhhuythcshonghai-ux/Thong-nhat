import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/src/firebase';
import { Schedule } from '@/src/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Calendar as CalendarIcon, Clock, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { motion } from 'motion/react';

export default function ScheduleSection() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'schedules'), orderBy('date', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const scheduleData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: doc.data().date?.toDate() || new Date(),
      })) as Schedule[];
      setSchedules(scheduleData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filterSchedules = (type: string) => {
    return schedules.filter(s => s.type === type);
  };

  if (loading) return <div className="py-20 text-center">Đang tải lịch công tác...</div>;

  return (
    <section id="schedule" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Lịch công tác</h2>
          <p className="text-gray-600">Theo dõi kế hoạch và hoạt động của nhà trường</p>
        </div>

        <Tabs defaultValue="weekly" className="w-full">
          <div className="flex justify-center mb-8">
            <TabsList className="bg-gray-100 p-1 rounded-xl">
              <TabsTrigger value="weekly" className="rounded-lg px-6">Lịch tuần</TabsTrigger>
              <TabsTrigger value="monthly" className="rounded-lg px-6">Lịch tháng</TabsTrigger>
              <TabsTrigger value="event" className="rounded-lg px-6">Sự kiện</TabsTrigger>
            </TabsList>
          </div>

          {['weekly', 'monthly', 'event'].map((type) => (
            <TabsContent key={type} value={type}>
              <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                <Table>
                  <TableHeader className="bg-gray-50">
                    <TableRow>
                      <TableHead className="w-[150px] font-bold text-gray-900">Ngày tháng</TableHead>
                      <TableHead className="font-bold text-gray-900">Nội dung công việc</TableHead>
                      <TableHead className="w-[200px] font-bold text-gray-900">Người thực hiện</TableHead>
                      <TableHead className="w-[100px] text-right font-bold text-gray-900">Tài liệu</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filterSchedules(type).length > 0 ? (
                      filterSchedules(type).map((item, i) => (
                        <TableRow key={item.id} className="hover:bg-gray-50/50 transition-colors">
                          <TableCell className="font-medium">
                            <div className="flex flex-col">
                              <span className="text-blue-600 font-bold">
                                {format(item.date, 'dd/MM/yyyy')}
                              </span>
                              <span className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                <Clock className="w-3 h-3" />
                                {format(item.date, 'HH:mm')}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <span className="font-bold text-gray-900">{item.title}</span>
                              <span className="text-sm text-gray-600 whitespace-pre-wrap">{item.content}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-gray-700">
                                {item.performer || 'Chưa xác định'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            {item.fileUrl && (
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50" 
                                onClick={() => {
                                  // Use a more robust download method for iFrames
                                  const link = document.createElement('a');
                                  link.href = item.fileUrl!;
                                  link.target = "_blank";
                                  link.download = item.title + ".docx";
                                  document.body.appendChild(link);
                                  link.click();
                                  document.body.removeChild(link);
                                }}
                                title="Tải file Word"
                              >
                                <FileText className="w-5 h-5" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="h-32 text-center text-gray-500">
                          Chưa có lịch trình nào cho mục này.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}
