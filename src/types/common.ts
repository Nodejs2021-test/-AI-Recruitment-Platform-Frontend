export type UserRole = 'ADMIN' | 'HR' | 'CANDIDATE';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: UserRole;
  candidateId?: number;
  membershipType?: 'Premium' | 'Non-Premium';
}
