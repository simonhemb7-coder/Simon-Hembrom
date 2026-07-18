export type Role = "STUDENT" | "INSTRUCTOR" | "ADMIN";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarColor: string;
  bio: string | null;
  createdAt: string | Date;
}
