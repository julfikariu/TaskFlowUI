import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@environments/environment';
import { Role } from '../../roles/models/role.model';
import { UserForm } from './user-form';
import { User } from '../models/user.model';

describe('UserForm', () => {
    let component: UserForm;
    let fixture: ComponentFixture<UserForm>;
    let httpTesting: HttpTestingController;

    const usersApiUrl = `${environment.apiUrl}/users`;
    const rolesApiUrl = `${environment.apiUrl}/Roles`;

    const mockRoles: Role[] = [
        { id: 'role-admin', name: 'Admin' },
        { id: 'role-member', name: 'Member' },
    ];

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UserForm],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
            ],
        }).compileComponents();

        httpTesting = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(UserForm);
        component = fixture.componentInstance;
    });

    afterEach(() => {
        httpTesting.verify();
    });

    it('should disable role dropdown while loading roles and enable after load', () => {
        fixture.detectChanges();

        expect(component.isLoadingRoles()).toBe(true);
        expect(component.userForm.controls.role.disabled).toBe(true);

        const rolesReq = httpTesting.expectOne(rolesApiUrl);
        expect(rolesReq.request.method).toBe('GET');
        rolesReq.flush(mockRoles);

        expect(component.isLoadingRoles()).toBe(false);
        expect(component.roles()).toEqual(mockRoles);
        expect(component.userForm.controls.role.enabled).toBe(true);
    });

    it('should require role selection on create, send role name array, and bind server validation errors', () => {
        fixture.detectChanges();
        httpTesting.expectOne(rolesApiUrl).flush(mockRoles);

        // Missing role prevents submit and marks control touched
        component.userForm.patchValue({
            fullName: 'Jane Doe',
            email: 'taken@example.com',
            password: 'Password1!',
            confirmPassword: 'Password1!',
            role: '',
        });

        component.onSubmit();
        expect(component.userForm.controls.role.touched).toBe(true);
        expect(component.userForm.controls.role.hasError('required')).toBe(true);
        httpTesting.expectNone(usersApiUrl);

        // Selecting role submits roles array with role name
        component.userForm.controls.role.setValue('Admin');
        component.onSubmit();

        const req = httpTesting.expectOne(usersApiUrl);
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual({
            fullName: 'Jane Doe',
            email: 'taken@example.com',
            password: 'Password1!',
            confirmPassword: 'Password1!',
            roles: ['Admin'],
        });

        req.flush(
            {
                title: 'One or more validation errors occurred.',
                errors: {
                    Email: ['Email is already in use.'],
                    Roles: ['Invalid role selected.'],
                },
            },
            { status: 400, statusText: 'Bad Request' }
        );

        expect(component.userForm.controls.email.getError('serverError')).toBe(
            'Email is already in use.'
        );
        expect(component.userForm.controls.role.getError('serverError')).toBe(
            'Invalid role selected.'
        );
    });

    it('should pre-select matching role name in edit mode and omit passwords', () => {
        const existingUser: User = {
            id: 'u-1',
            fullName: 'Jane Doe',
            email: 'jane@example.com',
            userName: 'jane@example.com',
            roles: ['Admin'],
        };

        fixture.componentRef.setInput('user', existingUser);
        fixture.detectChanges();

        httpTesting.expectOne(rolesApiUrl).flush(mockRoles);

        expect(component.isEditMode()).toBe(true);
        expect(component.userForm.controls.password.disabled).toBe(true);
        expect(component.userForm.controls.confirmPassword.disabled).toBe(true);
        expect(component.userForm.controls.role.value).toBe('Admin');

        component.userForm.patchValue({
            fullName: 'Jane Updated',
            email: 'jane.updated@example.com',
            role: 'Member',
        });

        component.onSubmit();

        const req = httpTesting.expectOne(`${usersApiUrl}/u-1`);
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual({
            fullName: 'Jane Updated',
            email: 'jane.updated@example.com',
            roles: ['Member'],
        });
        req.flush({
            ...existingUser,
            fullName: 'Jane Updated',
            email: 'jane.updated@example.com',
            roles: ['Member'],
        });
    });

    it('should show error state and keep role dropdown disabled if loading roles fails', () => {
        fixture.detectChanges();

        const rolesReq = httpTesting.expectOne(rolesApiUrl);
        rolesReq.flush(
            { message: 'Failed to fetch roles.' },
            { status: 500, statusText: 'Server Error' }
        );

        expect(component.isLoadingRoles()).toBe(false);
        expect(component.userForm.controls.role.disabled).toBe(true);
        expect(component.rolesErrorMessage()).toBe('Failed to fetch roles.');
    });
});
