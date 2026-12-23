import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, finalize, tap, throwError } from 'rxjs';

import { environment } from '@environments/environment';
import {
  ChangePasswordRequest,
  CurrentUser,
  LoginRequest,
  LoginResponse,
} from '@src/app/shared/models/auth.model';
import { TokenStorageService } from '@src/app/core/services/token-storage.service';
import { RegisterRequest } from '@src/app/features/auth/models/register-request.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {

    private readonly http = inject(HttpClient);
    private readonly tokenStorage = inject(TokenStorageService);

    private readonly apiUrl = `${environment.apiUrl}/Auth`;

    private readonly _currentUser = signal<CurrentUser | null>(null);
    private readonly _isLoadingUser = signal(false);

    readonly isAuthenticated = signal(
        this.hasValidToken()
    );

    readonly currentUser = this._currentUser.asReadonly();
    readonly isLoadingUser = this._isLoadingUser.asReadonly();

    readonly userInitial = computed(() => {
        const user = this._currentUser();
        const source = user?.userName?.trim() || user?.email?.trim() || '';
        return source ? source.charAt(0).toUpperCase() : '';
    });

    login(credentials: LoginRequest): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(
            `${this.apiUrl}/login`,
            credentials,
        ).pipe(
            // Store the token in storage and update the authentication state
            tap((response) => {
                this.tokenStorage.setToken(
                    response.accessToken
                );

                this._currentUser.set(null);
                this.isAuthenticated.set(true);
            })
        );
    }

    logout(): void {
        this.tokenStorage.removeToken();

        this._currentUser.set(null);
        this._isLoadingUser.set(false);
        this.isAuthenticated.set(false);
    }

    loadCurrentUser(): Observable<CurrentUser> {
        this._isLoadingUser.set(true);

        return this.http.get<CurrentUser>(
            `${this.apiUrl}/me`
        ).pipe(
            tap((user) => {
                this._currentUser.set(user);
            }),
            catchError((error) => {
                this._currentUser.set(null);
                return throwError(() => error);
            }),
            finalize(() => {
                this._isLoadingUser.set(false);
            })
        );
    }

    changePassword(request: ChangePasswordRequest): Observable<unknown> {
        return this.http.post(
            `${this.apiUrl}/change-password`,
            request
        );
    }

    getToken(): string | null {
        return this.tokenStorage.getToken();
    }

    private hasValidToken(): boolean {
        return (
            this.tokenStorage.hasToken() &&
            !this.tokenStorage.isTokenExpired()
        );
    }

    register(request: RegisterRequest): Observable<unknown> {
        return this.http.post(
            `${this.apiUrl}/register`,
            request
        );
    }
}