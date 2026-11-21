import { api } from "@/lib/api/client";

export type Role = "admin" | "team_member" | "observer";

export type User = { id: string; name: string; role: Role };
export type Team = { id: string; name: string };
export type Me = { user: User; teams: Team[] };
type LoginOut = { token: string; user: User };

export const listUsers = () => api<User[]>("/users");
export const login = (userId: string) => api<LoginOut>("/auth/login", { method: "POST", body: { user_id: userId } });
export const getMe = () => api<Me>("/me");
