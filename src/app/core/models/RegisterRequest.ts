export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  role: 'CUSTOMER' | 'PROVIDER';
}