export type AdoptionStatus = "available" | "on-hold" | "adopted" | "draft";
export type RabbitSex = "Female" | "Male" | "Mixed / bonded pair" | "Unknown";
export interface Rabbit {
  id: string;
  name: string;
  sex: RabbitSex;
  location: string;
  status: AdoptionStatus;
  tags: string[];
  description: string;
  photos: string[];
}
export interface RabbitFilters {
  query?: string;
  sex?: string;
  location?: string;
  tag?: string;
  staff?: boolean;
  status?: string;
}
