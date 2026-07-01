// Общие типы данных, отражающие ответы backend API.

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  emailNotifications: boolean;
  dueNotifications: boolean;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  createdAt: string;
  _count?: { projects: number; members: number };
}

export interface WorkspaceMember {
  id: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  user: User;
}

export interface WorkspaceInvitation {
  id: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
  token: string;
  expiresAt: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  projectId: string;
}

export interface BoardColumn {
  id: string;
  name: string;
  order: number;
  projectId: string;
}

export interface Project {
  id: string;
  name: string;
  key: string;
  description: string | null;
  workspaceId: string;
  createdAt: string;
  columns?: BoardColumn[];
  _count?: { tasks: number };
}

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface TaskAssignee {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface TaskEpic {
  id: string;
  title: string;
  color: string;
}

export interface Task {
  id: string;
  number: number;
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: string | null;
  order: number;
  projectId: string;
  columnId: string;
  assignee: TaskAssignee | null;
  epic: TaskEpic | null;
  tags: Tag[];
  checklist?: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Epic {
  id: string;
  title: string;
  description: string | null;
  color: string;
  projectId: string;
  createdAt: string;
  _count?: { tasks: number };
}

export interface ColumnWithTasks extends BoardColumn {
  tasks: Task[];
}

export interface Comment {
  id: string;
  body: string;
  taskId: string;
  author: TaskAssignee;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  order: number;
  taskId: string;
}

export type ActivityType =
  | 'CREATED'
  | 'MOVED'
  | 'RENAMED'
  | 'PRIORITY_CHANGED'
  | 'DUE_CHANGED'
  | 'ASSIGNEE_CHANGED'
  | 'DESCRIPTION_CHANGED'
  | 'COMMENTED'
  | 'CHECKLIST_ADDED'
  | 'CHECKLIST_COMPLETED'
  | 'EPIC_CHANGED';

export interface Activity {
  id: string;
  type: ActivityType;
  meta: Record<string, unknown> | null;
  actor: TaskAssignee;
  createdAt: string;
}

export interface TaskDetail {
  task: Task;
  comments: Comment[];
  checklist: ChecklistItem[];
  activity: Activity[];
}

export type DocumentKind = 'DOC' | 'ADR';

// узел дерева страниц (без content)
export interface DocNode {
  id: string;
  title: string;
  kind: DocumentKind;
  parentId: string | null;
  order: number;
  updatedAt: string;
  category: string | null;
  tags: Tag[];
}

// полная страница (с content)
export interface DocPage extends DocNode {
  content: string;
  projectId: string;
  createdAt: string;
}

// узел дерева с детьми (строится на фронте)
export interface DocTreeNode extends DocNode {
  children: DocTreeNode[];
}

interface SearchProjectRef {
  id: string;
  key: string;
  name: string;
}

export interface TaskSearchResult {
  id: string;
  number: number;
  title: string;
  priority: TaskPriority;
  project: SearchProjectRef;
}

export interface DocumentSearchResult {
  id: string;
  title: string;
  kind: DocumentKind;
  project: SearchProjectRef;
}

export interface SearchResponse {
  tasks: TaskSearchResult[];
  documents: DocumentSearchResult[];
  comments: CommentSearchResult[];
}

export interface CommentSearchResult {
  id: string;
  body: string;
  task: { id: string; number: number; title: string; project: SearchProjectRef };
}

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  projectId: string;
  taskId: string | null;
  uploadedBy: TaskAssignee;
  createdAt: string;
}

export interface ProjectDashboard {
  total: number;
  overdue: number;
  dueSoon: number;
  byColumn: { id: string; name: string; _count: { tasks: number } }[];
  recent: (Activity & { task: { id: string; number: number; title: string } })[];
}
