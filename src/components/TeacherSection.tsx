import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/src/firebase';
import { Teacher } from '@/src/types';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Mail, User } from 'lucide-react';
import { motion } from 'motion/react';

export default function TeacherSection() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'teachers'), orderBy('name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const teacherData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Teacher[];
      setTeachers(teacherData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) return <div className="py-20 text-center">Đang tải danh sách giáo viên...</div>;

  return (
    <section id="teachers" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Đội ngũ Giáo viên</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Những người thầy, người cô tận tâm, giàu kinh nghiệm, luôn đồng hành cùng sự phát triển của học sinh.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {teachers.map((teacher, i) => (
            <motion.div
              key={teacher.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              viewport={{ once: true }}
            >
              <Card className="group hover:border-blue-200 transition-all duration-300 overflow-hidden">
                <CardHeader className="p-0">
                  <div className="aspect-[4/5] relative overflow-hidden">
                    <img
                      src={teacher.photoUrl || `https://ui-avatars.com/api/?name=${teacher.name}&background=random&size=400`}
                      alt={teacher.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </CardHeader>
                <CardContent className="p-6 text-center">
                  <h3 className="font-bold text-lg text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">
                    {teacher.name}
                  </h3>
                  <p className="text-blue-600 text-sm font-medium mb-4">{teacher.subject}</p>
                  {teacher.email && (
                    <div className="flex items-center justify-center gap-2 text-gray-500 text-sm">
                      <Mail className="w-4 h-4" />
                      {teacher.email}
                    </div>
                  )}
                  {teacher.bio && (
                    <p className="mt-4 text-gray-500 text-sm line-clamp-2 italic">
                      "{teacher.bio}"
                    </p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {teachers.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-300">
            <p className="text-gray-500">Danh sách giáo viên đang được cập nhật.</p>
          </div>
        )}
      </div>
    </section>
  );
}
