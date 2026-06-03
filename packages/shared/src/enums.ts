export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  OPERATIONS = 'OPERATIONS',
}

export enum TenantPlan {
  FREE = 'FREE',
  BASIC = 'BASIC',
  PRO = 'PRO',
}

export enum TenantStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum PaymentStatus {
  PAID = 'PAID',
  PENDING = 'PENDING',
  FAILED = 'FAILED',
}

export enum GuardStatus {
  ACTIVE = 'ACTIVE',
  ON_LEAVE = 'ON_LEAVE',
  OFF_DUTY = 'OFF_DUTY',
  SUSPENDED = 'SUSPENDED',
}

export enum AssignmentStatus {
  OPEN = 'OPEN',
  SCHEDULED = 'SCHEDULED',
  CLOCKED_IN = 'CLOCKED_IN',
  COMPLETED = 'COMPLETED',
  LATE = 'LATE',
  NO_SHOW = 'NO_SHOW',
}

export enum AlertType {
  LATE = 'LATE',
  OPEN_SHIFT = 'OPEN_SHIFT',
  NO_SHOW = 'NO_SHOW',
  PANIC = 'PANIC',
  REPLACEMENT = 'REPLACEMENT',
}

export enum AlertSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
}

export enum LeaveType {
  ANNUAL = 'ANNUAL',
  SICK = 'SICK',
  OFF_DAY = 'OFF_DAY',
  OTHER = 'OTHER',
}

export enum LeaveStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum StandbyStatus {
  AVAILABLE = 'AVAILABLE',
  DISPATCHED = 'DISPATCHED',
  UNAVAILABLE = 'UNAVAILABLE',
}
