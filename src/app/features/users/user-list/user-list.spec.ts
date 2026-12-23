import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '@environments/environment';
import { UserList } from './user-list';
import { User } from '../models/user.model';

describe('UserList', () => {
    let component: UserList;
    let fixture: ComponentFixture<UserList>;
    let httpTesting: HttpTestingController;

    const apiUrl = `${environment.apiUrl}/users`;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UserList],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
            ],
        }).compileComponents();

        httpTesting = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(UserList);
        component = fixture.componentInstance;
    });

    afterEach(() => {
        httpTesting.verify();
    });

    it('should load and display users', async () => {
        const mockUsers: User[] = [
            {
                id: 'u-1',
                fullName: 'Alice Smith',
                email: 'alice@example.com',
                userName: 'alice@example.com',
                roles: ['Admin', 'User'],
            },
        ];

        fixture.detectChanges();

        const req = httpTesting.expectOne(apiUrl);
        expect(req.request.method).toBe('GET');
        req.flush(mockUsers);

        await fixture.whenStable();
        fixture.detectChanges();

        expect(component.users()).toEqual(mockUsers);
        expect(fixture.nativeElement.textContent).toContain('Alice Smith');
        expect(fixture.nativeElement.textContent).toContain('Admin');
    });

    it('should remove deleted user from list onUserDeleted', () => {
        const mockUsers: User[] = [
            {
                id: 'u-1',
                fullName: 'Alice Smith',
                email: 'alice@example.com',
                userName: 'alice',
                roles: ['Admin'],
            },
            {
                id: 'u-2',
                fullName: 'Bob Jones',
                email: 'bob@example.com',
                userName: 'bob',
                roles: [],
            },
        ];

        fixture.detectChanges();
        httpTesting.expectOne(apiUrl).flush(mockUsers);

        component.onUserDeleted('u-1');

        expect(component.users().map((u) => u.id)).toEqual(['u-2']);
    });
});
