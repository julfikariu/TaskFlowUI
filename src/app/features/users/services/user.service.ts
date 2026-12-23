import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '@environments/environment';
import {
    CreateUserRequest,
    UpdateUserRequest,
    User,
} from '../models/user.model';

@Injectable({
    providedIn: 'root',
})
export class UserService {

    private readonly http = inject(HttpClient);

    private readonly apiUrl = `${environment.apiUrl}/users`;

    getUsers(): Observable<User[]> {
        return this.http.get<User[]>(
            this.apiUrl
        );
    }

    getUser(id: string): Observable<User> {
        return this.http.get<User>(
            `${this.apiUrl}/${id}`
        );
    }

    createUser(
        data: CreateUserRequest
    ): Observable<User> {
        return this.http.post<User>(
            this.apiUrl,
            data
        );
    }

    updateUser(
        id: string,
        data: UpdateUserRequest
    ): Observable<User> {
        return this.http.put<User>(
            `${this.apiUrl}/${id}`,
            data
        );
    }

    deleteUser(id: string): Observable<void> {
        return this.http.delete<void>(
            `${this.apiUrl}/${id}`
        );
    }
}
