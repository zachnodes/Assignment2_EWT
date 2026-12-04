// Shared types for the equipment loan app.

// Only staff have accounts. Requesters do not log in.
export type StaffRole = "coordinator" | "depot";

export interface StaffUser {
  id: number;
  username: string;
  fullName: string;
  role: StaffRole;
}

// pending      -> waiting on the Coordinator
// approved     -> Coordinator approved, not picked up yet
// denied       -> Coordinator denied (decisionNote holds the reason)
// checked_out  -> Depot Staff handed the item out
// returned     -> Depot Staff checked the item back in
export type RequestStatus =
  | "pending"
  | "approved"
  | "denied"
  | "checked_out"
  | "returned";

export interface Equipment {
  id: number;
  name: string;
  category: string;
  description: string | null;
  inService: boolean;
  serviceNote: string | null;
}

// What the public equipment page shows for each item. No requester details.
export type EquipmentListing = Pick<Equipment, "id" | "name" | "category" | "description"> & {
  checkedOutUntil: string | null; // set when the item is currently out
};

// The fields a requester fills in. Defined once and reused everywhere
// a loan request is passed around.
export type LoanRequestFields = {
  requesterName: string;
  requesterEmail: string;
  department: string;
  equipmentId: number;
  purpose: string;
  neededFrom: string; // YYYY-MM-DD
  neededUntil: string; // YYYY-MM-DD
};

// A stored request: the requester's fields plus what the app tracks.
export type LoanRequest = LoanRequestFields & {
  id: number;
  referenceCode: string;
  status: RequestStatus;
  decisionNote: string | null;
  decidedBy: number | null;
  decidedAt: string | null;
  checkedOutBy: number | null;
  checkedOutAt: string | null;
  returnedBy: number | null;
  returnedAt: string | null;
  createdAt: string;
};

// A request plus the name of the item, for lists and tables.
export type LoanRequestWithItem = LoanRequest & {
  equipmentName: string;
};

// Another request for the same item whose dates overlap.
export type OverlappingRequest = Pick<
  LoanRequest,
  "referenceCode" | "status" | "requesterName" | "neededFrom" | "neededUntil"
>;

// Information shown to the Coordinator to help them decide.
// None of it approves or denies anything on its own.
export type ReviewWarnings = {
  conflicts: OverlappingRequest[]; // approved or checked out, dates overlap
  otherPending: OverlappingRequest[]; // other pending requests, dates overlap
  setAside: { note: string | null } | null; // item marked out of service
  stillOut: OverlappingRequest | null; // item is out and overdue
  departmentActiveLoans: number; // department's other approved/checked out requests
  startDatePassed: boolean;
};

export type ReviewItem = LoanRequestWithItem & {
  warnings: ReviewWarnings;
};
