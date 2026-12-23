export interface User {
    id: string;
    fullName: string;
    email: string;
    userName: string;
    roles: string[];
}

export interface CreateUserRequest {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
    roles: string[];
}

export interface UpdateUserRequest {
    fullName: string;
    email: string;
    roles: string[];
}
