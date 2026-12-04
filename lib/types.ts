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
