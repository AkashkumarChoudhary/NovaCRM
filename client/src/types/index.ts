export type Role = 'ADMIN' | 'MANAGER' | 'SALES_REP';
export type ContactStatus = 'LEAD' | 'ACTIVE' | 'INACTIVE' | 'CUSTOMER';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface User {
  id: string; email: string; fullName: string; avatarUrl?: string | null;
  role: Role; isActive: boolean; managerId?: string | null; createdAt: string;
}

export interface Company {
  id: string; name: string; website?: string | null; industry?: string | null; size?: string | null;
  address: Record<string, unknown>; ownerId: string; owner?: Pick<User, 'id' | 'fullName'>; customFields: Record<string, unknown>;
  createdAt: string; updatedAt: string; _count?: { contacts: number; deals: number };
}

export interface Contact {
  id: string; firstName: string; lastName: string; email?: string | null; phone?: string | null;
  jobTitle?: string | null; companyId?: string | null; company?: Pick<Company, 'id' | 'name'> | null;
  ownerId: string; owner?: Pick<User, 'id' | 'fullName'>; leadSource?: string | null;
  status: ContactStatus; customFields: Record<string, unknown>; notes?: string | null;
  createdAt: string; updatedAt: string;
}

export interface PipelineStage { id: string; name: string; orderIndex: number; color?: string | null; createdAt: string; }

export interface Deal {
  id: string; title: string; value: string | number; currency: string;
  pipelineStageId: string; pipelineStage?: PipelineStage;
  contactId?: string | null; contact?: Pick<Contact, 'id' | 'firstName' | 'lastName'> | null;
  companyId?: string | null; company?: Pick<Company, 'id' | 'name'> | null;
  ownerId: string; owner?: Pick<User, 'id' | 'fullName'>;
  expectedCloseDate?: string | null; probability: number;
  customFields: Record<string, unknown>; createdAt: string; updatedAt: string;
}

export interface Task {
  id: string; title: string; description?: string | null; dueDate?: string | null;
  priority: TaskPriority; status: TaskStatus; assignedToId: string;
  assignedTo?: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  relatedContactId?: string | null; relatedDealId?: string | null; createdById: string;
  completedAt?: string | null; createdAt: string; updatedAt: string;
}

export interface Comment {
  id: string; userId: string; user?: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  entityType: string; entityId: string; body: string; createdAt: string;
}

export interface ActivityLog {
  id: string; userId: string; user?: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  entityType: string; entityId: string; action: string; changes: Record<string, unknown>; createdAt: string;
}

export interface Paginated<T> { data: T[]; meta: { page: number; pageSize: number; total: number }; }

export interface AuthResponse { accessToken: string; refreshToken: string; user: User; }
