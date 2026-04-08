export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface Teacher {
  id: string;
  name: string;
  subject: string;
  photoUrl?: string;
  bio?: string;
  email?: string;
}

export interface Schedule {
  id: string;
  title: string;
  date: any; // Firestore Timestamp
  content: string;
  type: 'weekly' | 'monthly' | 'event';
  performer?: string;
  fileUrl?: string;
  fileType?: string;
}

export interface News {
  id: string;
  title: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  date: any; // Firestore Timestamp
  category: string;
}

export interface DocumentFile {
  id: string;
  title: string;
  description?: string;
  fileUrl: string;
  fileType: string;
  category: string;
  uploadedAt: any; // Firestore Timestamp
}
