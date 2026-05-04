export enum ProjectStatus {
  PENDENTE = 'Pendente',
  EM_CONFERENCIA = 'Em Conferência',
  CONCLUIDO = 'Concluído',
  PROBLEMA = 'Problema',
}

export enum MeasurementStatus {
  PENDENTE = 'Pendente',
  CONFIRMADO = 'Confirmado',
}

export interface Measurements {
  status: MeasurementStatus;
  details?: string;
}

export interface Hardware {
  brand?: string;
  model?: string;
  confirmed?: boolean;
}

export interface Contract {
  status: 'Pendente' | 'Assinado' | 'Revisar';
  details?: string;
  confirmed?: boolean;
}

export interface MDF {
  color?: string;
  colorConfirmed?: boolean;
  edgeBanding?: string;
  edgeBandingConfirmed?: boolean;
}

export interface TechnicalNotes {
  details?: string;
  confirmed?: boolean;
}

export interface Project {
  id: string;
  name: string;
  address?: string;
  status: ProjectStatus;
  measurements?: Measurements;
  hardware?: Hardware;
  mdf?: MDF;
  contract?: Contract;
  technicianId?: string;
  technicianName?: string;
  notes?: TechnicalNotes;
  createdAt: any;
  updatedAt: any;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  role: 'admin' | 'technician';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}
