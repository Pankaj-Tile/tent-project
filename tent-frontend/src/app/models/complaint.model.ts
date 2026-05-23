export interface ComplaintRequest {
  bookingId: number;
  category: string;
  title: string;
  description: string;
}

export interface ComplaintResponse {
  complaintId: number;
  username: string;
  bookingId: number;
  category: string;
  title: string;
  description: string;
  submissionDate: Date;
  status: string;
  resolutionNotes: string;
  assignedStaffName: string;
  priorityLevel: string;
}
