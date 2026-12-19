export interface CustomerOnboardingRequest {
  fullName: string;
  phoneNumber: string;
  homeLatitude: number;
  homeLongitude: number;
  homeAddress: string;
  homePlaceId?: string;
}

export interface CustomerProfileResponse {
  profileId: number;
  userId: number;
  fullName: string;
  email: string;
  phoneNumber: string;
  homeLatitude: number;
  homeLongitude: number;
  homeAddress: string;
  homePlaceId?: string;
  profileCompleted: boolean;
}
