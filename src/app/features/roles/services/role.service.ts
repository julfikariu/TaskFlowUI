import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '@environments/environment';
import { Role } from '../models/role.model';

@Injectable({
    providedIn: 'root',
})
export class RoleService {

    private readonly http = inject(HttpClient);

    private readonly apiUrl = `${environment.apiUrl}/Roles`;

    getRoles(): Observable<Role[]> {
        return this.http.get<Role[]>(
            this.apiUrl
        );
    }

    getRole(id: string): Observable<Role> {
        return this.http.get<Role>(
            `${this.apiUrl}/${id}`
        );
    }
}
