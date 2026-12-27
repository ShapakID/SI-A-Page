export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type ScheduleStatus =
  | 'normal' | 'online' | 'room_changed' | 'time_changed' | 'cancelled' | 'rescheduled';
export type TaskCategory = 'tugas' | 'project' | 'uts_uas';
export type TaskStatus = 'active' | 'closed';
export type GalleryVisibility = 'public' | 'private';

export interface Course {
  id: number; code: string; name: string; credits: number; has_practicum: number;
  semester: number; lecturer?: string | null; created_by?: string; created_at?: string;
}
export interface Schedule {
  id: number; day_of_week: DayOfWeek; subject: string; lecturer: string;
  start_time: string; end_time: string; room: string; semester: number; created_at?: string;
  course_code?: string | null; kind?: 'teori' | 'praktikum' | null;
}
export interface ScheduleOverride {
  id: number; date: string; schedule_id: number; subject: string; lecturer: string;
  start_time: string; end_time: string; room: string; status: ScheduleStatus;
  note?: string | null; updated_by: string; updated_at?: string;
}
export interface MergedScheduleItem {
  schedule_id: number; override_id?: number | null; subject: string; lecturer: string;
  start_time: string; end_time: string; room: string; status: ScheduleStatus;
  note?: string | null; is_overridden: boolean; semester: number;
}
export interface Announcement {
  id: number; title: string; body: string; link_url?: string | null;
  pinned: number; created_by: string; created_at?: string;
}
export interface Task {
  id: number; title: string; subject: string; category: TaskCategory; deadline: string;
  description?: string | null; submission_url?: string | null; status: TaskStatus;
  created_by: string; created_at?: string;
}
export interface GalleryItem {
  id: number; title: string; caption?: string | null; image_url: string;
  event_date?: string | null; visibility: GalleryVisibility; has_image: number;
  created_by: string; created_at?: string;
}
